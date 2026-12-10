<?php

use App\Models\User;
use App\Modules\Team\Models\Invitation;
use App\Modules\Team\Notifications\TeamInvitation;
use App\Modules\Tenancy\Models\TenantUser;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    Notification::fake();

    $this->business = createBusiness();
    $this->asOwner = fn () => actingInBusiness($this->business->owner, $this->business);
});

/**
 * Send an invitation as the owner and return the raw token from the email.
 *
 * @param  array<string, mixed>  $overrides
 */
function invite(Business $business, string $email, string $roleSlug = 'cashier', array $overrides = []): string
{
    actingInBusiness($business->owner, $business)
        ->post(route('team.invitations.store'), [
            'email' => $email,
            'role_id' => $business->role($roleSlug)->id,
            'all_branches' => true,
            ...$overrides,
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('team.index'));

    $token = null;

    Notification::assertSentOnDemand(
        TeamInvitation::class,
        function (TeamInvitation $notification, array $channels, AnonymousNotifiable $notifiable) use ($email, &$token) {
            if ($notifiable->routes['mail'] !== $email) {
                return false;
            }

            $token = Str::afterLast($notification->acceptUrl, '/');

            return true;
        },
    );

    return $token;
}

test('an invitation is emailed and only its hash is stored', function () {
    $token = invite($this->business, 'budi@example.com');

    $invitation = Invitation::query()->sole();

    expect($invitation->email)->toBe('budi@example.com')
        ->and($invitation->tenant_id)->toBe($this->business->tenant->id)
        ->and($invitation->token_hash)->toBe(hash('sha256', $token))
        ->and($invitation->token_hash)->not->toBe($token)
        ->and($invitation->invited_by_user_id)->toBe($this->business->owner->id)
        ->and($invitation->expires_at->isFuture())->toBeTrue()
        ->and($invitation->toArray())->not->toHaveKey('token_hash');
});

test('an existing member or an already invited address cannot be invited again', function () {
    $member = $this->business->addMember('cashier');
    invite($this->business, 'budi@example.com');

    $payload = ['role_id' => $this->business->role('cashier')->id, 'all_branches' => true];

    ($this->asOwner)()->post(route('team.invitations.store'), ['email' => strtoupper($member->email), ...$payload])
        ->assertSessionHasErrors('email');
    ($this->asOwner)()->post(route('team.invitations.store'), ['email' => 'Budi@Example.com', ...$payload])
        ->assertSessionHasErrors('email');

    expect(Invitation::query()->count())->toBe(1);
});

test('the same address can be invited by two different businesses', function () {
    $other = createBusiness('Toko Sebelah');

    invite($this->business, 'budi@example.com');
    invite($other, 'budi@example.com');

    expect(Invitation::query()->count())->toBe(2);
});

test('the owner role can never be handed out', function () {
    ($this->asOwner)()
        ->post(route('team.invitations.store'), [
            'email' => 'budi@example.com',
            'role_id' => $this->business->role('owner')->id,
            'all_branches' => true,
        ])
        ->assertSessionHasErrors('role_id');
});

test('a role from another tenant cannot be used in an invitation', function () {
    $other = createBusiness('Toko Sebelah');

    ($this->asOwner)()
        ->post(route('team.invitations.store'), [
            'email' => 'budi@example.com',
            'role_id' => $other->role('cashier')->id,
            'all_branches' => true,
        ])
        ->assertNotFound();

    expect(Invitation::query()->count())->toBe(0);
});

test('a manager cannot invite someone into a stronger role or wider branch access', function () {
    $dago = $this->business->addBranch('Dago', 'DAGO');
    $buahBatu = $this->business->addBranch('Buah Batu', 'BB');
    $manager = $this->business->addMember('manager', branches: [$dago]);
    $asManager = actingInBusiness($manager, $this->business);

    $base = ['email' => 'budi@example.com', 'all_branches' => false, 'branch_ids' => [$dago->id]];

    $asManager->post(route('team.invitations.store'), [...$base, 'role_id' => $this->business->role('admin')->id])
        ->assertSessionHasErrors('role_id');

    $asManager->post(route('team.invitations.store'), [...$base, 'role_id' => $this->business->role('cashier')->id, 'all_branches' => true])
        ->assertSessionHasErrors('all_branches');

    $asManager->post(route('team.invitations.store'), [...$base, 'role_id' => $this->business->role('cashier')->id, 'branch_ids' => [$buahBatu->id]])
        ->assertSessionHasErrors('branch_ids');

    $asManager->post(route('team.invitations.store'), [...$base, 'role_id' => $this->business->role('cashier')->id])
        ->assertSessionHasNoErrors();

    expect(Invitation::query()->sole()->branch_ids)->toBe([$dago->id]);
});

test('a cashier cannot invite anyone', function () {
    $cashier = $this->business->addMember('cashier');

    actingInBusiness($cashier, $this->business)
        ->post(route('team.invitations.store'), [
            'email' => 'budi@example.com',
            'role_id' => $this->business->role('cashier')->id,
            'all_branches' => true,
        ])
        ->assertForbidden();
});

test('a guest opening an invitation is remembered for after login', function () {
    $token = invite($this->business, 'budi@example.com', 'manager');
    auth()->logout();

    $this->get(route('invitations.show', $token))
        ->assertOk()
        ->assertSessionHas('url.intended', route('invitations.show', $token))
        ->assertInertia(fn ($page) => $page
            ->component('team/invitation')
            ->where('invitation.status', 'pending')
            ->where('invitation.business', 'Kopi Senja')
            ->where('invitation.role', 'Manajer')
            ->where('invitation.email', 'budi@example.com')
            ->where('viewer', null));
});

test('an unknown token reveals nothing', function () {
    $this->get(route('invitations.show', 'not-a-real-token'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->where('invitation', null));
});

test('the invited user joins with the offered role and branches', function () {
    $dago = $this->business->addBranch('Dago', 'DAGO');
    $token = invite($this->business, 'budi@example.com', 'cashier', ['all_branches' => false, 'branch_ids' => [$dago->id]]);
    $budi = User::factory()->create(['email' => 'Budi@example.com']);

    $this->actingAs($budi)
        ->post(route('invitations.accept', $token))
        ->assertRedirect(route('dashboard'))
        ->assertSessionHas('current_tenant_id', $this->business->tenant->id);

    $membership = $this->business->membershipOf($budi);

    expect($membership->is_owner)->toBeFalse()
        ->and($membership->all_branches)->toBeFalse()
        ->and($membership->roles->pluck('slug')->all())->toBe(['cashier'])
        ->and($membership->branches->pluck('id')->all())->toBe([$dago->id])
        ->and(Invitation::query()->sole()->status())->toBe('accepted')
        ->and(Invitation::query()->sole()->accepted_by_user_id)->toBe($budi->id);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('tenancy.tenant.id', $this->business->tenant->id)
            ->where('tenancy.currentBranch.code', 'DAGO'));
});

test('an invitation only works for the address it was sent to', function () {
    $token = invite($this->business, 'budi@example.com');
    $mallory = User::factory()->create(['email' => 'mallory@example.com']);

    $this->actingAs($mallory)
        ->post(route('invitations.accept', $token))
        ->assertSessionHasErrors('invitation');

    expect(TenantUser::query()->where('user_id', $mallory->id)->exists())->toBeFalse()
        ->and(Invitation::query()->sole()->status())->toBe('pending');
});

test('an invitation cannot be accepted twice, after expiry, or after being revoked', function () {
    $budi = User::factory()->create(['email' => 'budi@example.com']);

    // Used once.
    $token = invite($this->business, 'budi@example.com');
    $this->actingAs($budi)->post(route('invitations.accept', $token))->assertRedirect(route('dashboard'));
    $this->actingAs($budi)->post(route('invitations.accept', $token))->assertSessionHasErrors('invitation');

    // Expired.
    $siti = User::factory()->create(['email' => 'siti@example.com']);
    $token = invite($this->business, 'siti@example.com');
    $this->travel(Invitation::VALID_FOR_DAYS + 1)->days();
    $this->actingAs($siti)->post(route('invitations.accept', $token))->assertSessionHasErrors('invitation');
    $this->travelBack();

    // Revoked.
    $joko = User::factory()->create(['email' => 'joko@example.com']);
    $token = invite($this->business, 'joko@example.com');
    $invitation = Invitation::query()->where('email', 'joko@example.com')->sole();
    ($this->asOwner)()->delete(route('team.invitations.destroy', $invitation))->assertRedirect(route('team.index'));
    $this->actingAs($joko)->post(route('invitations.accept', $token))->assertSessionHasErrors('invitation');

    expect(TenantUser::query()->whereIn('user_id', [$siti->id, $joko->id])->count())->toBe(0);
});

test('an unverified user cannot accept an invitation', function () {
    $token = invite($this->business, 'budi@example.com');
    $budi = User::factory()->unverified()->create(['email' => 'budi@example.com']);

    $this->actingAs($budi)
        ->post(route('invitations.accept', $token))
        ->assertRedirect(route('verification.notice'));

    expect(TenantUser::query()->where('user_id', $budi->id)->exists())->toBeFalse();
});

test('an expired invitation can be replaced by a new one', function () {
    invite($this->business, 'budi@example.com');
    $this->travel(Invitation::VALID_FOR_DAYS + 1)->days();

    invite($this->business, 'budi@example.com');

    expect(Invitation::query()->count())->toBe(2)
        ->and(Invitation::query()->open()->count())->toBe(1);
});

test('a role with a pending invitation cannot be deleted', function () {
    $role = $this->business->addRole('Sementara', ['branch.view']);

    ($this->asOwner)()->post(route('team.invitations.store'), [
        'email' => 'budi@example.com', 'role_id' => $role->id, 'all_branches' => true,
    ])->assertSessionHasNoErrors();

    ($this->asOwner)()->delete(route('roles.destroy', $role))->assertSessionHasErrors('role');

    expect($role->fresh())->not->toBeNull();
});
