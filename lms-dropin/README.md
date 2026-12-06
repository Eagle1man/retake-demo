# Раздел «Пересдачи» для LMS (drop-in)

Готовая Blade-страница в стиле Личного кабинета ИУБиП. Админ добавляет её в Laravel-проект за несколько минут.
Работает на **вымышленных mock-данных**, без БД и без Livewire-компонентов.

## Состав

```
lms-dropin/
  resources/views/pages/retake-demo.blade.php   # сама страница
  routes-snippet.php                            # пример маршрута
  menu-snippet.md                               # пример пункта меню
  install.ps1                                   # копирование файла в проект
  README.md
```

## Требования

- Laravel 10 + Livewire 3 (Alpine.js уже включён Livewire).
- Компоненты layout: `<x-app-layout>`, `<x-breadcrumbs>` — как в остальных страницах LMS.
- Tailwind CSS 3 и стили `.form-select`, `.form-input`, `aside-desktop` из `resources/css/app.css`.

## Установка

Вариант A — скрипт (Windows):

```powershell
cd D:\itотдел\retake-demo\lms-dropin
.\install.ps1 -ProjectPath C:\path\to\lms
```

Вариант B — вручную:

1. Скопировать `resources/views/pages/retake-demo.blade.php` в `resources/views/pages/` проекта.
2. Добавить маршрут в `routes/web.php` (см. `routes-snippet.php`):

   ```php
   Route::middleware(['auth'])->get('/retake-demo', fn () => view('pages.retake-demo'))->name('retake.demo');
   ```

3. Добавить пункт меню (см. `menu-snippet.md`).
4. Очистить кеш: `php artisan view:clear`.
5. Открыть `/retake-demo` под авторизованным пользователем.

## Что внутри страницы

- `<x-app-layout>` + слоты `header` и `breadcrumbs` — как в реальных разделах LMS.
- Переключатель ролей на Alpine: **Студент / Преподаватель / Менеджер**.
- Студент: долги, слоты, оплата 500 ₽ с `booking=RT-...`, ссылка Альфа-Банка, QR-заглушка.
- Преподаватель: слоты, подтверждённые студенты, оценки 5/4/3/2 и 1/0.
- Менеджер: расписание, записи/оплаты, импорт выгрузки (matched/not_paid/amount_mismatch/not_found/duplicate), утверждение результатов.
- Стиль LMS: `bg-white border rounded border-slate-400/20`, primary `bg-blue-500 hover:bg-blue-600`, таблицы `w-full text-xs lg:text-sm`, бейджи статусов.

## Замена mock-данных на реальные

В начале файла есть блок `@php ... @endphp` с массивами `$debts`, `$schedules`, `$records`, `$importRows`, `$results`.
Их можно заменить на данные из контроллера/Livewire. Полноценный сервис (БД, права, импорт `Orders.xlsx`, команды) уже реализован отдельным PR в репозитории LMS — этот файл нужен как быстрый визуальный раздел.

## Безопасность

- Не открывайте маршрут без `auth` (и желательно `role`/`permission`).
- Данные в демо вымышленные, секретов нет.
- Ссылка Альфа-Банка — публичная платёжная ссылка на 500 ₽; ключи и логины банка в файле не хранятся.

## Откат

Удалить `resources/views/pages/retake-demo.blade.php`, маршрут и пункт меню; выполнить `php artisan view:clear`.

## Быстрый визуальный предпросмотр

Статическая демо-версия: https://eagle1man.github.io/retake-demo/ (репозиторий https://github.com/Eagle1man/retake-demo).
