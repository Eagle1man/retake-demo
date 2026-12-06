param(
    [Parameter(Mandatory = $true)]
    [string]$ProjectPath
)

$ErrorActionPreference = 'Stop'

$source = Join-Path $PSScriptRoot 'resources\views\pages\retake-demo.blade.php'
$targetDir = Join-Path $ProjectPath 'resources\views\pages'
$target = Join-Path $targetDir 'retake-demo.blade.php'

if (-not (Test-Path $ProjectPath)) {
    Write-Error ('Проект не найден: ' + $ProjectPath)
}
if (-not (Test-Path $source)) {
    Write-Error ('Не найден исходный файл: ' + $source)
}
if (-not (Test-Path $targetDir)) {
    Write-Error ('Не найден каталог views/pages: ' + $targetDir)
}

Copy-Item -Path $source -Destination $target -Force
Write-Host ('OK: скопировано в ' + $target) -ForegroundColor Green

$artisan = Join-Path $ProjectPath 'artisan'
if (Test-Path $artisan) {
    Write-Host 'Очистка кеша представлений...' -ForegroundColor Cyan
    Push-Location $ProjectPath
    try {
        php artisan view:clear
    }
    finally {
        Pop-Location
    }
}

Write-Host ''
Write-Host 'Дальше вручную:' -ForegroundColor Yellow
Write-Host '1) Добавить маршрут в routes/web.php (см. routes-snippet.php).'
Write-Host '2) Добавить пункт меню (см. menu-snippet.md).'
Write-Host '3) Открыть /retake-demo под авторизованным пользователем.'
Write-Host ''
Write-Host 'Откат: удалить файл, маршрут и пункт меню.' -ForegroundColor DarkGray
