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

/* ================= PNG: Yangi yil dizayni (to'q ko'k + oltin, qor, archa) ================= */
let logoImg = null;
function loadLogo() {
  if (logoImg) return logoImg;
  logoImg = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "/logo.png"; });
  return logoImg;
}

const NAVY1 = "#0a1f44", NAVY2 = "#173a6e", GOLD1 = "#f8e6a8", GOLD2 = "#d4a548", GOLD3 = "#b8862f";

// Har safar bir xil bezak chiqishi uchun oddiy tasodifiy son generatori
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function goldGrad(g, x0, y0, x1, y1) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, GOLD1); gr.addColorStop(.5, GOLD2); gr.addColorStop(1, GOLD1); return gr;
}
function snowflake(g, x, y, r, color, alpha = 1) {
  g.save(); g.translate(x, y); g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = Math.max(1, r / 7); g.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r);
    g.moveTo(0, -r * .55); g.lineTo(-r * .25, -r * .75); g.moveTo(0, -r * .55); g.lineTo(r * .25, -r * .75); g.stroke();
  }
  g.restore();
}
function sparkle(g, x, y, r, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = "#fff6d5"; g.beginPath();
  g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); g.restore();
}
function ornament(g, x, y, r, string = 0) {
  g.save();
  if (string) { g.strokeStyle = "rgba(212,165,72,.8)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - r - string); g.lineTo(x, y - r); g.stroke(); }
  const gr = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
  gr.addColorStop(0, "#fff3c4"); gr.addColorStop(.35, "#e9be5c"); gr.addColorStop(1, "#9a6a1c");
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#c9a04a"; g.fillRect(x - r * .25, y - r - r * .22, r * .5, r * .28);
  g.globalAlpha = .55; g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x - r * .35, y - r * .4, r * .22, r * .13, -.6, 0, Math.PI * 2); g.fill();
  g.restore();
}
function branch(g, x, y, len, ang, seed = 1) {
  const R = rng(seed); g.save(); g.translate(x, y); g.rotate(ang);
  g.strokeStyle = "#3b2a1a"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.stroke();
  for (let t = 4; t < len; t += 3.2) {
    const n = 7 + (len - t) * .12;
    for (const s of [-1, 1]) {
      g.strokeStyle = ["#1d4d33", "#24603f", "#2f7a4f", "#1a4230"][Math.floor(R() * 4)];
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(t, 0); g.lineTo(t + n * .55, s * n * (.8 + R() * .3)); g.stroke();
    }
  }
  g.restore();
}
function snowcap(g, x, y, w, h) {
  g.save(); g.fillStyle = "#fbfdff"; g.shadowColor = "rgba(10,31,68,.25)"; g.shadowBlur = 4; g.shadowOffsetY = 1;
  g.beginPath(); g.moveTo(x, y + h * .6);
  const n = Math.max(3, Math.round(w / 40));
  for (let i = 0; i <= n; i++) { const px = x + w * i / n; g.quadraticCurveTo(px - w / n / 2, y - h * (.15 + (i % 2) * .25), px, y + h * (i % 2 ? .25 : .05)); }
  g.lineTo(x + w, y + h); g.quadraticCurveTo(x + w / 2, y + h * 1.25, x, y + h); g.closePath(); g.fill(); g.restore();
}
function goldLogo(logo, h) {
  const w = Math.round(h * logo.width / logo.height), c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); g.drawImage(logo, 0, 0, w, h);
  g.globalCompositeOperation = "source-in"; g.fillStyle = goldGrad(g, 0, 0, 0, h); g.fillRect(0, 0, w, h);
  return c;
}
function spaced(g, px) { if ("letterSpacing" in g) g.letterSpacing = px + "px"; }

export async function renderBrandPng(brand) {
  await document.fonts.ready;
  const logo = await loadLogo();
  const rows = state.data[brand].filter(r => r[1] > 0);
  const W = 1300, HEAD = 150, COLS = 52, BADGE = 62, ROW = 61, FOOT = 58;
  const H = HEAD + COLS + BADGE + rows.length * ROW + 14 + FOOT;
  // S = 2: rasm 2 barobar katta chiziladi (2600 px) — Telegram siqqandan keyin ham tiniq qoladi
  const S = 2;
  const c = document.createElement("canvas"); c.width = W * S; c.height = H * S;
  const g = c.getContext("2d"), R = rng(7);
  g.scale(S, S); g.imageSmoothingQuality = "high";
  const d = state.ts ? new Date(state.ts) : new Date();
  const year = d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
  const SERIF = "Georgia, 'Times New Roman', serif";

  // ---- Sarlavha (to'q ko'k) ----
  let bg = g.createLinearGradient(0, 0, W, HEAD); bg.addColorStop(0, NAVY1); bg.addColorStop(.5, NAVY2); bg.addColorStop(1, NAVY1);
  g.fillStyle = bg; g.fillRect(0, 0, W, HEAD + COLS);
  for (let i = 0; i < 40; i++) { g.globalAlpha = .08 + R() * .18; g.fillStyle = R() > .5 ? "#f3d58a" : "#9fc2ff"; g.beginPath(); g.arc(R() * W, R() * HEAD, 2 + R() * 9, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 16; i++) sparkle(g, 300 + R() * 700, 10 + R() * 120, 3 + R() * 5, .5 + R() * .5);
  // archa shoxlari va o'yinchoqlar
  branch(g, 250, -8, 120, .55, 3); branch(g, 330, -10, 100, 1.2, 4); branch(g, 420, -6, 70, .3, 5);
  branch(g, W - 250, -8, 120, Math.PI - .55, 6); branch(g, W - 330, -10, 100, Math.PI - 1.2, 7); branch(g, W - 430, -6, 70, Math.PI - .3, 8);
  ornament(g, 310, 76, 18, 50); ornament(g, 382, 52, 11, 30); ornament(g, W - 365, 92, 19, 60); ornament(g, W - 300, 58, 12, 30);
  snowflake(g, 352, 108, 16, "#e9d9a8", .9); snowflake(g, 400, 72, 11, "#cfe0ff", .8); snowflake(g, W - 410, 112, 13, "#cfe0ff", .8);
  // logo
  if (logo) { const lg = goldLogo(logo, 64 * S); g.drawImage(lg, 36, 38, lg.width / S, 64); }
  // sarlavha matni
  g.textAlign = "center"; g.fillStyle = goldGrad(g, 0, 20, 0, 130);
  g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 8; g.shadowOffsetY = 3;
  g.font = "700 46px " + SERIF; g.fillText("YANGI YIL MUBORAK!", W / 2, 66);
  g.font = "700 50px " + SERIF; g.fillText(String(year), W / 2, 122);
  g.shadowColor = "transparent";
  branch(g, W / 2 - 75, 104, 55, Math.PI + .15, 9); branch(g, W / 2 + 75, 104, 55, -.15, 10);
  ornament(g, W / 2 - 95, 106, 13); ornament(g, W / 2 + 95, 106, 13);
  // sana
  g.fillStyle = goldGrad(g, W - 196, 0, W - 40, 0); rrect(g, W - 216, 34, 176, 46, 23); g.fill();
  g.strokeStyle = "rgba(255,240,200,.8)"; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = "#fff"; g.font = "800 24px Inter, sans-serif"; spaced(g, 1); g.fillText(dateStr(state.ts), W - 128, 66);
  g.fillStyle = "#e7ecf5"; g.font = "600 15px Inter, sans-serif"; spaced(g, 3); g.fillText("QARSHI · 1 YIL KAFOLAT", W - 128, 106);
  spaced(g, 0);
  snowcap(g, 0, HEAD - 22, 200, 20); snowcap(g, W - 190, HEAD - 22, 190, 20);
  // oltin chiziq + ustun nomlari
  g.fillStyle = goldGrad(g, 0, 0, W, 0); g.fillRect(0, HEAD - 3, W, 3); g.fillRect(0, HEAD + COLS - 3, W, 3);
  const X = { model: 32, price: 676, s1: 722, usd: 790, s2: 864, m6: 1030, s3: 1084, m12: 1270 };
  g.fillStyle = "#e9dcb4"; g.font = "700 16px Inter, sans-serif"; spaced(g, 2);
  const cy = HEAD + 32;
  g.textAlign = "left"; g.fillText("MODEL", X.model, cy);
  g.textAlign = "right"; g.fillText("NAQD NARXI", X.price, cy); g.fillText("6 OY / OY", X.m6, cy); g.fillText("12 OY / OY", X.m12, cy);
  g.textAlign = "center"; g.fillText("USD", X.usd, cy); spaced(g, 0);
  g.strokeStyle = "rgba(233,220,180,.45)"; g.lineWidth = 1;
  for (const sx of [X.s1, X.s2, X.s3]) { g.beginPath(); g.moveTo(sx, HEAD + 14); g.lineTo(sx, HEAD + COLS - 14); g.stroke(); }

  // ---- Jadval foni (muzdek oq-havorang, qor parchalari) ----
  const top = HEAD + COLS, footY = H - FOOT;
  bg = g.createLinearGradient(0, top, 0, footY); bg.addColorStop(0, "#e6eff5"); bg.addColorStop(1, "#f3f7fa");
  g.fillStyle = bg; g.fillRect(0, top, W, footY - top);
  for (let i = 0; i < 14; i++) snowflake(g, R() * W, top + R() * (footY - top), 10 + R() * 26, "#ffffff", .35 + R() * .3);
  // brend belgisi
  const by = top + 16;
  g.font = "800 22px Inter, sans-serif"; spaced(g, 3);
  const bw = g.measureText(brand).width + 40;
  g.fillStyle = goldGrad(g, 24, 0, 24 + bw, 0); rrect(g, 24, by, bw, 36, 9); g.fill();
  g.fillStyle = "#3a2a0c"; g.textAlign = "left"; g.fillText(brand, 44, by + 26);
  g.font = "600 17px Inter, sans-serif"; spaced(g, 1.5);
  const label = rows.length + " TA MODEL", lw = g.measureText(label).width + 30;
  g.fillStyle = "#fff"; rrect(g, 24 + bw - 6, by, lw + 6, 36, 9); g.fill(); g.strokeStyle = "#e3c98a"; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = "#475569"; g.fillText(label, 24 + bw + 12, by + 25); spaced(g, 0);
  snowflake(g, 24 + bw + lw + 26, by + 18, 13, "#7fb3d5", .9);

  // ---- Qatorlar ----
  let y = top + BADGE;
  rows.forEach((r, i) => {
    const h = ROW - 9, cream = i % 2 === 1;
    // model kartasi
    g.save(); g.shadowColor = "rgba(15,40,80,.10)"; g.shadowBlur = 6; g.shadowOffsetY = 2;
    let gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#eef4f8");
    g.fillStyle = gr; rrect(g, 16, y, 444, h, 10); g.fill(); g.restore();
    g.strokeStyle = "#d5e1ea"; g.lineWidth = 1; rrect(g, 16, y, 444, h, 10); g.stroke();
    // narx kartasi
    g.save(); g.shadowColor = "rgba(15,40,80,.10)"; g.shadowBlur = 6; g.shadowOffsetY = 2;
    gr = g.createLinearGradient(462, 0, W - 16, 0);
    if (cream) { gr.addColorStop(0, "#fbf0d6"); gr.addColorStop(1, "#fdf6e6"); } else { gr.addColorStop(0, "#f4f8fb"); gr.addColorStop(1, "#ffffff"); }
    g.fillStyle = gr; rrect(g, 462, y, W - 478, h, 10); g.fill(); g.restore();
    g.strokeStyle = cream ? "#e3c98a" : "#d5e1ea"; g.lineWidth = 1.2; rrect(g, 462, y, W - 478, h, 10); g.stroke();
    // bezaklar
    if (i % 2 === 0) { branch(g, 440, y + 6, 44, Math.PI - .45, 20 + i); ornament(g, 416, y + 34, 10, 14); snowflake(g, 442, y + 14, 9, "#e2b75a"); }
    else { snowflake(g, 438, y + 16, 9, "#8cc0de"); ornament(g, 418, y + 36, 8); branch(g, 405, y + h - 4, 30, -2.4, 30 + i); }
    if (i % 3 === 0) snowcap(g, 380, y - 5, 80, 9);
    if (i % 3 === 1) snowcap(g, W - 120, y - 5, 104, 9);
    // matnlar
    const ty = y + h / 2 + 8;
    g.textAlign = "left"; g.fillStyle = "#0f1f3a"; g.font = "500 22px Inter, sans-serif";
    let name = r[0]; while (g.measureText(name).width > 360 && name.length > 4) name = name.slice(0, -2);
    if (name !== r[0]) name += "…";
    g.fillText(name, 32, ty);
    g.textAlign = "right"; g.fillStyle = "#b8691d"; g.font = "800 25px Inter, sans-serif"; g.fillText(fmt(r[1]), X.price, ty);
    g.textAlign = "center"; g.fillStyle = "#1f6f5c"; g.font = "600 20px Inter, sans-serif"; g.fillText("$" + usdOf(r[1]), X.usd, ty);
    g.textAlign = "right"; g.fillStyle = "#1b2d4f"; g.font = "500 23px Inter, sans-serif";
    g.fillText(fmt(m6(r[1])), X.m6, ty); g.fillText(fmt(m12(r[1])), X.m12, ty);
    g.strokeStyle = cream ? "rgba(200,160,80,.45)" : "rgba(120,150,180,.35)"; g.lineWidth = 1;
    for (const sx of [X.s1, X.s2, X.s3]) { g.beginPath(); g.moveTo(sx, y + 12); g.lineTo(sx, y + h - 12); g.stroke(); }
    y += ROW;
  });

  // ---- Pastki qism ----
  bg = g.createLinearGradient(0, footY, W, footY); bg.addColorStop(0, NAVY1); bg.addColorStop(.5, NAVY2); bg.addColorStop(1, NAVY1);
  g.fillStyle = bg; g.fillRect(0, footY, W, FOOT);
  g.fillStyle = goldGrad(g, 0, 0, W, 0); g.fillRect(0, footY, W, 3);
  const fy = footY + FOOT / 2 + 7;
  g.textAlign = "left"; g.fillStyle = "#e7ecf5"; g.font = "500 18px Inter, sans-serif"; g.fillText("Qarshi · t.me/ssmart_uz", 32, fy);
  g.textAlign = "center"; g.fillStyle = goldGrad(g, W / 2 - 150, 0, W / 2 + 150, 0); g.font = "800 22px Inter, sans-serif"; spaced(g, 1.5);
  g.fillText("YANGI YILINGIZ BILAN!", W / 2, fy); spaced(g, 0);
  branch(g, W / 2 - 170, footY + 34, 60, Math.PI - .2, 40); branch(g, W / 2 + 170, footY + 34, 60, .2, 41);
  ornament(g, W / 2 - 196, footY + 32, 9); ornament(g, W / 2 + 196, footY + 32, 9);
  // kafolat belgisi
  const kx = W - 250, ky = footY + FOOT / 2;
  g.fillStyle = goldGrad(g, kx - 16, 0, kx + 16, 0); g.beginPath(); g.arc(kx, ky, 16, 0, 7); g.fill();
  g.strokeStyle = "#3a2a0c"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(kx - 7, ky); g.lineTo(kx - 2, ky + 6); g.lineTo(kx + 8, ky - 6); g.stroke();
  g.textAlign = "left"; g.fillStyle = goldGrad(g, kx + 26, 0, kx + 230, 0); g.font = "800 20px Inter, sans-serif"; spaced(g, 2);
  g.fillText("1 YIL KAFOLAT", kx + 28, fy); spaced(g, 0);

  return new Promise(res => c.toBlob(res, "image/png"));
}

export function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) { t = el("div", { id: "toast", role: "status" }); document.body.append(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2600);
}
