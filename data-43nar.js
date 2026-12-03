// Yalnız "43 Nar" MMC (Günəş panelləri) şirkətinə məxsus təcrid olunmuş məlumat bazası
(function () {
  const SLOTS = [
    { id: 0, name: "Gündüz növbəsi", short: "Gündüz", time: "08:30 – 17:30", hours: 8 },
    { id: 1, name: "Axşam / Servis növbəsi", short: "Axşam", time: "14:00 – 22:00", hours: 8 }
  ];

  const RAW_STAFF = [
    { id: "nar_1", name: "Əliyev Mahir Məzahir", profession: "Çilingər", dept: "Günəş Panelləri Montaj və Servis", section: "Sahə Briqadası", isSupervisor: true },
    { id: "nar_2", name: "Akif Aslanov Oruc oğlu", profession: "Çilingər", dept: "Günəş Panelləri Montaj və Servis", section: "Sahə Briqadası" },
    { id: "nar_3", name: "Seyran Qafarov Miri oğlu", profession: "Çilingər", dept: "Günəş Panelləri Montaj və Servis", section: "Sahə Briqadası" },
    { id: "nar_4", name: "Vasif Bağırov Mayis oğlu", profession: "Çilingər", dept: "Günəş Panelləri Montaj və Servis", section: "Sahə Briqadası" }
  ];

  function buildInitialState() {
    const employees = RAW_STAFF.map((w) => {
      const avail = [];
      for (let d = 0; d < 7; d++) {
        avail.push(`${d}-0`, `${d}-1`);
      }
      return {
        ...w,
        targetHours: 40,
        avail
      };
    });

    // 4 çilingər arasında növbəli həftəlik qrafik (hər gün 2-3 nəfər işləyir, digər çilingər sərbəst olur ki, əvəzləmə mümkün olsun)
    const schedulePlan = {
      nar_1: [0, 1, 2, 3, 4],       // B.e – Cümə (Gündüz)
      nar_2: [1, 2, 3, 4, 5],       // Ç.a – Şənbə (Gündüz)
      nar_3: [0, 2, 4, 5, 6],       // B.e, Ç, C, Ş, B (növbəli)
      nar_4: [0, 1, 3, 5, 6]        // B.e, Ç.a, C.a, Ş, B (növbəli)
    };

    const shifts = [];
    let sCounter = 1;
    employees.forEach((emp, idx) => {
      const days = schedulePlan[emp.id] || [0, 1, 2, 3, 4];
      days.forEach((d) => {
        const slot = (idx >= 2 && (d === 5 || d === 6)) ? 1 : 0;
        shifts.push({ id: `ns_${sCounter++}`, empId: emp.id, day: d, slot });
      });
    });

    const mahirThu = shifts.find(s => s.empId === "nar_1" && s.day === 3) || shifts[3];
    const akifFri = shifts.find(s => s.empId === "nar_2" && s.day === 4) || shifts[6];

    const requests = [
      {
        id: "req_nar_1",
        shiftId: mahirThu.id,
        fromEmpId: "nar_1", // Əliyev Mahir Məzahir
        toEmpId: null,
        tradeShiftId: null,
        note: "Cümə axşamı şəxsi işimə görə əvəzləmə lazımdır (istənilən çilingər həmkarım götürə bilər)",
        type: "drop",
        status: "Open",
        createdAt: "Bu gün 09:30"
      },
      {
        id: "req_nar_2",
        shiftId: akifFri.id,
        fromEmpId: "nar_2", // Akif Aslanov Oruc oğlu
        toEmpId: "nar_4",   // Vasif Bağırov Mayis oğlu
        tradeShiftId: null,
        note: "Vasif bu növbəni əvəz etməyə razılıq verdi",
        type: "drop",
        status: "Pending",
        createdAt: "Dünən 18:10"
      }
    ];

    const notifications = [
      {
        id: "n_nar_1",
        toEmpId: "nar_3",
        title: "Çilingər Növbə Sorğusu",
        text: "Əliyev Mahir Məzahir Cümə axşamı növbəsi üçün əvəzçi çilingər axtarır. Siz həmin gün sərbəstsiniz!",
        time: "45 dəq əvvəl",
        read: false
      },
      {
        id: "n_nar_2",
        toEmpId: "nar_1",
        title: "Təsdiq Gözləyən Dəyişim",
        text: "Akif Aslanov Oruc oğlu → Vasif Bağırov Mayis oğlu (Çilingər) növbə dəyişimi təsdiq gözləyir.",
        time: "2 saat əvvəl",
        read: false
      }
    ];

    return { employees, shifts, requests, notifications };
  }

  window.SPLITSHIFT_COMPANIES = window.SPLITSHIFT_COMPANIES || {};
  window.SPLITSHIFT_COMPANIES["43-nar"] = {
    id: "43-nar",
    name: '"43 Nar" MMC',
    sector: "Günəş Panelləri və Texniki Xidmət",
    subtitle: "Çilingər Heyətinin Növbə Mübadiləsi Portalı",
    defaultUserId: "nar_3", // Seyran Qafarov Miri oğlu
    slots: SLOTS,
    departments: ["Hamısı"],
    buildInitialState
  };
  window.SPLITSHIFT_ACTIVE_COMPANY_ID = window.SPLITSHIFT_ACTIVE_COMPANY_ID || "43-nar";
})();
