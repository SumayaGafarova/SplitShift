// Yalnız "Kaspi Yildiz" şirkətinə məxsus təcrid olunmuş məlumat bazası
(function () {
  const SLOTS = [
    { id: 0, name: "Gündüz növbəsi", short: "Gündüz", time: "08:00 – 17:00", hours: 8 },
    { id: 1, name: "Axşam / İkinci növbə", short: "Axşam", time: "16:00 – 00:00", hours: 8 }
  ];

  const RAW_STAFF = [
    { id: "ky_1", name: "Baxşıyev Bəxtiyar", profession: "Tormacı", dept: "İstehsalat", section: "Mexaniki emal" },

    { id: "ky_2", name: "Ağayev Malik", profession: "Çilingər", dept: "İstehsalat", section: "Çilingər sahəsi" },
    { id: "ky_3", name: "Babayev Çingiz", profession: "Çilingər", dept: "İstehsalat", section: "Çilingər sahəsi" },

    { id: "ky_4", name: "Quliyev Qiyas", profession: "Fəhlə", dept: "İstehsalat", section: "Ümumi sahə" },
    { id: "ky_5", name: "Əhmədov Bulud", profession: "Fəhlə", dept: "İstehsalat", section: "Ümumi sahə" },

    { id: "ky_6", name: "Quliyev Əbiş", profession: "Qablaşdırıcı", dept: "Anbar və Qablaşdırma", section: "Qablaşdırma" },

    { id: "ky_7", name: "Rəhimov Yadi", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },
    { id: "ky_8", name: "Dünyamalıyev Səbuhi", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },
    { id: "ky_9", name: "Rzayev Elçin", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },
    { id: "ky_10", name: "İsmayılov Alyar", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },
    { id: "ky_11", name: "Dünyamalıyev Zaur", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },
    { id: "ky_12", name: "Əliyev Nurəli", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },
    { id: "ky_13", name: "Əhmədov Cəfər", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },
    { id: "ky_14", name: "Əliyev Vasif", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },
    { id: "ky_15", name: "Axundov Əli", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },
    { id: "ky_16", name: "Talıbov Elvin", profession: "Qaynaqçı", dept: "Qaynaq Sexi", section: "Qaynaq" },

    { id: "ky_17", name: "İmanov Akif", profession: "Operator", dept: "İstehsalat", section: "Avadanlıq" },
    { id: "ky_18", name: "İmanov Rakif", profession: "Operator", dept: "İstehsalat", section: "Avadanlıq" },

    { id: "ky_19", name: "Yusifov Faiq", profession: "Rəngsaz", dept: "Boya Sexi", section: "Rəngləmə" },
    { id: "ky_20", name: "Dadaşov Hacı", profession: "Rəngsaz", dept: "Boya Sexi", section: "Rəngləmə" },

    { id: "ky_21", name: "Alicanov Şəadət", profession: "Təhlükəsizlik nəzarətçisi", dept: "Əməyin Mühafizəsi", section: "Nəzarət", isSupervisor: true }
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
      if (emp.profession === "Qaynaqçı") {
        // 10 qaynaqçı növbəli şəkildə (Gündüz və Axşam, müxtəlif istirahət günləri)
        const wIdx = idx - 6; // 0..9
        for (let d = 0; d < 7; d++) {
          const cycle = (d + wIdx) % 6;
          if (cycle === 0 || cycle === 1 || cycle === 2) {
            shifts.push({ id: `ks_${sCounter++}`, empId: emp.id, day: d, slot: 0 });
          } else if (cycle === 3 || cycle === 4) {
            shifts.push({ id: `ks_${sCounter++}`, empId: emp.id, day: d, slot: 1 });
          }
          // cycle === 5 -> istirahət günü (əvəzləmə üçün sərbəst)
        }
      } else {
        // Digər peşələr üçün həftədə 5 gün iş, 2 gün fərqli istirahət (məs. 2 çilingər, 2 operator, 2 rəngsaz, 2 fəhlə bir-birini əvəz edə bilsin)
        const rest1 = idx % 2 === 0 ? 5 : 6; // Şənbə və ya Bazar
        const rest2 = idx % 2 === 0 ? 6 : 0; // Bazar və ya B.e
        for (let d = 0; d < 7; d++) {
          if (d !== rest1 && d !== rest2) {
            shifts.push({ id: `ks_${sCounter++}`, empId: emp.id, day: d, slot: 0 });
          }
        }
      }
    });

    const yadiShift = shifts.find((s) => s.empId === "ky_7" && s.day === 4) || shifts.find((s) => s.empId === "ky_7");
    const faiqShift = shifts.find((s) => s.empId === "ky_19" && s.day === 3) || shifts.find((s) => s.empId === "ky_19");
    const malikShift = shifts.find((s) => s.empId === "ky_2" && s.day === 2) || shifts.find((s) => s.empId === "ky_2");

    const requests = [];
    if (yadiShift) {
      requests.push({
        id: "req_ky_1",
        shiftId: yadiShift.id,
        fromEmpId: "ky_7", // Rəhimov Yadi (Qaynaqçı)
        toEmpId: null,
        tradeShiftId: null,
        note: "Şəxsi işimə görə cümə günü növbəmi ötürmək istəyirəm (yalnız qaynaqçı həmkarım götürə bilər)",
        type: "drop",
        status: "Open",
        createdAt: "Bu gün 09:20"
      });
    }
    if (faiqShift) {
      requests.push({
        id: "req_ky_2",
        shiftId: faiqShift.id,
        fromEmpId: "ky_19", // Yusifov Faiq (Rəngsaz)
        toEmpId: "ky_20",   // Dadaşov Hacı (Rəngsaz)
        tradeShiftId: null,
        note: "Dadaşov Hacı əvəz etməyə razılıq verdi",
        type: "drop",
        status: "Pending",
        createdAt: "Dünən 16:50"
      });
    }
    if (malikShift) {
      requests.push({
        id: "req_ky_3",
        shiftId: malikShift.id,
        fromEmpId: "ky_2", // Ağayev Malik (Çilingər)
        toEmpId: null,
        tradeShiftId: null,
        note: "Həkim qəbulu ilə bağlı əvəzçi çilingər axtarıram",
        type: "drop",
        status: "Open",
        createdAt: "Bu gün 11:05"
      });
    }

    const notifications = [
      {
        id: "n_ky_1",
        toEmpId: "ky_8",
        title: "Qaynaqçı Növbə Sorğusu",
        text: "Rəhimov Yadi (Qaynaqçı) növbəsi üçün əvəzçi axtarır. Sizin uyğun vaxtınıza düşür!",
        time: "40 dəq əvvəl",
        read: false
      },
      {
        id: "n_ky_2",
        toEmpId: "ky_21",
        title: "Təsdiq Gözləyən Dəyişim",
        text: "Yusifov Faiq → Dadaşov Hacı (Rəngsaz) əvəzləməsi təsdiq gözləyir.",
        time: "2 saat əvvəl",
        read: false
      },
      {
        id: "n_ky_3",
        toEmpId: "ky_3",
        title: "Çilingər Növbə Sorğusu",
        text: "Ağayev Malik Çilingər növbəsi üçün əvəzçi axtarır.",
        time: "15 dəq əvvəl",
        read: false
      }
    ];

    return { employees, shifts, requests, notifications };
  }

  window.SPLITSHIFT_COMPANIES = window.SPLITSHIFT_COMPANIES || {};
  window.SPLITSHIFT_COMPANIES["kaspi-yildiz"] = {
    id: "kaspi-yildiz",
    name: '"Kaspi Yildiz" MMC',
    sector: "İstehsalat, Qaynaq, Boya və Mexaniki Emal",
    subtitle: "Əməkdaşların Peşə üzrə Növbə Mübadiləsi Portalı",
    defaultUserId: "ky_8", // Dünyamalıyev Səbuhi (Qaynaqçı)
    slots: SLOTS,
    departments: ["Hamısı", "Qaynaq Sexi", "İstehsalat", "Boya Sexi", "Anbar və Qablaşdırma", "Əməyin Mühafizəsi"],
    buildInitialState
  };
  window.SPLITSHIFT_ACTIVE_COMPANY_ID = window.SPLITSHIFT_ACTIVE_COMPANY_ID || "kaspi-yildiz";
})();
