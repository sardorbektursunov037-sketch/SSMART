import { state, BRANDS, BRAND_LABEL, fmt, m6, m12, el, renderBrandPng, toast, fetchPrices, buildPayload } from "/common.js";

const $ = id => document.getElementById(id);
const CODE_KEY = "ssmart_admin_code";
let active = "SAMSUNG", dirty = false;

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
  BRANDS.forEach(b => tabs.append(el("button", {
    type: "button", class: "tab" + (b === active ? " on" : ""),
    onclick: () => { active = b; renderAll(); }
  }, BRAND_LABEL[b] + " (" + state.data[b].length + ")")));
}

function renderEditor() {
  const rows = state.data[active];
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
        el("button", { type: "button", class: "ib", title: "Yuqoriga", onclick: () => move(i, -1) }, "↑"),
        el("button", { type: "button", class: "ib", title: "Pastga", onclick: () => move(i, 1) }, "↓"),
        el("button", { type: "button", class: "ib del", title: "O'chirish", onclick: () => del(i) }, "✕"))));
  });
  $("editor").replaceChildren(
    el("div", { class: "tw ed" }, el("table", null,
      el("thead", null, el("tr", null, el("th", null, "Model"), el("th", { class: "r" }, "Naqd narx (so'm)"),
        el("th", { class: "r" }, "6 oy / oy"), el("th", { class: "r" }, "12 oy / oy"), el("th", null, ""))),
      tb)),
    el("button", { type: "button", class: "btn teal add", onclick: addRow }, "＋ Model qo'shish"));
}

function move(i, d) {
  const a = state.data[active], j = i + d;
  if (j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]]; markDirty(); renderEditor();
}
function del(i) {
  if (!confirm("“" + state.data[active][i][0] + "” o'chirilsinmi?")) return;
  state.data[active].splice(i, 1); markDirty(); renderAll();
}
function addRow() {
  state.data[active].push(["Yangi model", 0, ""]); markDirty(); renderAll();
  const inputs = $("editor").querySelectorAll("tbody tr:last-child input");
  inputs[0].focus(); inputs[0].select();
}

function renderTg() {
  const box = $("tgBrands");
  const checked = new Set([...box.querySelectorAll("input:checked")].map(i => i.value));
  box.replaceChildren();
  BRANDS.filter(b => state.data[b].some(r => r[1] > 0)).forEach(b => {
    const cb = el("input", { type: "checkbox", value: b });
    cb.checked = checked.size ? checked.has(b) : true;
    box.append(el("label", null, cb, BRAND_LABEL[b]));
  });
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
function selectedBrands() { return [...$("tgBrands").querySelectorAll("input:checked")].map(i => i.value); }

$("previewBtn").addEventListener("click", async () => {
  const pv = $("preview"); pv.replaceChildren();
  for (const b of selectedBrands()) {
    const blob = await renderBrandPng(b);
    pv.append(el("img", { src: URL.createObjectURL(blob), alt: BRAND_LABEL[b] }));
  }
});

$("sendBtn").addEventListener("click", async () => {
  const brands = selectedBrands();
  if (!brands.length) return toast("Brend tanlang");
  if (dirty) return toast("Avval o'zgarishlarni saqlang");
  if (brands.length > 10) return toast("Bir martada ko'pi bilan 10 ta rasm");
  if (!confirm(brands.length + " ta rasm kanalga yuborilsinmi?")) return;
  const btn = $("sendBtn"); btn.disabled = true; btn.textContent = "⏳ Yuborilmoqda…";
  try {
    const fd = new FormData();
    for (const b of brands) fd.append("photo", await renderBrandPng(b), b.toLowerCase() + ".png");
    fd.append("caption", $("caption").value);
    const res = await fetch("/api/telegram", { method: "POST", headers: { "x-admin-code": sessionStorage.getItem(CODE_KEY) }, body: fd });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.ok) throw new Error(out.error || "HTTP " + res.status);
    toast("✓ Telegramga yuborildi");
  } catch (err) {
    toast("✕ Yuborilmadi: " + err.message);
  } finally { btn.disabled = false; btn.textContent = "📨 Kanalga yuborish"; }
});
