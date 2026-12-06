# Дизайн-спецификация: демо «один в один как LMS»

Цель: внешне неотличимо от https://lms.iubip.ru (Личный кабинет ИУБиП).
Референс: скриншоты в C:\Users\diorl\AppData\Local\Temp\opencode\lms-shots\ (01-dashboard.png, 02-dashboard-mobile.png, 03-schedule.png).

## Токены (взяты из живого LMS)

- Шрифт: `Figtree` (Google Fonts), fallback `ui-sans-serif, system-ui, "Segoe UI", Roboto, Arial, sans-serif`.
  - body: 16px, weight 300–400, цвет `#4B5563` (gray-600).
  - Заголовки/имя: weight 600, цвет `#374151`/`#111827`.
- Primary: `#2563EB` (blue-600), hover `#1D4ED8`. Кнопка: 14px, weight 500, padding 8px 14px, radius 6px.
- Карточки-акценты: blue `#3B82F6`, sky `#0EA5E9`, violet `#8B5CF6`, текст белый, radius 8px.
- Баннер-подсказка: фон `#EFF6FF`, граница `#BFDBFE`, текст `#1E3A8A`, radius 8px.
- Фон страницы: `#FFFFFF`; панели/таблицы: границы `#E5E7EB`, заголовок таблицы `#F3F4F6`, текст `#4B5563`.
- Radius: 8px карточки, 6px кнопки/инпуты, 999px только для круглых бейджей/аватара.
- Тени: почти нет (`0 1px 2px rgba(0,0,0,.04)`), LMS плоский.

## Каркас (как в LMS)

Desktop (>= 992px):
- Слева узкая иконочная панель шириной 64px, белая, граница справа `rgba(148,163,184,.2)`, sticky.
  - Сверху круглый логотип (assets/lms-logo.png, 48px).
  - Ниже вертикально иконки (SVG, 24px, цвет `#4B5563`), активная — синяя `#2563EB` + светлый фон `#EFF6FF`, radius 8px.
- Справа — контент: верхняя строка высотой 56px (белая, граница снизу), справа иконки (колокол, шестерёнка, выход) и аватар-квадрат `ОД` (radius 8px, фон `#E5E7EB`, weight 600).
- Контент: max-width 1200px, padding 24px.

Mobile (< 992px):
- Иконочная панель скрыта.
- Верхняя строка: слева бургер (открывает выпадающее меню с теми же пунктами), справа иконки + аватар.
- Контент: padding 16px.
- Карточки в одну колонку.

## Контент страницы

- Заголовок страницы: круглый аватар (серый круг с силуэтом или инициалами) + имя/роль крупно (28px, weight 600) — как «Орлов Дмитрий» в LMS.
- Под ним — компактная панель переключения роли (3 кнопки: Студент / Преподаватель / Менеджер), как сегментированный контрол: фон `#F3F4F6`, активная кнопка белая с тенью, radius 8px.
- Дальше — существующие экраны/карточки/таблицы, но в стиле LMS:
  - карточки долгов/слотов: белые, border `#E5E7EB`, radius 8px, без крупных теней;
  - таблицы: 14px, заголовок серый фон, строки с нижней границей, hover `#F9FAFB`;
  - статусы: компактные бейджи 12px, фон light + текст dark (green/amber/red/blue);
  - кнопки: primary blue `#2563EB`, secondary белая с границей `#D1D5DB`, ghost прозрачная;
  - модалка: белая, radius 8px, без ярких градиентов;
  - toast: белая карточка с цветной левой полосой.

## Обязательно сохранить

- Все id: studentDebts, studentSlots, paymentCard, teacherSlots, teacherGrades, managerScheduleTable, managerRecordsTable, managerImportTable, managerResultsTable, modal, modalTitle, modalBody, modalFooter, toast, btnCreateSlot, btnImportDemo, btnStartTour, demoProgress, demoHero.
- Атрибуты: data-role-btn (3 кнопки ролей), data-role-group, data-nav (9), data-screen (8), data-tour (4).
- Классы, которые генерирует js/app.js: card, btn, btn--primary, btn--ghost, badge, badge--info, badge--muted, table, table-wrap, status-*, debt-card, slot-card, empty-state, toast, is-active, is-open, is-visible, tour-highlight, demo-progress__*.
- Никаких внешних CSS-фреймворков. Только Google Fonts Figtree.
- Логотип: assets/lms-logo.png (уже скачан).

## Чего НЕ делать

- Не копировать дословно внутренние страницы LMS и не добавлять чужие персональные данные.
- Не менять js/data.js и бизнес-логику js/app.js (кроме мелочей shell, если нужно).
- Не добавлять секреты/логины.
