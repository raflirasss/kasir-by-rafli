<#
.SYNOPSIS
    Start, stop or check the local development PostgreSQL server.

.DESCRIPTION
    Local development uses a portable PostgreSQL 17 (no Windows service), so it
    has to be started after each reboot. Paths can be overridden with the
    KASIR_PG_BIN and KASIR_PG_DATA environment variables.

.EXAMPLE
    ./scripts/dev-db.ps1 start
    ./scripts/dev-db.ps1 status
    ./scripts/dev-db.ps1 stop
#>
param(
    [Parameter(Position = 0)]
    [ValidateSet('start', 'stop', 'status')]
    [string]$Action = 'status'
)

$ErrorActionPreference = 'Stop'

$bin = if ($env:KASIR_PG_BIN) { $env:KASIR_PG_BIN } else { Join-Path $env:USERPROFILE 'tools\pgsql17\pgsql\bin' }
$data = if ($env:KASIR_PG_DATA) { $env:KASIR_PG_DATA } else { Join-Path $env:USERPROFILE 'tools\pgsql17\data' }
$port = if ($env:KASIR_PG_PORT) { $env:KASIR_PG_PORT } else { '5433' }
$log = Join-Path (Split-Path $data -Parent) 'server.log'

if (-not (Test-Path (Join-Path $bin 'pg_ctl.exe'))) {
    throw "pg_ctl.exe not found in $bin. Set KASIR_PG_BIN to your PostgreSQL bin folder."
}

switch ($Action) {
    'start' {
        & (Join-Path $bin 'pg_isready.exe') -p $port | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Output "PostgreSQL is already running on port $port."
            break
        }
        # Start-Process detaches the server so it outlives this shell. No -Wait:
        # that would wait for the whole process tree, i.e. for the server itself.
        Start-Process -FilePath (Join-Path $bin 'pg_ctl.exe') `
            -ArgumentList @('start', '-D', "`"$data`"", '-l', "`"$log`"", '-o', "`"-p $port`"") `
            -WindowStyle Hidden

        foreach ($attempt in 1..30) {
            & (Join-Path $bin 'pg_isready.exe') -p $port | Out-Null
            if ($LASTEXITCODE -eq 0) { break }
            Start-Sleep -Milliseconds 500
        }

        & (Join-Path $bin 'pg_isready.exe') -p $port
        if ($LASTEXITCODE -ne 0) {
            throw "PostgreSQL did not come up on port $port. See $log."
        }
    }
    'stop' {
        & (Join-Path $bin 'pg_ctl.exe') stop -D $data -m fast
    }
    'status' {
        & (Join-Path $bin 'pg_isready.exe') -p $port
    }
}
