// POST /api/login  { code } -> kod to'g'rimi
import { json, checkCode } from "../_admin.js";

export async function onRequestPost({ request, env }) {
  const { code } = await request.json().catch(() => ({}));
  return (await checkCode(request, env, code)) || json({ ok: true, kv: !!env.NARX });
}
export const onRequest = () => json({ ok: false, error: "Faqat POST" }, 405);
