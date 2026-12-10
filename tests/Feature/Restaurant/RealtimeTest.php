<?php

use App\Modules\Branches\Models\Branch;
use App\Modules\Restaurant\Models\DiningTable;
use App\Modules\Restaurant\Models\KitchenTicket;
use App\Modules\Restaurant\Support\QueueDisplay;
use App\Modules\Restaurant\Support\TableQr;
use App\Modules\Sales\Models\Order;
use App\Support\Realtime;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia;

/*
 * Restaurant, part 3: realtime signals through Reverb and the public queue
 * display.
 */

class RecordingRealtime extends Realtime
{
    /** @var list<string> */
    public array $sent = [];

    protected function deliver(string $channel, string $event): void
    {
        $this->sent[] = "{$channel} {$event}";
    }
}

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->branch = $this->business->mainBranch();
    $this->latte = sellable($this->business, 'Latte', 30_000);
    tenancy()->runAs($this->business->tenant, fn () => Branch::query()->whereKey($this->branch->id)->update([
        'kitchen_enabled' => true,
        'queue_enabled' => true,
        'qr_ordering_enabled' => true,
    ]));
    $this->realtime = new RecordingRealtime;
    app()->instance(Realtime::class, $this->realtime);
    $this->prefix = "private:tenant.{$this->business->tenant->id}.branch.{$this->branch->id}";
});

function useReverb(): void
{
    config([
        'broadcasting.default' => 'reverb',
        'broadcasting.connections.reverb.key' => 'test-key',
        'broadcasting.connections.reverb.secret' => 'test-secret',
        'broadcasting.connections.reverb.app_id' => '1',
        // Nothing listens here: any real send fails at once.
        'broadcasting.connections.reverb.options' => ['host' => '127.0.0.1', 'port' => 1, 'scheme' => 'http', 'useTLS' => false],
    ]);

    // Channel rules attach to the broadcaster in use; the app booted with
    // the test default (null).
    require base_path('routes/channels.php');
}

function channelAuth(Business $business, $user, string $channel)
{
    return actingInBusiness($user, $business)->post('/broadcasting/auth', [
        'socket_id' => '1234.5678',
        'channel_name' => 'private-'.$channel,
    ]);
}

test('changes tell the right screens to look again, once, after the transaction', function () {
    openShift($this->owner, $this->business, 0);
    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), cart([[$this->latte, 1]], 30_000))->assertSessionHasNoErrors();

    $queue = 'public:queue.'.Realtime::queueKey($this->branch->id);
    expect($this->realtime->sent)->toBe(["{$this->prefix}.kitchen kitchen.changed", "{$queue} queue.changed"]);

    // Moving the ticket on.
    $this->realtime->sent = [];
    $ticket = tenancy()->runAs($this->business->tenant, fn () => KitchenTicket::query()->sole());
    actingInBusiness($this->owner, $this->business)->post(route('kitchen.advance', $ticket), ['from' => 'new']);
    expect($this->realtime->sent)->toContain("{$this->prefix}.kitchen kitchen.changed");

    // A refused sale sends nothing.
    $this->realtime->sent = [];
    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), cart([[$this->latte, 1]], 1))->assertSessionHasErrors('cart');
    expect($this->realtime->sent)->toBe([]);
});

test('a guest order reaches the bills screen and its own status page', function () {
    $table = tenancy()->runAs($this->business->tenant, function (): DiningTable {
        $table = new DiningTable;
        $table->branch_id = $this->branch->id;
        $table->name = 'A1';
        $table->save();

        return $table;
    });
    $token = tenancy()->runAs($this->business->tenant, fn () => app(TableQr::class)->token($table));

    $this->post(route('guest.orders.store', $token), [
        'client_uuid' => (string) Str::uuid(), 'customer_name' => 'Rina', 'expected_total' => 30_000,
        'items' => [['variant_id' => $this->latte->id, 'quantity' => 1]],
    ])->assertSessionHasNoErrors();
    $order = tenancy()->runAs($this->business->tenant, fn () => Order::query()->sole());

    expect($this->realtime->sent)->toContain("{$this->prefix}.orders orders.changed")
        ->and($this->realtime->sent)->toContain('public:guest-order.'.Realtime::guestOrderKey($order->public_ref).' order.changed')
        ->and($this->realtime->sent)->not->toContain("{$this->prefix}.kitchen kitchen.changed");

    // Accepted: now the kitchen hears of it.
    $this->realtime->sent = [];
    actingInBusiness($this->owner, $this->business)->post(route('open-orders.confirm', $order))->assertSessionHasNoErrors();
    expect($this->realtime->sent)->toContain("{$this->prefix}.kitchen kitchen.changed")
        ->and($this->realtime->sent)->toContain("{$this->prefix}.orders orders.changed");

    // The status page is told which channel to listen on.
    $this->get(route('guest.order', ['token' => $token, 'ref' => $order->public_ref]))
        ->assertInertia(fn (AssertableInertia $page) => $page->where('channel', 'guest-order.'.Realtime::guestOrderKey($order->public_ref)));
});

test('a sale goes through when the realtime server is down', function () {
    app()->forgetInstance(Realtime::class);
    useReverb();
    Log::spy();

    openShift($this->owner, $this->business, 0);
    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), cart([[$this->latte, 1]], 30_000))
        ->assertSessionHasNoErrors();

    expect(tenancy()->runAs($this->business->tenant, fn () => Order::query()->where('status', 'completed')->count()))->toBe(1);
    Log::shouldHaveReceived('warning')->withArgs(fn (string $message) => $message === 'Realtime message not sent');
});

test('private channels open only for the member\'s own business, branch and permission', function () {
    useReverb();
    $tenant = $this->business->tenant->id;
    $kitchen = "tenant.{$tenant}.branch.{$this->branch->id}.kitchen";
    $orders = "tenant.{$tenant}.branch.{$this->branch->id}.orders";

    channelAuth($this->business, $this->owner, $kitchen)->assertOk()->assertJsonStructure(['auth']);
    channelAuth($this->business, $this->owner, $orders)->assertOk();

    // A cook (kitchen only) hears the kitchen, not the bills.
    $cook = $this->business->addMember('cashier');
    $cookRole = $this->business->addRole('Dapur', ['kitchen.use']);
    tenancy()->runAs($this->business->tenant, fn () => $this->business->membershipOf($cook)->syncRoles([$cookRole->id]));
    channelAuth($this->business, $cook, $kitchen)->assertOk();
    channelAuth($this->business, $cook, $orders)->assertForbidden();

    // Another branch the member may not use.
    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    $pusatOnly = $this->business->addMember('cashier', [$this->branch]);
    channelAuth($this->business, $pusatOnly, "tenant.{$tenant}.branch.{$dago->id}.kitchen")->assertForbidden();

    // Another business's channel, even with a real branch id.
    $other = createBusiness('Warung Lain');
    channelAuth($other, $other->owner, $kitchen)->assertForbidden();

    // Not signed in.
    auth()->logout();
    $this->postJson('/broadcasting/auth', ['socket_id' => '1234.5678', 'channel_name' => 'private-'.$kitchen])->assertUnauthorized();
});

test('the queue display shows numbers only, behind a replaceable secret link', function () {
    openShift($this->owner, $this->business, 0);
    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), [...cart([[$this->latte, 1]], 30_000), 'customer_name' => 'Budi'])->assertSessionHasNoErrors();
    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), cart([[$this->latte, 1]], 30_000))->assertSessionHasNoErrors();
    $first = tenancy()->runAs($this->business->tenant, fn () => KitchenTicket::query()->orderBy('created_at')->firstOrFail());
    actingInBusiness($this->owner, $this->business)->post(route('kitchen.advance', $first), ['from' => 'new']);
    actingInBusiness($this->owner, $this->business)->post(route('kitchen.advance', $first), ['from' => 'preparing']);

    $url = '';
    actingInBusiness($this->owner, $this->business)->get(route('restaurant.index'))
        ->assertInertia(function (AssertableInertia $page) use (&$url) {
            $url = $page->toArray()['props']['queue_display_url'];
        });
    expect($url)->toMatch('#/queue/[A-Za-z0-9]{40}$#');

    $this->get($url)
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('restaurant/queue-display')
            ->where('ready', [1])
            ->where('preparing', [2])
            ->where('channel', 'queue.'.Realtime::queueKey($this->branch->id))
            ->missing('orders')
            ->where('tenancy.tenant', null))
        ->assertDontSee('Budi');

    // Managers only may replace the link; the old one stops working.
    $cashier = $this->business->addMember('cashier');
    actingInBusiness($cashier, $this->business)->post(route('restaurant.queue-display.rotate'))->assertForbidden();
    actingInBusiness($this->owner, $this->business)->post(route('restaurant.queue-display.rotate'))->assertSessionHasNoErrors();
    $this->get($url)->assertNotFound();

    // Off when the branch does not use queue numbers; unknown links lead nowhere.
    $fresh = tenancy()->runAs($this->business->tenant, fn () => app(QueueDisplay::class)->url(app(QueueDisplay::class)->token(Branch::query()->findOrFail($this->branch->id))));
    $this->get($fresh)->assertOk();
    tenancy()->runAs($this->business->tenant, fn () => Branch::query()->whereKey($this->branch->id)->update(['queue_enabled' => false]));
    $this->get($fresh)->assertNotFound();
    $this->get('/queue/'.Str::random(40))->assertNotFound();
});
