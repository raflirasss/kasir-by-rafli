<?php

use App\Modules\Sales\Support\LineTotals;

test('no tax', function () {
    $line = LineTotals::compute(22_000, 3);

    expect([$line->subtotal, $line->tax, $line->total])->toBe([66_000, 0, 66_000]);
});

test('exclusive tax is added on top and rounded half up', function (int $price, int $qty, int $rate, int $tax) {
    $line = LineTotals::compute($price, $qty, $rate);

    expect($line->tax)->toBe($tax)
        ->and($line->total)->toBe($price * $qty + $tax);
})->with([
    'PB1 10% on 22.000' => [22_000, 1, 1000, 2_200],
    'PPN 11% on 15.500 rounds 1.705 exactly' => [15_500, 1, 1100, 1_705],
    '11% on 5 rounds 0.55 up to 1' => [5, 1, 1100, 1],
    '11% on 4 rounds 0.44 down to 0' => [4, 1, 1100, 0],
    'quantity applies before tax' => [3_333, 3, 1000, 1_000],
]);

test('inclusive tax is extracted from the price', function (int $price, int $rate, int $tax) {
    $line = LineTotals::compute($price, 1, $rate, inclusive: true);

    expect($line->tax)->toBe($tax)
        ->and($line->total)->toBe($price)
        ->and($line->subtotal)->toBe($price);
})->with([
    '111.000 incl. 11% holds 11.000' => [111_000, 1100, 11_000],
    '25.000 incl. 11% holds 2.477' => [25_000, 1100, 2_477],
    '10.000 incl. 10% holds 909' => [10_000, 1000, 909],
]);

test('out of range values are rejected', function (int $price, int $qty, int $rate) {
    LineTotals::compute($price, $qty, $rate);
})->with([
    'negative price' => [-1, 1, 0],
    'zero quantity' => [1, 0, 0],
    'huge quantity' => [1, LineTotals::MAX_QUANTITY + 1, 0],
    'rate over 100%' => [1, 1, 10_001],
])->throws(InvalidArgumentException::class);
