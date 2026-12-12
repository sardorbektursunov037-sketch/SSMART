// Admin kodini tekshirish (Firebase'siz). Kod: Cloudflare'dagi ADMIN_CODE, bo'lmasa "5566".
// Kodni taxmin qilib topishga urinishlarni to'xtatish: bitta IP'dan 1 soatda 15 ta xato urinish.
const MAX_FAILS = 15;

export const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export async function checkCode(request, env, code) {
  const ip = request.headers.get("cf-connecting-ip") || "x";
  const kv = env.NARX;
  const key = "fail:" + ip;
  const fails = kv ? Number(await kv.get(key)) || 0 : 0;
  if (fails >= MAX_FAILS) return json({ ok: false, error: "Ko'p xato urinish. 1 soatdan keyin qayta urinib ko'ring" }, 429);
  if (String(code || "") === String(env.ADMIN_CODE || "5566")) return null; // to'g'ri
  if (kv) await kv.put(key, String(fails + 1), { expirationTtl: 3600 });
  return json({ ok: false, error: "Kod noto'g'ri" }, 401);
}
