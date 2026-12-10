<?php

namespace App\Modules\Tenancy\Enums;

enum BusinessType: string
{
    case CoffeeShop = 'coffee_shop';
    case Restaurant = 'restaurant';
    case Cafe = 'cafe';
    case Bakery = 'bakery';
    case Retail = 'retail';
    case Minimarket = 'minimarket';
    case Grocery = 'grocery';
    case Fashion = 'fashion';
    case Beauty = 'beauty';
    case FoodStall = 'food_stall';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::CoffeeShop => 'Kedai Kopi',
            self::Restaurant => 'Restoran',
            self::Cafe => 'Kafe',
            self::Bakery => 'Toko Roti',
            self::Retail => 'Toko Retail',
            self::Minimarket => 'Minimarket',
            self::Grocery => 'Toko Kelontong',
            self::Fashion => 'Toko Fashion',
            self::Beauty => 'Salon & Kecantikan',
            self::FoodStall => 'Warung Makan',
            self::Other => 'Lainnya',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $type): array => ['value' => $type->value, 'label' => $type->label()],
            self::cases(),
        );
    }
}
