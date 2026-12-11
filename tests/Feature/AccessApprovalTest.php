<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\AccessGranted;
use App\Notifications\NewUserAwaitingApproval;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

/**
 * Chaque inscription attend l'accord de l'administrateur.
 */
class AccessApprovalTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->skipUnlessFortifyHas(Features::registration());

        config(['access.admin_email' => 'patron@example.com']);
    }

    /**
     * @return TestResponse<Response>
     */
    private function register(string $email = 'vendeur@example.com'): TestResponse
    {
        return $this->post(route('register.store'), [
            'name' => 'Jean Vendeur',
            'email' => $email,
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);
    }

    private function signed(string $route, User $user): string
    {
        return URL::temporarySignedRoute($route, now()->addDay(), ['user' => $user->id]);
    }

    public function test_the_first_account_is_admin_and_approved(): void
    {
        $this->register('premier@example.com');

        $user = User::query()->sole();
        $this->assertTrue($user->is_admin);
        $this->assertTrue($user->isApproved());
    }

    public function test_the_account_created_with_the_admin_email_is_admin(): void
    {
        User::factory()->create();

        $this->register('patron@example.com');

        $admin = User::query()->where('email', 'patron@example.com')->sole();
        $this->assertTrue($admin->is_admin);
        $this->assertTrue($admin->isApproved());
    }

    public function test_a_new_account_waits_and_the_admin_receives_an_email(): void
    {
        Notification::fake();
        User::factory()->admin()->create();

        $this->register()->assertRedirect(route('dashboard', absolute: false));

        $user = User::query()->where('email', 'vendeur@example.com')->sole();
        $this->assertFalse($user->isApproved());
        $this->assertFalse($user->is_admin);

        Notification::assertSentOnDemand(
            NewUserAwaitingApproval::class,
            fn (NewUserAwaitingApproval $notification, array $channels, AnonymousNotifiable $notifiable) => $notifiable->routes['mail'] === 'patron@example.com'
                && $notification->applicant->is($user),
        );

        // L'application lui reste fermée : il voit la page d'attente.
        $this->get(route('dashboard'))->assertRedirect(route('access.pending'));
        $this->get(route('access.pending'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/pending-approval')
                ->where('email', 'vendeur@example.com'));
    }

    public function test_the_email_link_shows_the_request(): void
    {
        $user = User::factory()->pending()->create();

        $this->get($this->signed('access.review', $user))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/access-review')
                ->where('applicant.email', $user->email)
                ->where('applicant.approved_at', null));
    }

    public function test_pending_accounts_cannot_use_the_app(): void
    {
        $user = User::factory()->pending()->create();

        $this->actingAs($user)->get(route('sales.index'))->assertRedirect(route('access.pending'));
        $this->actingAs($user)->getJson(route('sales.index'))->assertForbidden();
    }

    public function test_the_admin_grants_access_from_the_email(): void
    {
        Notification::fake();
        $user = User::factory()->pending()->unverified()->create();

        $this->post($this->signed('access.approve', $user))
            ->assertRedirect(route('access.done', ['statut' => 'accorde']));

        $user->refresh();
        $this->assertTrue($user->isApproved());
        $this->assertTrue($user->hasVerifiedEmail());
        Notification::assertSentTo($user, AccessGranted::class);

        // Sans choix de l'administrateur, la personne est un client : elle va dans son espace.
        $this->actingAs($user)->get(route('dashboard'))->assertRedirect(route('client.home'));
        $this->get(route('client.home'))->assertOk();
    }

    public function test_the_admin_declines_from_the_email(): void
    {
        $user = User::factory()->pending()->create();

        $this->post($this->signed('access.decline', $user))
            ->assertRedirect(route('access.done', ['statut' => 'refuse']));

        $this->assertModelMissing($user);
    }

    public function test_the_decline_link_never_deletes_an_active_account(): void
    {
        $user = User::factory()->create();

        $this->post($this->signed('access.decline', $user));

        $this->assertModelExists($user);
    }

    public function test_links_without_a_valid_signature_are_refused(): void
    {
        $user = User::factory()->pending()->create();

        $this->get(route('access.review', $user))->assertForbidden();
        $this->post(route('access.approve', $user))->assertForbidden();
        $this->post(route('access.decline', $user))->assertForbidden();

        $this->assertFalse($user->fresh()?->isApproved());
    }

    public function test_only_the_admin_sees_the_users_page(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('users.index'))
            ->assertForbidden();

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('users.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('users/index')
                ->has('users', 2)
                ->where('adminEmailConfigured', true));
    }

    public function test_the_admin_manages_the_accounts(): void
    {
        Notification::fake();
        $admin = User::factory()->admin()->create();
        $user = User::factory()->pending()->create();
        $this->actingAs($admin);

        $this->post(route('users.approve', $user))->assertRedirect();
        $this->assertTrue($user->fresh()?->isApproved());
        Notification::assertSentTo($user, AccessGranted::class);

        $this->patch(route('users.admin', $user));
        $this->assertTrue($user->fresh()?->is_admin);

        $this->delete(route('users.revoke', $user));
        $user->refresh();
        $this->assertFalse($user->isApproved());
        $this->assertFalse($user->is_admin);

        $this->delete(route('users.destroy', $user))->assertRedirect();
        $this->assertModelMissing($user);
    }

    public function test_an_active_account_is_never_deleted_and_the_admin_cannot_lock_themself_out(): void
    {
        $admin = User::factory()->admin()->create();
        $active = User::factory()->create();
        $this->actingAs($admin);

        $this->delete(route('users.destroy', $active))->assertStatus(422);
        $this->delete(route('users.revoke', $admin))->assertForbidden();
        $this->patch(route('users.admin', $admin))->assertForbidden();

        $this->assertModelExists($active);
        $this->assertTrue($admin->fresh()?->is_admin);
    }
}
