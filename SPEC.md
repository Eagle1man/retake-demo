# Retake Service Demo (static)

Цель: статическая демо-версия сервиса пересдач для показа на GitHub Pages.
Файлы (НЕ пересекаться):
- index.html — только разметка. Подключает css/styles.css, js/data.js, js/app.js.
- css/styles.css — все стили.
- js/data.js — mock-данные и константы (window.DEMO_DATA).
- js/app.js — логика переключения ролей/экранов/модалок, рендер из DEMO_DATA.

## Контракт
Роли (кнопки в шапке): data-role="student" | "teacher" | "manager".
Экраны: data-screen="student-debts", "student-payment", "teacher-slots", "teacher-grades", "manager-schedule", "manager-records", "manager-import", "manager-results".
Навигация: кнопки с data-nav="<screen>". Активный экран: class "active".
Контейнеры рендера:
- #studentDebts, #studentSlots, #paymentCard
- #teacherSlots, #teacherGrades
- #managerScheduleTable, #managerRecordsTable, #managerImportTable, #managerResultsTable
- #toast, #modal

## Данные (js/data.js)
window.DEMO_DATA = { config: {amount:500,currency:"RUB",bankLink:"https://securepayecom.com/sc/FvWPzZspfGpOcLQQ",testBankLink:"https://securepayecom.com/sc/MvDHbwmHzGCeRNdx"}, students, teachers, disciplines, schedules, bookings/orders/results/importRows }.

## Поток для демо
1. Студент видит долги (3 дисциплины) -> выбирает слот -> создаётся бронь (pending_payment, ref RT-2026-000241, дедлайн 24ч, ссылка+QR-заглушка).
2. Менеджер видит записи, импортирует CSV (matched/not_found/amount_mismatch/duplicate/not_paid) -> подтверждает оплату.
3. Преподаватель видит только подтверждённых -> ставит оценку -> отправляет.
4. Менеджер утверждает результат -> у студента долг закрыт.

Стиль: чистый современный светлый UI, адаптивный, без внешних зависимостей (кроме Google Fonts по желанию). Русский язык.
