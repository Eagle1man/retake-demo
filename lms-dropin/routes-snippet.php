<?php

// Пример маршрута для routes/web.php.
// Скопируйте блок в существующую группу с middleware auth.

use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::get('/retake-demo', fn () => view('pages.retake-demo'))
        ->name('retake.demo');
});

// Вариант с ограничением по роли (spatie/laravel-permission):
//
// Route::middleware(['auth', 'role:Manager|Admin'])->group(function () {
//     Route::get('/retake-demo', fn () => view('pages.retake-demo'))
//         ->name('retake.demo');
// });
//
// Вариант с отдельным правом:
//
// Route::middleware(['auth', 'permission:access-to-retake-management'])->group(function () {
//     Route::get('/retake-demo', fn () => view('pages.retake-demo'))
//         ->name('retake.demo');
// });
