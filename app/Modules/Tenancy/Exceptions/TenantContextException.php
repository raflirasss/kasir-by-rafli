<?php

namespace App\Modules\Tenancy\Exceptions;

use LogicException;

final class TenantContextException extends LogicException
{
    public static function missing(): self
    {
        return new self('No tenant is set in the current context.');
    }

    public static function mismatch(): self
    {
        return new self('The record belongs to a different tenant than the current context.');
    }

    public static function immutable(): self
    {
        return new self('A record cannot be moved to another tenant.');
    }
}
