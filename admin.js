import { state, BRANDS, BRAND_LABEL, fmt, m6, m12, el, renderBrandPng, toast } from "/common.js";
import { app, watchPrices, savePrices, loginToEmail, LOGIN_DOMAIN } from "/cloud.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const auth = getAuth(app);
const $ = id => document.getElementById(id);
let active = "SAMSUNG", dirty = false, remotePending = false, unsub = null;

/* ---------- Kirish / chiqish ---------- */
onAuthStateChanged(auth, user => {
  $("loginBox").hidden = !!user;
  $("panel").hidden = !user;
  $("who").textContent = user ? user.email.replace("@" + LOGIN_DOMAIN, "") : "";
  if (user && !unsub) unsub = watchPrices(onRemote, err => setState("⚠ " + (err.code || "ulanmadi"), "bad"));
});

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  $("loginErr").textContent = "";
  try { await signInWithEmailAndPassword(auth, loginToEmail($("login").value), $("pass").value); $("pass").value = ""; }
  catch (err) { $("loginErr").textContent = "Login yoki parol xato"; }
});
$("logoutBtn").addEventListener("click", () => {
  if (dirty && !confirm("Saqlanmagan o'zgarishlar bor. Baribir chiqasizmi?")) return;
  dirty = false; signOut(auth); location.reload();
});

/* ---------- Bulutdan kelgan ma'lumot ---------- */
function onRemote() {
  if (dirty) { remotePending = true; setState("⚠ Boshqa joyda o'zgardi — saqlasangiz ustidan yoziladi", "warn"); return; }
  $("kurs").value = state.kurs; $("k6").value = state.k6; $("k12").value = state.k12;
  setState("✓ Sinxron", "ok");
  renderAll();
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
    await savePrices();
    dirty = false; remotePending = false;
    setState("✓ Saqlandi " + new Date().toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" }), "ok");
    toast("✓ Narxlar saqlandi"); renderAll();
  } catch (err) {
    $("saveBtn").disabled = false;
    setState("✕ Saqlanmadi: " + (err.code || err.message), "bad");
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
    const token = await auth.currentUser.getIdToken();
    const res = await fetch("/api/telegram", { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.ok) throw new Error(out.error || "HTTP " + res.status);
    toast("✓ Telegramga yuborildi");
  } catch (err) {
    toast("✕ Yuborilmadi: " + err.message);
  } finally { btn.disabled = false; btn.textContent = "📨 Kanalga yuborish"; }
});
