// POST /api/design  { code, design: "ny" | "classic" } -> butun sayt uchun dizayn (KV "design")
import { json, checkCode } from "../_admin.js";

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => ({}));
  const bad = await checkCode(request, env, body.code);
  if (bad) return bad;
  if (!env.NARX) return json({ ok: false, error: "Cloudflare'da NARX (KV) ulanmagan" }, 500);
  const design = body.design === "classic" ? "classic" : "ny";
  await env.NARX.put("design", design);
  return json({ ok: true, design });
}
export const onRequest = () => json({ ok: false, error: "Faqat POST" }, 405);
