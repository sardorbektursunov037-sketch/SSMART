// POST /api/save  { code, payload } -> narxlarni Cloudflare KV'ga saqlash
import { json, checkCode } from "../_admin.js";

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => ({}));
  const bad = await checkCode(request, env, body.code);
  if (bad) return bad;
  if (!env.NARX) return json({ ok: false, error: "Cloudflare'da NARX (KV) ulanmagan" }, 500);
  const payload = body.payload;
  if (typeof payload !== "string" || payload.length > 500000) return json({ ok: false, error: "Noto'g'ri ma'lumot" }, 400);
  try { JSON.parse(payload); } catch (e) { return json({ ok: false, error: "Noto'g'ri ma'lumot" }, 400); }
  const ts = Date.now();
  await env.NARX.put("narx_v1", JSON.stringify({ payload, ts }));
  return json({ ok: true, ts });
}
export const onRequest = () => json({ ok: false, error: "Faqat POST" }, 405);
