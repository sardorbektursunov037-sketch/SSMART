import { state, BRANDS, BRAND_LABEL, fmt, usdOf, m6, m12, dateStr, el, toast, fetchPrices, buildPayload } from "/common.js?v=20261217h";

import { nyRenderBrands, nyPrint } from "/ny.js?v=20261217h";

const $ = id => document.getElementById(id);
const CODE_KEY = "ssmart_admin_code";
let active = "ALL", dirty = false;

/* ---------- Kirish: 5566 kodi ---------- */
async function tryLogin(code) {
  const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok || !out.ok) throw new Error(out.error || "Kod noto'g'ri");
  sessionStorage.setItem(CODE_KEY, code);
  $("loginBox").hidden = true; $("panel").hidden = false;
  if (!out.kv) setState("⚠ Cloudflare'da NARX (KV) ulanmagan — saqlab bo'lmaydi", "bad");
  await loadPrices();
}
function showLogin(msg) {
  $("loginBox").hidden = false; $("panel").hidden = true;
  $("loginErr").textContent = msg || ""; $("code").focus();
}

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  try { await tryLogin($("code").value.trim()); $("code").value = ""; }
  catch (err) { $("loginErr").textContent = err.message; }
});
$("logoutBtn").addEventListener("click", () => {
  if (dirty && !confirm("Saqlanmagan o'zgarishlar bor. Baribir chiqasizmi?")) return;
  dirty = false; sessionStorage.removeItem(CODE_KEY); location.href = "/";
});

const saved = sessionStorage.getItem(CODE_KEY);
if (saved) tryLogin(saved).catch(() => { sessionStorage.removeItem(CODE_KEY); showLogin(); });
else showLogin();

/* ---------- Narxlarni yuklash ---------- */
async function loadPrices() {
  try {
    await fetchPrices();
    $("kurs").value = state.kurs; $("k6").value = state.k6; $("k12").value = state.k12;
    if (!$("saveState").classList.contains("bad")) setState("✓ Yuklandi", "ok");
    addPending();
    renderAll();
  } catch (e) { setState("⚠ Narxlarni yuklab bo'lmadi", "bad"); }
}

/* Yangi modellar: ro'yxatda bo'lmasa narxi bo'sh holda qo'shiladi (narxni admin kiritadi).
   Narx kiritilmaguncha saytda ko'rinmaydi. Saqlangandan keyin qayta qo'shilmaydi. */
const PENDING_KEY = "ssmart_pending_20261217";
const PENDING = {
  SAMSUNG: ["Samsung Galaxy A07 4/128GB", "Samsung Galaxy A07S 4/128GB"],
  APPLE: ["iPhone 17 Pro Max 256GB"],
  XIAOMI: ["Redmi A7 Pro 4/128GB", "Redmi Note 17 Pro 8/256GB", "Redmi Note 17 Pro Max 8/256GB"],
  POCO: ["Poco C85 8/256GB", "Poco C71 4/128GB"]
};
const normName = t => String(t).toLowerCase().replace(/sm-[a-z0-9]+(\/ds)?/g, "").replace(/xiaomi|gb|\s|\+/g, "").replace("8256", "8/256");
function addPending() {
  try { if (localStorage.getItem(PENDING_KEY) === "1") return; } catch (e) { }
  let n = 0;
  for (const [brand, models] of Object.entries(PENDING)) {
    const have = new Set(state.data[brand].map(r => normName(r[0])));
    models.forEach(m => { if (!have.has(normName(m))) { state.data[brand].push([m, 0, ""]); n++; } });
  }
  if (n) { markDirty(); setState("● " + n + " ta yangi model qo'shildi — narxini kiriting", "warn"); }
}

function setState(t, cls) { $("saveState").textContent = t; $("saveState").className = "pill " + (cls || ""); }
function markDirty() { dirty = true; $("saveBtn").disabled = false; setState("● Saqlanmagan", "warn"); }
window.addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

/* ---------- Muharrir ---------- */
function renderTabs() {
  const tabs = $("tabs"); tabs.replaceChildren();
  const total = BRANDS.reduce((n, b) => n + state.data[b].length, 0);
  ["ALL", ...BRANDS].forEach(b => tabs.append(el("button", {
    type: "button", class: "tab" + (b === active ? " on" : ""),
    onclick: () => { active = b; renderAll(); }
  }, b === "ALL" ? "⚡ Hammasi (" + total + ")" : BRAND_LABEL[b] + " (" + state.data[b].length + ")")));
}

/* Bitta brend kartasi — tanlangan dizayn (Yangi yil yoki Oddiy) PNG'dagi bilan bir xil.
   Yangi yil: bilan bir xil (ny-bg.png bo'laklari).
   "Hammasi" bo'limida hamma brendlar ketma-ket chiqadi */
function brandEditor(brand) {
  const rows = state.data[brand];
  const body = el("div", { class: "nye-body" },
    el("div", { class: "nye-chip" }, el("b", null, brand), el("span", null, rows.length + " TA MODEL")));
  rows.forEach((r, i) => {
    const usd = el("div", { class: "nye-c u" }, r[1] ? "$" + usdOf(r[1]) : "");
    const c6 = el("div", { class: "nye-c n6" }, r[1] ? fmt(m6(r[1])) : "");
    const c12 = el("div", { class: "nye-c n12" }, r[1] ? fmt(m12(r[1])) : "");
    const name = el("input", { class: "nye-name", value: r[0], "aria-label": "Model nomi" });
    name.addEventListener("input", () => { r[0] = name.value; markDirty(); });
    const price = el("input", { class: "nye-price", inputmode: "numeric", value: r[1] ? fmt(r[1]) : "", placeholder: "0", "aria-label": "Narx" });
    price.addEventListener("input", () => {
      r[1] = Number(price.value.replace(/\D/g, "")) || 0;
      usd.textContent = r[1] ? "$" + usdOf(r[1]) : "";
      c6.textContent = r[1] ? fmt(m6(r[1])) : ""; c12.textContent = r[1] ? fmt(m12(r[1])) : "";
      markDirty();
    });
    price.addEventListener("blur", () => { price.value = r[1] ? fmt(r[1]) : ""; });
    body.append(el("div", { class: "nye-row" },
      el("div", { class: "nye-m" }, name,
        el("span", { class: "nye-act" },
          el("button", { type: "button", class: "ib", title: "Yuqoriga", onclick: () => move(brand, i, -1) }, "↑"),
          el("button", { type: "button", class: "ib", title: "Pastga", onclick: () => move(brand, i, 1) }, "↓"),
          el("button", { type: "button", class: "ib del", title: "O'chirish", onclick: () => del(brand, i) }, "✕"))),
      el("div", { class: "nye-pr" + (i % 2 ? " alt" : "") },
        el("div", { class: "nye-c p" }, price), usd, c6, c12)));
  });
  body.append(el("button", { type: "button", class: "nye-add", onclick: () => addRow(brand) }, "＋ " + BRAND_LABEL[brand] + " modeli qo'shish"));
  if (state.design === "classic") {
    const cols = el("div", { class: "cle-cols" }, el("span", null, "MODEL"),
      el("span", { class: "c-p" }, "NAQT NARXI"), el("span", { class: "c-u" }, "USD"),
      el("span", { class: "c-6" }, "6 OY / OY"), el("span", { class: "c-12" }, "12 OY / OY"));
    return el("section", { class: "nye cl", "data-b": brand },
      el("div", { class: "cle-head" }, cols), body,
      el("div", { class: "cle-foot" }, el("span", null, "Qarshi · t.me/ssmart_uz"), el("b", null, "1 YIL KAFOLAT")));
  }
  return el("section", { class: "nye", "data-b": brand },
    el("div", { class: "nye-head" }, el("span", { class: "nye-date" }, dateStr(state.ts))),
    body,
    el("div", { class: "nye-foot" }));
}

function renderEditor() {
  const list = active === "ALL" ? BRANDS : [active];
  $("editor").replaceChildren(...list.map(b => brandEditor(b)));
}

function move(brand, i, d) {
  const a = state.data[brand], j = i + d;
  if (j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]]; markDirty(); renderEditor();
}
function del(brand, i) {
  if (!confirm("“" + state.data[brand][i][0] + "” o'chirilsinmi?")) return;
  state.data[brand].splice(i, 1); markDirty(); renderAll();
}
function addRow(brand) {
  state.data[brand].push(["Yangi model", 0, ""]); markDirty(); renderAll();
  const inputs = $("editor").querySelectorAll('section[data-b="' + brand + '"] .nye-row:last-of-type input');
  inputs[0].focus(); inputs[0].select();
}

/* Telegram'ga faqat telefon brendlari ketadi (Noutbuk va Planshet kirmaydi) */
const PHONE_BRANDS = ["SAMSUNG", "XIAOMI", "HONOR", "POCO", "APPLE"];

function renderAll() { renderTabs(); renderDesign(); renderEditor(); }

/* ---------- Dizayn: Oddiy / Yangi yil (hamma uchun: sayt, admin, Telegram) ---------- */
function renderDesign() {
  $("dzClassic").classList.toggle("on", state.design === "classic");
  $("dzNy").classList.toggle("on", state.design !== "classic");
}
async function setDesign(d) {
  if (state.design === d) return;
  const prev = state.design;
  state.design = d; renderDesign(); renderEditor();
  try {
    const r = await fetch("/api/design", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: sessionStorage.getItem(CODE_KEY), design: d }) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || !out.ok) throw new Error(out.error || "HTTP " + r.status);
    toast(d === "classic" ? "✓ Oddiy dizayn yoqildi — hammada" : "✓ Yangi yil dizayni yoqildi — hammada");
  } catch (err) {
    state.design = prev; renderDesign(); renderEditor();
    toast("✕ Dizayn o'zgarmadi: " + err.message);
  }
}
$("dzClassic").addEventListener("click", () => setDesign("classic"));
$("dzNy").addEventListener("click", () => setDesign("ny"));

["kurs", "k6", "k12"].forEach(id => $(id).addEventListener("input", () => {
  const v = Number($(id).value);
  if (v > 0) { state[id] = v; markDirty(); renderEditor(); }
}));

/* ---------- Saqlash ---------- */
$("saveBtn").addEventListener("click", async () => {
  // bo'sh nomli qatorlarni tashlab yuboramiz
  BRANDS.forEach(b => { state.data[b] = state.data[b].filter(r => r[0].trim()); state.data[b].forEach(r => r[0] = r[0].trim()); });
  $("saveBtn").disabled = true; setState("⏳ Saqlanmoqda…");
  try {
    const r = await fetch("/api/save", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: sessionStorage.getItem(CODE_KEY), payload: buildPayload() }) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || !out.ok) throw new Error(out.error || "HTTP " + r.status);
    state.ts = out.ts;
    dirty = false;
    try { localStorage.setItem(PENDING_KEY, "1"); } catch (e) { }
    setState("✓ Saqlandi " + new Date().toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" }), "ok");
    toast("✓ Narxlar saqlandi"); renderAll();
  } catch (err) {
    $("saveBtn").disabled = false;
    setState("✕ Saqlanmadi: " + err.message, "bad");
  }
});

/* ---------- Telegram ---------- */
// Printer: tanlangan dizaynda, faqat telefonlar (saqlanmagan o'zgarishlar ham chiqadi)
$("printBtn").addEventListener("click", () => { if (state.loaded) nyPrint(); });

$("sendBtn").addEventListener("click", async () => {
  const btn = $("sendBtn");
  if (btn.disabled) return;
  btn.disabled = true; btn.textContent = "⏳ Tayyorlanmoqda…";
  try {
    const images = await nyRenderBrands(PHONE_BRANDS, true);
    if (!images.length) throw new Error("Yuborish uchun model topilmadi");
    btn.textContent = "⏳ Yuborilmoqda…";
    const fd = new FormData();
    for (const im of images.slice(0, 10)) fd.append("photo", im.blob, im.name);
    const res = await fetch("/api/telegram", { method: "POST", headers: { "x-admin-code": sessionStorage.getItem(CODE_KEY) }, body: fd });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.ok) throw new Error(out.error || "HTTP " + res.status);
    toast("✓ Telegramga yuborildi (" + Math.min(images.length, 10) + " ta rasm)" + (out.premium === false ? " — premium emojisiz" : ""));
    setState("✓ Telegramga yuborildi", "ok");
  } catch (err) {
    toast("✕ Yuborilmadi: " + err.message);
    setState("✕ Telegram: " + err.message, "bad");
  } finally { btn.disabled = false; btn.textContent = "📨 Telegramga yuborish"; }
});
