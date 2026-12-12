import { state, BRANDS, BRAND_LABEL, fmt, m6, m12, el, toast, fetchPrices, buildPayload } from "/common.js";

import { nyRenderBrands } from "/ny.js";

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
    renderAll();
  } catch (e) { setState("⚠ Narxlarni yuklab bo'lmadi", "bad"); }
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

/* Bitta brend jadvali. "Hammasi" bo'limida hamma brendlar ketma-ket chiqadi */
function brandEditor(brand, withTitle) {
  const rows = state.data[brand];
  const tb = el("tbody");
  rows.forEach((r, i) => {
    const calc6 = el("td", { class: "calc" }, fmt(m6(r[1])));
    const calc12 = el("td", { class: "calc" }, fmt(m12(r[1])));
    const name = el("input", { value: r[0], "aria-label": "Model nomi" });
    name.addEventListener("input", () => { r[0] = name.value; markDirty(); });
    const price = el("input", { class: "price", inputmode: "numeric", value: r[1] ? fmt(r[1]) : "", placeholder: "0", "aria-label": "Narx" });
    price.addEventListener("input", () => {
      r[1] = Number(price.value.replace(/\D/g, "")) || 0;
      calc6.textContent = fmt(m6(r[1])); calc12.textContent = fmt(m12(r[1]));
      markDirty();
    });
    price.addEventListener("blur", () => { price.value = r[1] ? fmt(r[1]) : ""; });
    tb.append(el("tr", null,
      el("td", null, name), el("td", null, price), calc6, calc12,
      el("td", { class: "act" },
        el("button", { type: "button", class: "ib", title: "Yuqoriga", onclick: () => move(brand, i, -1) }, "↑"),
        el("button", { type: "button", class: "ib", title: "Pastga", onclick: () => move(brand, i, 1) }, "↓"),
        el("button", { type: "button", class: "ib del", title: "O'chirish", onclick: () => del(brand, i) }, "✕"))));
  });
  return el("section", { class: "ed-brand", "data-b": brand },
    withTitle ? el("h2", { class: "ed-title" }, BRAND_LABEL[brand]) : null,
    el("div", { class: "tw ed" }, el("table", null,
      el("thead", null, el("tr", null, el("th", null, "Model"), el("th", { class: "r" }, "Naqd narx (so'm)"),
        el("th", { class: "r" }, "6 oy / oy"), el("th", { class: "r" }, "12 oy / oy"), el("th", null, ""))),
      tb)),
    el("button", { type: "button", class: "btn teal add", onclick: () => addRow(brand) }, "＋ " + BRAND_LABEL[brand] + " modeli qo'shish"));
}

function renderEditor() {
  const list = active === "ALL" ? BRANDS : [active];
  $("editor").replaceChildren(...list.map(b => brandEditor(b, active === "ALL")));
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
  const inputs = $("editor").querySelectorAll('section[data-b="' + brand + '"] tbody tr:last-child input');
  inputs[0].focus(); inputs[0].select();
}

/* Telegram: "Hammasi" = faqat telefon brendlari (Noutbuk va Planshet kirmaydi) */
const PHONE_BRANDS = ["SAMSUNG", "XIAOMI", "HONOR", "POCO", "APPLE"];
function renderTg() {
  const box = $("tgBrands");
  const old = box.querySelectorAll("input[value]:not(#tgAll)");
  const checked = new Set([...box.querySelectorAll("input[value]:checked")].map(i => i.value));
  box.replaceChildren();
  const brands = BRANDS.filter(b => state.data[b].some(r => r[1] > 0));
  const all = el("input", { type: "checkbox", id: "tgAll" });
  box.append(el("label", { class: "all" }, all, "📱 Hammasi (telefonlar)"));
  const boxes = brands.map(b => {
    const cb = el("input", { type: "checkbox", value: b });
    cb.checked = old.length ? checked.has(b) : PHONE_BRANDS.includes(b);
    box.append(el("label", null, cb, BRAND_LABEL[b]));
    return cb;
  });
  const sync = () => { all.checked = boxes.every(cb => cb.checked === PHONE_BRANDS.includes(cb.value)); };
  all.addEventListener("change", () => {
    boxes.forEach(cb => cb.checked = all.checked && PHONE_BRANDS.includes(cb.value));
  });
  boxes.forEach(cb => cb.addEventListener("change", sync));
  sync();
}

function renderAll() { renderTabs(); renderEditor(); renderTg(); }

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
    setState("✓ Saqlandi " + new Date().toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" }), "ok");
    toast("✓ Narxlar saqlandi"); renderAll();
  } catch (err) {
    $("saveBtn").disabled = false;
    setState("✕ Saqlanmadi: " + err.message, "bad");
  }
});

/* ---------- Telegram ---------- */
function selectedBrands() { return [...$("tgBrands").querySelectorAll("input[value]:checked")].map(i => i.value); }

$("previewBtn").addEventListener("click", async () => {
  const pv = $("preview"); pv.replaceChildren();
  for (const im of await nyRenderBrands(selectedBrands()))
    pv.append(el("img", { src: URL.createObjectURL(im.blob), alt: im.name }));
});

$("sendBtn").addEventListener("click", async () => {
  const brands = selectedBrands();
  if (!brands.length) return toast("Brend tanlang");
  if (dirty) return toast("Avval o'zgarishlarni saqlang");
  const btn = $("sendBtn"); btn.disabled = true; btn.textContent = "⏳ Tayyorlanmoqda…";
  try {
    const images = await nyRenderBrands(brands, true);
    if (!images.length) throw new Error("Yuborish uchun model topilmadi");
    if (images.length > 10) throw new Error(images.length + " ta rasm chiqdi — bir martada ko'pi bilan 10 ta");
    if (!confirm(images.length + " ta rasm guruhga yuborilsinmi?")) throw new Error("bekor qilindi");
    btn.textContent = "⏳ Yuborilmoqda…";
    const fd = new FormData();
    for (const im of images) fd.append("photo", im.blob, im.name);
    fd.append("caption", $("caption").value);
    const res = await fetch("/api/telegram", { method: "POST", headers: { "x-admin-code": sessionStorage.getItem(CODE_KEY) }, body: fd });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.ok) throw new Error(out.error || "HTTP " + res.status);
    toast("✓ Telegramga yuborildi");
  } catch (err) {
    toast("✕ Yuborilmadi: " + err.message);
  } finally { btn.disabled = false; btn.textContent = "📨 Kanalga yuborish"; }
});
