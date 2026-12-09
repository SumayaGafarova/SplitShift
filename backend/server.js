require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = process.env.PORT || 4000;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn("⚠️  SUPABASE_URL və ya SUPABASE_SERVICE_ROLE_KEY təyin olunmayıb.");
}

const supabase =
  SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false }
      })
    : null;

const DAYS_FULL = [
  "Bazar ertəsi",
  "Çərşənbə axşamı",
  "Çərşənbə",
  "Cümə axşamı",
  "Cümə",
  "Şənbə",
  "Bazar"
];

// Security headers
app.use(helmet());
app.use(express.json({ limit: "100kb" }));

// CORS
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS blocked for origin: " + origin));
    }
  })
);

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Çox sayda sorğu göndərildi, zəhmət olmasa bir az gözləyin." }
});
app.use("/api/", apiLimiter);

function requireDb(req, res, next) {
  if (!supabase) {
    return res.status(503).json({ error: "Verilənlər bazası (Supabase) konfiqurasiya olunmayıb." });
  }
  return next();
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function validId(str) {
  return typeof str === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(str);
}

// Health endpoint for Render
app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "splitshift-api", dbConfigured: Boolean(supabase) });
});

// 1. Şirkətin bütün təcrid olunmuş məlumatını al
app.get("/api/companies/:companyId/state", requireDb, async (req, res) => {
  const { companyId } = req.params;
  if (!validId(companyId)) return res.status(400).json({ error: "Yanlış şirkət ID" });

  try {
    const [{ data: company, error: cErr }, { data: emps, error: eErr }, { data: shifts, error: sErr }, { data: reqs, error: rErr }, { data: notifs, error: nErr }] =
      await Promise.all([
        supabase.from("companies").select("*").eq("id", companyId).single(),
        supabase.from("employees").select("*").eq("company_id", companyId),
        supabase.from("shifts").select("*").eq("company_id", companyId),
        supabase.from("swap_requests").select("*").eq("company_id", companyId).order("created_at", { ascending: true }),
        supabase.from("notifications").select("*").eq("company_id", companyId).order("created_at", { ascending: false }).limit(100)
      ]);

    if (cErr || !company) return res.status(404).json({ error: "Şirkət tapılmadı" });
    if (eErr || sErr || rErr || nErr) throw eErr || sErr || rErr || nErr;

    res.json({
      company: {
        id: company.id,
        name: company.name,
        sector: company.sector,
        subtitle: company.subtitle,
        defaultUserId: company.default_user_id,
        slots: company.slots,
        departments: company.departments
      },
      state: {
        employees: emps.map((e) => ({
          id: e.id,
          name: e.name,
          profession: e.profession,
          dept: e.dept,
          section: e.section,
          isSupervisor: e.is_supervisor,
          targetHours: e.target_hours,
          avail: e.avail || []
        })),
        shifts: shifts.map((s) => ({
          id: s.id,
          empId: s.emp_id,
          day: s.day,
          slot: s.slot
        })),
        requests: reqs.map((r) => ({
          id: r.id,
          shiftId: r.shift_id,
          fromEmpId: r.from_emp_id,
          toEmpId: r.to_emp_id,
          tradeShiftId: r.trade_shift_id,
          note: r.note,
          type: r.type,
          status: r.status,
          createdAt: r.created_label
        })),
        notifications: notifs.map((n) => ({
          id: n.id,
          toEmpId: n.to_emp_id,
          title: n.title,
          text: n.text,
          time: n.time_label,
          read: n.read
        }))
      }
    });
  } catch (err) {
    console.error("State error:", err.message);
    res.status(500).json({ error: "Server xətası baş verdi" });
  }
});

// 2. Növbə sorğusu yarat (əvəzçi tap və ya 1-ə-1 dəyişmə)
app.post("/api/companies/:companyId/requests", requireDb, async (req, res) => {
  const { companyId } = req.params;
  const { shiftId, fromEmpId, toEmpId = null, tradeShiftId = null, note = "", type = "drop" } = req.body || {};

  if (!validId(companyId) || !validId(shiftId) || !validId(fromEmpId)) {
    return res.status(400).json({ error: "Məlumatlar natamamdır" });
  }
  if (!["drop", "trade"].includes(type)) {
    return res.status(400).json({ error: "Yanlış sorğu növü" });
  }

  try {
    const [{ data: fromEmp }, { data: shift }, { data: existing }] = await Promise.all([
      supabase.from("employees").select("*").eq("id", fromEmpId).eq("company_id", companyId).single(),
      supabase.from("shifts").select("*").eq("id", shiftId).eq("company_id", companyId).single(),
      supabase.from("swap_requests").select("id").eq("company_id", companyId).eq("shift_id", shiftId).in("status", ["Open", "Pending"])
    ]);

    if (!fromEmp || !shift || shift.emp_id !== fromEmpId) {
      return res.status(403).json({ error: "Növbə və ya əməkdaş tapılmadı" });
    }
    if (fromEmp.profession === "Təyin edilməyib") {
      return res.status(400).json({ error: "Peşə təyin olunmadığı üçün əvəzləmə mümkün deyil" });
    }
    if (existing && existing.length > 0) {
      return res.status(409).json({ error: "Bu növbə üçün artıq aktiv sorğu var" });
    }

    let status = "Open";
    if (type === "trade") {
      if (!validId(toEmpId) || !validId(tradeShiftId)) {
        return res.status(400).json({ error: "1-ə-1 dəyişim üçün qarşı tərəf seçilməlidir" });
      }
      const { data: toEmp } = await supabase
        .from("employees")
        .select("*")
        .eq("id", toEmpId)
        .eq("company_id", companyId)
        .single();
      if (!toEmp || toEmp.profession !== fromEmp.profession) {
        return res.status(403).json({ error: "Yalnız eyni peşədən olan əməkdaşla dəyişmək olar" });
      }
      status = "Pending";
    }

    const reqId = uid("req");
    const cleanNote = String(note || "").slice(0, 280);
    const { error: insErr } = await supabase.from("swap_requests").insert({
      id: reqId,
      company_id: companyId,
      shift_id: shiftId,
      from_emp_id: fromEmpId,
      to_emp_id: toEmpId,
      trade_shift_id: tradeShiftId,
      note: cleanNote,
      type,
      status,
      created_label: "İndi"
    });
    if (insErr) throw insErr;

    // Yalnız eyni peşəli uyğun həmkarlara bildiriş
    if (status === "Open") {
      const [{ data: peers }, { data: slotBusy }] = await Promise.all([
        supabase.from("employees").select("*").eq("company_id", companyId).eq("profession", fromEmp.profession).neq("id", fromEmpId),
        supabase.from("shifts").select("emp_id").eq("company_id", companyId).eq("day", shift.day).eq("slot", shift.slot)
      ]);
      const busySet = new Set((slotBusy || []).map((x) => x.emp_id));
      const slotKey = `${shift.day}-${shift.slot}`;
      const eligiblePeers = (peers || []).filter((p) => !busySet.has(p.id) && Array.isArray(p.avail) && p.avail.includes(slotKey));

      if (eligiblePeers.length > 0) {
        await supabase.from("notifications").insert(
          eligiblePeers.map((p) => ({
            id: uid("n"),
            company_id: companyId,
            to_emp_id: p.id,
            title: `${fromEmp.profession} Növbə Sorğusu`,
            text: `${fromEmp.name} ${DAYS_FULL[shift.day]} növbəsi üçün əvəzçi axtarır.`,
            time_label: "İndi",
            read: false
          }))
        );
      }
    } else if (toEmpId) {
      await supabase.from("notifications").insert({
        id: uid("n"),
        company_id: companyId,
        to_emp_id: toEmpId,
        title: "1-ə-1 Növbə Dəyişimi Təklifi",
        text: `${fromEmp.name} sizinlə növbə dəyişmək istəyir.`,
        time_label: "İndi",
        read: false
      });
    }

    res.status(201).json({ ok: true, id: reqId });
  } catch (err) {
    console.error("Create request error:", err.message);
    res.status(500).json({ error: "Sorğu yaradılmadı" });
  }
});

// 3. Açıq növbəni götür (Claim)
app.post("/api/companies/:companyId/requests/:reqId/claim", requireDb, async (req, res) => {
  const { companyId, reqId } = req.params;
  const { empId } = req.body || {};
  if (!validId(companyId) || !validId(reqId) || !validId(empId)) {
    return res.status(400).json({ error: "Yanlış parametrlər" });
  }

  try {
    const { data: swapReq } = await supabase
      .from("swap_requests")
      .select("*")
      .eq("id", reqId)
      .eq("company_id", companyId)
      .single();

    if (!swapReq || swapReq.status !== "Open") {
      return res.status(404).json({ error: "Açıq sorğu tapılmadı" });
    }

    const [{ data: fromEmp }, { data: toEmp }, { data: shift }, { data: busy }] = await Promise.all([
      supabase.from("employees").select("*").eq("id", swapReq.from_emp_id).eq("company_id", companyId).single(),
      supabase.from("employees").select("*").eq("id", empId).eq("company_id", companyId).single(),
      supabase.from("shifts").select("*").eq("id", swapReq.shift_id).eq("company_id", companyId).single(),
      supabase.from("shifts").select("id").eq("company_id", companyId).eq("emp_id", empId)
    ]);

    if (!fromEmp || !toEmp || !shift) return res.status(404).json({ error: "Məlumat tapılmadı" });
    if (fromEmp.profession !== toEmp.profession) {
      return res.status(403).json({ error: `Peşə uyğun deyil: yalnız ${fromEmp.profession} əvəz edə bilər.` });
    }

    const slotKey = `${shift.day}-${shift.slot}`;
    if (!Array.isArray(toEmp.avail) || !toEmp.avail.includes(slotKey)) {
      return res.status(400).json({ error: "Sizin bu vaxtda boşluğunuz qeyd olunmayıb." });
    }

    const { error: updErr } = await supabase
      .from("swap_requests")
      .update({ status: "Pending", to_emp_id: empId })
      .eq("id", reqId)
      .eq("company_id", companyId)
      .eq("status", "Open");
    if (updErr) throw updErr;

    await supabase.from("notifications").insert({
      id: uid("n"),
      company_id: companyId,
      to_emp_id: swapReq.from_emp_id,
      title: "Növbəniz Götürüldü! ✅",
      text: `${toEmp.name} (${toEmp.profession}) sizin ${DAYS_FULL[shift.day]} növbənizi götürməyə razılaşdı.`,
      time_label: "İndi",
      read: false
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("Claim error:", err.message);
    res.status(500).json({ error: "Əməliyyat alınmadı" });
  }
});

// 4. Sorğunu ləğv et
app.post("/api/companies/:companyId/requests/:reqId/cancel", requireDb, async (req, res) => {
  const { companyId, reqId } = req.params;
  const { empId } = req.body || {};
  if (!validId(companyId) || !validId(reqId) || !validId(empId)) {
    return res.status(400).json({ error: "Yanlış parametrlər" });
  }

  try {
    const { error } = await supabase
      .from("swap_requests")
      .update({ status: "Cancelled" })
      .eq("id", reqId)
      .eq("company_id", companyId)
      .eq("from_emp_id", empId);
    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Ləğv etmək alınmadı" });
  }
});

// 5. Rəhbər / Nəzarətçi təsdiqi və ya rəddi
app.post("/api/companies/:companyId/requests/:reqId/decision", requireDb, async (req, res) => {
  const { companyId, reqId } = req.params;
  const { approved } = req.body || {};
  if (!validId(companyId) || !validId(reqId) || typeof approved !== "boolean") {
    return res.status(400).json({ error: "Yanlış parametrlər" });
  }

  try {
    const { data: swapReq } = await supabase
      .from("swap_requests")
      .select("*")
      .eq("id", reqId)
      .eq("company_id", companyId)
      .single();
    if (!swapReq || swapReq.status !== "Pending") {
      return res.status(404).json({ error: "Gözləyən sorğu tapılmadı" });
    }

    if (approved) {
      const { data: sh } = await supabase
        .from("shifts")
        .select("*")
        .eq("id", swapReq.shift_id)
        .eq("company_id", companyId)
        .single();

      if (swapReq.type === "trade" && swapReq.trade_shift_id) {
        await supabase.from("shifts").update({ emp_id: swapReq.to_emp_id }).eq("id", swapReq.shift_id).eq("company_id", companyId);
        await supabase.from("shifts").update({ emp_id: swapReq.from_emp_id }).eq("id", swapReq.trade_shift_id).eq("company_id", companyId);
      } else {
        await supabase.from("shifts").update({ emp_id: swapReq.to_emp_id }).eq("id", swapReq.shift_id).eq("company_id", companyId);
      }

      await supabase.from("swap_requests").update({ status: "Approved" }).eq("id", reqId).eq("company_id", companyId);

      const { data: toEmp } = await supabase.from("employees").select("name").eq("id", swapReq.to_emp_id).single();
      await supabase.from("notifications").insert([
        {
          id: uid("n"),
          company_id: companyId,
          to_emp_id: swapReq.from_emp_id,
          title: "Növbə Dəyişimi Təsdiqləndi ✅",
          text: `${DAYS_FULL[sh.day]} növbəniz ${toEmp ? toEmp.name : "həmkarınız"} tərəfindən əvəz edildi.`,
          time_label: "İndi",
          read: false
        },
        {
          id: uid("n"),
          company_id: companyId,
          to_emp_id: swapReq.to_emp_id,
          title: "Yeni Növbə Təsdiqləndi ✅",
          text: `${DAYS_FULL[sh.day]} növbəsi rəsmi olaraq sizin cədvələ əlavə olundu.`,
          time_label: "İndi",
          read: false
        }
      ]);
    } else {
      await supabase.from("swap_requests").update({ status: "Declined" }).eq("id", reqId).eq("company_id", companyId);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("Decision error:", err.message);
    res.status(500).json({ error: "Qərar icra olunmadı" });
  }
});

// 6. İşçinin boş vaxtlarını və hədəf saatını yenilə
app.patch("/api/companies/:companyId/employees/:empId/availability", requireDb, async (req, res) => {
  const { companyId, empId } = req.params;
  const { avail, targetHours } = req.body || {};
  if (!validId(companyId) || !validId(empId)) {
    return res.status(400).json({ error: "Yanlış parametrlər" });
  }

  const updateData = {};
  if (Array.isArray(avail)) {
    updateData.avail = avail.filter((x) => typeof x === "string" && /^[0-6]-[0-3]$/.test(x));
  }
  if (Number.isInteger(targetHours) && targetHours >= 10 && targetHours <= 80) {
    updateData.target_hours = targetHours;
  }

  try {
    const { error } = await supabase
      .from("employees")
      .update(updateData)
      .eq("id", empId)
      .eq("company_id", companyId);
    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Məlumat yenilənmədi" });
  }
});

// 7. Bildirişləri oxunmuş et
app.post("/api/companies/:companyId/notifications/read-all", requireDb, async (req, res) => {
  const { companyId } = req.params;
  const { empId } = req.body || {};
  if (!validId(companyId) || !validId(empId)) {
    return res.status(400).json({ error: "Yanlış parametrlər" });
  }

  try {
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("company_id", companyId)
      .eq("to_emp_id", empId);
    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Yenilənmədi" });
  }
});

app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({ error: "Daxili server xətası" });
});

app.listen(PORT, () => {
  console.log(`SplitShift API running on port ${PORT}`);
});
