<?php

namespace App\Modules\Reports\Support;

use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * CSV downloads that open cleanly in Excel and Google Sheets: UTF-8 with a
 * byte order mark, comma separated, money as whole rupiah.
 *
 * Text that a spreadsheet would run as a formula (starting with = + - @ or
 * a tab/carriage return) is prefixed with an apostrophe, so a product named
 * "=HYPERLINK(...)" stays text (CSV injection).
 */
final class CsvExport
{
    /**
     * @param  list<string>  $header
     * @param  iterable<array<int, string|int|float|bool|null>>  $rows
     */
    public static function download(string $filename, array $header, iterable $rows): StreamedResponse
    {
        return response()->streamDownload(function () use ($header, $rows): void {
            $out = fopen('php://output', 'wb');

            if ($out === false) {
                return;
            }

            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, array_map(self::cell(...), $header), ',', '"', '');

            foreach ($rows as $row) {
                fputcsv($out, array_map(self::cell(...), array_values($row)), ',', '"', '');
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public static function cell(string|int|float|bool|null $value): string|int|float
    {
        if ($value === null) {
            return '';
        }

        if (is_bool($value)) {
            return $value ? 'ya' : 'tidak';
        }

        if (is_string($value) && $value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'".$value;
        }

        return $value;
    }
}
