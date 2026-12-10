<?php

namespace App\Modules\Team\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class TeamInvitation extends Notification
{
    public function __construct(
        public readonly string $businessName,
        public readonly string $roleName,
        public readonly string $inviterName,
        public readonly string $acceptUrl,
        public readonly int $validForDays,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("Undangan bergabung ke {$this->businessName}")
            ->greeting('Halo!')
            ->line("{$this->inviterName} mengundang Anda bergabung ke {$this->businessName} di Kasir by Rafli sebagai {$this->roleName}.")
            ->action('Terima undangan', $this->acceptUrl)
            ->line("Tautan ini berlaku {$this->validForDays} hari dan hanya untuk alamat email ini.")
            ->line('Jika Anda tidak mengenal pengirimnya, abaikan email ini.');
    }
}
