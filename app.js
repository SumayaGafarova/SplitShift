// SplitShift — İşçilər üçün Peşə üzrə Növbə Mübadiləsi Sistemi
(function () {
  const DAYS = ["B.e", "Ç.a", "Ç", "C.a", "C", "Ş", "B"];
  const DAYS_FULL = [
    "Bazar ertəsi",
    "Çərşənbə axşamı",
    "Çərşənbə",
    "Cümə axşamı",
    "Cümə",
    "Şənbə",
    "Bazar"
  ];

  let activeCompany = null;
  let state = null;
  let currentUserId = null;
  let currentTab = "schedule";
  let filterProfession = ""; // Boş = avtomatik olaraq cari işçinin peşəsi
  let filterDept = "Hamısı";
  let searchQuery = "";
  let currentSlide = 1;
  let audioEnabled = true;

  function esc(str) {
    const d = document.createElement("div");
    d.textContent = str == null ? "" : String(str);
    return d.innerHTML;
  }

  function storageKey() {
    return "splitshift_az_v1_" + activeCompany.id;
  }

  function apiBase() {
    return (window.SPLITSHIFT_API_URL || "").replace(/\/+$/, "");
  }

  async function apiCall(path, method, body) {
    const base = apiBase();
    if (!base) return null;
    const res = await fetch(base + path, {
      method: method || "GET",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Server xətası");
    return data;
  }

  async function refreshFromApi() {
    const base = apiBase();
    if (!base || !activeCompany) return false;
    try {
      const data = await apiCall(`/api/companies/${encodeURIComponent(activeCompany.id)}/state`, "GET");
      if (data && data.state) {
        state = data.state;
        if (!currentUserId || !state.employees.some((e) => e.id === currentUserId)) {
          currentUserId = (data.company && data.company.defaultUserId) || state.employees[0].id;
        }
        const me = getEmp(currentUserId);
        if (me && !filterProfession) filterProfession = me.profession;
        saveState();
        renderAll();
        return true;
      }
    } catch (err) {
      console.warn("API sync failed, using local cache:", err.message);
    }
    return false;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(storageKey());
      state = raw ? JSON.parse(raw) : null;
    } catch (e) {
      state = null;
    }
    if (!state || !Array.isArray(state.employees) || state.employees.length === 0) {
      state = activeCompany.buildInitialState();
      saveState();
    }
    if (!currentUserId || !state.employees.some((e) => e.id === currentUserId)) {
      currentUserId = activeCompany.defaultUserId || state.employees[0].id;
    }
    const me = getEmp(currentUserId);
    filterProfession = me ? me.profession : "";
    filterDept = "Hamısı";
    searchQuery = "";
  }

  function saveState() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(state));
    } catch (e) {}
  }

  function getEmp(id) {
    return state.employees.find((e) => e.id === id) || null;
  }

  function getShift(id) {
    return state.shifts.find((s) => s.id === id) || null;
  }

  function getSlot(slotId) {
    return activeCompany.slots[slotId] || activeCompany.slots[0];
  }

  function getActiveReqForShift(shiftId) {
    return state.requests.find(
      (r) => r.shiftId === shiftId && (r.status === "Open" || r.status === "Pending")
    );
  }

  // Qəti Peşə Uyğunluğu Yoxlanışı: Xadimə sürücünü əvəz edə bilməz!
  function canReplace(shift, candidateEmp) {
    if (!shift || !candidateEmp) return false;
    const owner = getEmp(shift.empId);
    if (!owner) return false;
    if (candidateEmp.id === owner.id) return false;
    if (!owner.profession || owner.profession === "Təyin edilməyib") return false;
    if (candidateEmp.profession !== owner.profession) return false;

    const slotKey = `${shift.day}-${shift.slot}`;
    if (!Array.isArray(candidateEmp.avail) || !candidateEmp.avail.includes(slotKey)) {
      return false;
    }

    // Həmin gün və növbədə artıq işi varmı?
    const busySameSlot = state.shifts.some(
      (s) => s.empId === candidateEmp.id && s.day === shift.day && s.slot === shift.slot
    );
    if (busySameSlot) return false;

    return true;
  }

  function getEligibleReplacements(shift) {
    return state.employees.filter((e) => canReplace(shift, e));
  }

  // Səs effekti
  function playBeep(type = "pop") {
    if (!audioEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      if (type === "success") {
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.14);
        gain.gain.setValueAtTime(0.09, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.22);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.22);
      } else {
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.1);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.1);
      }
    } catch (e) {}
  }

  function toast(msg) {
    playBeep("pop");
    const c = document.getElementById("toastContainer");
    if (!c) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<span>⚡</span><div>${esc(msg)}</div>`;
    c.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(30px)";
      setTimeout(() => el.remove(), 250);
    }, 3400);
  }

  // --- Render Header & Stats ---
  function renderHeader() {
    const me = getEmp(currentUserId);
    const titleEl = document.getElementById("companyNameHeader");
    const subEl = document.getElementById("companySubtitleHeader");
    if (titleEl) titleEl.textContent = activeCompany.name;
    if (subEl) subEl.textContent = `${activeCompany.sector} • ${activeCompany.subtitle}`;

    const avEl = document.getElementById("currentAvatar");
    const nameEl = document.getElementById("currentUserName");
    const roleEl = document.getElementById("currentUserRole");
    if (me) {
      if (avEl) avEl.textContent = me.name.charAt(0).toUpperCase();
      if (nameEl) nameEl.textContent = me.name;
      if (roleEl) roleEl.textContent = `${me.profession} • ${me.dept}`;
    }
  }

  function renderStats() {
    const me = getEmp(currentUserId);
    if (!me) return;

    const myShifts = state.shifts.filter((s) => s.empId === currentUserId);
    const totalHours = myShifts.reduce((acc, s) => acc + getSlot(s.slot).hours, 0);

    const hoursEl = document.getElementById("statMyHours");
    const targetEl = document.getElementById("statTargetHours");
    const hoursMsgEl = document.getElementById("statHoursMessage");

    if (hoursEl) hoursEl.textContent = totalHours;
    if (targetEl) targetEl.textContent = me.targetHours || 40;

    // Eyni peşədən olan ümumi işçi sayı
    const sameProfAll = state.employees.filter((e) => e.profession === me.profession);
    const sameProfPeers = sameProfAll.filter((e) => e.id !== me.id);

    if (hoursMsgEl) {
      hoursMsgEl.innerHTML = `Peşəniz: <b>${esc(me.profession)}</b> — sizinlə əvəzləşə bilən <b>${sameProfPeers.length}</b> həmkar var.`;
    }

    // Yalnız MƏNİM peşəmə uyğun açıq sorğular
    const openMatching = state.requests.filter((r) => {
      if (r.status !== "Open") return false;
      const sh = getShift(r.shiftId);
      const owner = sh ? getEmp(sh.empId) : null;
      return owner && owner.profession === me.profession;
    });

    const openCountEl = document.getElementById("statOpenSwapsCount");
    const tabExBadge = document.getElementById("tabExchangeBadge");
    if (openCountEl) {
      openCountEl.innerHTML = `${openMatching.length} <span style="font-size:14px;font-weight:600;color:var(--warning);">Açıq Növbə</span>`;
    }
    const openSubEl = document.getElementById("statOpenSwapsSub");
    if (openSubEl) {
      openSubEl.textContent =
        openMatching.length > 0
          ? `Yalnız "${me.profession}" peşəsi üzrə aktiv əvəzləmə sorğuları`
          : `"${me.profession}" peşəsi üzrə hazırda açıq sorğu yoxdur`;
    }
    if (tabExBadge) {
      tabExBadge.textContent = openMatching.length;
      tabExBadge.style.display = openMatching.length > 0 ? "inline-block" : "none";
    }

    const pendingMgr = state.requests.filter((r) => r.status === "Pending").length;
    const mgrBadge = document.getElementById("tabManagerBadge");
    if (mgrBadge) {
      mgrBadge.textContent = pendingMgr;
      mgrBadge.style.display = pendingMgr > 0 ? "inline-block" : "none";
    }

    const apprStatusEl = document.getElementById("statApprovalStatus");
    if (apprStatusEl) {
      apprStatusEl.textContent = pendingMgr > 0 ? `${pendingMgr} gözləyir` : "Tam hazırdır";
      apprStatusEl.style.color = pendingMgr > 0 ? "var(--warning)" : "var(--success)";
    }

    const unreadNotifs = state.notifications.filter(
      (n) => (n.toEmpId === currentUserId || n.toEmpId === "all") && !n.read
    ).length;
    const notifBadge = document.getElementById("notifBadge");
    if (notifBadge) {
      notifBadge.textContent = unreadNotifs;
      notifBadge.style.display = unreadNotifs > 0 ? "inline-block" : "none";
    }
  }

  // --- View 1: Peşə üzrə Növbə Cədvəli (Same-Profession Table) ---
  function renderScheduleView() {
    const me = getEmp(currentUserId);
    if (!me) return;

    // Peşə siyahısını yığaq
    const profCounts = {};
    state.employees.forEach((e) => {
      profCounts[e.profession] = (profCounts[e.profession] || 0) + 1;
    });
    const professions = Object.keys(profCounts);
    if (!filterProfession || !profCounts[filterProfession]) {
      filterProfession = me.profession;
    }

    const profSelect = document.getElementById("professionFilterSelect");
    if (profSelect) {
      profSelect.innerHTML = professions
        .map((p) => {
          const isMine = p === me.profession;
          return `<option value="${esc(p)}" ${p === filterProfession ? "selected" : ""}>${esc(p)} (${profCounts[p]} nəfər)${isMine ? " — Sizin peşəniz" : ""}</option>`;
        })
        .join("");
    }

    const deptSelect = document.getElementById("deptFilterSelect");
    if (deptSelect) {
      if (activeCompany.departments.length <= 1) {
        deptSelect.style.display = "none";
      } else {
        deptSelect.style.display = "inline-block";
        deptSelect.innerHTML = activeCompany.departments
          .map((d) => `<option value="${esc(d)}" ${d === filterDept ? "selected" : ""}>Bölmə: ${esc(d)}</option>`)
          .join("");
      }
    }

    const sameRoleSelected = filterProfession === me.profession;
    const ruleBanner = document.getElementById("professionRuleBanner");
    if (ruleBanner) {
      const countInProf = profCounts[filterProfession] || 0;
      if (sameRoleSelected && countInProf <= 1) {
        ruleBanner.innerHTML = `
          <div class="rule-text">
            🔒 <b>Peşə qaydası:</b> Hazırda <b>"${esc(me.profession)}"</b> vəzifəsində yalnız 1 əməkdaş var. Digər peşələr (məsələn, <i>Xadimə</i>, <i>Sürücü</i> və ya <i>Fəhlə</i>) bu vəzifəni əvəz edə bilməz.
          </div>
          <span class="profession-pill">${esc(me.profession)}</span>
        `;
      } else if (sameRoleSelected) {
        ruleBanner.innerHTML = `
          <div class="rule-text">
            ✅ <b>Eyni Peşə Cədvəli:</b> Bu cədvəldə yalnız sizinlə eyni peşədə olan (<b>${esc(me.profession)}</b> — ${countInProf} nəfər) və növbə dəyişə biləcəyiniz əməkdaşlar göstərilir.
          </div>
          <span class="profession-pill">${esc(me.profession)} • ${countInProf} nəfər</span>
        `;
      } else {
        ruleBanner.innerHTML = `
          <div class="rule-text">
            👀 <b>İcmal rejimi:</b> Siz <b>"${esc(filterProfession)}"</b> peşəsinə baxırsınız. Sizin peşəniz (<b>${esc(me.profession)}</b>) fərqli olduğu üçün bu işçilərin növbəsini götürə bilməzsiniz.
          </div>
          <button class="btn btn-sm btn-primary" onclick="window.__splitshift.resetToMyProfession()">Öz peşəmə qayıt (${esc(me.profession)})</button>
        `;
      }
    }

    // Filtrlənmiş işçilər (özü birinci sırada olsun!)
    let rows = state.employees.filter((e) => {
      if (e.profession !== filterProfession) return false;
      if (filterDept !== "Hamısı" && e.dept !== filterDept) return false;
      if (searchQuery && !e.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });

    rows.sort((a, b) => {
      if (a.id === currentUserId) return -1;
      if (b.id === currentUserId) return 1;
      return a.name.localeCompare(b.name, "az");
    });

    const tableEl = document.getElementById("rosterScheduleTable");
    if (!tableEl) return;

    let html = `
      <thead>
        <tr>
          <th class="col-num">№</th>
          <th class="col-name">Adı və Soyadı</th>
          <th class="col-role">Vəzifə və Peşə</th>
          ${DAYS.map((d, i) => `<th>${d}<br><span style="font-weight:500;font-size:10.5px;color:var(--text-muted);">${DAYS_FULL[i]}</span></th>`).join("")}
        </tr>
      </thead>
      <tbody>
    `;

    if (rows.length === 0) {
      html += `<tr><td colspan="10" style="text-align:center;padding:28px;color:var(--text-muted);">Seçilmiş filtr üzrə əməkdaş tapılmadı.</td></tr>`;
    } else {
      rows.forEach((emp, idx) => {
        const isMe = emp.id === currentUserId;
        const canSwapWithRow = emp.profession === me.profession && emp.profession !== "Təyin edilməyib";

        html += `
          <tr class="${isMe ? "my-row" : ""}">
            <td style="text-align:center;font-weight:700;color:var(--text-muted);">${idx + 1}</td>
            <td class="col-name-cell">
              <div class="worker-name">${isMe ? "★ " : ""}${esc(emp.name)} ${isMe ? '<span style="color:var(--primary);font-size:11px;">(Siz)</span>' : ""}</div>
              <div class="worker-dept">${esc(emp.dept)}${emp.section && emp.section !== emp.dept ? " • " + esc(emp.section) : ""}</div>
            </td>
            <td>
              <span class="role-badge ${canSwapWithRow ? "same-role" : ""}">${esc(emp.profession)}</span>
            </td>
        `;

        for (let d = 0; d < 7; d++) {
          const dayShifts = state.shifts.filter((s) => s.empId === emp.id && s.day === d);
          html += `<td class="shift-cell">`;
          if (dayShifts.length === 0) {
            html += `<span class="shift-off">İstirahət</span>`;
          } else {
            dayShifts.forEach((sh) => {
              const slot = getSlot(sh.slot);
              const req = getActiveReqForShift(sh.id);
              const isEligibleToTake = !isMe && req && req.status === "Open" && canReplace(sh, me);

              let cls = "shift-chip ";
              if (req && req.status === "Open") cls += "open-swap";
              else if (req && req.status === "Pending") cls += "pending-swap";
              else if (isMe) cls += "mine";
              else cls += sh.slot === 1 ? "night" : "day";

              html += `<div class="${cls}">`;
              html += `<b>${esc(slot.short)}</b>`;
              html += `<span style="font-size:10.5px;opacity:.85;">${esc(slot.time)}</span>`;

              if (req && req.status === "Open") {
                html += `<span style="font-size:10.5px;font-weight:700;color:var(--warning);">Əvəzçi lazımdır</span>`;
                if (isMe) {
                  html += `<button class="btn btn-xs btn-secondary" onclick="window.__splitshift.cancelRequest('${req.id}')">Ləğv et</button>`;
                } else if (isEligibleToTake) {
                  html += `<button class="btn btn-xs btn-teal" onclick="window.__splitshift.claimShift('${req.id}')">Əvəz et (+${slot.hours}s)</button>`;
                } else if (!canSwapWithRow) {
                  html += `<span style="font-size:10px;color:var(--text-muted);">Fərqli peşə</span>`;
                }
              } else if (req && req.status === "Pending") {
                const taker = getEmp(req.toEmpId);
                html += `<span style="font-size:10px;font-weight:700;color:var(--info);">Təsdiq gözləyir (${esc(taker ? taker.name.split(" ")[0] : "")})</span>`;
              } else {
                if (isMe && emp.profession !== "Təyin edilməyib") {
                  html += `<button class="btn btn-xs btn-primary" onclick="window.__splitshift.openRequestModalForShift('${sh.id}')">Dəyiş / Ötür</button>`;
                } else if (!isMe && canSwapWithRow) {
                  html += `<button class="btn btn-xs btn-secondary" onclick="window.__splitshift.openDirectTradeModal('${sh.id}')">1-ə-1 Dəyiş</button>`;
                }
              }

              html += `</div>`;
            });
          }
          html += `</td>`;
        }

        html += `</tr>`;
      });
    }

    html += `</tbody>`;
    tableEl.innerHTML = html;
  }

  // --- View 2: Növbə Mübadiləsi Lövhəsi ---
  function renderExchangeView() {
    const me = getEmp(currentUserId);
    if (!me) return;

    const openSameProf = state.requests.filter((r) => {
      if (r.status !== "Open") return false;
      const sh = getShift(r.shiftId);
      const owner = sh ? getEmp(sh.empId) : null;
      return owner && owner.profession === me.profession;
    });

    const listEl = document.getElementById("openShiftsList");
    const badgeEl = document.getElementById("openShiftsCountBadge");
    if (badgeEl) badgeEl.textContent = `${openSameProf.length} açıq sorğu (${me.profession})`;

    if (listEl) {
      if (openSameProf.length === 0) {
        listEl.innerHTML = `
          <div style="text-align:center;padding:28px;color:var(--text-muted);background:var(--surface-subtle);border-radius:var(--radius-sm);">
            🎉 Hazırda <b>${esc(me.profession)}</b> peşəsi üzrə açıq əvəzləmə sorğusu yoxdur.
          </div>
        `;
      } else {
        listEl.innerHTML = openSameProf
          .map((r) => {
            const sh = getShift(r.shiftId);
            const fromEmp = getEmp(r.fromEmpId);
            const slot = getSlot(sh.slot);
            const isMine = r.fromEmpId === currentUserId;
            const eligible = getEligibleReplacements(sh);
            const iAmEligible = canReplace(sh, me);

            return `
              <div class="card-item ${iAmEligible ? "featured" : ""}">
                <div class="card-row">
                  <div>
                    <div style="font-weight:800;font-size:15px;">
                      ${esc(fromEmp.name)} — ${DAYS_FULL[sh.day]} (${esc(slot.name)})
                    </div>
                    <div class="text-sm text-muted">
                      🕒 ${esc(slot.time)} (${slot.hours} saat) • <span class="role-badge same-role">${esc(fromEmp.profession)}</span> • ${esc(fromEmp.dept)}
                    </div>
                    ${r.note ? `<div style="font-size:12.5px;font-style:italic;margin-top:5px;">"${esc(r.note)}"</div>` : ""}
                  </div>
                  <span class="card-status status-open">Açıqdır</span>
                </div>

                <div class="eligibility-box">
                  <div style="font-weight:700;font-size:11.5px;margin-bottom:4px;">
                    Əvəz edə biləcək uyğun həmkarlar (${esc(fromEmp.profession)} — ${eligible.length} nəfər):
                  </div>
                  <div>
                    ${
                      eligible.length > 0
                        ? eligible
                            .slice(0, 12)
                            .map(
                              (e) =>
                                `<span class="coworker-pill ${e.id === currentUserId ? "available" : ""}">${esc(e.name)}${e.id === currentUserId ? " (Siz)" : ""}</span>`
                            )
                            .join("") +
                          (eligible.length > 12 ? `<span class="text-sm text-muted">+${eligible.length - 12} nəfər</span>` : "")
                        : `<span class="text-muted">Hazırda boş vaxtı olan uyğun həmkar tapılmadı.</span>`
                    }
                  </div>
                </div>

                <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px;">
                  ${
                    isMine
                      ? `<button class="btn btn-sm btn-secondary" onclick="window.__splitshift.cancelRequest('${r.id}')">Sorğunu ləğv et</button>`
                      : iAmEligible
                      ? `<button class="btn btn-sm btn-primary" onclick="window.__splitshift.claimShift('${r.id}')">✓ Bu növbəni götür (+${slot.hours}s)</button>`
                      : `<span class="text-sm text-muted">Həmin gün məşğulsunuz və ya növbəniz var</span>`
                  }
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    // Sağ sütun: Ağıllı Uyğunlaşdırıcı
    const myShifts = state.shifts.filter((s) => s.empId === currentUserId);
    const mmSelect = document.getElementById("matchmakerShiftSelect");
    if (mmSelect) {
      mmSelect.innerHTML =
        `<option value="">-- Öz növbənizi seçin --</option>` +
        myShifts
          .map((s) => {
            const slot = getSlot(s.slot);
            return `<option value="${s.id}">${DAYS_FULL[s.day]} • ${slot.name} (${slot.time})</option>`;
          })
          .join("");
    }
    const mmResults = document.getElementById("matchmakerResults");
    if (mmResults) {
      mmResults.innerHTML = `<span class="text-muted">Yuxarıdan bir növbə seçin — yalnız <b>${esc(me.profession)}</b> peşəsində olan və həmin vaxt boş olan həmkarlar göstəriləcək.</span>`;
    }

    // Mənim aktiv sorğularım
    const myReqs = state.requests.filter((r) => r.fromEmpId === currentUserId || r.toEmpId === currentUserId);
    const myReqEl = document.getElementById("myRequestsList");
    if (myReqEl) {
      if (myReqs.length === 0) {
        myReqEl.innerHTML = `<div style="text-align:center;padding:18px;color:var(--text-muted);font-size:13px;">Aktiv növbə sorğunuz yoxdur.</div>`;
      } else {
        myReqEl.innerHTML = myReqs
          .slice()
          .reverse()
          .map((r) => {
            const sh = getShift(r.shiftId);
            const slot = sh ? getSlot(sh.slot) : { name: "", time: "" };
            const isSender = r.fromEmpId === currentUserId;
            const partner = isSender ? (r.toEmpId ? getEmp(r.toEmpId) : null) : getEmp(r.fromEmpId);
            const statusText = {
              Open: "Açıqdır",
              Pending: "Təsdiq gözləyir",
              Approved: "Təsdiqləndi",
              Declined: "Rədd edildi",
              Cancelled: "Ləğv edildi"
            }[r.status] || r.status;

            return `
              <div class="card-item" style="padding:11px 13px;">
                <div class="card-row">
                  <div>
                    <b style="font-size:13.5px;">
                      ${isSender ? "Siz paylaşdınız" : `${esc(partner ? partner.name : "")} → Siz`}: ${sh ? DAYS_FULL[sh.day] : ""} (${esc(slot.name)})
                    </b>
                    <div class="text-sm text-muted">
                      ${
                        r.status === "Open"
                          ? "Həmkarların qəbul etməsini gözləyir..."
                          : r.status === "Pending"
                          ? `${esc(partner ? partner.name : "Həmkar")} qəbul etdi — növbə rəhbərinin təsdiqi gözlənilir.`
                          : r.status === "Approved"
                          ? "Rəhbər təsdiqlədi! Cədvəl yeniləndi."
                          : "Sorğu bağlanıb."
                      }
                    </div>
                  </div>
                  <span class="card-status status-${r.status.toLowerCase()}">${statusText}</span>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }
  }

  function runMatchmaker(shiftId) {
    const box = document.getElementById("matchmakerResults");
    const me = getEmp(currentUserId);
    if (!box || !me) return;

    if (!shiftId) {
      box.innerHTML = `<span class="text-muted">Yuxarıdan bir növbə seçin.</span>`;
      return;
    }

    const sh = getShift(shiftId);
    const slot = getSlot(sh.slot);
    const eligible = getEligibleReplacements(sh);

    if (eligible.length === 0) {
      box.innerHTML = `
        <div style="color:var(--danger);font-weight:700;">
          ⚠️ ${DAYS_FULL[sh.day]} (${esc(slot.name)}) üçün boş olan "${esc(me.profession)}" tapılmadı.
        </div>
        <p class="text-sm text-muted mt-2">
          Qeyd: Digər peşə sahibləri (${esc(me.profession)} xaricində) təhlükəsizlik və ixtisas qaydalarına görə siyahıda göstərilmir.
        </p>
      `;
    } else {
      box.innerHTML = `
        <div style="color:var(--success);font-weight:700;margin-bottom:8px;">
          ✅ "${esc(me.profession)}" peşəsindən ${eligible.length} nəfər bu növbəni əvəz edə bilər:
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto;">
          ${eligible
            .map(
              (e) => `
            <div style="display:flex;justify-content:space-between;align-items:center;background:var(--surface);padding:7px 10px;border-radius:6px;border:1px solid var(--border);gap:8px;">
              <div>
                <b style="font-size:12.5px;">${esc(e.name)}</b>
                <div style="font-size:11px;color:var(--text-muted);">${esc(e.dept)} • ${esc(e.profession)}</div>
              </div>
              <button class="btn btn-xs btn-secondary" onclick="window.__splitshift.pingCoworker('${esc(e.name)}')">Bildiriş göndər 💬</button>
            </div>
          `
            )
            .join("")}
        </div>
      `;
    }
  }

  // --- View 3: Mənim Uyğunluğum ---
  function renderAvailabilityView() {
    const me = getEmp(currentUserId);
    if (!me) return;
    const myAvail = me.avail || [];
    const matrix = document.getElementById("availMatrix");
    if (!matrix) return;

    let html = `<div></div>`;
    DAYS.forEach((d, i) => {
      html += `<div style="text-align:center;font-weight:700;font-size:12.5px;">${d}<br><span style="font-weight:500;font-size:10px;color:var(--text-muted);">${DAYS_FULL[i].slice(0, 5)}</span></div>`;
    });

    activeCompany.slots.forEach((slot) => {
      html += `<div style="font-weight:700;font-size:12px;">${esc(slot.name)}<br><span style="font-weight:500;font-size:11px;color:var(--text-muted);">${esc(slot.time)}</span></div>`;
      for (let d = 0; d < 7; d++) {
        const key = `${d}-${slot.id}`;
        const isFree = myAvail.includes(key);
        html += `
          <div class="avail-cell ${isFree ? "active-yes" : "active-no"}" onclick="window.__splitshift.toggleAvail('${key}')">
            ${isFree ? "✓ Boşam" : "— Məşğul"}
          </div>
        `;
      }
    });

    matrix.innerHTML = html;

    const rangeEl = document.getElementById("targetHoursRange");
    const dispEl = document.getElementById("targetHoursDisplay");
    if (rangeEl) rangeEl.value = me.targetHours || 40;
    if (dispEl) dispEl.textContent = `${me.targetHours || 40} saat`;

    const profInfoEl = document.getElementById("myProfessionBadgeAvail");
    if (profInfoEl) {
      profInfoEl.innerHTML = `<span class="coworker-pill available">${esc(me.profession)}</span> <span class="coworker-pill">${esc(me.dept)}</span>`;
    }
  }

  // --- View 4: Peşə Qrupları (Eyni Peşə Cədvəli) ---
  function renderTeamView() {
    const me = getEmp(currentUserId);
    const listEl = document.getElementById("teamRosterList");
    if (!listEl || !me) return;

    const groups = {};
    state.employees.forEach((e) => {
      if (!groups[e.profession]) groups[e.profession] = [];
      groups[e.profession].push(e);
    });

    // Cari işçinin öz peşəsi ən başda gəlsin
    const profNames = Object.keys(groups).sort((a, b) => {
      if (a === me.profession) return -1;
      if (b === me.profession) return 1;
      return groups[b].length - groups[a].length;
    });

    listEl.innerHTML = profNames
      .map((prof) => {
        const members = groups[prof];
        const isMyProf = prof === me.profession;
        const canSwapRule =
          members.length > 1 && prof !== "Təyin edilməyib"
            ? `✅ Bu qrupdakı ${members.length} əməkdaş yalnız öz aralarında növbə dəyişə bilər`
            : `🔒 Bu peşədə cəmi 1 nəfər var — digər peşələrlə əvəzlənmə qadağandır`;

        return `
          <div class="prof-group-card" style="${isMyProf ? "border-color:var(--primary);border-width:2px;" : ""}">
            <div class="prof-group-header">
              <div>
                <b style="font-size:16px;">${esc(prof)}</b>
                ${isMyProf ? '<span class="pitch-tag" style="margin-left:8px;">Sizin Peşə Qrupunuz</span>' : ""}
                <div class="text-sm text-muted mt-2">${canSwapRule}</div>
              </div>
              <button class="btn btn-sm btn-secondary" onclick="window.__splitshift.viewProfessionInSchedule('${esc(prof)}')">
                Cədvəldə gör (${members.length}) →
              </button>
            </div>
            <div class="worker-mini-grid">
              ${members
                .map(
                  (m) => `
                <div class="worker-mini-card ${m.id === currentUserId ? "is-me" : ""}">
                  <div>
                    <b style="font-size:13px;">${esc(m.name)}</b>
                    <div style="font-size:11px;color:var(--text-muted);">${esc(m.dept)}${m.section && m.section !== m.dept ? " • " + esc(m.section) : ""}</div>
                  </div>
                  <button class="btn btn-xs btn-secondary" onclick="window.__splitshift.switchUser('${m.id}')">
                    ${m.id === currentUserId ? "Aktivdir" : "Seç"}
                  </button>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        `;
      })
      .join("");
  }

  // --- View 5: Təsdiq Paneli (Növbə Rəhbəri / Briqadir) ---
  function renderManagerView() {
    const listEl = document.getElementById("managerApprovalList");
    if (!listEl) return;

    const pending = state.requests.filter((r) => r.status === "Pending");
    if (pending.length === 0) {
      listEl.innerHTML = `
        <div style="text-align:center;padding:30px;color:var(--text-muted);background:var(--surface-subtle);border-radius:var(--radius-sm);">
          ✅ Hazırda təsdiq gözləyən növbə dəyişimi yoxdur. Bütün cədvəllər qaydasındadır!
        </div>
      `;
      return;
    }

    listEl.innerHTML = pending
      .map((r) => {
        const sh = getShift(r.shiftId);
        const fromEmp = getEmp(r.fromEmpId);
        const toEmp = getEmp(r.toEmpId);
        const slot = getSlot(sh.slot);
        const sameProf = fromEmp && toEmp && fromEmp.profession === toEmp.profession;

        return `
          <div class="card-item featured">
            <div class="card-row">
              <div>
                <div style="font-weight:800;font-size:16px;">
                  Növbə Dəyişimi: ${esc(fromEmp.name)} ➔ ${esc(toEmp.name)}
                </div>
                <div class="text-sm text-muted mt-2">
                  📅 <b>${DAYS_FULL[sh.day]}</b> • ${esc(slot.name)} (${esc(slot.time)}) • <span class="role-badge same-role">${esc(fromEmp.profession)}</span>
                </div>
                <div style="font-size:12.5px;color:var(--success);font-weight:700;margin-top:6px;">
                  ${sameProf ? `✓ Eyni peşə təsdiqləndi (${esc(fromEmp.profession)}) • Vaxt toqquşması yoxdur` : "⚠️ Peşə uyğunsuzluğu"}
                </div>
              </div>
              <div style="display:flex;gap:8px;">
                <button class="btn btn-sm btn-primary" onclick="window.__splitshift.approveSwap('${r.id}', true)">Təsdiqlə ✓</button>
                <button class="btn btn-sm btn-secondary" onclick="window.__splitshift.approveSwap('${r.id}', false)">Rədd et</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderNotifications() {
    const myNotifs = state.notifications.filter(
      (n) => n.toEmpId === currentUserId || n.toEmpId === "all"
    );
    const listEl = document.getElementById("notificationsFullList");
    if (!listEl) return;

    if (myNotifs.length === 0) {
      listEl.innerHTML = `<div style="text-align:center;padding:24px;color:var(--text-muted);">Hələlik bildiriş yoxdur.</div>`;
    } else {
      listEl.innerHTML = myNotifs
        .map(
          (n) => `
          <div style="background:${n.read ? "var(--surface)" : "var(--primary-light)"};border:1px solid var(--border);padding:12px;border-radius:var(--radius-sm);">
            <div style="display:flex;justify-content:space-between;gap:8px;">
              <b style="font-size:13.5px;">${esc(n.title)}</b>
              <span class="text-sm text-muted">${esc(n.time)}</span>
            </div>
            <p class="text-sm" style="margin-top:4px;">${esc(n.text)}</p>
          </div>
        `
        )
        .join("");
    }
  }

  function renderAll() {
    renderHeader();
    renderStats();
    renderScheduleView();
    renderExchangeView();
    renderAvailabilityView();
    renderTeamView();
    renderManagerView();
    renderNotifications();
  }

  // --- Worker Picker Modal (93 nəfər arasında ani axtarış üçün) ---
  function openWorkerPicker() {
    const modal = document.getElementById("workerPickerModal");
    const searchEl = document.getElementById("workerPickerSearch");
    if (searchEl) searchEl.value = "";
    renderWorkerPickerList("");
    if (modal) modal.classList.add("active");
  }

  function renderWorkerPickerList(q) {
    const listEl = document.getElementById("workerPickerList");
    if (!listEl) return;
    const query = (q || "").trim().toLowerCase();
    const filtered = state.employees.filter(
      (e) =>
        !query ||
        e.name.toLowerCase().includes(query) ||
        e.profession.toLowerCase().includes(query) ||
        e.dept.toLowerCase().includes(query)
    );

    listEl.innerHTML = filtered
      .map(
        (e) => `
        <div class="worker-picker-item" onclick="window.__splitshift.switchUser('${e.id}', true)">
          <div>
            <b style="font-size:13.5px;">${esc(e.name)}</b>
            <div style="font-size:11.5px;color:var(--text-muted);">${esc(e.dept)}${e.section && e.section !== e.dept ? " • " + esc(e.section) : ""}</div>
          </div>
          <span class="role-badge ${e.id === currentUserId ? "same-role" : ""}">${esc(e.profession)}</span>
        </div>
      `
      )
      .join("");
  }

  // --- Modals & Actions ---
  function openRequestModal(shiftId) {
    const me = getEmp(currentUserId);
    const myShifts = state.shifts.filter((s) => s.empId === currentUserId);
    if (myShifts.length === 0) {
      toast("Bu həftə üçün aktiv növbəniz yoxdur.");
      return;
    }
    const sel = document.getElementById("postShiftSelect");
    if (sel) {
      sel.innerHTML = myShifts
        .map((s) => {
          const slot = getSlot(s.slot);
          return `<option value="${s.id}">${DAYS_FULL[s.day]} — ${slot.name} (${slot.time})</option>`;
        })
        .join("");
      if (shiftId) sel.value = shiftId;
    }
    const hint = document.getElementById("postShiftProfessionHint");
    if (hint && me) {
      hint.innerHTML = `🔒 Bu sorğu yalnız <b>"${esc(me.profession)}"</b> peşəsində olan və həmin gün boş olan həmkarlarınıza göndəriləcək.`;
    }
    document.getElementById("requestModal").classList.add("active");
  }

  function submitShiftRequest() {
    const sel = document.getElementById("postShiftSelect");
    const noteEl = document.getElementById("postShiftNote");
    const shiftId = sel ? sel.value : null;
    const note = noteEl ? noteEl.value.trim() : "";
    const sh = getShift(shiftId);
    const me = getEmp(currentUserId);
    if (!sh || !me) return;

    if (getActiveReqForShift(shiftId)) {
      toast("Bu növbə üçün artıq aktiv sorğu var!");
      return;
    }

    state.requests.push({
      id: "req_" + Date.now(),
      shiftId,
      fromEmpId: currentUserId,
      toEmpId: null,
      note,
      type: "drop",
      status: "Open",
      createdAt: "İndi"
    });

    const eligible = getEligibleReplacements(sh);
    eligible.forEach((e) => {
      state.notifications.unshift({
        id: "n_" + Date.now() + Math.random(),
        toEmpId: e.id,
        title: `${me.profession} Növbə Sorğusu`,
        text: `${me.name} ${DAYS_FULL[sh.day]} (${getSlot(sh.slot).name}) növbəsi üçün əvəzçi axtarır.`,
        time: "İndi",
        read: false
      });
    });

    if (noteEl) noteEl.value = "";
    saveState();
    closeModal("requestModal");
    playBeep("success");
    toast(`Sorğu paylaşıldı! Yalnız "${me.profession}" peşəsindən ${eligible.length} uyğun həmkara bildiriş getdi.`);
    renderAll();
    switchTab("exchange");
    if (apiBase()) {
      apiCall(`/api/companies/${encodeURIComponent(activeCompany.id)}/requests`, "POST", {
        shiftId,
        fromEmpId: currentUserId,
        note,
        type: "drop"
      })
        .then(() => refreshFromApi())
        .catch((e) => toast(e.message));
    }
  }

  // 1-ə-1 Növbə Dəyişimi Modalı
  function openDirectTradeModal(targetShiftId) {
    const me = getEmp(currentUserId);
    const targetShift = getShift(targetShiftId);
    const targetEmp = targetShift ? getEmp(targetShift.empId) : null;
    if (!me || !targetShift || !targetEmp) return;

    if (me.profession !== targetEmp.profession) {
      toast(`Xəta: ${me.profession} yalnız ${me.profession} ilə dəyişə bilər!`);
      return;
    }

    const myShifts = state.shifts.filter((s) => s.empId === currentUserId);
    const infoEl = document.getElementById("tradeTargetInfo");
    const selEl = document.getElementById("tradeMyShiftSelect");
    const hiddenEl = document.getElementById("tradeTargetShiftId");

    if (hiddenEl) hiddenEl.value = targetShiftId;
    if (infoEl) {
      const slot = getSlot(targetShift.slot);
      infoEl.innerHTML = `
        <b>${esc(targetEmp.name)}</b> (${esc(targetEmp.profession)})<br>
        📅 ${DAYS_FULL[targetShift.day]} • ${esc(slot.name)} (${esc(slot.time)})
      `;
    }
    if (selEl) {
      selEl.innerHTML = myShifts
        .map((s) => {
          const sl = getSlot(s.slot);
          return `<option value="${s.id}">${DAYS_FULL[s.day]} — ${sl.name} (${sl.time})</option>`;
        })
        .join("");
    }
    document.getElementById("directTradeModal").classList.add("active");
  }

  function submitDirectTrade() {
    const targetShiftId = document.getElementById("tradeTargetShiftId").value;
    const myShiftId = document.getElementById("tradeMyShiftSelect").value;
    const targetShift = getShift(targetShiftId);
    const myShift = getShift(myShiftId);
    const me = getEmp(currentUserId);
    const targetEmp = targetShift ? getEmp(targetShift.empId) : null;

    if (!targetShift || !myShift || !me || !targetEmp) return;

    if (getActiveReqForShift(myShiftId)) {
      toast("Öz seçdiyiniz növbə üçün artıq aktiv sorğu mövcuddur.");
      return;
    }

    state.requests.push({
      id: "req_" + Date.now(),
      shiftId: myShiftId,
      fromEmpId: currentUserId,
      toEmpId: targetEmp.id,
      tradeShiftId: targetShiftId,
      note: `1-ə-1 Dəyişim təklifi: ${DAYS_FULL[myShift.day]} ↔ ${DAYS_FULL[targetShift.day]}`,
      type: "trade",
      status: "Pending",
      createdAt: "İndi"
    });

    state.notifications.unshift({
      id: "n_" + Date.now(),
      toEmpId: targetEmp.id,
      title: "1-ə-1 Növbə Dəyişimi Təklifi",
      text: `${me.name} sizin ${DAYS_FULL[targetShift.day]} növbənizi öz ${DAYS_FULL[myShift.day]} növbəsi ilə dəyişmək istəyir.`,
      time: "İndi",
      read: false
    });

    saveState();
    closeModal("directTradeModal");
    playBeep("success");
    toast(`1-ə-1 dəyişmə təklifi ${targetEmp.name} və Təsdiq Panelinə göndərildi!`);
    renderAll();
    if (apiBase()) {
      apiCall(`/api/companies/${encodeURIComponent(activeCompany.id)}/requests`, "POST", {
        shiftId: myShiftId,
        fromEmpId: currentUserId,
        toEmpId: targetEmp.id,
        tradeShiftId: targetShiftId,
        note: `1-ə-1 Dəyişim təklifi: ${DAYS_FULL[myShift.day]} ↔ ${DAYS_FULL[targetShift.day]}`,
        type: "trade"
      })
        .then(() => refreshFromApi())
        .catch((e) => toast(e.message));
    }
  }

  function claimShift(reqId) {
    const req = state.requests.find((r) => r.id === reqId);
    if (!req) return;
    const sh = getShift(req.shiftId);
    const fromEmp = getEmp(req.fromEmpId);
    const me = getEmp(currentUserId);

    if (!canReplace(sh, me)) {
      toast(`Siz bu növbəni götürə bilməzsiniz (peşə: ${fromEmp.profession} tələb olunur).`);
      return;
    }

    req.status = "Pending";
    req.toEmpId = currentUserId;

    state.notifications.unshift({
      id: "n_" + Date.now(),
      toEmpId: req.fromEmpId,
      title: "Növbəniz Götürüldü! ✅",
      text: `${me.name} (${me.profession}) sizin ${DAYS_FULL[sh.day]} növbənizi götürməyə razılaşdı. Təsdiq gözlənilir.`,
      time: "İndi",
      read: false
    });

    saveState();
    playBeep("success");
    toast(`Növbəni qəbul etdiniz! Təsdiq Panelinə göndərildi.`);
    renderAll();
    if (apiBase()) {
      apiCall(`/api/companies/${encodeURIComponent(activeCompany.id)}/requests/${encodeURIComponent(reqId)}/claim`, "POST", {
        empId: currentUserId
      })
        .then(() => refreshFromApi())
        .catch((e) => toast(e.message));
    }
  }

  function cancelRequest(reqId) {
    const req = state.requests.find((r) => r.id === reqId);
    if (!req) return;
    req.status = "Cancelled";
    saveState();
    toast("Sorğu ləğv edildi.");
    renderAll();
    if (apiBase()) {
      apiCall(`/api/companies/${encodeURIComponent(activeCompany.id)}/requests/${encodeURIComponent(reqId)}/cancel`, "POST", {
        empId: currentUserId
      })
        .then(() => refreshFromApi())
        .catch((e) => toast(e.message));
    }
  }

  function approveSwap(reqId, approved) {
    const req = state.requests.find((r) => r.id === reqId);
    if (!req) return;
    const sh = getShift(req.shiftId);
    const fromEmp = getEmp(req.fromEmpId);
    const toEmp = getEmp(req.toEmpId);

    if (approved) {
      req.status = "Approved";
      if (req.type === "trade" && req.tradeShiftId) {
        const tradeSh = getShift(req.tradeShiftId);
        if (tradeSh) {
          sh.empId = req.toEmpId;
          tradeSh.empId = req.fromEmpId;
        }
      } else {
        sh.empId = req.toEmpId;
      }

      state.notifications.unshift({
        id: "n_" + Date.now(),
        toEmpId: req.fromEmpId,
        title: "Növbə Dəyişimi Təsdiqləndi ✅",
        text: `${DAYS_FULL[sh.day]} növbəniz ${toEmp.name} tərəfindən əvəz edildi.`,
        time: "İndi",
        read: false
      });
      state.notifications.unshift({
        id: "n_" + Date.now() + "_2",
        toEmpId: req.toEmpId,
        title: "Yeni Növbə Təsdiqləndi ✅",
        text: `${DAYS_FULL[sh.day]} (${getSlot(sh.slot).name}) növbəsi rəsmi olaraq sizin cədvələ əlavə olundu.`,
        time: "İndi",
        read: false
      });
      toast("Dəyişim təsdiqləndi! Cədvəl yeniləndi.");
    } else {
      req.status = "Declined";
      toast("Növbə dəyişimi rədd edildi.");
    }

    saveState();
    playBeep("success");
    renderAll();
    if (apiBase()) {
      apiCall(`/api/companies/${encodeURIComponent(activeCompany.id)}/requests/${encodeURIComponent(reqId)}/decision`, "POST", {
        approved
      })
        .then(() => refreshFromApi())
        .catch((e) => toast(e.message));
    }
  }

  function switchTab(tabName) {
    currentTab = tabName;
    document.querySelectorAll(".nav-tabs .tab-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-tab") === tabName);
    });
    document.querySelectorAll(".view-content").forEach((v) => {
      v.classList.toggle("active", v.id === "view-" + tabName);
    });
    renderAll();
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("active");
  }

  // Təqdimat Slaydları
  function openPitchDeck() {
    currentSlide = 1;
    updateSlide();
    document.getElementById("pitchModal").classList.add("active");
  }
  function updateSlide() {
    document.querySelectorAll(".deck-slide").forEach((s) => {
      s.classList.toggle("active", parseInt(s.getAttribute("data-slide"), 10) === currentSlide);
    });
    document.querySelectorAll(".slide-dots .dot").forEach((d, i) => {
      d.classList.toggle("active", i + 1 === currentSlide);
    });
    const prev = document.getElementById("deckPrevBtn");
    const next = document.getElementById("deckNextBtn");
    if (prev) prev.style.visibility = currentSlide === 1 ? "hidden" : "visible";
    if (next) next.textContent = currentSlide === 5 ? "Bağla və Yoxla 🚀" : "Növbəti →";
  }

  // --- Public API ---
  window.__splitshift = {
    initCompany(companyId) {
      const companies = window.SPLITSHIFT_COMPANIES || {};
      const cid = companyId || window.SPLITSHIFT_ACTIVE_COMPANY_ID;
      activeCompany = companies[cid];
      if (!activeCompany) return;
      loadState();
      renderAll();
      refreshFromApi();
    },
    switchUser(empId, closePicker) {
      currentUserId = empId;
      const me = getEmp(empId);
      if (me) {
        filterProfession = me.profession;
        toast(`Aktiv işçi: ${me.name} (${me.profession})`);
      }
      if (closePicker) closeModal("workerPickerModal");
      renderAll();
    },
    openWorkerPicker,
    filterWorkerPicker(val) {
      renderWorkerPickerList(val);
    },
    switchTab,
    setProfessionFilter(p) {
      filterProfession = p;
      renderScheduleView();
    },
    setDeptFilter(d) {
      filterDept = d;
      renderScheduleView();
    },
    setSearchQuery(q) {
      searchQuery = q;
      renderScheduleView();
    },
    resetToMyProfession() {
      const me = getEmp(currentUserId);
      if (me) filterProfession = me.profession;
      renderScheduleView();
    },
    viewProfessionInSchedule(prof) {
      filterProfession = prof;
      switchTab("schedule");
    },
    openRequestModalForShift(id) {
      openRequestModal(id);
    },
    openRequestModal() {
      openRequestModal(null);
    },
    submitShiftRequest,
    openDirectTradeModal,
    submitDirectTrade,
    claimShift,
    cancelRequest,
    approveSwap,
    runMatchmaker,
    pingCoworker(name) {
      toast(`📲 ${name} adlı həmkarınıza bildiriş göndərildi!`);
    },
    toggleAvail(key) {
      const me = getEmp(currentUserId);
      if (!me) return;
      me.avail = me.avail || [];
      const idx = me.avail.indexOf(key);
      if (idx > -1) me.avail.splice(idx, 1);
      else me.avail.push(key);
      saveState();
      playBeep("pop");
      renderAvailabilityView();
      if (apiBase()) {
        apiCall(`/api/companies/${encodeURIComponent(activeCompany.id)}/employees/${encodeURIComponent(me.id)}/availability`, "PATCH", {
          avail: me.avail
        }).catch((e) => toast(e.message));
      }
    },
    updateTargetHours(val) {
      const me = getEmp(currentUserId);
      if (!me) return;
      me.targetHours = parseInt(val, 10) || 40;
      const disp = document.getElementById("targetHoursDisplay");
      if (disp) disp.textContent = `${me.targetHours} saat`;
      saveState();
      renderStats();
      if (apiBase()) {
        apiCall(`/api/companies/${encodeURIComponent(activeCompany.id)}/employees/${encodeURIComponent(me.id)}/availability`, "PATCH", {
          targetHours: me.targetHours
        }).catch((e) => toast(e.message));
      }
    },
    openNotificationsModal() {
      renderNotifications();
      document.getElementById("notifModal").classList.add("active");
    },
    markAllRead() {
      state.notifications.forEach((n) => {
        if (n.toEmpId === currentUserId || n.toEmpId === "all") n.read = true;
      });
      saveState();
      renderStats();
      renderNotifications();
      toast("Bütün bildirişlər oxundu kimi işarələndi.");
      if (apiBase()) {
        apiCall(`/api/companies/${encodeURIComponent(activeCompany.id)}/notifications/read-all`, "POST", {
          empId: currentUserId
        }).catch(() => {});
      }
    },
    closeModal,
    openPitchDeck,
    nextSlide() {
      if (currentSlide < 5) {
        currentSlide++;
        updateSlide();
      } else {
        closeModal("pitchModal");
      }
    },
    prevSlide() {
      if (currentSlide > 1) {
        currentSlide--;
        updateSlide();
      }
    },
    goToSlide(n) {
      currentSlide = n;
      updateSlide();
    },
    toggleMobileView() {
      const on = document.body.classList.toggle("mobile-frame-active");
      const btn = document.getElementById("togglePhoneFrameBtn");
      if (btn) btn.textContent = on ? "🖥️ Masaüstü Görünüş" : "📱 Telefon Rejimi";
    },
    toggleDarkMode() {
      const root = document.documentElement;
      const isDark = root.getAttribute("data-theme") === "dark";
      root.setAttribute("data-theme", isDark ? "light" : "dark");
    },
    toggleAudio() {
      audioEnabled = !audioEnabled;
      toast(audioEnabled ? "🔊 Səs aktivdir" : "🔇 Səs söndürüldü");
    },
    resetDemoData() {
      if (confirm("Bu şirkətin bütün test məlumatlarını ilkin vəziyyətə qaytarmaq istəyirsiniz?")) {
        localStorage.removeItem(storageKey());
        loadState();
        renderAll();
        toast("Məlumatlar ilkin vəziyyətə qaytarıldı.");
      }
    }
  };
})();
