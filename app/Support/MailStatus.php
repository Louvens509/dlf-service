<?php

namespace App\Support;

use Illuminate\Support\Str;
use Throwable;

/**
 * Dit si les e-mails de l'application partent vraiment (Gmail…) ou s'ils
 * sont seulement écrits dans le journal, et explique une erreur d'envoi
 * en français simple.
 */
class MailStatus
{
    /**
     * Le mailer qui tente réellement l'envoi : pour "failover", c'est le premier
     * de la liste (smtp), le journal ne servant que de secours.
     */
    public static function sendingMailer(): string
    {
        $default = (string) config('mail.default');

        if (config("mail.mailers.{$default}.transport") === 'failover') {
            $mailers = config("mail.mailers.{$default}.mailers");

            if (is_array($mailers) && isset($mailers[0]) && is_string($mailers[0])) {
                return $mailers[0];
            }
        }

        return $default;
    }

    /**
     * @return array{mode: 'log'|'smtp'|'other', ready: bool, host: string|null, username: string|null, from: string, missing: list<string>, fallbackToLog: bool}
     */
    public static function describe(): array
    {
        $mailer = self::sendingMailer();
        $transport = (string) config("mail.mailers.{$mailer}.transport");
        $default = (string) config('mail.default');
        $fallback = config("mail.mailers.{$default}.mailers");

        $status = [
            'mode' => 'other',
            'ready' => true,
            'host' => null,
            'username' => null,
            'from' => (string) config('mail.from.address'),
            'missing' => [],
            'fallbackToLog' => is_array($fallback) && in_array('log', $fallback, true),
        ];

        if (in_array($transport, ['log', 'array'], true)) {
            return [...$status, 'mode' => 'log', 'ready' => false];
        }

        if ($transport !== 'smtp') {
            return $status;
        }

        $host = self::filled(config("mail.mailers.{$mailer}.host"));
        $username = self::filled(config("mail.mailers.{$mailer}.username"));
        $password = self::filled(config("mail.mailers.{$mailer}.password"));

        $missing = array_keys(array_filter([
            'MAIL_HOST' => $host === null,
            'MAIL_USERNAME' => $username === null,
            'MAIL_PASSWORD' => $password === null,
        ]));

        return [
            ...$status,
            'mode' => 'smtp',
            'ready' => $missing === [],
            'host' => $host,
            'username' => $username,
            'missing' => $missing,
        ];
    }

    /**
     * Une erreur SMTP traduite en une phrase utile.
     */
    public static function explain(Throwable $error): string
    {
        $message = $error->getMessage();

        return match (true) {
            Str::contains($message, ['535', 'Username and Password not accepted', 'BadCredentials']) => "Gmail a refusé la connexion : vérifie MAIL_USERNAME (ton adresse Gmail) et MAIL_PASSWORD (le mot de passe d'application de 16 lettres, sans espaces).",
            Str::contains($message, ['530', 'Authentication Required', 'authenticate']) => "Gmail demande un mot de passe : colle ton mot de passe d'application Google à la ligne MAIL_PASSWORD du fichier .env.",
            Str::contains($message, ['Connection could not be established', 'timed out', 'getaddrinfo', 'Connection refused', 'Network is unreachable']) => 'Impossible de joindre le serveur d’e-mails : vérifie la connexion Internet (un pare-feu bloque peut-être le port 587).',
            default => 'L’envoi a échoué : '.Str::limit($message, 180),
        };
    }

    private static function filled(mixed $value): ?string
    {
        return is_string($value) && trim($value) !== '' && $value !== 'null' ? trim($value) : null;
    }
}
