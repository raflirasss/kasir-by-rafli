<?php

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Team\Models\Invitation;
use App\Modules\Tenancy\Enums\MembershipStatus;
use App\Modules\Tenancy\Enums\TenantStatus;

beforeEach(function () {
    $this->ours = createBusiness('Kopi Senja');
    $this->theirs = createBusiness('Toko Sebelah');
    $this->theirs->addBranch('Cabang Rahasia', 'RHS');
});

test('a branch list only contains branches of the current tenant', function () {
    actingInBusiness($this->ours->owner, $this->ours)
        ->get(route('branches.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('branches', 1)
            ->where('branches.0.code', 'PUSAT'));
});

test('another tenant\'s branch cannot be updated or archived', function () {
    $foreign = $this->theirs->addBranch('Cabang Lain', 'LAIN');

    $asUs = actingInBusiness($this->ours->owner, $this->ours);

    $asUs->patch(route('branches.update', $foreign), ['name' => 'Diambil alih', 'code' => 'LAIN'])->assertNotFound();
    $asUs->delete(route('branches.destroy', $foreign))->assertNotFound();

    expect($foreign->fresh()->name)->toBe('Cabang Lain')
        ->and($foreign->fresh()->trashed())->toBeFalse();
});

test('another tenant\'s role, member and invitation are not reachable', function () {
    $foreignRole = $this->theirs->role('manager');
    $foreignMember = $this->theirs->membershipOf($this->theirs->addMember('cashier'));

    $foreignInvitation = tenancy()->runAs($this->theirs->tenant, function () use ($foreignRole) {
        $invitation = new Invitation([
            'email' => 'tamu@example.com',
            'role_id' => $foreignRole->id,
            'all_branches' => true,
            'branch_ids' => [],
            'expires_at' => now()->addDay(),
        ]);
        $invitation->token_hash = Invitation::hashToken('secret');
        $invitation->save();

        return $invitation;
    });

    $asUs = actingInBusiness($this->ours->owner, $this->ours);

    $asUs->patch(route('roles.update', $foreignRole), ['name' => 'Diretas', 'permissions' => []])->assertNotFound();
    $asUs->delete(route('roles.destroy', $foreignRole))->assertNotFound();
    $asUs->patch(route('team.members.update', $foreignMember), [
        'role_ids' => [$this->ours->role('admin')->id], 'all_branches' => true, 'status' => 'active',
    ])->assertNotFound();
    $asUs->delete(route('team.members.destroy', $foreignMember))->assertNotFound();
    $asUs->delete(route('team.invitations.destroy', $foreignInvitation))->assertNotFound();

    expect($foreignRole->fresh()->name)->toBe('Manajer');
});

test('a tenant id sent by the client is ignored', function () {
    actingInBusiness($this->ours->owner, $this->ours)
        ->post(route('branches.store'), [
            'tenant_id' => $this->theirs->tenant->id,
            'name' => 'Cabang Baru',
            'code' => 'BARU',
        ])
        ->assertRedirect(route('branches.index'));

    $branch = Branch::query()->where('code', 'BARU')->sole();

    expect($branch->tenant_id)->toBe($this->ours->tenant->id);
});

test('a forged session tenant falls back to a tenant the user belongs to', function () {
    $this->actingAs($this->ours->owner)
        ->withSession(['current_tenant_id' => $this->theirs->tenant->id])
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->where('tenancy.tenant.id', $this->ours->tenant->id));
});

test('switching to a tenant without a membership is refused', function () {
    actingInBusiness($this->ours->owner, $this->ours)
        ->post(route('tenants.select'), ['tenant_id' => $this->theirs->tenant->id])
        ->assertForbidden();
});

test('a user with two businesses can switch between them', function () {
    $second = createBusiness('Roti Pagi', $this->ours->owner);

    actingInBusiness($this->ours->owner, $this->ours)
        ->post(route('tenants.select'), ['tenant_id' => $second->tenant->id])
        ->assertRedirect(route('dashboard'));

    $this->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('tenancy.tenant.id', $second->tenant->id)
            ->has('tenancy.tenants', 2));
});

test('a suspended member loses access to the business', function () {
    $cashier = $this->ours->addMember('cashier');
    $membership = $this->ours->membershipOf($cashier);
    $membership->status = MembershipStatus::Suspended;
    $membership->save();

    actingInBusiness($cashier, $this->ours)
        ->get(route('dashboard'))
        ->assertRedirect(route('onboarding.create'));
});

test('a suspended tenant cannot be entered', function () {
    $this->ours->tenant->status = TenantStatus::Suspended;
    $this->ours->tenant->save();

    actingInBusiness($this->ours->owner, $this->ours)
        ->get(route('dashboard'))
        ->assertRedirect(route('onboarding.create'));
});

test('a user who is not a member cannot enter by guessing the session key', function () {
    $outsider = User::factory()->create();

    $this->actingAs($outsider)
        ->withSession(['current_tenant_id' => $this->ours->tenant->id])
        ->get(route('branches.index'))
        ->assertRedirect(route('onboarding.create'));
});
