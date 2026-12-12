// GET /api/prices — narxlarni Cloudflare orqali tez berish.
// Keshdagi narx DOIM darhol beriladi; 15 soniyadan eski bo'lsa, orqa fonda Firestore'dan yangilanadi.
// Shuning uchun mijoz hech qachon Google serverini kutmaydi (faqat kesh umuman bo'sh bo'lgan birinchi safar).
const PROJECT = "ssmart-bfa9b";
const API_KEY = "AIzaSyBnUaWCMdY-1DSxcK5yzDxkBOppUYuYtvQ"; // Firebase web kaliti — maxfiy emas
const URL_ = "https://firestore.googleapis.com/v1/projects/" + PROJECT +
  "/databases/(default)/documents/ssmart/narx_v1?mask.fieldPaths=payload&mask.fieldPaths=ts&key=" + API_KEY;
const FRESH_MS = 15000;           // shundan eski bo'lsa orqada yangilanadi
const KEEP_S = 7 * 24 * 3600;     // keshda saqlash muddati

async function load(cache, key) {
  const r = await fetch(URL_);
  if (!r.ok) throw new Error("upstream " + r.status);
  const f = ((await r.json()).fields) || {};
  const body = JSON.stringify({
    payload: f.payload ? f.payload.stringValue : "{}",
    ts: f.ts ? Number(f.ts.integerValue || f.ts.doubleValue || 0) : 0
  });
  const res = new Response(body, { headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "public, max-age=0, s-maxage=" + KEEP_S,
    "x-fetched-at": String(Date.now())
  }});
  await cache.put(key, res.clone());
  return res;
}

export async function onRequestGet({ request, waitUntil }) {
  const cache = caches.default;
  const key = new Request(new URL("/api/prices", request.url).toString());
  const hit = await cache.match(key);
  if (hit) {
    const age = Date.now() - Number(hit.headers.get("x-fetched-at") || 0);
    if (age > FRESH_MS) waitUntil(load(cache, key).catch(() => {}));
    return new Response(hit.body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  }
  try {
    const res = await load(cache, key);
    return new Response(res.body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e.message || e) }), { status: 502, headers: { "content-type": "application/json" } });
  }
}
