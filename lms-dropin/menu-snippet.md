# Пункт меню

Файл меню в LMS: `resources/views/layouts/menu/nav-menu.blade.php` (или аналогичный, где перечислены пункты с иконками).

Пример пункта в том же стиле, что и остальные (`aside-desktop`):

```blade
<a href="{{ route('retake.demo') }}">
    <div class="h-8 flex items-center hover:bg-blue-500 hover:text-white rounded justify-center"
         data-tippy-content="Пересдачи" data-tippy-placement="right">
        <div class="w-8 h-8 flex items-center justify-center">
            <i class="fa-solid fa-repeat fa-lg"></i>
        </div>
        <span class="hidden md:hidden text-sm whitespace-nowrap">Пересдачи</span>
    </div>
</a>
```

Если меню строится массивом, добавьте элемент:

```php
['title' => 'Пересдачи', 'route' => 'retake.demo', 'icon' => 'fa-solid fa-repeat'],
```

Иконки Font Awesome в LMS уже подключены. Если иконка не нужна — уберите блок `<i>`.

Проверьте, что пункт виден нужной роли (оберните `@role('Manager') ... @endrole` или `@can('access-to-retake-management')`).
