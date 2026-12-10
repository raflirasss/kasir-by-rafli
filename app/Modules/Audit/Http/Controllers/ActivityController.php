<?php

namespace App\Modules\Audit\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Models\AuditLog;
use App\Modules\Audit\Support\AuditLogger;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ActivityController extends Controller
{
    public function __invoke(): Response
    {
        Gate::authorize('audit.view');

        $logs = AuditLog::query()
            ->with('user:id,name')
            ->latest('created_at')
            ->latest('id')
            ->simplePaginate(25)
            ->through(fn (AuditLog $log): array => self::present($log));

        return Inertia::render('activity/index', [
            'logs' => $logs,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public static function present(AuditLog $log): array
    {
        return [
            'id' => $log->id,
            'event' => $log->event,
            'label' => AuditLogger::label($log->event),
            'actor' => $log->user?->name,
            'detail' => $log->properties['name'] ?? $log->properties['email'] ?? null,
            'created_at' => $log->created_at->toIso8601String(),
        ];
    }
}
