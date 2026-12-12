// GET /api/prices — narxlar.
// Asosiy joy: Cloudflare KV (NARX). Admin panel shu yerga saqlaydi.
// KV hali bo'sh bo'lsa (birinchi saqlashdan oldin) eski Firebase bazasidan o'qiladi.
const URL_ = "https://firestore.googleapis.com/v1/projects/ssmart-bfa9b" +
  "/databases/(default)/documents/ssmart/narx_v1?mask.fieldPaths=payload&mask.fieldPaths=ts" +
  "&key=AIzaSyBnUaWCMdY-1DSxcK5yzDxkBOppUYuYtvQ"; // Firebase web kaliti — maxfiy emas

const out = (body, status = 200) => new Response(body, { status, headers: {
  "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export async function onRequestGet({ env }) {
  // Dizayn (Oddiy / Yangi yil) — admin tanlaydi, hamma uchun bir xil
  let design = "ny";
  if (env.NARX) {
    const [v, d] = await Promise.all([env.NARX.get("narx_v1", { cacheTtl: 30 }), env.NARX.get("design", { cacheTtl: 30 })]);
    if (d === "classic") design = "classic";
    if (v) { try { return out(JSON.stringify({ ...JSON.parse(v), design })); } catch (e) { } }
  }
  try {
    const r = await fetch(URL_, { cf: { cacheTtl: 60, cacheEverything: true } });
    if (!r.ok) throw new Error("upstream " + r.status);
    const f = ((await r.json()).fields) || {};
    return out(JSON.stringify({
      payload: f.payload ? f.payload.stringValue : "{}",
      ts: f.ts ? Number(f.ts.integerValue || f.ts.doubleValue || 0) : 0,
      design
    }));
  } catch (e) {
    return out(JSON.stringify({ error: String(e.message || e) }), 502);
  }
}
