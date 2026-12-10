<?php

namespace App\Concerns;

/**
 * Typed accessors for form-request input. Call them only for keys covered by
 * the request's rules, after validation has passed, so that actions receive a
 * precise payload shape instead of array<string, mixed>.
 */
trait ReadsTypedInput
{
    protected function nullableString(string $key): ?string
    {
        return $this->filled($key) ? $this->string($key)->toString() : null;
    }

    /**
     * @return list<string>
     */
    protected function stringList(string $key): array
    {
        return array_values(array_filter(
            $this->array($key),
            fn (mixed $value): bool => is_string($value),
        ));
    }
}
