<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\MailSetupTest;
use App\Support\MailStatus;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\TestCase;

/**
 * L'envoi réel des e-mails de validation (Gmail) et le bouton « e-mail de test ».
 */
class MailDeliveryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['access.admin_email' => 'patron@example.com']);
    }

    private function useGmail(?string $password): void
    {
        config([
            'mail.default' => 'failover',
            'mail.mailers.smtp.host' => 'smtp.gmail.com',
            'mail.mailers.smtp.port' => 587,
            'mail.mailers.smtp.username' => 'patron@example.com',
            'mail.mailers.smtp.password' => $password,
        ]);
    }

    public function test_the_log_mode_is_reported_as_not_sending(): void
    {
        config(['mail.default' => 'log']);

        $status = MailStatus::describe();

        $this->assertSame('log', $status['mode']);
        $this->assertFalse($status['ready']);
    }

    public function test_gmail_without_its_app_password_is_not_ready(): void
    {
        $this->useGmail(null);

        $status = MailStatus::describe();

        $this->assertSame('smtp', MailStatus::sendingMailer());
        $this->assertSame('smtp', $status['mode']);
        $this->assertFalse($status['ready']);
        $this->assertSame(['MAIL_PASSWORD'], $status['missing']);
        $this->assertTrue($status['fallbackToLog']);
    }

    public function test_gmail_with_its_app_password_is_ready(): void
    {
        $this->useGmail('abcdabcdabcdabcd');

        $status = MailStatus::describe();

        $this->assertTrue($status['ready']);
        $this->assertSame('smtp.gmail.com', $status['host']);
    }

    public function test_smtp_errors_are_explained_in_french(): void
    {
        $this->assertStringContainsString(
            "mot de passe d'application",
            MailStatus::explain(new RuntimeException('Expected response code "235" but got code "535", with message "535-5.7.8 Username and Password not accepted."')),
        );
        $this->assertStringContainsString(
            'Impossible de joindre',
            MailStatus::explain(new RuntimeException('Connection could not be established with host "smtp.gmail.com:587"')),
        );
    }

    public function test_the_users_page_shows_the_mail_status(): void
    {
        $this->useGmail(null);

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('users.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('mail.mode', 'smtp')
                ->where('mail.ready', false)
                ->where('mail.recipient', 'patron@example.com'));
    }

    public function test_the_admin_sends_a_test_email_to_the_admin_address(): void
    {
        Notification::fake();
        $this->useGmail('abcdabcdabcdabcd');

        $this->actingAs(User::factory()->admin()->create())
            ->from(route('users.index'))
            ->post(route('users.test-mail'))
            ->assertRedirect(route('users.index'))
            ->assertInertiaFlash('toast.type', 'success');

        Notification::assertSentOnDemand(
            MailSetupTest::class,
            fn (MailSetupTest $notification, array $channels, AnonymousNotifiable $notifiable) => $notifiable->routes['mail'] === 'patron@example.com'
                && $notification->mailer === 'smtp',
        );
    }

    public function test_a_failed_test_email_is_reported(): void
    {
        // Un serveur qui n'existe pas : l'envoi échoue tout de suite.
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 1,
            'mail.mailers.smtp.timeout' => 2,
        ]);

        $this->actingAs(User::factory()->admin()->create())
            ->from(route('users.index'))
            ->post(route('users.test-mail'))
            ->assertRedirect(route('users.index'))
            ->assertInertiaFlash('toast.type', 'error');
    }

    public function test_only_the_admin_can_send_a_test_email(): void
    {
        Notification::fake();

        $this->actingAs(User::factory()->create())
            ->post(route('users.test-mail'))
            ->assertForbidden();

        Notification::assertNothingSent();
    }
}
