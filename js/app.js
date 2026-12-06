
(() => {
  'use strict';

  const D = window.DEMO_DATA;
  if (!D) {
    console.error('DEMO_DATA not found');
    return;
  }

  // ---------- utils ----------
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8) + '-' + Date.now().toString(36).slice(-4);

  const fmtMoney = (n) => {
    const num = Number(n || 0);
    return num.toLocaleString('ru-RU') + ' ' + (D.config.currency === 'RUB' ? '₽' : D.config.currency);
  };

  const pad = (n) => String(n).padStart(2, '0');
  const fmtDateTime = (isoOrStr) => {
    if (!isoOrStr) return '—';
    // already formatted like DD.MM.YYYY HH:MM
    if (/^\d{2}\.\d{2}\.\d{4}/.test(String(isoOrStr))) return String(isoOrStr);
    const d = new Date(isoOrStr);
    if (isNaN(d.getTime())) return String(isoOrStr);
    return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const fmtDate = (iso) => {
    if (!iso) return '—';
    if (/^\d{2}\.\d{2}\.\d{4}/.test(String(iso))) return String(iso).slice(0,10);
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return String(iso);
    const days = ['вс','пн','вт','ср','чт','пт','сб'];
    return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()} (${days[d.getDay()]})`;
  };
  const fmtSlotDateTime = (s) => {
    if (s.datetime) {
      // "2026-12-10 10:00"
      const m = String(s.datetime).match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}:\d{2})/);
      if (m) return `${m[3]}.${m[2]}.${m[1]} ${m[4]}`;
      return s.datetime;
    }
    return fmtDate(s.date) + (s.time ? ' ' + s.time : '');
  };
  const nowPlusHours = (h) => {
    const d = new Date();
    d.setHours(d.getHours() + h);
    return d;
  };
  const fmtDeadline = (d) => `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

  // ---------- state ----------
  const state = {
    role: 'student',
    screen: 'student-debts',
    currentStudent: clone(D.currentStudent),
    students: clone(D.students || []),
    teachers: clone(D.teachers || []),
    debts: clone(D.debts || []),
    schedules: clone(D.schedules || []),
    bookings: clone(D.bookings || []),
    importRows: clone(D.importRows || []),
    gradeScale: clone(D.gradeScale || {}),
    config: clone(D.config || {}),
    selectedDebtId: null,
    selectedTeacherSlotId: null,
    importApplied: false,
    nextRefSeq: 242,
    nextBookingSeq: 3,
    nextSlotSeq: 6,
  };

  // ---------- lookups ----------
  const getTeacher = (id) => state.teachers.find(t => String(t.id) === String(id));
  const getSchedule = (id) => state.schedules.find(s => String(s.id) === String(id));
  const getBooking = (id) => state.bookings.find(b => String(b.id) === String(id));
  const getBookingByRef = (ref) => state.bookings.find(b => String(b.paymentRef) === String(ref));
  const getDebt = (id) => state.debts.find(d => String(d.id) === String(id));
  const activeBookingStatuses = new Set(['pending_payment','awaiting_payment','confirmed','paid','paid_confirmed','awaiting_grade','submitted','approved']);
  const isActiveBooking = (b) => b && activeBookingStatuses.has(String(b.bookingStatus)) && b.bookingStatus !== 'cancelled' && b.bookingStatus !== 'expired';
  const isPaidConfirmed = (b) => b && (b.bookingStatus === 'confirmed' || b.bookingStatus === 'paid_confirmed' || b.orderStatus === 'paid' || b.orderStatus === 'paid_confirmed');
  const isPendingPayment = (b) => b && (b.bookingStatus === 'pending_payment' || b.orderStatus === 'awaiting_payment') && !isPaidConfirmed(b);

  // ---------- labels ----------
  const bookingStatusLabel = (s) => ({
    pending_payment: 'Ожидает оплату',
    awaiting_payment: 'Ожидает оплату',
    confirmed: 'Подтверждена',
    paid_confirmed: 'Оплата подтверждена',
    paid: 'Оплачено',
    cancelled: 'Отменена',
    expired: 'Истёк срок оплаты',
    awaiting_grade: 'Ожидает оценки',
    submitted: 'Отправлено менеджеру',
    approved: 'Утверждено',
  }[s] || s || '—');

  const orderStatusLabel = (s) => ({
    awaiting_payment: 'Ожидает оплату',
    paid: 'Оплачено',
    paid_confirmed: 'Оплата подтверждена',
    not_found: 'Не найдено',
    amount_mismatch: 'Сумма не совпала',
    duplicate: 'Дубликат',
    not_paid: 'Не оплачено',
    cancelled: 'Отменено',
  }[s] || s || '—');

  const resultStatusLabel = (s) => ({
    awaiting_grade: 'Ожидает оценки',
    draft: 'Черновик',
    submitted: 'Отправлено менеджеру',
    approved: 'Утверждено',
    returned: 'Возвращено',
  }[s] || s || '—');

  const importMatchLabel = (s) => ({
    matched: 'Совпало',
    not_found: 'Не найдено',
    amount_mismatch: 'Сумма не совпала',
    duplicate: 'Дубликат',
    not_paid: 'Не оплачено',
  }[s] || s || '—');

  const scheduleStatusLabel = (s) => ({
    published: 'Опубликован',
    draft: 'Черновик',
    closed: 'Закрыт',
  }[s] || s || '—');

  const statusTone = (s) => {
    if (['confirmed','paid','paid_confirmed','approved','matched','published'].includes(s)) return 'ok';
    if (['pending_payment','awaiting_payment','awaiting_grade','submitted','draft','returned','amount_mismatch','duplicate'].includes(s)) return 'warn';
    if (['cancelled','expired','not_found','not_paid','rejected','closed'].includes(s)) return 'bad';
    return 'muted';
  };

  const badge = (text, tone) => `<span class="status-pill status-${esc(tone)}" style="${inlinePillStyle(tone)}">${esc(text)}</span>`;

  function inlinePillStyle(tone) {
    const map = {
      ok: 'background:#e8f7ee;color:#1f7a45;border:1px solid #bfe6cd;',
      warn: 'background:#fff8e6;color:#9a6700;border:1px solid #f2df9a;',
      bad: 'background:#fdebec;color:#b42318;border:1px solid #f5c2c7;',
      muted: 'background:#f3f4f6;color:#4b5563;border:1px solid #e5e7eb;',
      info: 'background:#eef4ff;color:#2457c5;border:1px solid #cfe0ff;'
    };
    return (map[tone] || map.muted) + 'display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;line-height:1.4;white-space:nowrap;';
  }

  function pillForBooking(b) {
    if (!b) return badge('—','muted');
    if (b.bookingStatus === 'cancelled') return badge('Отменена','bad');
    if (isPendingPayment(b)) return badge('Ожидает оплату','warn');
    if (b.resultStatus === 'approved') return badge('Утверждено','ok');
    if (b.resultStatus === 'submitted') return badge('Отправлено менеджеру','warn');
    if (b.resultStatus === 'returned') return badge('Возвращено на доработку','warn');
    if (b.resultStatus === 'draft') return badge('Черновик оценки','warn');
    if (isPaidConfirmed(b)) return badge('Оплата подтверждена','ok');
    return badge(bookingStatusLabel(b.bookingStatus), statusTone(b.bookingStatus));
  }

  // ---------- demo persistence & progress ----------
  const STORAGE_KEY = 'retake-demo-state-v1';

  function loadPersistedState() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function persistState() {
    try {
      const snapshot = {
        role: state.role,
        screen: state.screen,
        selectedDebtId: state.selectedDebtId,
        selectedTeacherId: state.selectedTeacherId,
        selectedTeacherSlotId: state.selectedTeacherSlotId,
        selectedBookingId: state.selectedBookingId,
        debts: state.debts,
        schedules: state.schedules,
        bookings: state.bookings,
        importRows: state.importRows,
        importApplied: state.importApplied,
        nextRefSeq: state.nextRefSeq,
        nextBookingSeq: state.nextBookingSeq,
        nextSlotSeq: state.nextSlotSeq,
      };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch (e) {
      // ignore quota/private mode
    }
  }

  function demoProgressSteps() {
    const hasBooking = state.bookings.some((b) => b && b.student && String(b.student.id) === String(state.currentStudent.id));
    const hasPaid = state.bookings.some((b) => b && b.student && String(b.student.id) === String(state.currentStudent.id) && (isPaidConfirmed(b) || b.paidAt));
    const hasSubmitted = state.bookings.some((b) => b && (b.resultStatus === 'submitted' || b.resultStatus === 'approved'));
    const hasApproved = state.bookings.some((b) => b && b.resultStatus === 'approved');
    return [
      { key: 'booking', label: 'Запись создана', done: hasBooking },
      { key: 'payment', label: 'Оплата подтверждена', done: hasPaid },
      { key: 'grade', label: 'Оценка отправлена', done: hasSubmitted },
      { key: 'approved', label: 'Результат утверждён', done: hasApproved },
    ];
  }

  function renderDemoProgress() {
    const el = document.getElementById('demoProgress');
    if (!el) return;
    const steps = demoProgressSteps();
    const done = steps.filter((s) => s.done).length;
    const total = steps.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    el.innerHTML = ''
      + '<div class="demo-progress__label" style="font-size:12px;font-weight:600;margin-bottom:4px;white-space:nowrap;">Шагов пройдено: ' + done + '/' + total + '</div>'
      + '<div class="demo-progress__bar" aria-hidden="true" style="height:6px;background:#e5e9f2;border-radius:999px;overflow:hidden;min-width:120px;">'
      +   '<div class="demo-progress__fill" style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#2f7d4f,#55b37a);border-radius:999px;transition:width .25s ease;"></div>'
      + '</div>';
    el.setAttribute('aria-label', 'Прогресс демо: ' + done + ' из ' + total);
  }

  // ---------- confetti ----------
  function launchConfetti() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    } catch (e) {
      // if matchMedia fails, proceed with effect
    }
    const container = document.createElement('div');
    container.className = 'demo-confetti';
    container.setAttribute('aria-hidden', 'true');
    container.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9999;';
    const colors = ['#f59e0b','#10b981','#3b82f6','#ef4444','#8b5cf6','#f97316','#22c55e'];
    const pieces = 36;
    for (let i = 0; i < pieces; i++) {
      const p = document.createElement('span');
      const size = 6 + Math.floor(Math.random() * 8);
      const left = Math.random() * 100;
      const dur = 900 + Math.floor(Math.random() * 700);
      const delay = Math.floor(Math.random() * 200);
      const rot = Math.floor(Math.random() * 360);
      const drift = (Math.random() * 2 - 1) * 80;
      p.style.cssText = 'position:absolute;top:-12px;left:' + left + 'vw;width:' + size + 'px;height:' + (size * 0.6).toFixed(0) + 'px;'
        + 'background:' + colors[i % colors.length] + ';border-radius:2px;opacity:0.95;'
        + 'transform:translate3d(0,0,0) rotate(' + rot + 'deg);'
        + 'transition:transform ' + dur + 'ms ease-out, opacity ' + dur + 'ms ease-out;';
      container.appendChild(p);
      requestAnimationFrame(() => {
        p.style.transform = 'translate3d(' + drift + 'px,' + (window.innerHeight + 40) + 'px,0) rotate(' + (rot + 260) + 'deg)';
        p.style.opacity = '0.15';
      });
      p.style.transitionDelay = delay + 'ms';
    }
    document.body.appendChild(container);
    setTimeout(() => { container.remove(); }, 1800);
  }

  // ---------- tour ----------
  const TOUR_STEPS = {
    student: {
      role: 'student',
      screen: 'student-debts',
      target: '#screen-student-debts .screen__header',
      message: 'Шаг 1: студент выбирает дисциплину и записывается на свободный слот.',
    },
    payment: {
      role: 'student',
      screen: 'student-payment',
      target: '#paymentCard',
      message: 'Шаг 2: студент оплачивает по ссылке/QR и ждёт подтверждения.',
    },
    import: {
      role: 'manager',
      screen: 'manager-import',
      target: '#btnImportDemo',
      message: 'Шаг 3: менеджер загружает выгрузку и подтверждает оплату.',
    },
    result: {
      role: 'teacher',
      screen: 'teacher-grades',
      target: '#teacherGrades',
      message: 'Шаг 4: преподаватель выставляет оценку, менеджер утверждает результат.',
    },
  };

  let tourTimer = null;
  function clearTourHighlight() {
    document.querySelectorAll('.tour-highlight').forEach((el) => {
      el.classList.remove('tour-highlight');
      el.style.outline = '';
      el.style.outlineOffset = '';
      el.style.boxShadow = '';
      el.style.transition = '';
      el.style.borderRadius = '';
    });
  }

  function runTourStep(stepKey) {
    const step = TOUR_STEPS[stepKey];
    if (!step) return;
    setRole(step.role, { screen: step.screen });
    clearTimeout(tourTimer);
    clearTourHighlight();
    const target = document.querySelector(step.target);
    if (target) {
      target.classList.add('tour-highlight');
      target.style.transition = 'box-shadow .2s ease, outline-color .2s ease';
      target.style.outline = '3px solid #3b82f6';
      target.style.outlineOffset = '4px';
      target.style.boxShadow = '0 0 0 6px rgba(59,130,246,0.15)';
      target.style.borderRadius = target.style.borderRadius || '12px';
      try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* noop */ }
    }
    showToast(step.message, 'info');
    tourTimer = setTimeout(() => { clearTourHighlight(); }, 2600);
  }

  function startTour() {
    const sequence = ['student', 'payment', 'import', 'result'];
    let i = 0;
    const next = () => {
      runTourStep(sequence[i]);
      i += 1;
      if (i < sequence.length) {
        tourTimer = setTimeout(next, 3000);
      }
    };
    clearTimeout(tourTimer);
    next();
  }

  // ---------- toast ----------
  let toastTimer = null;
  function showToast(message, tone = 'info') {
    const el = $('#toast');
    if (!el) return;
    el.hidden = false;
    el.className = 'toast toast--' + tone + ' is-visible';
    el.textContent = message;
    el.style.background = tone === 'error' ? '#b42318' : (tone === 'success' ? '#1f7a45' : '#1f3b5c');
    el.style.color = '#fff';
    el.style.padding = '12px 16px';
    el.style.borderRadius = '12px';
    el.style.boxShadow = '0 8px 24px rgba(0,0,0,.18)';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; el.classList.remove('is-visible'); }, 2800);
  }

  // ---------- modal ----------
  function openModal(title, bodyHTML, footerHTML) {
    const modal = $('#modal');
    if (!modal) return;
    $('#modalTitle').textContent = title || 'Окно';
    $('#modalBody').innerHTML = bodyHTML || '';
    $('#modalFooter').innerHTML = footerHTML || '';
    modal.hidden = false;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    const modal = $('#modal');
    if (!modal) return;
    modal.hidden = true;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  window.openModal = openModal;
  window.closeModal = closeModal;

  // ---------- navigation ----------
  const roleMeta = {
    student: { label: 'Студент', desc: 'Смотрите долги и записывайтесь на пересдачу.', defaultScreen: 'student-debts' },
    teacher: { label: 'Преподаватель', desc: 'Ведите слоты и выставляйте оценки подтверждённым студентам.', defaultScreen: 'teacher-slots' },
    manager: { label: 'Менеджер', desc: 'Управляйте расписанием, оплатами и результатами.', defaultScreen: 'manager-schedule' },
  };

  function setRole(role, opts = {}) {
    state.role = role;
    document.body.setAttribute('data-role', role);
    $$('.role-switch__buttons [data-role-btn], [data-role-btn]').forEach(btn => {
      const active = btn.getAttribute('data-role-btn') === role;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('.nav__group[data-role-group]').forEach(g => {
      const active = g.getAttribute('data-role-group') === role;
      g.hidden = !active;
    });
    const meta = roleMeta[role] || roleMeta.student;
    const label = $('#currentRoleLabel');
    const desc = $('#currentRoleDesc');
    if (label) label.textContent = meta.label;
    if (desc) desc.textContent = meta.desc;
    const targetScreen = opts.screen || meta.defaultScreen;
    setScreen(targetScreen);
  }

  function setScreen(screen) {
    state.screen = screen;
    $$('.screen[data-screen]').forEach(sec => {
      const active = sec.getAttribute('data-screen') === screen;
      sec.classList.toggle('is-active', active);
      sec.hidden = !active;
    });
    $$('.nav__item[data-nav]').forEach(btn => {
      const active = btn.getAttribute('data-nav') === screen;
      btn.classList.toggle('is-active', active);
    });
    render();
  }

  // ---------- helpers ----------
  function getStudentDebtBookings(debt) {
    return state.bookings.filter(b => b.student && String(b.student.id) === String(state.currentStudent.id) && (b.disciplineId === debt.disciplineId || b.ctsId === debt.ctsId || b.discipline === debt.discipline));
  }
  function getActiveBookingForDebt(debt) {
    return getStudentDebtBookings(debt).find(isActiveBooking);
  }
  function getLatestBookingForStudent() {
    const list = state.bookings
      .filter(b => b.student && String(b.student.id) === String(state.currentStudent.id))
      .slice()
      .sort((a,b) => String(b.createdAt || b.id).localeCompare(String(a.createdAt || a.id)));
    return list[0] || null;
  }
  function getSlotsForDebt(debt) {
    if (!debt) return [];
    return state.schedules.filter(s => s.disciplineId === debt.disciplineId || s.ctsId === debt.ctsId || s.discipline === debt.discipline)
      .slice()
      .sort((a,b) => String(a.datetime || a.date).localeCompare(String(b.datetime || b.date)));
  }
  function slotFree(s) {
    return Math.max(0, Number(s.capacity || 0) - Number(s.taken || 0));
  }

  // ---------- render: student debts ----------
  function renderStudentDebts() {
    const root = $('#studentDebts');
    const count = $('#studentDebtsCount');
    if (!root) return;
    const debts = state.debts.filter(d => d.studentId === state.currentStudent.id);
    if (count) count.textContent = `${debts.length} ${plural(debts.length, ['дисциплина','дисциплины','дисциплин'])}`;

    if (!debts.length) {
      root.innerHTML = '<div class="empty-state" style="padding:20px;border:1px dashed #d7deea;border-radius:14px;color:#6b7280;">Долгов нет. Все дисциплины закрыты.</div>';
    } else {
      root.innerHTML = debts.map(d => {
        const active = getActiveBookingForDebt(d);
        const isSelected = String(state.selectedDebtId) === String(d.id);
        const isClosed = !d.isDebt;
        const actionLabel = isClosed ? 'Долг закрыт' : (active ? (isPendingPayment(active) ? 'Перейти к оплате' : 'Запись уже есть') : 'Выбрать слот');
        const actionKind = active ? (isPendingPayment(active) ? 'pay' : 'view') : 'pick';
        const actionDisabled = isClosed || (active && !isPendingPayment(active)) ? 'disabled' : '';
        return `
          <article class="debt-card" style="border:1px solid ${isSelected ? '#7aa7ff' : '#e5e9f2'};background:${isSelected ? '#f5f9ff' : '#fff'};border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
              <div>
                <div style="font-weight:700;font-size:16px;color:#182033;">${esc(d.discipline)}</div>
                <div style="color:#6b7280;font-size:13px;margin-top:4px;">${esc(d.controlType)} · ${esc(d.semester || '')}</div>
              </div>
              ${isClosed ? badge('Долг закрыт', 'ok') : (active ? pillForBooking(active) : badge('Долг', 'bad'))}
            </div>
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;font-size:13px;color:#4b5563;">
              <div><span style="color:#6b7280;">Текущая оценка:</span> <strong>${esc(d.currentGrade ?? '—')}</strong></div>
              <div><span style="color:#6b7280;">Группа:</span> <strong>${esc(state.currentStudent.group || '—')}</strong></div>
              ${isClosed ? `<div><span style="color:#6b7280;">Итог пересдачи:</span> <strong style="color:#1f7a45;">${esc(d.finalGrade ?? '—')}</strong></div>` : ''}
            </div>
            ${active ? `<div style="font-size:13px;color:#4b5563;background:#f8fafc;border:1px solid #edf0f5;border-radius:10px;padding:10px;">Запись: <strong>${esc(fmtSlotDateTimeByBooking(active))}</strong><br>Номер: <strong>${esc(active.paymentRef || '—')}</strong></div>` : ''}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;">
              <button type="button" class="btn btn--primary" data-action="debt-action" data-debt-id="${esc(d.id)}" data-kind="${actionKind}" ${actionDisabled} style="${actionDisabled ? 'opacity:.6;cursor:not-allowed;' : ''}">${esc(actionLabel)}</button>
              ${active && isPendingPayment(active) ? `<button type="button" class="btn btn--ghost" data-action="open-payment" data-booking-id="${esc(active.id)}" style="background:#fff;border:1px solid #d7deea;color:#24324a;padding:10px 14px;border-radius:10px;">К оплате</button>` : ''}
            </div>
          </article>
        `;
      }).join('');
    }

    renderStudentSlots();
  }

  function fmtSlotDateTimeByBooking(b) {
    const s = getSchedule(b.scheduleId);
    if (s) return fmtSlotDateTime(s);
    return b.datetime || '—';
  }

  function renderStudentSlots() {
    const root = $('#studentSlots');
    const hint = $('#studentSlotsHint');
    if (!root) return;
    const debt = getDebt(state.selectedDebtId);
    if (!debt) {
      if (hint) { hint.textContent = 'Выберите дисциплину'; hint.className = 'badge badge--info'; }
      root.innerHTML = '<div class="empty-state" style="padding:20px;border:1px dashed #d7deea;border-radius:14px;color:#6b7280;">Сначала выберите дисциплину слева, чтобы увидеть доступные слоты.</div>';
      return;
    }
    if (hint) { hint.textContent = debt.discipline; hint.className = 'badge badge--info'; }
    if (!debt.isDebt) {
      root.innerHTML = '<div class="empty-state" style="padding:20px;border:1px dashed #d7deea;border-radius:14px;color:#1f7a45;background:#f3fbf6;">Долг по этой дисциплине закрыт. Запись на пересдачу не требуется.</div>';
      return;
    }

    const slots = getSlotsForDebt(debt);
    const activeBooking = getActiveBookingForDebt(debt);
    if (!slots.length) {
      root.innerHTML = '<div class="empty-state" style="padding:20px;border:1px dashed #d7deea;border-radius:14px;color:#6b7280;">Для этой дисциплины пока нет опубликованных слотов.</div>';
      return;
    }

    root.innerHTML = slots.map(s => {
      const free = slotFree(s);
      const full = free <= 0;
      const blocked = !!activeBooking;
      const disabled = full || blocked || s.status !== 'published';
      let note = '';
      if (s.status !== 'published') note = 'Слот недоступен';
      else if (blocked) note = 'У вас уже есть активная запись по этой дисциплине';
      else if (full) note = 'Мест нет';
      else note = `Свободно мест: ${free} из ${s.capacity}`;
      return `
        <div class="slot-card" style="border:1px solid #e5e9f2;background:#fff;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;">
            <div>
              <div style="font-weight:700;color:#182033;">${esc(fmtSlotDateTime(s))}</div>
              <div style="font-size:13px;color:#6b7280;margin-top:4px;">${esc(s.teacherName || 'Преподаватель')} · ${esc(s.room || 'Аудитория уточняется')}</div>
            </div>
            ${badge(scheduleStatusLabel(s.status), statusTone(s.status))}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:13px;color:#4b5563;">
            <span>Группа: <strong>${esc(s.group || '—')}</strong></span>
            <span>Мест: <strong>${Number(s.taken||0)}/${Number(s.capacity||0)}</strong></span>
          </div>
          <div style="font-size:12px;color:${full || blocked ? '#9a6700' : '#5b6472'};">${esc(note)}</div>
          <div>
            <button type="button" class="btn btn--primary" data-action="book-slot" data-slot-id="${esc(s.id)}" data-debt-id="${esc(debt.id)}" ${disabled ? 'disabled' : ''} style="${disabled ? 'opacity:.55;cursor:not-allowed;' : ''}">Записаться</button>
          </div>
        </div>
      `;
    }).join('');
  }

  // ---------- render: payment ----------
  function getCurrentPaymentBooking() {
    if (state.selectedBookingId) {
      const b = getBooking(state.selectedBookingId);
      if (b && b.student && String(b.student.id) === String(state.currentStudent.id)) return b;
    }
    return getLatestBookingForStudent();
  }

  function renderStudentPayment() {
    const root = $('#paymentCard');
    const badgeEl = $('#paymentStatusBadge');
    if (!root) return;
    const b = getCurrentPaymentBooking();
    if (!b) {
      if (badgeEl) { badgeEl.textContent = 'Нет записи'; badgeEl.className = 'badge badge--muted'; }
      root.innerHTML = '<div class="empty-state" style="padding:20px;border:1px dashed #d7deea;border-radius:14px;color:#6b7280;">Сначала выберите дисциплину и слот. После записи здесь появится платёж.</div>';
      return;
    }
    state.selectedBookingId = b.id;
    const schedule = getSchedule(b.scheduleId);
    const pending = isPendingPayment(b);
    const confirmed = isPaidConfirmed(b);
    if (badgeEl) {
      badgeEl.textContent = pending ? 'Ожидает оплату' : (confirmed ? 'Оплата подтверждена' : bookingStatusLabel(b.bookingStatus));
      badgeEl.className = 'badge ' + (pending ? 'badge--warn' : (confirmed ? 'badge--ok' : 'badge--muted'));
    }

    const payLink = state.config.bankLink + '?booking=' + encodeURIComponent(b.paymentRef || b.id);
    const amount = fmtMoney(b.amount || state.config.amount);
    const deadline = b.deadline ? fmtDateTime(b.deadline) : (b.deadlineISO ? fmtDateTime(b.deadlineISO) : '—');
    const statusHtml = pillForBooking(b);
    const canCancel = pending && b.bookingStatus !== 'cancelled';
    const qrText = `QR\n${b.paymentRef || ''}\n${amount}`;

    root.innerHTML = `
      <div style="display:grid;grid-template-columns:minmax(0,1.3fr) minmax(260px,.9fr);gap:20px;align-items:start;">
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="font-size:13px;color:#6b7280;margin-bottom:4px;">Оплата пересдачи</div>
              <div style="font-size:22px;font-weight:800;color:#182033;">${esc(b.discipline || '—')}</div>
              <div style="color:#5b6472;margin-top:4px;">${esc(b.controlType || '')}</div>
            </div>
            <div>${statusHtml}</div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
            ${infoRow('Студент', esc((b.student && b.student.name) || state.currentStudent.name))}
            ${infoRow('Группа', esc((b.student && b.student.group) || state.currentStudent.group || '—'))}
            ${infoRow('Слот', esc(schedule ? fmtSlotDateTime(schedule) : (b.datetime || '—')))}
            ${infoRow('Аудитория', esc(schedule ? (schedule.room || '—') : (b.room || '—')))}
            ${infoRow('Преподаватель', esc(b.teacher || (schedule && schedule.teacherName) || '—'))}
            ${infoRow('Номер заказа (ref)', `<span style="font-family:ui-monospace,SFMono-Regular,monospace;font-weight:700;">${esc(b.paymentRef || '—')}</span>`)}
            ${infoRow('Сумма', `<strong>${esc(amount)}</strong>`)}
            ${infoRow('Оплатить до', esc(deadline))}
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px;">
            <a class="btn btn--primary" href="${esc(payLink)}" target="_blank" rel="noopener" style="text-decoration:none;${pending ? '' : 'opacity:.7;'}">Перейти к оплате</a>
            ${pending ? `<button type="button" class="btn" data-action="refresh-payment" data-booking-id="${esc(b.id)}" style="background:#fff;border:1px solid #d7deea;color:#24324a;padding:10px 14px;border-radius:10px;">Я оплатил (обновить статус)</button>` : ''}
            ${canCancel ? `<button type="button" class="btn" data-action="cancel-booking" data-booking-id="${esc(b.id)}" style="background:#fff;border:1px solid #f1c7c7;color:#b42318;padding:10px 14px;border-radius:10px;">Отменить запись</button>` : ''}
          </div>

          <div style="font-size:12px;color:#6b7280;background:#f8fafc;border:1px solid #edf0f5;border-radius:10px;padding:10px 12px;">
            Демо: оплата не списывается. Подтверждение выполняет менеджер после импорта банковской выгрузки или вручную.
          </div>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:18px;border:1px solid #e5e9f2;border-radius:16px;background:#fcfcfd;">
          <div style="font-weight:700;color:#182033;">QR для оплаты</div>
          ${renderQrPlaceholder(b.paymentRef || b.id, amount)}
          <div style="font-size:12px;color:#6b7280;text-align:center;max-width:260px;">Наведите камеру или откройте ссылку на оплату. QR — демонстрационная заглушка без внешних библиотек.</div>
          <div style="font-size:12px;color:#4b5563;word-break:break-word;text-align:center;">
            <a href="${esc(payLink)}" target="_blank" rel="noopener" style="color:#2457c5;">${esc(payLink)}</a>
          </div>
        </div>
      </div>
    `;
  }

  function infoRow(label, valueHtml) {
    return `<div style="padding:10px 12px;border:1px solid #edf0f5;border-radius:10px;background:#fbfcfe;">
      <div style="font-size:12px;color:#6b7280;margin-bottom:4px;">${esc(label)}</div>
      <div style="font-size:14px;color:#182033;">${valueHtml}</div>
    </div>`;
  }

  function renderQrPlaceholder(ref, amount) {
    // simple decorative QR-like SVG (not a real QR code) + visible ref/amount text
    const seed = String(ref || 'RT-DEMO');
    let h = 0; for (let i=0;i<seed.length;i++) h = ((h<<5)-h) + seed.charCodeAt(i) | 0;
    const cells = 21;
    let rects = '';
    const cell = 6;
    const size = cells * cell;
    for (let y=0;y<cells;y++) {
      for (let x=0;x<cells;x++) {
        // finder patterns
        const inFinder = (x<7 && y<7) || (x>=cells-7 && y<7) || (x<7 && y>=cells-7);
        let on = false;
        if (inFinder) {
          const lx = x < 7 ? x : (x >= cells-7 ? x-(cells-7) : x);
          const ly = y < 7 ? y : (y >= cells-7 ? y-(cells-7) : y);
          const onBorder = lx===0||ly===0||lx===6||ly===6;
          const onCenter = lx>=2&&lx<=4&&ly>=2&&ly<=4;
          on = onBorder || onCenter;
        } else {
          const v = Math.abs(Math.sin((x+1)*(y+3)*( (h%97)+7 ) + x*13 + y*17));
          on = v > 0.58;
        }
        if (on) rects += `<rect x="${x*cell}" y="${y*cell}" width="${cell}" height="${cell}" fill="#182033"/>`;
      }
    }
    return `
      <div style="background:#fff;border:1px solid #e5e9f2;border-radius:14px;padding:12px;display:flex;flex-direction:column;align-items:center;gap:10px;">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QR-заглушка">
          <rect width="${size}" height="${size}" fill="#fff"/>
          ${rects}
        </svg>
        <div style="text-align:center;">
          <div style="font-size:11px;color:#6b7280;letter-spacing:.04em;">QR (демо)</div>
          <div style="font-family:ui-monospace,SFMono-Regular,monospace;font-weight:700;font-size:14px;color:#182033;margin-top:2px;">${esc(ref)}</div>
          <div style="font-size:13px;color:#1f7a45;font-weight:700;margin-top:2px;">${esc(amount)}</div>
        </div>
      </div>
    `;
  }

  // ---------- teacher ----------
  function currentTeacherId() {
    return state.selectedTeacherId || (state.teachers[0] && state.teachers[0].id) || 201;
  }
  function setCurrentTeacher(id) {
    state.selectedTeacherId = Number(id) || id;
  }
  function teacherSlots() {
    const tid = currentTeacherId();
    return state.schedules.filter(s => String(s.teacherId) === String(tid)).slice()
      .sort((a,b)=>String(a.datetime||a.date).localeCompare(String(b.datetime||b.date)));
  }
  function confirmedBookingsForSlot(slotId) {
    return state.bookings.filter(b => String(b.scheduleId) === String(slotId) && isPaidConfirmed(b) && b.bookingStatus !== 'cancelled');
  }
  function allBookingsForSlot(slotId) {
    return state.bookings.filter(b => String(b.scheduleId) === String(slotId) && b.bookingStatus !== 'cancelled');
  }

  function renderTeacherSlots() {
    const root = $('#teacherSlots');
    const count = $('#teacherSlotsCount');
    if (!root) return;
    const tid = currentTeacherId();
    const slots = teacherSlots();
    if (count) count.textContent = `${slots.length} ${plural(slots.length, ['слот','слота','слотов'])}`;

    const teacherOptions = state.teachers.map(t => `<option value="${esc(t.id)}" ${String(t.id)===String(tid)?'selected':''}>${esc(t.name)}</option>`).join('');
    const header = `
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px;">
        <label style="font-size:13px;color:#5b6472;">Преподаватель:
          <select id="teacherPicker" style="margin-left:6px;padding:8px 10px;border:1px solid #d7deea;border-radius:10px;background:#fff;">
            ${teacherOptions}
          </select>
        </label>
      </div>`;

    if (!slots.length) {
      root.innerHTML = header + '<div class="empty-state" style="padding:20px;border:1px dashed #d7deea;border-radius:14px;color:#6b7280;">Для выбранного преподавателя слотов нет.</div>';
      return;
    }

    root.innerHTML = header + `
      <div class="table-wrap">
        <table class="table" aria-label="Слоты преподавателя">
          <thead>
            <tr>
              <th>Дата и время</th>
              <th>Дисциплина</th>
              <th>Группа</th>
              <th>Аудитория</th>
              <th>Записано</th>
              <th>Подтверждено</th>
              <th>Статус</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            ${slots.map(s => {
              const confirmed = confirmedBookingsForSlot(s.id).length;
              const total = allBookingsForSlot(s.id).length;
              return `
                <tr>
                  <td><strong>${esc(fmtSlotDateTime(s))}</strong></td>
                  <td>${esc(s.discipline)}<div style="font-size:12px;color:#6b7280;">${esc(s.controlType||'')}</div></td>
                  <td>${esc(s.group || '—')}</td>
                  <td>${esc(s.room || '—')}</td>
                  <td>${total} / ${esc(s.capacity)}</td>
                  <td><strong>${confirmed}</strong></td>
                  <td>${badge(scheduleStatusLabel(s.status), statusTone(s.status))}</td>
                  <td><button type="button" class="btn" data-action="teacher-open-slot" data-slot-id="${esc(s.id)}" style="background:#fff;border:1px solid #d7deea;color:#24324a;padding:8px 12px;border-radius:10px;">Открыть оценки</button></td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function renderTeacherGrades() {
    const root = $('#teacherGrades');
    const count = $('#teacherGradesCount');
    if (!root) return;
    const tid = currentTeacherId();
    const slots = teacherSlots();
    if (!state.selectedTeacherSlotId || !slots.find(s => String(s.id) === String(state.selectedTeacherSlotId))) {
      const withConfirmed = slots.find(s => confirmedBookingsForSlot(s.id).length > 0);
      state.selectedTeacherSlotId = (withConfirmed || slots[0] || {}).id || null;
    }
    const slot = getSchedule(state.selectedTeacherSlotId);
    const teacherOptions = state.teachers.map(t => `<option value="${esc(t.id)}" ${String(t.id)===String(tid)?'selected':''}>${esc(t.name)}</option>`).join('');
    const slotOptions = slots.map(s => `<option value="${esc(s.id)}" ${String(s.id)===String(state.selectedTeacherSlotId)?'selected':''}>${esc(fmtSlotDateTime(s))} · ${esc(s.discipline)} (${esc(s.group||'')})</option>`).join('');

    const top = `
      <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;margin-bottom:14px;">
        <label style="font-size:13px;color:#5b6472;">Преподаватель
          <select id="teacherPickerGrades" style="display:block;margin-top:6px;min-width:260px;padding:8px 10px;border:1px solid #d7deea;border-radius:10px;background:#fff;">
            ${teacherOptions}
          </select>
        </label>
        <label style="font-size:13px;color:#5b6472;">Слот
          <select id="teacherSlotPicker" style="display:block;margin-top:6px;min-width:320px;padding:8px 10px;border:1px solid #d7deea;border-radius:10px;background:#fff;">
            ${slotOptions || '<option value="">Нет слотов</option>'}
          </select>
        </label>
      </div>`;

    if (!slot) {
      if (count) count.textContent = '0 студентов';
      root.innerHTML = top + '<div class="empty-state" style="padding:20px;border:1px dashed #d7deea;border-radius:14px;color:#6b7280;">Выберите слот, чтобы увидеть подтверждённых студентов.</div>';
      return;
    }

    const confirmed = confirmedBookingsForSlot(slot.id);
    if (count) count.textContent = `${confirmed.length} ${plural(confirmed.length, ['студент','студента','студентов'])}`;

    const scale = getScaleForSlot(slot);
    const rows = confirmed.map(b => {
      const currentGrade = b.grade ?? '';
      const rs = b.resultStatus || 'awaiting_grade';
      const canSend = rs === 'draft' && !!b.grade;
      const locked = rs === 'submitted' || rs === 'approved';
      const select = `
        <select id="grade-${esc(b.id)}" data-grade-select="${esc(b.id)}" ${locked ? 'disabled' : ''} style="padding:8px 10px;border:1px solid #d7deea;border-radius:10px;background:#fff;min-width:110px;${locked?'opacity:.7;':''}">
          <option value="">Выбрать…</option>
          ${scale.map(g => `<option value="${esc(g)}" ${String(currentGrade)===String(g)?'selected':''}>${esc(g)}</option>`).join('')}
        </select>`;
      const resultBadge = b.resultStatus ? badge(resultStatusLabel(b.resultStatus), statusTone(b.resultStatus)) : badge('Ожидает оценки','muted');
      return `
        <tr>
          <td>
            <div style="font-weight:600;color:#182033;">${esc(b.student?.name || '—')}</div>
            <div style="font-size:12px;color:#6b7280;">${esc(b.student?.login || '')} · ${esc(b.student?.group || '')}</div>
          </td>
          <td><span style="font-family:ui-monospace,SFMono-Regular,monospace;">${esc(b.paymentRef || '—')}</span></td>
          <td>${badge('Оплата подтверждена','ok')}</td>
          <td>${select}</td>
          <td>${resultBadge}</td>
          <td style="min-width:220px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn" data-action="save-grade" data-booking-id="${esc(b.id)}" ${locked ? 'disabled' : ''} style="background:#fff;border:1px solid #d7deea;color:#24324a;padding:8px 12px;border-radius:10px;${locked?'opacity:.55;cursor:not-allowed;':''}">Сохранить</button>
              <button type="button" class="btn btn--primary" data-action="submit-grade" data-booking-id="${esc(b.id)}" ${(!canSend) ? 'disabled' : ''} style="padding:8px 12px;border-radius:10px;${(!canSend)?'opacity:.55;cursor:not-allowed;':''}">Отправить менеджеру</button>
            </div>
            ${b.resultStatus === 'returned' && b.returnReason ? `<div style="margin-top:8px;font-size:12px;color:#9a6700;">Причина возврата: ${esc(b.returnReason)}</div>` : ''}
            ${b.resultStatus === 'submitted' ? `<div style="margin-top:8px;font-size:12px;color:#6b7280;">Отправлено. Изменение недоступно до решения менеджера.</div>` : ''}
            ${b.resultStatus === 'approved' ? `<div style="margin-top:8px;font-size:12px;color:#1f7a45;">Результат утверждён менеджером.</div>` : ''}
          </td>
        </tr>`;
    }).join('');

    root.innerHTML = top + `
      <div style="padding:12px 14px;border:1px solid #edf0f5;border-radius:12px;background:#f8fafc;margin-bottom:12px;display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:#4b5563;">
        <span><strong>Слот:</strong> ${esc(fmtSlotDateTime(slot))}</span>
        <span><strong>Дисциплина:</strong> ${esc(slot.discipline)}</span>
        <span><strong>Группа:</strong> ${esc(slot.group || '—')}</span>
        <span><strong>Аудитория:</strong> ${esc(slot.room || '—')}</span>
      </div>
      ${confirmed.length ? `
      <div class="table-wrap">
        <table class="table" aria-label="Студенты для выставления оценок">
          <thead>
            <tr>
              <th>Студент</th>
              <th>Ref</th>
              <th>Оплата</th>
              <th>Оценка</th>
              <th>Статус результата</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>` : `<div class="empty-state" style="padding:20px;border:1px dashed #d7deea;border-radius:14px;color:#6b7280;">В этом слоте пока нет подтверждённых оплат. Оценки можно ставить только после подтверждения оплаты менеджером.</div>`}
    `;
  }

  function getScaleForSlot(slot) {
    const ct = slot.controlType || '';
    const g = state.gradeScale;
    if (g[ct]) return g[ct];
    const lower = ct.toLowerCase();
    if (lower.includes('зач')) return g.credit || g['Зачёт'] || ['1','0'];
    return g.exam || g['Экзамен'] || ['5','4','3','2'];
  }

  // ---------- manager: schedule ----------
  function renderManagerSchedule() {
    const root = $('#managerScheduleTable');
    const count = $('#managerScheduleCount');
    if (!root) return;
    const slots = state.schedules.slice().sort((a,b)=>String(a.datetime||a.date).localeCompare(String(b.datetime||b.date)));
    if (count) count.textContent = `${slots.length} ${plural(slots.length, ['слот','слота','слотов'])}`;
    root.innerHTML = slots.map(s => {
      const free = slotFree(s);
      return `
        <tr>
          <td><strong>${esc(fmtSlotDateTime(s))}</strong><div style="font-size:12px;color:#6b7280;">${esc(s.room || '—')}</div></td>
          <td>${esc(s.teacherName || '—')}</td>
          <td>${esc(s.discipline)}<div style="font-size:12px;color:#6b7280;">${esc(s.controlType || '')}</div></td>
          <td>${esc(s.group || '—')}</td>
          <td>${Number(s.taken||0)} / ${Number(s.capacity||0)} <span style="color:#6b7280;font-size:12px;">(свободно ${free})</span></td>
          <td>${badge(scheduleStatusLabel(s.status), statusTone(s.status))}</td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn" data-action="mgr-toggle-slot" data-slot-id="${esc(s.id)}" style="background:#fff;border:1px solid #d7deea;color:#24324a;padding:6px 10px;border-radius:8px;font-size:12px;">${s.status === 'published' ? 'Закрыть' : 'Опубликовать'}</button>
            </div>
          </td>
        </tr>`;
    }).join('') || `<tr><td colspan="7" style="padding:18px;color:#6b7280;">Слотов пока нет.</td></tr>`;
  }

  function openCreateSlotModal() {
    const tOptions = state.teachers.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
    const dOptions = state.debts.map(d => `<option value="${esc(d.disciplineId)}" data-ct="${esc(d.controlType)}" data-cts="${esc(d.ctsId)}" data-name="${esc(d.discipline)}">${esc(d.discipline)} (${esc(d.controlType)})</option>`).join('');
    const body = `
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;">
        <label style="font-size:13px;color:#5b6472;">Дисциплина
          <select id="newSlotDiscipline" style="display:block;width:100%;margin-top:6px;padding:10px;border:1px solid #d7deea;border-radius:10px;">${dOptions}</select>
        </label>
        <label style="font-size:13px;color:#5b6472;">Преподаватель
          <select id="newSlotTeacher" style="display:block;width:100%;margin-top:6px;padding:10px;border:1px solid #d7deea;border-radius:10px;">${tOptions}</select>
        </label>
        <label style="font-size:13px;color:#5b6472;">Дата
          <input id="newSlotDate" type="date" value="2026-12-15" style="display:block;width:100%;margin-top:6px;padding:10px;border:1px solid #d7deea;border-radius:10px;" />
        </label>
        <label style="font-size:13px;color:#5b6472;">Время
          <input id="newSlotTime" type="time" value="14:00" style="display:block;width:100%;margin-top:6px;padding:10px;border:1px solid #d7deea;border-radius:10px;" />
        </label>
        <label style="font-size:13px;color:#5b6472;">Аудитория
          <input id="newSlotRoom" type="text" value="ауд. 410" style="display:block;width:100%;margin-top:6px;padding:10px;border:1px solid #d7deea;border-radius:10px;" />
        </label>
        <label style="font-size:13px;color:#5b6472;">Вместимость
          <input id="newSlotCap" type="number" min="1" value="10" style="display:block;width:100%;margin-top:6px;padding:10px;border:1px solid #d7deea;border-radius:10px;" />
        </label>
        <label style="font-size:13px;color:#5b6472;">Группа
          <input id="newSlotGroup" type="text" value="${esc(state.currentStudent.group || 'ИД-31')}" style="display:block;width:100%;margin-top:6px;padding:10px;border:1px solid #d7deea;border-radius:10px;" />
        </label>
      </div>
      <div style="margin-top:10px;font-size:12px;color:#6b7280;">Демо: слот добавляется в локальное состояние на странице.</div>
    `;
    const footer = `
      <button type="button" class="btn" data-action="modal-cancel" style="background:#fff;border:1px solid #d7deea;color:#24324a;padding:10px 14px;border-radius:10px;">Отмена</button>
      <button type="button" class="btn btn--primary" data-action="create-slot-submit">Создать слот</button>
    `;
    openModal('Новый слот пересдачи', body, footer);
  }

  function createSlotFromModal() {
    const discSel = $('#newSlotDiscipline');
    const opt = discSel ? discSel.options[discSel.selectedIndex] : null;
    const disciplineId = discSel ? discSel.value : 'D-DB';
    const discipline = opt ? (opt.getAttribute('data-name') || opt.textContent) : 'Дисциплина';
    const controlType = opt ? (opt.getAttribute('data-ct') || '') : '';
    const ctsId = opt ? (opt.getAttribute('data-cts') || '') : '';
    const teacherId = Number($('#newSlotTeacher')?.value || state.teachers[0]?.id);
    const teacher = getTeacher(teacherId);
    const date = $('#newSlotDate')?.value || '2026-12-15';
    const time = $('#newSlotTime')?.value || '14:00';
    const room = $('#newSlotRoom')?.value?.trim() || 'ауд. 410';
    const capacity = Math.max(1, Number($('#newSlotCap')?.value || 10));
    const group = $('#newSlotGroup')?.value?.trim() || (state.currentStudent.group || 'ИД-31');
    const id = 'S-' + String(state.nextSlotSeq++).padStart(3,'0');
    state.schedules.push({
      id, date, time, datetime: `${date} ${time}`, room,
      teacherId, teacherName: teacher ? teacher.name : 'Преподаватель',
      discipline, disciplineId, controlType, group, capacity, taken: 0,
      status: 'published', ctsId
    });
    closeModal();
    showToast('Слот создан и опубликован (демо).', 'success');
    render();
  }

  // ---------- manager: records ----------
  function renderManagerRecords() {
    const root = $('#managerRecordsTable');
    const count = $('#managerRecordsCount');
    if (!root) return;
    const rows = state.bookings.slice().sort((a,b)=>String(b.createdAt||b.id).localeCompare(String(a.createdAt||a.id)));
    if (count) count.textContent = `${rows.length} ${plural(rows.length, ['запись','записи','записей'])}`;
    root.innerHTML = rows.map(b => {
      const slot = getSchedule(b.scheduleId);
      const pending = isPendingPayment(b);
      return `
        <tr>
          <td>
            <div style="font-weight:600;color:#182033;">${esc(b.student?.name || '—')}</div>
            <div style="font-size:12px;color:#6b7280;">${esc(b.student?.group || '')} · ${esc(b.student?.login || '')}</div>
          </td>
          <td>${esc(b.discipline || '—')}<div style="font-size:12px;color:#6b7280;">${esc(slot ? fmtSlotDateTime(slot) : (b.datetime || '—'))}</div></td>
          <td><span style="font-family:ui-monospace,SFMono-Regular,monospace;">${esc(b.paymentRef || '—')}</span></td>
          <td>${fmtMoney(b.amount || state.config.amount)}</td>
          <td>
            <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start;">
              ${pillForBooking(b)}
              <span style="font-size:11px;color:#6b7280;">Заказ: ${esc(orderStatusLabel(b.orderStatus))}</span>
            </div>
          </td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${pending ? `<button type="button" class="btn btn--primary" data-action="confirm-payment" data-booking-id="${esc(b.id)}" style="padding:7px 10px;border-radius:8px;font-size:12px;">Подтвердить оплату</button>` : ''}
              ${(b.bookingStatus !== 'cancelled' && b.resultStatus !== 'approved' && b.resultStatus !== 'submitted') ? `<button type="button" class="btn" data-action="manager-cancel-booking" data-booking-id="${esc(b.id)}" style="background:#fff;border:1px solid #f1c7c7;color:#b42318;padding:7px 10px;border-radius:8px;font-size:12px;">Отменить</button>` : ''}
              ${(!pending && b.bookingStatus !== 'cancelled') ? `<span style="font-size:12px;color:#6b7280;align-self:center;">${isPaidConfirmed(b) ? 'Оплата учтена' : ''}</span>` : ''}
            </div>
          </td>
        </tr>`;
    }).join('') || `<tr><td colspan="6" style="padding:18px;color:#6b7280;">Записей нет.</td></tr>`;
  }

  // ---------- manager: import ----------
  function renderManagerImport() {
    const root = $('#managerImportTable');
    if (!root) return;
    const rows = state.importRows;
    const matched = rows.filter(r => r.matchResult === 'matched').length;
    const problems = rows.filter(r => r.matchResult !== 'matched').length;
    const applied = state.importApplied;
    const setText = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    setText('#importFileName', 'Orders_2026-04-06_demo.xlsx');
    setText('#importStatus', applied ? 'Импорт выполнен (демо)' : 'Ожидает загрузки');
    setText('#importMatched', String(matched));
    setText('#importProblems', String(problems));

    root.innerHTML = rows.map(r => {
      const tone = statusTone(r.matchResult);
      const rowBg = r.matchResult === 'matched' ? 'background:#f3fbf6;' : (r.matchResult === 'not_found' || r.matchResult === 'not_paid' ? 'background:#fff8f8;' : (r.matchResult === 'amount_mismatch' || r.matchResult === 'duplicate' ? 'background:#fffaf0;' : ''));
      const b = getBookingByRef(r.orderRef);
      const linkInfo = b ? `Запись ${b.id} · ${b.student?.name || ''}` : 'Запись не найдена';
      return `
        <tr style="${rowBg}">
          <td><span style="font-family:ui-monospace,SFMono-Regular,monospace;">${esc(r.orderRef)}</span><div style="font-size:12px;color:#6b7280;">Строка ${esc(r.rowNumber)}</div></td>
          <td>${fmtMoney(r.amount)}<div style="font-size:12px;color:#6b7280;">${esc(r.currency || '')}</div></td>
          <td>${esc(r.status || '—')}<div style="font-size:12px;color:#6b7280;">${esc(r.paidAt || '')}</div></td>
          <td>${esc(r.student || '—')}<div style="font-size:12px;color:#6b7280;">${esc(linkInfo)}</div></td>
          <td>${badge(importMatchLabel(r.matchResult), tone)}</td>
          <td style="font-size:13px;color:#4b5563;">${esc(r.note || '')}</td>
        </tr>`;
    }).join('') || `<tr><td colspan="6" style="padding:18px;color:#6b7280;">Нет строк для импорта.</td></tr>`;
  }

  function applyImportDemo() {
    if (state.importApplied) {
      showToast('Импорт уже применён. Совпавшие оплаты подтверждены.', 'info');
      return;
    }
    const matched = state.importRows.filter(r => r.matchResult === 'matched');
    let confirmedCount = 0;
    const touched = [];
    matched.forEach(r => {
      const b = getBookingByRef(r.orderRef);
      if (!b) return;
      if (Number(r.amount) !== Number(b.amount)) return; // safety
      if (isPendingPayment(b)) {
        b.bookingStatus = 'confirmed';
        b.orderStatus = 'paid_confirmed';
        b.paidAt = r.paidAt || fmtDateTime(new Date());
        if (!b.resultStatus) b.resultStatus = 'awaiting_grade';
        confirmedCount++;
        touched.push(b.paymentRef);
      } else if (isPaidConfirmed(b)) {
        touched.push(b.paymentRef + ' (уже подтверждена)');
      }
    });
    state.importApplied = true;
    // mark matched rows note
    state.importRows.forEach(r => {
      if (r.matchResult === 'matched') {
        r.note = (r.note ? r.note + ' ' : '') + '[Применено в демо]';
        r.applied = true;
      }
    });
    render();
    const problems = state.importRows.filter(r => r.matchResult !== 'matched').length;
    if (confirmedCount > 0) {
      showToast(`Импорт применён: подтверждено оплат ${confirmedCount}. Проблемных строк: ${problems}.`, 'success');
    } else {
      showToast(`Импорт обработан. Новых подтверждений нет. Проблемных строк: ${problems}.`, 'info');
    }
  }

  // ---------- manager: results ----------
  function renderManagerResults() {
    const root = $('#managerResultsTable');
    const count = $('#managerResultsCount');
    if (!root) return;
    // show submitted + approved + returned for visibility
    const rows = state.bookings.filter(b => b.resultStatus && ['submitted','approved','returned','draft'].includes(b.resultStatus))
      .slice()
      .sort((a,b) => {
        const order = {submitted:0, returned:1, draft:2, approved:3};
        return (order[a.resultStatus] ?? 9) - (order[b.resultStatus] ?? 9);
      });
    if (count) count.textContent = `${rows.length} ${plural(rows.length, ['строка','строки','строк'])}`;
    root.innerHTML = rows.map(b => {
      const slot = getSchedule(b.scheduleId);
      const isSubmitted = b.resultStatus === 'submitted';
      const isApproved = b.resultStatus === 'approved';
      return `
        <tr>
          <td>
            <div style="font-weight:600;color:#182033;">${esc(b.student?.name || '—')}</div>
            <div style="font-size:12px;color:#6b7280;">${esc(b.student?.group || '')}</div>
          </td>
          <td>${esc(b.discipline || '—')}<div style="font-size:12px;color:#6b7280;">${esc(b.controlType || '')}</div></td>
          <td>${esc(b.teacher || (slot && slot.teacherName) || '—')}</td>
          <td>${esc(slot ? fmtSlotDateTime(slot) : (b.datetime || '—'))}</td>
          <td>${isPaidConfirmed(b) ? badge('Оплачено','ok') : pillForBooking(b)}</td>
          <td><strong style="font-size:16px;">${esc(b.grade ?? '—')}</strong></td>
          <td>
            ${badge(resultStatusLabel(b.resultStatus), statusTone(b.resultStatus))}
            ${b.returnReason ? `<div style="font-size:12px;color:#9a6700;margin-top:6px;">Причина: ${esc(b.returnReason)}</div>` : ''}
          </td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn--primary" data-action="approve-result" data-booking-id="${esc(b.id)}" ${!isSubmitted ? 'disabled' : ''} style="padding:7px 10px;border-radius:8px;font-size:12px;${!isSubmitted?'opacity:.55;cursor:not-allowed;':''}">Утвердить</button>
              <button type="button" class="btn" data-action="return-result" data-booking-id="${esc(b.id)}" ${!isSubmitted ? 'disabled' : ''} style="background:#fff;border:1px solid #f2df9a;color:#9a6700;padding:7px 10px;border-radius:8px;font-size:12px;${!isSubmitted?'opacity:.55;cursor:not-allowed;':''}">Вернуть</button>
            </div>
            ${isApproved ? '<div style="font-size:12px;color:#1f7a45;margin-top:6px;">Долг закрыт (демо).</div>' : ''}
          </td>
        </tr>`;
    }).join('') || `<tr><td colspan="8" style="padding:18px;color:#6b7280;">Пока нет отправленных результатов. Преподаватель должен сохранить и отправить оценку.</td></tr>`;
  }

  // ---------- actions ----------
  function nextRef() {
    const n = String(state.nextRefSeq++).padStart(6,'0');
    return `RT-2026-${n}`;
  }

  function bookSlot(slotId, debtId) {
    const debt = getDebt(debtId);
    const slot = getSchedule(slotId);
    if (!debt || !slot) { showToast('Не удалось найти слот или дисциплину.', 'error'); return; }
    if (!debt.isDebt) { showToast('Запись возможна только по дисциплине с долгом.', 'error'); return; }
    const active = getActiveBookingForDebt(debt);
    if (active) {
      showToast('У вас уже есть активная запись по этой дисциплине.', 'error');
      state.selectedBookingId = active.id;
      setScreen('student-payment');
      return;
    }
    if (slot.status !== 'published') { showToast('Этот слот недоступен для записи.', 'error'); return; }
    if (slotFree(slot) <= 0) { showToast('В выбранном слоте нет свободных мест.', 'error'); return; }
    // also block by CTS across bookings for same student (extra safety)
    const dup = state.bookings.find(b => b.student && String(b.student.id) === String(state.currentStudent.id)
      && (b.ctsId === debt.ctsId || (b.disciplineId === debt.disciplineId && b.controlType === debt.controlType))
      && isActiveBooking(b));
    if (dup) {
      showToast('Повторная активная запись по этому предмету (CTS) запрещена.', 'error');
      state.selectedBookingId = dup.id;
      setScreen('student-payment');
      return;
    }

    const ref = nextRef();
    const deadline = nowPlusHours(Number(state.config.holdHours || 24));
    const booking = {
      id: 'B-' + String(state.nextBookingSeq++).padStart(3,'0'),
      scheduleId: slot.id,
      ctsId: debt.ctsId,
      student: clone(state.currentStudent),
      discipline: debt.discipline,
      disciplineId: debt.disciplineId,
      controlType: debt.controlType,
      teacher: slot.teacherName,
      teacherId: slot.teacherId,
      datetime: slot.datetime,
      room: slot.room,
      paymentRef: ref,
      amount: Number(state.config.amount || 500),
      bookingStatus: 'pending_payment',
      orderStatus: 'awaiting_payment',
      grade: null,
      resultStatus: null,
      createdAt: fmtDateTime(new Date()),
      deadline: fmtDeadline(deadline),
      deadlineISO: deadline.toISOString(),
    };
    slot.taken = Number(slot.taken || 0) + 1;
    state.bookings.push(booking);
    state.selectedBookingId = booking.id;
    showToast(`Запись создана. Номер заказа: ${ref}. Оплатите до ${booking.deadline}.`, 'success');
    persistState();
    setScreen('student-payment');
  }

  function cancelBooking(bookingId, byManager = false) {
    const b = getBooking(bookingId);
    if (!b) return;
    if (!isPendingPayment(b)) { showToast('Отменить можно только запись со статусом «Ожидает оплату».', 'error'); return; }
    b.bookingStatus = 'cancelled';
    b.orderStatus = 'cancelled';
    b.cancelledAt = fmtDateTime(new Date());
    const slot = getSchedule(b.scheduleId);
    if (slot) slot.taken = Math.max(0, Number(slot.taken || 0) - 1);
    showToast(byManager ? 'Запись отменена менеджером.' : 'Запись отменена. Слот освобождён.', 'success');
    render();
  }

  function confirmPayment(bookingId) {
    const b = getBooking(bookingId);
    if (!b) return;
    if (!isPendingPayment(b)) { showToast('��� ������ �� ������� ������������� ������.', 'error'); return; }
    b.bookingStatus = 'confirmed';
    b.orderStatus = 'paid_confirmed';
    b.paidAt = fmtDateTime(new Date());
    if (!b.resultStatus) b.resultStatus = 'awaiting_grade';
    showToast(`������ �� ${b.paymentRef} ������������.`, 'success');
    persistState();
    render();
  }

  function saveGrade(bookingId) {
    const b = getBooking(bookingId);
    if (!b) return;
    if (!isPaidConfirmed(b)) { showToast('Оценку можно выставить только для подтверждённой оплаты.', 'error'); return; }
    if (b.resultStatus === 'submitted' || b.resultStatus === 'approved') { showToast('Результат уже отправлен/утверждён и не может быть изменён.', 'error'); return; }
    const sel = $(`#grade-${CSS.escape(String(bookingId))}`);
    const val = sel ? sel.value : '';
    if (!val) { showToast('Выберите оценку перед сохранением.', 'error'); return; }
    b.grade = val;
    b.resultStatus = 'draft';
    b.updatedAt = fmtDateTime(new Date());
    delete b.returnReason;
    showToast('Оценка сохранена как черновик.', 'success');
    render();
  }

  function submitGrade(bookingId) {
    const b = getBooking(bookingId);
    if (!b) return;
    if (!isPaidConfirmed(b)) { showToast('������ ���������: ������ �� ������������.', 'error'); return; }
    if (!b.grade) { showToast('������� �������� � ��������� ������.', 'error'); return; }
    if (b.resultStatus !== 'draft' && b.resultStatus !== 'returned') {
      // allow returned->submit only after it becomes draft again; but simpler: require draft
      if (b.resultStatus !== 'draft') { showToast('��������� ����� ������ �������� � �������.', 'error'); return; }
    }
    if (b.resultStatus !== 'draft') { showToast('��������� ����� ������ �������� � �������.', 'error'); return; }
    b.resultStatus = 'submitted';
    b.submittedAt = fmtDateTime(new Date());
    delete b.returnReason;
    showToast('��������� ��������� ���������.', 'success');
    persistState();
    render();
  }

  function approveResult(bookingId) {
    const b = getBooking(bookingId);
    if (!b) return;
    if (b.resultStatus !== 'submitted') { showToast('��������� ����� ������ ������������ ���������.', 'error'); return; }
    b.resultStatus = 'approved';
    b.approvedAt = fmtDateTime(new Date());
    b.bookingStatus = 'confirmed';
    // close debt
    const debt = state.debts.find(d => d.studentId === (b.student && b.student.id) && (d.disciplineId === b.disciplineId || d.ctsId === b.ctsId));
    if (debt) {
      debt.isDebt = false;
      debt.closedAt = fmtDateTime(new Date());
      debt.closedByBooking = b.id;
      debt.finalGrade = b.grade;
    }
    showToast('��������� ��������. ���� ������ ��� ��������.', 'success');
    launchConfetti();
    persistState();
    render();
  }

  function returnResult(bookingId) {
    const b = getBooking(bookingId);
    if (!b) return;
    if (b.resultStatus !== 'submitted') { showToast('Вернуть можно только отправленный результат.', 'error'); return; }
    const reason = window.prompt('Причина возврата преподавателю:', 'Уточните оценку / формат ведомости');
    if (reason === null) return;
    b.resultStatus = 'returned';
    b.returnReason = reason.trim() || 'Без комментария';
    b.returnedAt = fmtDateTime(new Date());
    // Оценка сохраняется, но для повторной отправки преподаватель должен сохранить как черновик.
    showToast('Результат возвращён преподавателю на доработку.', 'success');
    render();
  }

  // ---------- wiring ----------
  function bindEvents() {
    document.addEventListener('click', (e) => {
      // Tour must be handled before role/nav buttons: #btnStartTour also carries data-role-btn.
      const tourBtn = e.target.closest('#btnStartTour');
      if (tourBtn) {
        setRole('student');
        startTour();
        return;
      }
      const tourChip = e.target.closest('[data-tour]');
      if (tourChip) {
        const step = tourChip.getAttribute('data-tour');
        if (step) runTourStep(step);
        return;
      }

      const roleBtn = e.target.closest('[data-role-btn]');
      if (roleBtn) {
        const role = roleBtn.getAttribute('data-role-btn');
        if (role) setRole(role);
        return;
      }

      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        const screen = navBtn.getAttribute('data-nav');
        if (screen) setScreen(screen);
        return;
      }

      const modalCloseEl = e.target.closest('[data-modal-close]');
      if (modalCloseEl) { closeModal(); return; }

      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        const action = actionEl.getAttribute('data-action');
        handleAction(action, actionEl, e);
        return;
      }

      if (e.target.closest('#btnCreateSlot')) {
        openCreateSlotModal();
        return;
      }
      if (e.target.closest('#btnImportDemo')) {
        applyImportDemo();
        return;
      }

    });

    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t && t.id === 'teacherPicker') {
        setCurrentTeacher(t.value);
        state.selectedTeacherSlotId = null;
        render();
      }
      if (t && t.id === 'teacherPickerGrades') {
        setCurrentTeacher(t.value);
        state.selectedTeacherSlotId = null;
        render();
      }
      if (t && t.id === 'teacherSlotPicker') {
        state.selectedTeacherSlotId = t.value;
        render();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  function handleAction(action, el) {
    const bookingId = el.getAttribute('data-booking-id');
    const slotId = el.getAttribute('data-slot-id');
    const debtId = el.getAttribute('data-debt-id');
    switch (action) {
      case 'debt-action': {
        const kind = el.getAttribute('data-kind');
        if (kind === 'pick') {
          state.selectedDebtId = debtId ? Number(debtId) : debtId;
          renderStudentDebts();
          // scroll slots into view on mobile
          const slots = $('#studentSlots');
          if (slots) slots.scrollIntoView({behavior:'smooth', block:'nearest'});
        } else if (kind === 'pay') {
          const debt = getDebt(debtId);
          const b = debt ? getActiveBookingForDebt(debt) : null;
          if (b) { state.selectedBookingId = b.id; setScreen('student-payment'); }
        } else if (kind === 'view') {
          const debt = getDebt(debtId);
          const b = debt ? getActiveBookingForDebt(debt) : null;
          if (b) { state.selectedBookingId = b.id; setScreen('student-payment'); }
        }
        break;
      }
      case 'open-payment':
        if (bookingId) { state.selectedBookingId = bookingId; setScreen('student-payment'); }
        break;
      case 'book-slot':
        if (slotId && debtId) bookSlot(slotId, Number(debtId));
        break;
      case 'refresh-payment': {
        const b = getBooking(bookingId);
        if (!b) return;
        if (isPendingPayment(b)) {
          showToast('Статус обновлён: оплата пока не подтверждена менеджером. Ожидайте подтверждения.', 'info');
        } else if (isPaidConfirmed(b)) {
          showToast('Оплата подтверждена. Можно идти на пересдачу.', 'success');
        } else {
          showToast('Статус записи: ' + bookingStatusLabel(b.bookingStatus), 'info');
        }
        render();
        break;
      }
      case 'cancel-booking':
        if (bookingId && confirm('Отменить запись? Слот будет освобождён.')) cancelBooking(bookingId, false);
        break;
      case 'manager-cancel-booking':
        if (bookingId && confirm('Отменить эту запись?')) cancelBooking(bookingId, true);
        break;
      case 'confirm-payment':
        if (bookingId) confirmPayment(bookingId);
        break;
      case 'teacher-open-slot':
        if (slotId) { state.selectedTeacherSlotId = slotId; setScreen('teacher-grades'); }
        break;
      case 'save-grade':
        if (bookingId) saveGrade(bookingId);
        break;
      case 'submit-grade':
        if (bookingId) submitGrade(bookingId);
        break;
      case 'approve-result':
        if (bookingId) approveResult(bookingId);
        break;
      case 'return-result':
        if (bookingId) returnResult(bookingId);
        break;
      case 'mgr-toggle-slot': {
        const s = getSchedule(slotId);
        if (!s) return;
        s.status = s.status === 'published' ? 'closed' : 'published';
        showToast(s.status === 'published' ? 'Слот опубликован.' : 'Слот закрыт.', 'success');
        render();
        break;
      }
      case 'create-slot-submit':
        createSlotFromModal();
        break;
      case 'modal-cancel':
        closeModal();
        break;
      default:
        break;
    }
  }

  // ---------- render root ----------
  function render() {
    // always keep teacher label fresh
    const tLabel = $('#teacherTodayLabel');
    if (tLabel) tLabel.textContent = 'Демо-день';
    renderStudentDebts();
    renderStudentPayment();
    renderTeacherSlots();
    renderTeacherGrades();
    renderManagerSchedule();
    renderManagerRecords();
    renderManagerImport();
    renderManagerResults();
    renderDemoProgress();
    persistState();
  }

  function plural(n, forms) {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return forms[2];
    if (last > 1 && last < 5) return forms[1];
    if (last === 1) return forms[0];
    return forms[2];
  }

  // ---------- init ----------
  function init() {
    bindEvents();
    const saved = loadPersistedState();

    // initial role/screen from markup
    const activeRoleBtn = $('[data-role-btn].is-active');
    const initialRole = (saved && saved.role) || (activeRoleBtn && activeRoleBtn.getAttribute('data-role-btn')) || document.body.getAttribute('data-role') || 'student';
    state.role = initialRole;

    if (saved) {
      if (Array.isArray(saved.debts)) state.debts = saved.debts;
      if (Array.isArray(saved.schedules)) state.schedules = saved.schedules;
      if (Array.isArray(saved.bookings)) state.bookings = saved.bookings;
      if (Array.isArray(saved.importRows)) state.importRows = saved.importRows;
      if (typeof saved.importApplied === 'boolean') state.importApplied = saved.importApplied;
      if (Number.isFinite(saved.nextRefSeq)) state.nextRefSeq = saved.nextRefSeq;
      if (Number.isFinite(saved.nextBookingSeq)) state.nextBookingSeq = saved.nextBookingSeq;
      if (Number.isFinite(saved.nextSlotSeq)) state.nextSlotSeq = saved.nextSlotSeq;
      if (saved.selectedBookingId != null) state.selectedBookingId = saved.selectedBookingId;
      if (saved.selectedTeacherId != null) state.selectedTeacherId = saved.selectedTeacherId;
      if (saved.selectedTeacherSlotId != null) state.selectedTeacherSlotId = saved.selectedTeacherSlotId;
      if (saved.selectedDebtId != null) state.selectedDebtId = saved.selectedDebtId;
    }

    // default selected debt
    const firstDebt = state.debts.find(d => d.studentId === state.currentStudent.id && d.isDebt);
    if (state.selectedDebtId == null) {
      state.selectedDebtId = firstDebt ? firstDebt.id : (state.debts[0] && state.debts[0].id);
    } else {
      const exists = state.debts.some((d) => String(d.id) === String(state.selectedDebtId));
      if (!exists) state.selectedDebtId = firstDebt ? firstDebt.id : (state.debts[0] && state.debts[0].id);
    }
    // pick a teacher
    if (state.selectedTeacherId == null || !state.teachers.some((t) => String(t.id) === String(state.selectedTeacherId))) {
      state.selectedTeacherId = state.teachers[0] ? state.teachers[0].id : null;
    }
    // preselect latest student booking
    if (state.selectedBookingId == null || !state.bookings.some((b) => String(b.id) === String(state.selectedBookingId))) {
      const latest = getLatestBookingForStudent();
      state.selectedBookingId = latest ? latest.id : null;
    }

    // set role (also sets screen + renders)
    const initialScreen = (saved && saved.screen) || roleMeta[initialRole]?.defaultScreen || 'student-debts';
    setRole(initialRole, { screen: initialScreen });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
