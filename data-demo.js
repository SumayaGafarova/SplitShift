// Yalnız Demo (Nümunə) versiyası üçün tam uydurma şirkət və uydurma adlar
(function () {
  const SLOTS = [
    { id: 0, name: "Gündüz növbəsi", short: "Gündüz", time: "08:00 – 17:00", hours: 8 },
    { id: 1, name: "Axşam / Gecə növbəsi", short: "Axşam", time: "17:00 – 01:00", hours: 8 }
  ];

  // Tam uydurma nümunə əməkdaşlar
  const RAW_STAFF = [
    { id: "dm_1", name: "Kərimov Orxan", profession: "Qaynaqçı", dept: "İstehsalat", section: "Qaynaq Sahəsi" },
    { id: "dm_2", name: "Məmmədov Tural", profession: "Qaynaqçı", dept: "İstehsalat", section: "Qaynaq Sahəsi" },
    { id: "dm_3", name: "Həsənov Elşən", profession: "Qaynaqçı", dept: "İstehsalat", section: "Qaynaq Sahəsi" },
    { id: "dm_4", name: "Əhmədov Fuad", profession: "Qaynaqçı", dept: "İstehsalat", section: "Qaynaq Sahəsi" },

    { id: "dm_5", name: "Quliyev Rəşad", profession: "Operator", dept: "Avadanlıq Sexi", section: "Xətt 1" },
    { id: "dm_6", name: "Nəsirov Samir", profession: "Operator", dept: "Avadanlıq Sexi", section: "Xətt 1" },
    { id: "dm_7", name: "Cəfərov Emin", profession: "Operator", dept: "Avadanlıq Sexi", section: "Xətt 2" },

    { id: "dm_8", name: "Babayev Vüqar", profession: "Sürücü", dept: "Logistika", section: "Çatdırılma" },
    { id: "dm_9", name: "Əliyev Nurlan", profession: "Sürücü", dept: "Logistika", section: "Çatdırılma" },

    { id: "dm_10", name: "Süleymanov İlqar", profession: "Gözətçi", dept: "Mühafizə", section: "Giriş Nəzarəti" },
    { id: "dm_11", name: "Vəliyev Rövşən", profession: "Gözətçi", dept: "Mühafizə", section: "Giriş Nəzarəti" },
    { id: "dm_12", name: "Sadıqov Anar", profession: "Gözətçi", dept: "Mühafizə", section: "Ərazi" },

    { id: "dm_13", name: "Hüseynova Gülnar", profession: "Xadimə", dept: "Təsərrüfat", section: "Bina daxili" },
    { id: "dm_14", name: "Rəhimova Aynur", profession: "Nəzarətçi", dept: "İdarəetmə", section: "Növbə Təsdiqi", isSupervisor: true }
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

    const shifts = [];
    let sCounter = 1;
    employees.forEach((emp, idx) => {
      // Hər işçinin həftədə 5 iş günü, müxtəlif 2 istirahət günü (əvəzləmə mümkün olsun deyə)
      const rest1 = idx % 7;
      const rest2 = (idx + 1) % 7;
      for (let d = 0; d < 7; d++) {
        if (d !== rest1 && d !== rest2) {
          const slot = emp.profession === "Gözətçi" && d % 2 === 1 ? 1 : 0;
          shifts.push({ id: `ds_${sCounter++}`, empId: emp.id, day: d, slot });
        }
      }
    });

    const orxanShift = shifts.find((s) => s.empId === "dm_1" && s.day === 4) || shifts.find((s) => s.empId === "dm_1");
    const ilqarShift = shifts.find((s) => s.empId === "dm_10" && s.day === 3) || shifts.find((s) => s.empId === "dm_10");
    const resadShift = shifts.find((s) => s.empId === "dm_5" && s.day === 2) || shifts.find((s) => s.empId === "dm_5");

    const requests = [];
    if (orxanShift) {
      requests.push({
        id: "req_dm_1",
        shiftId: orxanShift.id,
        fromEmpId: "dm_1", // Kərimov Orxan (Qaynaqçı)
        toEmpId: null,
        tradeShiftId: null,
        note: "Şəxsi işimlə əlaqədar cümə günü əvəzçi qaynaqçı axtarıram",
        type: "drop",
        status: "Open",
        createdAt: "Bu gün 09:45"
      });
    }
    if (ilqarShift) {
      requests.push({
        id: "req_dm_2",
        shiftId: ilqarShift.id,
        fromEmpId: "dm_10", // Süleymanov İlqar (Gözətçi)
        toEmpId: null,
        tradeShiftId: null,
        note: "Ailə tədbiri var, əvəz etmək istəyən gözətçi varmı?",
        type: "drop",
        status: "Open",
        createdAt: "Bu gün 11:10"
      });
    }
    if (resadShift) {
      requests.push({
        id: "req_dm_3",
        shiftId: resadShift.id,
        fromEmpId: "dm_5", // Quliyev Rəşad (Operator)
        toEmpId: "dm_6",   // Nəsirov Samir (Operator)
        tradeShiftId: null,
        note: "Nəsirov Samir əvəz etməyə razılıq verdi",
        type: "drop",
        status: "Pending",
        createdAt: "Dünən 17:30"
      });
    }

    const notifications = [
      {
        id: "n_dm_1",
        toEmpId: "dm_2",
        title: "Qaynaqçı Növbə Sorğusu",
        text: "Kərimov Orxan Cümə növbəsi üçün əvəzçi axtarır. Sizin uyğun vaxtınıza düşür!",
        time: "30 dəq əvvəl",
        read: false
      },
      {
        id: "n_dm_2",
        toEmpId: "dm_14",
        title: "Təsdiq Gözləyən Dəyişim",
        text: "Quliyev Rəşad → Nəsirov Samir (Operator) növbə dəyişimi təsdiq gözləyir.",
        time: "1 saat əvvəl",
        read: false
      }
    ];

    return { employees, shifts, requests, notifications };
  }

  window.SPLITSHIFT_COMPANIES = window.SPLITSHIFT_COMPANIES || {};
  window.SPLITSHIFT_COMPANIES["demo"] = {
    id: "demo",
    name: '"Nümunə İstehsalat" MMC (Demo)',
    sector: "Nümunə Şirkət • İstehsalat, Logistika və Mühafizə",
    subtitle: "İşçilər üçün Peşə üzrə Növbə Mübadiləsi — Demo Versiya",
    defaultUserId: "dm_2", // Məmmədov Tural (Qaynaqçı)
    slots: SLOTS,
    departments: ["Hamısı", "İstehsalat", "Avadanlıq Sexi", "Logistika", "Mühafizə", "Təsərrüfat", "İdarəetmə"],
    buildInitialState
  };
  window.SPLITSHIFT_ACTIVE_COMPANY_ID = window.SPLITSHIFT_ACTIVE_COMPANY_ID || "demo";
})();
