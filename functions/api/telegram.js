// Cloudflare Pages Function: POST /api/telegram
// Bot tokeni faqat shu yerda (server muhit o'zgaruvchisida) turadi — saytda ko'rinmaydi.
// Kerakli sozlamalar (Cloudflare → Pages → Settings → Variables and Secrets):
//   TG_BOT_TOKEN   (secret)  — @BotFather bergan token (YAGONA majburiy sozlama)
//   TG_CHAT_ID     (ixtiyoriy) — bo'lmasa, bot turgan guruh avtomatik topiladi
//   ADMIN_CODE     (ixtiyoriy) — admin kodi, standart: 5566

import { json, checkCode } from "../_admin.js";

// TG_CHAT_ID berilmagan bo'lsa: bot admin bo'lgan guruhni o'zi topadi
// (botga oxirgi 24 soatda guruhdan kelgan xabarlar ichidan eng oxirgisi).
async function findGroupChatId(api) {
  const r = await fetch(api + "getUpdates?allowed_updates=" +
    encodeURIComponent(JSON.stringify(["message", "my_chat_member", "chat_member"])));
  const out = await r.json().catch(() => ({}));
  if (!out.ok) return null;
  for (const u of (out.result || []).reverse()) {
    const chat = (u.message || u.my_chat_member || u.chat_member || {}).chat;
    if (chat && (chat.type === "group" || chat.type === "supergroup")) return chat.id;
  }
  return null;
}

export async function onRequestPost({ request, env }) {
  const { TG_BOT_TOKEN } = env;
  if (!TG_BOT_TOKEN)
    return json({ ok: false, error: "Server sozlanmagan: Cloudflare'da TG_BOT_TOKEN yo'q" }, 500);

  // 1) Faqat admin (kod 5566)
  const bad = await checkCode(request, env, request.headers.get("x-admin-code"));
  if (bad) return bad;

  // 2) Rasmlarni qabul qilish
  const form = await request.formData();
  const photos = form.getAll("photo").filter(f => typeof f === "object" && f.size > 0);
  const caption = String(form.get("caption") || "").slice(0, 1024);
  if (!photos.length || photos.length > 10) return json({ ok: false, error: "1–10 ta rasm kerak" }, 400);
  for (const p of photos) if (p.size > 10 * 1024 * 1024 || !/^image\/png$/.test(p.type)) return json({ ok: false, error: "Faqat PNG, 10 MB gacha" }, 400);

  // 3) Telegramga yuborish
  const api = "https://api.telegram.org/bot" + TG_BOT_TOKEN + "/";
  const TG_CHAT_ID = env.TG_CHAT_ID || await findGroupChatId(api);
  if (!TG_CHAT_ID)
    return json({ ok: false, error: "Guruh topilmadi: guruhga biror xabar yozing va qayta bosing" }, 400);
  const tg = new FormData();
  tg.append("chat_id", TG_CHAT_ID);
  let method;
  if (photos.length === 1) {
    method = "sendPhoto";
    tg.append("photo", photos[0], "ssmart.png");
    if (caption) tg.append("caption", caption);
  } else {
    method = "sendMediaGroup";
    tg.append("media", JSON.stringify(photos.map((_, i) => ({
      type: "photo", media: "attach://p" + i, ...(i === photos.length - 1 && caption ? { caption } : {})
    }))));
    photos.forEach((p, i) => tg.append("p" + i, p, "p" + i + ".png"));
  }
  const r = await fetch(api + method, { method: "POST", body: tg });
  const out = await r.json().catch(() => ({}));
  if (!out.ok) return json({ ok: false, error: "Telegram: " + (out.description || r.status) }, 502);
  return json({ ok: true, chat_id: TG_CHAT_ID });
}

export const onRequest = () => json({ ok: false, error: "Faqat POST" }, 405);
