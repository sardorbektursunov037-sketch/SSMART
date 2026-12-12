// GET /api/prices — narxlarni Cloudflare orqali tez berish.
// Firestore'dan oladi va Cloudflare keshida 15 soniya saqlaydi (foydalanuvchiga yaqin serverdan).
const PROJECT = "ssmart-bfa9b";
const API_KEY = "AIzaSyBnUaWCMdY-1DSxcK5yzDxkBOppUYuYtvQ"; // Firebase web kaliti — maxfiy emas
const URL_ = "https://firestore.googleapis.com/v1/projects/" + PROJECT +
  "/databases/(default)/documents/ssmart/narx_v1?mask.fieldPaths=payload&mask.fieldPaths=ts&key=" + API_KEY;
const TTL = 15;

export async function onRequestGet({ request, waitUntil }) {
  const cache = caches.default;
  const key = new Request(new URL("/api/prices", request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;

  const r = await fetch(URL_);
  if (!r.ok) return new Response(JSON.stringify({ error: "upstream " + r.status }), { status: 502, headers: { "content-type": "application/json" } });
  const j = await r.json();
  const f = j.fields || {};
  const body = JSON.stringify({
    payload: f.payload ? f.payload.stringValue : "{}",
    ts: f.ts ? Number(f.ts.integerValue || f.ts.doubleValue || 0) : 0
  });
  const res = new Response(body, {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=" + TTL }
  });
  waitUntil(cache.put(key, res.clone()));
  return res;
}
