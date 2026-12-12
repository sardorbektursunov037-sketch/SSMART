// SSMART — umumiy kod (sayt va admin panel uchun). Firebase kutubxonasi bu yerda YO'Q —
// mijoz sahifasi tez ochilishi uchun narxlar oddiy REST so'rovi bilan olinadi.

// Firebase web konfiguratsiyasi maxfiy emas (u faqat loyihani bildiradi).
// Himoya firestore.rules faylidagi qoidalar orqali ta'minlanadi.
export const FB_CFG = {
  apiKey: "AIzaSyBnUaWCMdY-1DSxcK5yzDxkBOppUYuYtvQ",
  authDomain: "ssmart-bfa9b.firebaseapp.com",
  projectId: "ssmart-bfa9b",
  storageBucket: "ssmart-bfa9b.firebasestorage.app",
  messagingSenderId: "1048341897502",
  appId: "1:1048341897502:web:c1424ca262f2e71b86a90f"
};
export const FILIAL = "QARSHI";
const LS_KEY = "ssmart_cache_v3";
const REST_URL = "https://firestore.googleapis.com/v1/projects/" + FB_CFG.projectId +
  "/databases/(default)/documents/ssmart/narx_v1?mask.fieldPaths=payload&mask.fieldPaths=ts&key=" + FB_CFG.apiKey;

export const BRANDS = ["SAMSUNG", "XIAOMI", "HONOR", "POCO", "APPLE", "NOUTBUK", "PLANSHET"];
export const BRAND_LABEL = { SAMSUNG: "Samsung", XIAOMI: "Xiaomi", HONOR: "Honor", POCO: "Poco", APPLE: "Apple", NOUTBUK: "Noutbuk", PLANSHET: "Planshet" };

/* Holat: data[brand] = [[model, narx, usd, ...qo'shimcha], ...] — eski sayt formati saqlanadi */
export const state = { data: emptyData(), kurs: 12300, k6: 1.35, k12: 1.55, ts: 0, loaded: false, raw: null };

function emptyData() { const d = {}; BRANDS.forEach(b => d[b] = []); return d; }

export function fmt(n) { return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
export function usdOf(price) { return state.kurs ? Math.round(price / state.kurs) : 0; }
export function m6(price) { return price * state.k6 / 6; }
export function m12(price) { return price * state.k12 / 12; }
export function dateStr(ts) {
  const d = ts ? new Date(ts) : new Date();
  return String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + d.getFullYear();
}

/* DOM yordamchisi: matn faqat textContent orqali qo'yiladi (XSS yo'q) */
export function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}

/* d = { payload: "<json matn>", ts: raqam } */
export function applyPayload(d) {
  let o = {};
  try { o = typeof d.payload === "string" ? JSON.parse(d.payload) : (d.payload || {}); } catch (e) { o = {}; }
  const src = (o.all && o.all[FILIAL]) || o.data || {};
  const data = emptyData();
  BRANDS.forEach(b => {
    if (Array.isArray(src[b])) data[b] = src[b]
      .filter(r => Array.isArray(r) && typeof r[0] === "string")
      .map(r => { const c = r.slice(); c[1] = Number(c[1]) || 0; return c; });
  });
  state.data = data;
  state.raw = o;
  if (Number(o.kurs) > 0) state.kurs = Number(o.kurs);
  if (Number(o.k6) > 0) state.k6 = Number(o.k6);
  if (Number(o.k12) > 0) state.k12 = Number(o.k12);
  state.ts = Number(d.ts) || 0;
  state.loaded = true;
}

/* Saqlash uchun payload (eski sayt formati bilan mos) */
export function buildPayload() {
  const all = Object.assign({}, (state.raw && state.raw.all) || {});
  const q = {};
  BRANDS.forEach(b => {
    q[b] = state.data[b].map(r => {
      const c = r.slice();
      c[2] = c[1] ? String(usdOf(c[1])) : ""; // eski format uchun USD ham yoziladi
      return c;
    });
  });
  all[FILIAL] = q;
  return JSON.stringify({ all, kurs: state.kurs, k6: state.k6, k12: state.k12 });
}

/* Brauzer keshi: oxirgi narxlar darhol ko'rinishi uchun (12 soatgacha) */
export function loadCache(maxAgeMs = 12 * 3600e3) {
  try {
    const c = JSON.parse(localStorage.getItem(LS_KEY) || "null");
    if (c && Date.now() - c.at < maxAgeMs) { applyPayload(c); return true; }
  } catch (e) { }
  return false;
}
function saveCache(d) {
  try { localStorage.setItem(LS_KEY, JSON.stringify({ payload: d.payload, ts: d.ts, at: Date.now() })); } catch (e) { }
}

/* Narxlarni yengil REST so'rovi bilan olish (~3 KB). O'zgargan bo'lsa true qaytaradi. */
async function getRaw() {
  // Avval Cloudflare orqali (tez, keshlangan), bo'lmasa to'g'ridan-to'g'ri Firestore'dan
  try {
    const r = await fetch("/api/prices", { cache: "no-store" });
    if (r.ok && (r.headers.get("content-type") || "").includes("json")) {
      const d = await r.json();
      if (typeof d.payload === "string") return d;
    }
  } catch (e) { }
  const r = await fetch(REST_URL, { cache: "no-store" });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const f = (await r.json()).fields || {};
  return { payload: f.payload ? f.payload.stringValue : "{}", ts: f.ts ? Number(f.ts.integerValue || f.ts.doubleValue || 0) : 0 };
}

export async function fetchPrices() {
  const d = await getRaw();
  const changed = d.ts !== state.ts || !state.loaded;
  applyPayload(d);
  saveCache(d);
  return changed;
}

/* Telegram/nusxalash uchun matn ko'rinishi */
export function priceText(brands) {
  const lines = ["📱 SSMART — narxlar (" + dateStr(state.ts) + ")", "Qarshi · 1 yil kafolat", ""];
  brands.forEach(b => {
    const rows = state.data[b].filter(r => r[1] > 0);
    if (!rows.length) return;
    lines.push("▪️ " + BRAND_LABEL[b].toUpperCase());
    rows.forEach(r => lines.push(r[0] + " — " + fmt(r[1]) + " so'm"));
    lines.push("");
  });
  lines.push("6 oy / 12 oy bo'lib to'lash mavjud. Kanal: @ssmart_uz");
  return lines.join("\n");
}

/* Bitta brend uchun rasm (PNG) chizish — tashqi kutubxonasiz, Canvas orqali */
let logoImg = null;
function loadLogo() {
  if (logoImg) return logoImg;
  logoImg = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "/logo.png"; });
  return logoImg;
}
export async function renderBrandPng(brand) {
  await document.fonts.ready;
  const logo = await loadLogo();
  const rows = state.data[brand].filter(r => r[1] > 0);
  const W = 1080, P = 48, rowH = 64, headH = 250, thH = 60, footH = 90;
  const H = headH + thH + rows.length * rowH + footH;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  const bg = g.createLinearGradient(0, 0, W, 0); bg.addColorStop(0, "#ecfdf5"); bg.addColorStop(1, "#eef2ff");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (logo) g.drawImage(logo, P, 30, 260, 260 * logo.height / logo.width);
  g.textAlign = "right"; g.fillStyle = "#0f766e"; g.font = "800 40px Inter, sans-serif";
  g.fillText(dateStr(state.ts), W - P, 85);
  g.fillStyle = "#334155"; g.font = "600 24px Inter, sans-serif";
  g.fillText("Qarshi · 1 yil kafolat · UZS", W - P, 125);
  g.textAlign = "left"; g.fillStyle = "#0f172a"; g.font = "800 44px Inter, sans-serif";
  g.fillText(BRAND_LABEL[brand].toUpperCase(), P, 215);
  // jadval sarlavhasi
  let y = headH;
  const th = g.createLinearGradient(0, 0, W, 0); th.addColorStop(0, "#064e3b"); th.addColorStop(1, "#1e3a8a");
  g.fillStyle = th; g.fillRect(P, y, W - 2 * P, thH);
  g.fillStyle = "#fff"; g.font = "700 20px Inter, sans-serif";
  const cx = { price: 680, m6: 870, m12: W - P - 20 };
  g.fillText("MODEL", P + 20, y + 38);
  g.textAlign = "right";
  g.fillText("NAQD", cx.price, y + 38); g.fillText("6 OY / OY", cx.m6, y + 38); g.fillText("12 OY / OY", cx.m12, y + 38);
  y += thH;
  rows.forEach((r, i) => {
    g.fillStyle = i % 2 ? "#f0fdf4" : "#ffffff"; g.fillRect(P, y, W - 2 * P, rowH);
    g.textAlign = "left"; g.fillStyle = "#0f172a"; g.font = "500 24px Inter, sans-serif";
    let name = r[0]; while (g.measureText(name).width > 400 && name.length > 4) name = name.slice(0, -2);
    if (name !== r[0]) name += "…";
    g.fillText(name, P + 20, y + 41);
    g.textAlign = "right"; g.fillStyle = "#c2410c"; g.font = "800 26px Inter, sans-serif";
    g.fillText(fmt(r[1]), cx.price, y + 41);
    g.fillStyle = "#334155"; g.font = "600 24px Inter, sans-serif";
    g.fillText(fmt(m6(r[1])), cx.m6, y + 41); g.fillText(fmt(m12(r[1])), cx.m12, y + 41);
    y += rowH;
  });
  g.textAlign = "center"; g.fillStyle = "#475569"; g.font = "600 24px Inter, sans-serif";
  g.fillText("Telegram: @ssmart_uz  ·  ssmart.pages.dev", W / 2, y + 55);
  return new Promise(res => c.toBlob(res, "image/png"));
}

export function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) { t = el("div", { id: "toast", role: "status" }); document.body.append(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2600);
}
