<x-app-layout>
    <x-slot name="header">
        <h1>Пересдачи</h1>
    </x-slot>

    <x-slot name="breadcrumbs">
        <x-breadcrumbs :items="[
            ['title' => 'Главная', 'url' => url('/')],
            ['title' => 'Пересдачи'],
        ]" />
    </x-slot>

    @php
        $debts = [
            ['discipline' => 'Базы данных', 'control' => 'Экзамен', 'semester' => '3 семестр (2025/2026)', 'grade' => '2', 'group' => 'ПИ-31', 'cts' => 101],
            ['discipline' => 'Веб-программирование', 'control' => 'Экзамен', 'semester' => '4 семестр (2025/2026)', 'grade' => '2', 'group' => 'ПИ-31', 'cts' => 102],
            ['discipline' => 'Физическая культура', 'control' => 'Зачёт', 'semester' => '2 семестр (2025/2026)', 'grade' => 'Незачёт', 'group' => 'ПИ-31', 'cts' => 103],
        ];

        $schedules = [
            ['date' => '12.12.2026', 'time' => '10:00', 'teacher' => 'Петрова Е. С.', 'discipline' => 'Базы данных', 'room' => 'ауд. 305', 'group' => 'ПИ-31', 'capacity' => 12, 'taken' => 5, 'status' => 'Опубликован'],
            ['date' => '12.12.2026', 'time' => '13:00', 'teacher' => 'Сидоров А. Н.', 'discipline' => 'Веб-программирование', 'room' => 'ауд. 412', 'group' => 'ПИ-31', 'capacity' => 10, 'taken' => 7, 'status' => 'Опубликован'],
            ['date' => '13.12.2026', 'time' => '11:00', 'teacher' => 'Петрова Е. С.', 'discipline' => 'Физическая культура', 'room' => 'спортзал', 'group' => 'ПИ-31', 'capacity' => 20, 'taken' => 0, 'status' => 'Опубликован'],
        ];

        $records = [
            ['student' => 'Иванов И. И.', 'group' => 'ПИ-31', 'discipline' => 'Базы данных', 'ref' => 'RT-2026-000241', 'amount' => '500 ₽', 'payment' => 'Ожидает оплаты', 'booking' => 'pending_payment'],
            ['student' => 'Петров П. П.', 'group' => 'ПИ-31', 'discipline' => 'Веб-программирование', 'ref' => 'RT-2026-000240', 'amount' => '500 ₽', 'payment' => 'Оплачено', 'booking' => 'confirmed'],
            ['student' => 'Смирнова А. А.', 'group' => 'ПИ-32', 'discipline' => 'Базы данных', 'ref' => 'RT-2026-000239', 'amount' => '500 ₽', 'payment' => 'Оплачено', 'booking' => 'confirmed'],
        ];

        $importRows = [
            ['ref' => 'RT-2026-000240', 'op' => '0124d1a5-3f59-7300-be4f-ec4603224ecc', 'amount' => '500.00', 'state' => 'Завершен', 'result' => 'matched'],
            ['ref' => 'RT-2026-000241', 'op' => '7c1f8a44-2a11-4c0e-9c53-1f0b7d9a2e10', 'amount' => '500.00', 'state' => 'Создан', 'result' => 'not_paid'],
            ['ref' => 'RT-2026-000238', 'op' => 'a91d3e77-5b6c-4d1f-8e22-0c4b6a9d7f31', 'amount' => '400.00', 'state' => 'Завершен', 'result' => 'amount_mismatch'],
            ['ref' => 'RT-2026-999999', 'op' => 'f00d1c22-9e88-4a7b-b3d1-5c2e8f6a0b44', 'amount' => '500.00', 'state' => 'Завершен', 'result' => 'not_found'],
            ['ref' => 'RT-2026-000240', 'op' => '0124d1a5-3f59-7300-be4f-ec4603224ecc', 'amount' => '500.00', 'state' => 'Завершен', 'result' => 'duplicate'],
        ];

        $results = [
            ['student' => 'Петров П. П.', 'discipline' => 'Веб-программирование', 'teacher' => 'Сидоров А. Н.', 'grade' => '4', 'status' => 'submitted'],
            ['student' => 'Смирнова А. А.', 'discipline' => 'Базы данных', 'teacher' => 'Петрова Е. С.', 'grade' => '5', 'status' => 'approved'],
            ['student' => 'Кузнецов Д. С.', 'discipline' => 'Базы данных', 'teacher' => 'Петрова Е. С.', 'grade' => '3', 'status' => 'rejected'],
        ];

        $statusClass = function (string $status): string {
            return match ($status) {
                'confirmed', 'matched', 'approved', 'Опубликован', 'Оплачено' => 'bg-green-100 text-green-700',
                'pending_payment', 'not_paid', 'submitted', 'Ожидает оплаты' => 'bg-amber-100 text-amber-700',
                'amount_mismatch', 'rejected' => 'bg-red-100 text-red-700',
                'duplicate', 'not_found' => 'bg-gray-100 text-gray-600',
                default => 'bg-blue-100 text-blue-700',
            };
        };

        $statusLabel = function (string $status): string {
            return match ($status) {
                'pending_payment' => 'Ожидает оплаты',
                'confirmed' => 'Оплачено',
                'matched' => 'Сопоставлено',
                'not_paid' => 'Не оплачено',
                'amount_mismatch' => 'Сумма не совпадает',
                'not_found' => 'Заявка не найдена',
                'duplicate' => 'Дубликат',
                'submitted' => 'На утверждении',
                'approved' => 'Утверждено',
                'rejected' => 'Возвращено',
                default => $status,
            };
        };
    @endphp

    <div class="h-full flex flex-col space-y-3" x-data="{ tab: 'student', payment: false }" x-cloak>

        {{-- Переключатель ролей (демо) --}}
        <div class="bg-white border rounded border-slate-400/20 p-2 flex flex-wrap items-center gap-2">
            <span class="text-xs font-semibold text-gray-500 mr-1">Роль:</span>
            <button type="button" x-on:click="tab = 'student'"
                    x-bind:class="tab === 'student' ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'"
                    class="rounded px-3 py-1 text-sm font-medium border border-slate-400/20">Студент</button>
            <button type="button" x-on:click="tab = 'teacher'"
                    x-bind:class="tab === 'teacher' ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'"
                    class="rounded px-3 py-1 text-sm font-medium border border-slate-400/20">Преподаватель</button>
            <button type="button" x-on:click="tab = 'manager'"
                    x-bind:class="tab === 'manager' ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'"
                    class="rounded px-3 py-1 text-sm font-medium border border-slate-400/20">Менеджер</button>
            <span class="ml-auto inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">Демонстрационные данные</span>
        </div>

        {{-- ================= СТУДЕНТ ================= --}}
        <div x-show="tab === 'student'" class="space-y-3">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div class="bg-white border rounded border-slate-400/20 p-4">
                    <div class="flex items-center justify-between mb-2">
                        <h2 class="text-lg font-semibold">Мои долги</h2>
                        <span class="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{{ count($debts) }} дисциплины</span>
                    </div>
                    <div class="space-y-2">
                        @foreach ($debts as $debt)
                            <div class="border border-slate-400/20 rounded p-3">
                                <div class="flex items-start justify-between gap-2">
                                    <div>
                                        <p class="font-semibold text-gray-700">{{ $debt['discipline'] }}</p>
                                        <p class="text-xs text-gray-500">{{ $debt['control'] }} · {{ $debt['semester'] }}</p>
                                    </div>
                                    <span class="inline-flex items-center rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Долг</span>
                                </div>
                                <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                                    <span>Текущая оценка: <b class="text-gray-700">{{ $debt['grade'] }}</b></span>
                                    <span>Группа: {{ $debt['group'] }}</span>
                                </div>
                                <button type="button" x-on:click="payment = false; document.getElementById('slots-block')?.scrollIntoView({behavior:'smooth'})"
                                        class="mt-2 rounded bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 text-sm font-medium">Выбрать слот</button>
                            </div>
                        @endforeach
                    </div>
                </div>

                <div class="bg-white border rounded border-slate-400/20 p-4" id="slots-block">
                    <h2 class="text-lg font-semibold mb-2">Доступные слоты</h2>
                    <p class="text-xs text-gray-500 mb-2">После записи место удерживается 24 часа до подтверждения оплаты.</p>
                    <div class="space-y-2">
                        @foreach ($schedules as $slot)
                            @php $free = $slot['capacity'] - $slot['taken']; @endphp
                            <div class="border border-slate-400/20 rounded p-3">
                                <div class="flex items-start justify-between gap-2">
                                    <div>
                                        <p class="font-semibold text-gray-700">{{ $slot['date'] }} {{ $slot['time'] }}</p>
                                        <p class="text-xs text-gray-500">{{ $slot['discipline'] }}</p>
                                        <p class="text-xs text-gray-500">{{ $slot['teacher'] }} · {{ $slot['room'] }} · группа {{ $slot['group'] }}</p>
                                    </div>
                                    <span class="inline-flex items-center rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">{{ $slot['status'] }}</span>
                                </div>
                                <div class="mt-2 flex items-center justify-between gap-2">
                                    <span class="text-xs text-gray-500">Свободно: {{ $free }} из {{ $slot['capacity'] }}</span>
                                    <button type="button" x-on:click="payment = true"
                                            class="rounded bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 text-sm font-medium">Записаться</button>
                                </div>
                            </div>
                        @endforeach
                    </div>
                </div>
            </div>

            {{-- Оплата --}}
            <div x-show="payment" class="bg-white border rounded border-slate-400/20 p-4">
                <div class="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2 class="text-lg font-semibold">Оплата пересдачи</h2>
                        <p class="text-xs text-gray-500 mt-1">Базы данных · 12.12.2026 10:00 · Петрова Е. С. · ауд. 305</p>
                        <p class="mt-2 text-sm text-gray-600">Номер записи: <b class="font-mono">RT-2026-000241</b></p>
                        <p class="text-sm text-gray-600">Сумма: <b>500 ₽</b></p>
                        <p class="text-sm text-gray-600">Оплатить до: <b>13.12.2026 10:00</b> (24 часа)</p>
                        <p class="mt-2">
                            <a href="https://securepayecom.com/sc/FvWPzZspfGpOcLQQ?booking=RT-2026-000241"
                               target="_blank" rel="noopener"
                               class="inline-flex items-center rounded bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 text-sm font-medium">
                                Перейти к оплате
                            </a>
                        </p>
                    </div>
                    <div class="w-32 h-32 border-2 border-dashed border-slate-300 rounded flex flex-col items-center justify-center text-center">
                        <span class="text-lg font-semibold text-gray-400">QR</span>
                        <span class="text-[10px] text-gray-400 px-2">RT-2026-000241<br>500 ₽</span>
                    </div>
                </div>
                <div class="mt-3 flex flex-wrap gap-2">
                    <button type="button" class="rounded border border-slate-400/30 bg-white hover:bg-gray-50 px-3 py-1 text-sm">Обновить статус</button>
                    <button type="button" class="rounded border border-red-200 bg-white hover:bg-red-50 text-red-600 px-3 py-1 text-sm">Отменить запись</button>
                </div>
                <p class="mt-2 text-xs text-gray-500">Оплата подтверждается автоматически по выгрузке Альфа-Банка или вручную менеджером.</p>
            </div>
        </div>

        {{-- ================= ПРЕПОДАВАТЕЛЬ ================= --}}
        <div x-show="tab === 'teacher'" class="space-y-3">
            <div class="bg-white border rounded border-slate-400/20 p-4">
                <h2 class="text-lg font-semibold mb-2">Мои слоты</h2>
                <div class="overflow-x-auto border rounded border-slate-400/20">
                    <table class="w-full text-xs lg:text-sm">
                        <thead class="bg-gray-100 text-left">
                            <tr>
                                <th class="px-2 py-1.5 font-semibold">Дата</th>
                                <th class="px-2 py-1.5 font-semibold">Дисциплина</th>
                                <th class="px-2 py-1.5 font-semibold">Группа</th>
                                <th class="px-2 py-1.5 font-semibold">Аудитория</th>
                                <th class="px-2 py-1.5 font-semibold">Записались</th>
                                <th class="px-2 py-1.5 font-semibold">Статус</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr class="border-t border-slate-400/20">
                                <td class="px-2 py-1.5">12.12.2026 10:00</td>
                                <td class="px-2 py-1.5">Базы данных</td>
                                <td class="px-2 py-1.5">ПИ-31</td>
                                <td class="px-2 py-1.5">305</td>
                                <td class="px-2 py-1.5">5 / 12</td>
                                <td class="px-2 py-1.5"><span class="inline-flex items-center rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Опубликован</span></td>
                            </tr>
                            <tr class="border-t border-slate-400/20">
                                <td class="px-2 py-1.5">13.12.2026 11:00</td>
                                <td class="px-2 py-1.5">Физическая культура</td>
                                <td class="px-2 py-1.5">ПИ-31</td>
                                <td class="px-2 py-1.5">спортзал</td>
                                <td class="px-2 py-1.5">0 / 20</td>
                                <td class="px-2 py-1.5"><span class="inline-flex items-center rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Опубликован</span></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="bg-white border rounded border-slate-400/20 p-4">
                <h2 class="text-lg font-semibold mb-2">Оценки · Базы данных · 12.12.2026 10:00</h2>
                <div class="overflow-x-auto border rounded border-slate-400/20">
                    <table class="w-full text-xs lg:text-sm">
                        <thead class="bg-gray-100 text-left">
                            <tr>
                                <th class="px-2 py-1.5 font-semibold">Студент</th>
                                <th class="px-2 py-1.5 font-semibold">Группа</th>
                                <th class="px-2 py-1.5 font-semibold">Оплата</th>
                                <th class="px-2 py-1.5 font-semibold">Оценка</th>
                                <th class="px-2 py-1.5 font-semibold">Действие</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ([['Иванов И. И.', 'ПИ-31', '4'], ['Петров П. П.', 'ПИ-31', '5']] as $student)
                                <tr class="border-t border-slate-400/20">
                                    <td class="px-2 py-1.5">{{ $student[0] }}</td>
                                    <td class="px-2 py-1.5">{{ $student[1] }}</td>
                                    <td class="px-2 py-1.5"><span class="inline-flex items-center rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Оплачено</span></td>
                                    <td class="px-2 py-1.5">
                                        <select class="form-select">
                                            <option>5</option>
                                            <option selected>4</option>
                                            <option>3</option>
                                            <option>2</option>
                                        </select>
                                    </td>
                                    <td class="px-2 py-1.5">
                                        <button type="button" class="rounded border border-slate-400/30 bg-white hover:bg-gray-50 px-2 py-1 text-xs">Сохранить</button>
                                    </td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
                <div class="mt-3">
                    <button type="button" class="rounded bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 text-sm font-medium">Отправить менеджеру</button>
                </div>
            </div>
        </div>

        {{-- ================= МЕНЕДЖЕР ================= --}}
        <div x-show="tab === 'manager'" class="space-y-3">
            <div class="bg-white border rounded border-slate-400/20 p-4">
                <div class="flex items-center justify-between mb-2">
                    <h2 class="text-lg font-semibold">Расписание пересдач</h2>
                    <button type="button" class="rounded bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 text-sm font-medium">Создать слот</button>
                </div>
                <div class="overflow-x-auto border rounded border-slate-400/20">
                    <table class="w-full text-xs lg:text-sm">
                        <thead class="bg-gray-100 text-left">
                            <tr>
                                <th class="px-2 py-1.5 font-semibold">Дата</th>
                                <th class="px-2 py-1.5 font-semibold">Преподаватель</th>
                                <th class="px-2 py-1.5 font-semibold">Дисциплина</th>
                                <th class="px-2 py-1.5 font-semibold">Группа</th>
                                <th class="px-2 py-1.5 font-semibold">Места</th>
                                <th class="px-2 py-1.5 font-semibold">Статус</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ($schedules as $slot)
                                <tr class="border-t border-slate-400/20">
                                    <td class="px-2 py-1.5">{{ $slot['date'] }} {{ $slot['time'] }}</td>
                                    <td class="px-2 py-1.5">{{ $slot['teacher'] }}</td>
                                    <td class="px-2 py-1.5">{{ $slot['discipline'] }}</td>
                                    <td class="px-2 py-1.5">{{ $slot['group'] }}</td>
                                    <td class="px-2 py-1.5">{{ $slot['taken'] }} / {{ $slot['capacity'] }}</td>
                                    <td class="px-2 py-1.5"><span class="inline-flex items-center rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">{{ $slot['status'] }}</span></td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="bg-white border rounded border-slate-400/20 p-4">
                <h2 class="text-lg font-semibold mb-2">Записи и оплаты</h2>
                <div class="overflow-x-auto border rounded border-slate-400/20">
                    <table class="w-full text-xs lg:text-sm">
                        <thead class="bg-gray-100 text-left">
                            <tr>
                                <th class="px-2 py-1.5 font-semibold">Студент</th>
                                <th class="px-2 py-1.5 font-semibold">Дисциплина</th>
                                <th class="px-2 py-1.5 font-semibold">Номер записи</th>
                                <th class="px-2 py-1.5 font-semibold">Сумма</th>
                                <th class="px-2 py-1.5 font-semibold">Оплата</th>
                                <th class="px-2 py-1.5 font-semibold">Действие</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ($records as $record)
                                <tr class="border-t border-slate-400/20">
                                    <td class="px-2 py-1.5">{{ $record['student'] }}<div class="text-xs text-gray-400">{{ $record['group'] }}</div></td>
                                    <td class="px-2 py-1.5">{{ $record['discipline'] }}</td>
                                    <td class="px-2 py-1.5 font-mono text-xs">{{ $record['ref'] }}</td>
                                    <td class="px-2 py-1.5">{{ $record['amount'] }}</td>
                                    <td class="px-2 py-1.5"><span class="inline-flex items-center rounded px-2 py-0.5 text-xs font-medium {{ $statusClass($record['booking']) }}">{{ $statusLabel($record['booking']) }}</span></td>
                                    <td class="px-2 py-1.5">
                                        @if ($record['booking'] === 'pending_payment')
                                            <button type="button" class="rounded bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 text-xs">Подтвердить</button>
                                        @else
                                            <span class="text-xs text-gray-400">—</span>
                                        @endif
                                    </td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="bg-white border rounded border-slate-400/20 p-4">
                <div class="flex items-center justify-between mb-2">
                    <h2 class="text-lg font-semibold">Импорт выгрузки Альфа-Банка</h2>
                    <button type="button" class="rounded bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 text-sm font-medium">Загрузить файл</button>
                </div>
                <p class="text-xs text-gray-500 mb-2">Сопоставление по колонке booking, сумма 500 ₽, успешные статусы — «Завершен/Оплачен».</p>
                <div class="overflow-x-auto border rounded border-slate-400/20">
                    <table class="w-full text-xs lg:text-sm">
                        <thead class="bg-gray-100 text-left">
                            <tr>
                                <th class="px-2 py-1.5 font-semibold">booking</th>
                                <th class="px-2 py-1.5 font-semibold">ID операции</th>
                                <th class="px-2 py-1.5 font-semibold">Сумма</th>
                                <th class="px-2 py-1.5 font-semibold">Состояние</th>
                                <th class="px-2 py-1.5 font-semibold">Результат</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ($importRows as $row)
                                <tr class="border-t border-slate-400/20">
                                    <td class="px-2 py-1.5 font-mono text-xs">{{ $row['ref'] }}</td>
                                    <td class="px-2 py-1.5 font-mono text-[10px] text-gray-400">{{ $row['op'] }}</td>
                                    <td class="px-2 py-1.5">{{ $row['amount'] }} ₽</td>
                                    <td class="px-2 py-1.5">{{ $row['state'] }}</td>
                                    <td class="px-2 py-1.5"><span class="inline-flex items-center rounded px-2 py-0.5 text-xs font-medium {{ $statusClass($row['result']) }}">{{ $statusLabel($row['result']) }}</span></td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="bg-white border rounded border-slate-400/20 p-4">
                <h2 class="text-lg font-semibold mb-2">Результаты</h2>
                <div class="overflow-x-auto border rounded border-slate-400/20">
                    <table class="w-full text-xs lg:text-sm">
                        <thead class="bg-gray-100 text-left">
                            <tr>
                                <th class="px-2 py-1.5 font-semibold">Студент</th>
                                <th class="px-2 py-1.5 font-semibold">Дисциплина</th>
                                <th class="px-2 py-1.5 font-semibold">Преподаватель</th>
                                <th class="px-2 py-1.5 font-semibold">Оценка</th>
                                <th class="px-2 py-1.5 font-semibold">Статус</th>
                                <th class="px-2 py-1.5 font-semibold">Действие</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ($results as $result)
                                <tr class="border-t border-slate-400/20">
                                    <td class="px-2 py-1.5">{{ $result['student'] }}</td>
                                    <td class="px-2 py-1.5">{{ $result['discipline'] }}</td>
                                    <td class="px-2 py-1.5">{{ $result['teacher'] }}</td>
                                    <td class="px-2 py-1.5 font-semibold">{{ $result['grade'] }}</td>
                                    <td class="px-2 py-1.5"><span class="inline-flex items-center rounded px-2 py-0.5 text-xs font-medium {{ $statusClass($result['status']) }}">{{ $statusLabel($result['status']) }}</span></td>
                                    <td class="px-2 py-1.5">
                                        @if ($result['status'] === 'submitted')
                                            <button type="button" class="rounded bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 text-xs">Утвердить</button>
                                            <button type="button" class="rounded border border-slate-400/30 bg-white hover:bg-gray-50 px-2 py-1 text-xs">Вернуть</button>
                                        @else
                                            <span class="text-xs text-gray-400">—</span>
                                        @endif
                                    </td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <p class="text-xs text-gray-400">
            Демонстрационный раздел с вымышленными данными. Боевой сервис: запись, оплата по booking, импорт выгрузки банка,
            оценка и утверждение — реализован отдельным PR в LMS.
        </p>
    </div>
</x-app-layout>
