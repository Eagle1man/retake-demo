// Mock-данные для статической демо-версии сервиса пересдач.
// Единственная точка экспорта: window.DEMO_DATA
(function () {
  "use strict";

  var demoNow = new Date();
  var deadline24h = new Date(demoNow.getTime() + 24 * 60 * 60 * 1000);

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function formatDateTime(d) {
    return (
      pad(d.getDate()) +
      "." +
      pad(d.getMonth() + 1) +
      "." +
      d.getFullYear() +
      " " +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes())
    );
  }

  var teachers = [
    { id: 201, name: "Петрова Елена Сергеевна" },
    { id: 202, name: "Сидоров Алексей Николаевич" }
  ];

  var currentStudent = {
    id: 101,
    name: "Иванов Иван Иванович",
    login: "st_ivanov",
    group: "ПИ-31"
  };

  var students = [currentStudent];

  var debts = [
    {
      id: 1,
      studentId: 101,
      discipline: "Базы данных",
      disciplineId: "D-DB",
      controlType: "Экзамен",
      semester: "3 семестр (2025/2026)",
      currentGrade: "2",
      isDebt: true,
      ctsId: "CTS-DB-31-2026"
    },
    {
      id: 2,
      studentId: 101,
      discipline: "Веб-программирование",
      disciplineId: "D-WEB",
      controlType: "Экзамен",
      semester: "3 семестр (2025/2026)",
      currentGrade: "2",
      isDebt: true,
      ctsId: "CTS-WEB-31-2026"
    },
    {
      id: 3,
      studentId: 101,
      discipline: "Физическая культура",
      disciplineId: "D-PE",
      controlType: "Зачёт",
      semester: "3 семестр (2025/2026)",
      currentGrade: "Незачёт",
      isDebt: true,
      ctsId: "CTS-PE-31-2026"
    }
  ];

  var schedules = [
    {
      id: "S-001",
      date: "2026-12-10",
      time: "10:00",
      datetime: "2026-12-10 10:00",
      room: "ауд. 305",
      teacherId: 201,
      teacherName: "Петрова Елена Сергеевна",
      discipline: "Базы данных",
      disciplineId: "D-DB",
      controlType: "Экзамен",
      group: "ПИ-31",
      capacity: 12,
      taken: 5,
      status: "published",
      ctsId: "CTS-DB-31-2026"
    },
    {
      id: "S-002",
      date: "2026-12-12",
      time: "14:30",
      datetime: "2026-12-12 14:30",
      room: "ауд. 305",
      teacherId: 201,
      teacherName: "Петрова Елена Сергеевна",
      discipline: "Базы данных",
      disciplineId: "D-DB",
      controlType: "Экзамен",
      group: "ПИ-31",
      capacity: 12,
      taken: 11,
      status: "published",
      ctsId: "CTS-DB-31-2026"
    },
    {
      id: "S-003",
      date: "2026-12-11",
      time: "12:00",
      datetime: "2026-12-11 12:00",
      room: "ауд. 412",
      teacherId: 202,
      teacherName: "Сидоров Алексей Николаевич",
      discipline: "Веб-программирование",
      disciplineId: "D-WEB",
      controlType: "Экзамен",
      group: "ПИ-31",
      capacity: 10,
      taken: 3,
      status: "published",
      ctsId: "CTS-WEB-31-2026"
    },
    {
      id: "S-004",
      date: "2026-12-13",
      time: "09:00",
      datetime: "2026-12-13 09:00",
      room: "спортзал №1",
      teacherId: 202,
      teacherName: "Сидоров Алексей Николаевич",
      discipline: "Физическая культура",
      disciplineId: "D-PE",
      controlType: "Зачёт",
      group: "ПИ-31",
      capacity: 20,
      taken: 8,
      status: "published",
      ctsId: "CTS-PE-31-2026"
    },
    {
      id: "S-005",
      date: "2026-12-15",
      time: "16:00",
      datetime: "2026-12-15 16:00",
      room: "ауд. 412",
      teacherId: 202,
      teacherName: "Сидоров Алексей Николаевич",
      discipline: "Веб-программирование",
      disciplineId: "D-WEB",
      controlType: "Экзамен",
      group: "ПИ-31",
      capacity: 10,
      taken: 10,
      status: "published",
      ctsId: "CTS-WEB-31-2026"
    }
  ];

  var bookings = [
    {
      id: "B-001",
      scheduleId: "S-001",
      student: {
        id: 101,
        name: "Иванов Иван Иванович",
        login: "st_ivanov",
        group: "ПИ-31"
      },
      discipline: "Базы данных",
      disciplineId: "D-DB",
      controlType: "Экзамен",
      teacher: "Петрова Елена Сергеевна",
      teacherId: 201,
      datetime: "2026-12-10 10:00",
      room: "ауд. 305",
      paymentRef: "RT-2026-000241",
      amount: 500,
      bookingStatus: "pending_payment",
      orderStatus: "awaiting_payment",
      grade: null,
      resultStatus: null,
      createdAt: formatDateTime(demoNow),
      deadline: formatDateTime(deadline24h),
      deadlineISO: deadline24h.toISOString()
    },
    {
      id: "B-002",
      scheduleId: "S-003",
      student: {
        id: 101,
        name: "Иванов Иван Иванович",
        login: "st_ivanov",
        group: "ПИ-31"
      },
      discipline: "Веб-программирование",
      disciplineId: "D-WEB",
      controlType: "Экзамен",
      teacher: "Сидоров Алексей Николаевич",
      teacherId: 202,
      datetime: "2026-12-11 12:00",
      room: "ауд. 412",
      paymentRef: "RT-2026-000238",
      amount: 500,
      bookingStatus: "confirmed",
      orderStatus: "paid",
      grade: null,
      resultStatus: "awaiting_grade",
      createdAt: "05.12.2026 09:15",
      deadline: "06.12.2026 09:15",
      deadlineISO: "2026-12-06T09:15:00.000Z"
    }
  ];

  var importRows = [
    {
      rowNumber: 1,
      orderRef: "RT-2026-000241",
      amount: 500,
      currency: "RUB",
      status: "Завершен",
      paidAt: "06.12.2026 10:42",
      student: "Иванов Иван Иванович",
      matchResult: "matched",
      note: "Оплата найдена, сумма и номер совпадают"
    },
    {
      rowNumber: 2,
      orderRef: "RT-2026-000299",
      amount: 500,
      currency: "RUB",
      status: "Завершен",
      paidAt: "06.12.2026 10:55",
      student: "—",
      matchResult: "not_found",
      note: "Бронь с таким номером не найдена"
    },
    {
      rowNumber: 3,
      orderRef: "RT-2026-000238",
      amount: 400,
      currency: "RUB",
      status: "Завершен",
      paidAt: "06.12.2026 11:03",
      student: "Иванов Иван Иванович",
      matchResult: "amount_mismatch",
      note: "Сумма не совпадает (ожидалось 500 ₽)"
    },
    {
      rowNumber: 4,
      orderRef: "RT-2026-000241",
      amount: 500,
      currency: "RUB",
      status: "Не оплачен",
      paidAt: "",
      student: "Иванов Иван Иванович",
      matchResult: "not_paid",
      note: "Дубликат или платёж не завершён"
    }
  ];

  window.DEMO_DATA = {
    config: {
      amount: 500,
      currency: "RUB",
      holdHours: 24,
      bankLink: "https://securepayecom.com/sc/FvWPzZspfGpOcLQQ",
      testBankLink: "https://securepayecom.com/sc/MvDHbwmHzGCeRNdx"
    },
    currentStudent: currentStudent,
    students: students,
    teachers: teachers,
    debts: debts,
    schedules: schedules,
    bookings: bookings,
    importRows: importRows,
    gradeScale: {
      "Экзамен": ["5", "4", "3", "2"],
      "Зачёт": ["1", "0"],
      exam: ["5", "4", "3", "2"],
      credit: ["1", "0"]
    }
  };
})();
