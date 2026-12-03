// Yalnız "Lerik Broyler" MMC şirkətinə məxsus təcrid olunmuş məlumat bazası
(function () {
  const SLOTS = [
    { id: 0, name: "Gündüz növbəsi", short: "Gündüz", time: "08:00 – 18:00", hours: 9 },
    { id: 1, name: "Gecə növbəsi", short: "Gecə", time: "20:00 – 08:00", hours: 11 }
  ];

  // Şəkillərdəki cədvəllərdən dəqiq siyahı
  const RAW_STAFF = [
    // --- Kəsim Sexi Günamuz: Xadimə, Qəssab, Yuyucu ---
    { id: "lb_1", name: "Əsgərova Ələmzar", profession: "Xadimə", dept: "Kəsim Günamuz", section: "Xadimə, Qəssab, Yuyucu" },
    { id: "lb_2", name: "Bayramov Elçin", profession: "Qəssab", dept: "Kəsim Günamuz", section: "Xadimə, Qəssab, Yuyucu" },
    { id: "lb_3", name: "Nuriyev Müqabil", profession: "Su Xətdi", dept: "Kəsim Günamuz", section: "Xadimə, Qəssab, Yuyucu" },
    { id: "lb_4", name: "Əliyev Pərviz", profession: "Yuyucu", dept: "Kəsim Günamuz", section: "Xadimə, Qəssab, Yuyucu" },
    { id: "lb_5", name: "Qəribov Məmməd", profession: "Sürücü", dept: "Kəsim Günamuz", section: "Xadimə, Qəssab, Yuyucu" },

    // --- Kəsim Sexi Günamuz: Canlı Qəbul ---
    { id: "lb_6", name: "Sadətova İlhamə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Canlı Qəbul" },
    { id: "lb_7", name: "Rəhimov Zamin", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Canlı Qəbul" },
    { id: "lb_8", name: "Məmmədova Vüsalə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Canlı Qəbul" },
    { id: "lb_9", name: "Hüseynova Lalə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Canlı Qəbul" },
    { id: "lb_10", name: "Mirzəyev Asif", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Canlı Qəbul" },
    { id: "lb_11", name: "Bayramov Balaxan", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Canlı Qəbul" },
    { id: "lb_12", name: "Rəhimov Zamin", profession: "Render", dept: "Kəsim Günamuz", section: "Canlı Qəbul" },
    { id: "lb_13", name: "Ağayeva Səyidə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Canlı Qəbul" },

    // --- Kəsim Sexi Günamuz: İç Alma ---
    { id: "lb_14", name: "İsayeva Qızılgül", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_15", name: "Nəzərova Təzəgül", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_16", name: "Paşayeva Leyli", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_17", name: "Babayeva Vəsilə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_18", name: "Ağayeva Günel", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_19", name: "Qüdrətova Səmilə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_20", name: "Qudrətova Kamalə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_21", name: "Nehmətova Mahizə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_22", name: "Mirzəyeva Qəmər", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_23", name: "Nehmətova Pərvanə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_24", name: "Muradova Azadə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_25", name: "Hüseynova Elnaz", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_26", name: "Şahbazova Sahibə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_27", name: "Salayeva Əzizə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_28", name: "Nehmətova Ülkər", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_29", name: "Nehmətova Ülviyə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_30", name: "Nehmətova Natavan", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_31", name: "Muradova Sadagül", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_32", name: "Qafarova Gülay", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_33", name: "Həsənova Zəminə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_34", name: "Hüseynova Günel", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_35", name: "Hüseynova Naziyyə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },
    { id: "lb_36", name: "Bayramov Elçin", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "İç Alma" },

    // --- Kəsim Sexi Günamuz: Paketləmə ---
    { id: "lb_37", name: "Nəcəfova Fəridə", profession: "Nəzarətçi", dept: "Kəsim Günamuz", section: "Paketləmə", isSupervisor: true },
    { id: "lb_38", name: "Əmirova Məhbubə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_39", name: "Rzayeva Lütviyə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_40", name: "Məmmədova Gülzadə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_41", name: "Mirzəyeva Ağanisə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_42", name: "Məmmədova Kamalə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_43", name: "Kərimova Məlahət", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_44", name: "Ağayeva Gülnaz", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_45", name: "Qafarova Mahirə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_46", name: "Sultanova Zəminə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_47", name: "Əliyeva Nazilə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_48", name: "Əmirova Mahizər", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_49", name: "Quliyeva İradə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_50", name: "Baxşıyeva Sevil", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_51", name: "Bəliyeva Aygül", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_52", name: "Əliyeva Əsli", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_53", name: "Nəsirova Gülzar", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_54", name: "Quliyeva Nəsibə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_55", name: "Ağayeva Yeganə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_56", name: "Nəzərova Aynur", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_57", name: "Quliyev Xəqani", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_58", name: "Əliyeva Fatimə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },
    { id: "lb_59", name: "İbrahimova Pakizə", profession: "Fəhlə", dept: "Kəsim Günamuz", section: "Paketləmə" },

    // --- Ferma (Küməs) ---
    { id: "lb_60", name: "İsamyilov Ceyhun", profession: "Nəzarətçi", dept: "Ferma", section: "Küməs", isSupervisor: true },
    { id: "lb_61", name: "Mürşüdov Hüseyn", profession: "Mexanik", dept: "Ferma", section: "Küməs" },
    { id: "lb_62", name: "Səfərov Ruslan", profession: "Briqadir", dept: "Ferma", section: "Küməs", isSupervisor: true },
    { id: "lb_63", name: "Titayeva Nazlı", profession: "Cücə baxan", dept: "Ferma", section: "Küməs" },
    { id: "lb_64", name: "Şahverdiyeva Laləzar", profession: "Cücə baxan gecə", dept: "Ferma", section: "Küməs" },
    { id: "lb_65", name: "Əliyeva Aybəniz", profession: "Cücə baxan", dept: "Ferma", section: "Küməs" },
    { id: "lb_66", name: "Əliyeva Sevil", profession: "Cücə baxan", dept: "Ferma", section: "Küməs" },
    { id: "lb_67", name: "Hüseynova Nəsibə", profession: "Cücə baxan gecə", dept: "Ferma", section: "Küməs" },
    { id: "lb_68", name: "Rüstəmova Aygün", profession: "Fəhlə", dept: "Ferma", section: "Küməs" },
    { id: "lb_69", name: "Mirzəyeva Könül", profession: "Fəhlə", dept: "Ferma", section: "Küməs" },
    { id: "lb_70", name: "Əliyeva Kəbirə", profession: "Fəhlə", dept: "Ferma", section: "Küməs" },
    { id: "lb_71", name: "Əmirova Xuraman", profession: "Fəhlə", dept: "Ferma", section: "Küməs" },
    { id: "lb_72", name: "Əliyeva Nəzakət", profession: "Fəhlə", dept: "Ferma", section: "Küməs" },
    { id: "lb_73", name: "Mirzəyeva Dilarə", profession: "Fəhlə", dept: "Ferma", section: "Küməs" },
    { id: "lb_74", name: "Cahangirov Naib", profession: "Traktorist", dept: "Ferma", section: "Küməs" },

    // --- İnkubator ---
    { id: "lb_75", name: "Nəcəfov Adil", profession: "Operator", dept: "İnkubator", section: "İnkubator" },
    { id: "lb_76", name: "Şahverdiyev Nahid", profession: "Operator Köməkçisi", dept: "İnkubator", section: "İnkubator" },
    { id: "lb_77", name: "Ağayev Aydın", profession: "Sürücü", dept: "İnkubator", section: "İnkubator" },
    { id: "lb_78", name: "Şərbətova Xatirə", profession: "Fəhlə", dept: "İnkubator", section: "İnkubator" },
    { id: "lb_79", name: "Məmmədova Lətifə", profession: "Fəhlə", dept: "İnkubator", section: "İnkubator" },
    { id: "lb_80", name: "Əmrayeva Kürsüm", profession: "Fəhlə", dept: "İnkubator", section: "İnkubator" },
    { id: "lb_81", name: "Rəhimova Zeynəb", profession: "Fəhlə", dept: "İnkubator", section: "İnkubator" },
    { id: "lb_82", name: "Rüstəmova İlhamə", profession: "Fəhlə", dept: "İnkubator", section: "İnkubator" },
    { id: "lb_83", name: "Aslanov Hüseyn", profession: "Təyin edilməyib", dept: "İnkubator", section: "İnkubator" },

    // --- Mühafizə ---
    { id: "lb_84", name: "Səfərov Səbuhi", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" },
    { id: "lb_85", name: "Şahverdiyev Bəhruz", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" },
    { id: "lb_86", name: "Fərəcov Sultan", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" },
    { id: "lb_87", name: "Nəsirov Şahverən", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" },
    { id: "lb_88", name: "Əliyev Elcan", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" },
    { id: "lb_89", name: "Cabbarov Mahir", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" },
    { id: "lb_90", name: "Qurbanov Diyar", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" },
    { id: "lb_91", name: "Məmmədli Yəhya", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" },
    { id: "lb_92", name: "Zeynalov Seyran", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" },
    { id: "lb_93", name: "Nuriyev Ramil", profession: "Gözətçi", dept: "Mühafizə", section: "Mühafizə" }
  ];

  function buildInitialState() {
    const employees = RAW_STAFF.map((w, idx) => {
      const isNightOnly = w.profession === "Cücə baxan gecə";
      const isSecurity = w.profession === "Gözətçi";
      const avail = [];
      for (let d = 0; d < 7; d++) {
        if (isSecurity) {
          avail.push(`${d}-0`, `${d}-1`);
        } else if (isNightOnly) {
          avail.push(`${d}-1`);
        } else {
          avail.push(`${d}-0`);
        }
      }
      // Bir neçə nəfərin şəxsi qrafikində müəyyən günləri məşğul göstərək (realistik demo üçün)
      if (w.id === "lb_85") {
        // Bəhruz (Gözətçi) yalnız Bazar günü məşğuldur, qalan günlər sərbəstdir
        const i = avail.indexOf("6-1");
        if (i > -1) avail.splice(i, 1);
      }
      return {
        ...w,
        targetHours: isSecurity ? 44 : 45,
        avail
      };
    });

    const shifts = [];
    let sCounter = 1;
    employees.forEach((emp, idx) => {
      if (emp.profession === "Gözətçi") {
        // 10 gözətçinin növbəli gündüz və gecə cədvəli (hər gün istirahətdə olanlar var ki, əvəzləmə mümkün olsun)
        const secIndex = idx - 83; // 0..9
        for (let d = 0; d < 7; d++) {
          const cycle = (d + secIndex) % 5;
          if (cycle === 0 || cycle === 1) {
            shifts.push({ id: `s_${sCounter++}`, empId: emp.id, day: d, slot: 0 });
          } else if (cycle === 2 || cycle === 3) {
            shifts.push({ id: `s_${sCounter++}`, empId: emp.id, day: d, slot: 1 });
          }
          // cycle === 4 -> istirahət günü (əvəzləməyə uyğundur)
        }
      } else if (emp.profession === "Cücə baxan gecə") {
        // 2 gecə işçisi növbələşir
        const nightIdx = emp.id === "lb_64" ? 0 : 1;
        for (let d = 0; d < 7; d++) {
          if ((d + nightIdx) % 2 === 0 || d === 2) {
            shifts.push({ id: `s_${sCounter++}`, empId: emp.id, day: d, slot: 1 });
          }
        }
      } else {
        // Digər əməkdaşlar: həftədə 5 gün iş, 2 gün (fərqli günlərdə) istirahət
        const restDay1 = idx % 7;
        const restDay2 = (idx + 1) % 7;
        for (let d = 0; d < 7; d++) {
          if (d !== restDay1 && d !== restDay2) {
            shifts.push({ id: `s_${sCounter++}`, empId: emp.id, day: d, slot: 0 });
          }
        }
      }
    });

    // Hazır nümunə sorğular (eyni peşə daxilində!)
    const sebuhiShift = shifts.find(s => s.empId === "lb_84" && s.slot === 1) || shifts.find(s => s.empId === "lb_84");
    const ilhameShift = shifts.find(s => s.empId === "lb_6" && s.day === 4) || shifts.find(s => s.empId === "lb_6");
    const nazliShift = shifts.find(s => s.empId === "lb_63" && s.day === 3) || shifts.find(s => s.empId === "lb_63");

    const requests = [];
    if (sebuhiShift) {
      requests.push({
        id: "req_lb_1",
        shiftId: sebuhiShift.id,
        fromEmpId: "lb_84", // Səfərov Səbuhi (Gözətçi)
        toEmpId: null,
        tradeShiftId: null,
        note: "Ailə məsələsi ilə bağlı əvəzçi gözətçi axtarıram",
        type: "drop",
        status: "Open",
        createdAt: "Bu gün 09:15"
      });
    }
    if (ilhameShift) {
      requests.push({
        id: "req_lb_2",
        shiftId: ilhameShift.id,
        fromEmpId: "lb_6", // Sadətova İlhamə (Fəhlə - Canlı Qəbul)
        toEmpId: null,
        tradeShiftId: null,
        note: "Həkim qəbuluna görə cümə günü növbəmi ötürmək istəyirəm",
        type: "drop",
        status: "Open",
        createdAt: "Bu gün 10:40"
      });
    }
    if (nazliShift) {
      requests.push({
        id: "req_lb_3",
        shiftId: nazliShift.id,
        fromEmpId: "lb_63", // Titayeva Nazlı (Cücə baxan)
        toEmpId: "lb_65",   // Əliyeva Aybəniz (Cücə baxan)
        tradeShiftId: null,
        note: "Aybəniz əvəz etməyə razılaşdı",
        type: "drop",
        status: "Pending",
        createdAt: "Dünən 17:20"
      });
    }

    const notifications = [
      {
        id: "n_lb_1",
        toEmpId: "lb_85",
        title: "Eyni Peşədən Növbə Sorğusu (Gözətçi)",
        text: "Səfərov Səbuhi Gözətçi növbəsi üçün əvəzçi axtarır. Sizin uyğun vaxtınıza düşür!",
        time: "1 saat əvvəl",
        read: false
      },
      {
        id: "n_lb_2",
        toEmpId: "lb_62",
        title: "Təsdiq Gözləyən Dəyişim (Ferma)",
        text: "Titayeva Nazlı → Əliyeva Aybəniz (Cücə baxan) əvəzləməsi təsdiq gözləyir.",
        time: "3 saat əvvəl",
        read: false
      },
      {
        id: "n_lb_3",
        toEmpId: "lb_84",
        title: "Sorğunuz Qəbul Edildi",
        text: "Növbə sorğunuz yalnız Gözətçi vəzifəsində olan həmkarlarınıza göndərildi.",
        time: "1 saat əvvəl",
        read: true
      }
    ];

    return { employees, shifts, requests, notifications };
  }

  window.SPLITSHIFT_COMPANIES = window.SPLITSHIFT_COMPANIES || {};
  window.SPLITSHIFT_COMPANIES["lerik-broyler"] = {
    id: "lerik-broyler",
    name: '"Lerik Broyler" MMC',
    sector: "Quşçuluq, Kəsim Sexi, İnkubator və Mühafizə",
    subtitle: "Əməkdaşların Peşə üzrə Növbə Mübadiləsi Portalı",
    defaultUserId: "lb_84", // Səfərov Səbuhi (Gözətçi) - demo üçün dərhal çoxlu həmkarı görünür
    slots: SLOTS,
    departments: ["Hamısı", "Kəsim Günamuz", "Ferma", "İnkubator", "Mühafizə"],
    buildInitialState
  };
  window.SPLITSHIFT_ACTIVE_COMPANY_ID = window.SPLITSHIFT_ACTIVE_COMPANY_ID || "lerik-broyler";
})();
