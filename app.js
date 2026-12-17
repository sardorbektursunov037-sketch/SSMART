import { state, BRANDS, BRAND_LABEL, fmt, usdOf, m6, m12, dateStr, el, loadCache, fetchPrices, priceText, toast } from "/common.js?v=20261217g";
import { nyDownload, nyPrint } from "/ny.js?v=20261217g";

let active = "ALL";
const $ = id => document.getElementById(id);

function visibleBrands() { return BRANDS.filter(b => state.data[b].some(r => r[1] > 0)); }

function renderTabs() {
  const tabs = $("tabs"); tabs.replaceChildren();
  const list = ["ALL", ...visibleBrands()];
  if (!list.includes(active)) active = "ALL";
  list.forEach(b => tabs.append(el("button", {
    type: "button", class: "tab" + (b === active ? " on" : ""), "data-b": b,
    onclick: () => { active = b; render(); }
  }, b === "ALL" ? "⚡ Hammasi" : BRAND_LABEL[b])));
}

function table(brand, rows) {
  const tb = el("tbody");
  tb.append(el("tr", { class: "brand-row" }, el("td", { colspan: "5" },
    el("span", { class: "bn" }, BRAND_LABEL[brand].toUpperCase()), el("span", { class: "bc" }, rows.length + " TA MODEL"))));
  rows.forEach(r => tb.append(el("tr", null,
    el("td", { class: "m" }, r[0]),
    el("td", { class: "p" }, fmt(r[1])),
    el("td", { class: "u" }, "$" + usdOf(r[1])),
    el("td", { class: "n n6" }, fmt(m6(r[1]))),
    el("td", { class: "n n12" }, fmt(m12(r[1])))
  )));
  return el("section", { class: "card b-" + brand.toLowerCase() },
    el("h2", { class: "sr" }, BRAND_LABEL[brand]),
    el("div", { class: "tw" }, el("table", null,
      el("thead", null, el("tr", null,
        el("th", { class: "hm" }, "Model"), el("th", { class: "r hp" }, "Naqd narxi"), el("th", { class: "r hu" }, "USD"),
        el("th", { class: "r h6" }, "6 oy / oy"), el("th", { class: "r h12" }, "12 oy / oy"))),
      tb,
      el("tfoot", null, el("tr", null, el("td", { colspan: "5" }, el("div", { class: "ft" },
        el("span", null, "Qarshi · t.me/ssmart_uz"), el("span", { class: "fk" }, "1 yil kafolat"))))))));
}

function render() {
  if (!state.loaded) return;
  renderTabs();
  const q = $("q").value.trim().toLowerCase();
  const brands = active === "ALL" ? visibleBrands() : [active];
  const main = $("main"); main.replaceChildren(el("h1", { class: "sr" }, "SSMART telefon va noutbuk narxlari — Qarshi"));
  let total = 0;
  brands.forEach(b => {
    const rows = state.data[b].filter(r => r[1] > 0 && (!q || r[0].toLowerCase().includes(q)));
    total += rows.length;
    if (rows.length) main.append(table(b, rows));
  });
  if (!total) main.append(el("p", { class: "empty" }, "Model topilmadi"));
  $("count").textContent = "Jami " + total + " ta model";
  $("date").textContent = dateStr(state.ts);
  $("k6").textContent = state.k6; $("k12").textContent = state.k12;
}

function setStatus(t, cls) { $("status").textContent = t; $("status").className = "pill " + (cls || ""); }

// 1) Oxirgi saqlangan narxlar darhol (ikkinchi kirishdan boshlab)
if (loadCache()) { render(); setStatus("⟳ yangilanmoqda…"); }

// 2) Yangi narxlarni olish (~3 KB) va har daqiqada tekshirish
async function refresh() {
  try {
    const changed = await fetchPrices();
    if (changed) render();
    setStatus("✓ yangi", "ok");
  } catch (e) {
    setStatus(state.loaded ? "⚠ oflayn (oxirgi saqlangan)" : "⚠ ulanmadi", "bad");
    if (!state.loaded) $("main").replaceChildren(el("p", { class: "empty" }, "Narxlarni yuklab bo'lmadi. Internetni tekshirib, sahifani yangilang."));
  }
}
refresh();
function tickDate() { if (state.loaded) $("date").textContent = dateStr(); }
setInterval(() => { tickDate(); if (!document.hidden) refresh(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { tickDate(); refresh(); } });

$("q").addEventListener("input", render);

$("copyBtn").addEventListener("click", async () => {
  if (!state.loaded) return;
  const brands = active === "ALL" ? visibleBrands() : [active];
  try { await navigator.clipboard.writeText(priceText(brands)); toast("✓ Nusxalandi"); }
  catch (e) { toast("Nusxalab bo'lmadi"); }
});

// Printer: admin tanlagan dizaynda, faqat telefonlar, bitta varaq
$("printBtn").addEventListener("click", () => { if (state.loaded) nyPrint(); });

$("pngBtn").addEventListener("click", () => {
  if (!state.loaded) return;
  nyDownload(active === "ALL" ? "ALL" : [active]);
});

/* ---------- Admin: kod bilan kirish ---------- */
const dlg = $("adminDlg");
$("adminBtn").addEventListener("click", () => { $("adminErr").textContent = ""; $("adminCode").value = ""; dlg.showModal(); $("adminCode").focus(); });
$("adminCancel").addEventListener("click", () => dlg.close());
$("adminForm").addEventListener("submit", async e => {
  e.preventDefault();
  const code = $("adminCode").value.trim();
  try {
    const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || !out.ok) throw new Error(out.error || "Kod noto'g'ri");
    sessionStorage.setItem("ssmart_admin_code", code);
    location.href = "/admin";
  } catch (err) { $("adminErr").textContent = err.message; $("adminCode").select(); }
});
