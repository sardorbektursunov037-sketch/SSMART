// Cloudflare Pages Function: POST /api/telegram
// Bot tokeni faqat shu yerda (server muhit o'zgaruvchisida) turadi — saytda ko'rinmaydi.
// Kerakli sozlamalar (Cloudflare → Pages → Settings → Variables and Secrets):
//   TG_BOT_TOKEN   (secret)  — @BotFather bergan token (YAGONA majburiy sozlama)
//   TG_CHAT_ID     (ixtiyoriy) — bo'lmasa "ss" guruhi: -5218610696
//   ADMIN_CODE     (ixtiyoriy) — admin kodi, standart: 5566

import { json, checkCode } from "../_admin.js";

// "ss" guruhi (eski saytdagi bilan bir xil). Cloudflare'da TG_CHAT_ID bo'lsa, o'sha ishlatiladi.
const DEFAULT_CHAT_ID = "-5218610696";

// Har yuborishda rasmlar tagiga qo'shiladigan doimiy matn — premium (animatsion) emojilar va havolalar bilan.
// DIQQAT: matnni o'zgartirsangiz, ENTITIES dagi offset'lar ham mos kelmay qoladi.
const CAPTION = "Narxlari soatiga kuniga o’zgarishi mumkin ‼️\n\n✔️ Sifatli va ishonchli\n☄️ Hamyonbop narx\n📞 Batafsil ma’lumot uchun murojaat qiling.+998948080055\n\n📌 Manzillarimiz:\n • Qarshi, Yoshlar markazi\n\n\nInstagram 🌐 | Telegram ✅ | Youtube 📹 | Ssmart group 📱";
const ENTITIES = [
  {"offset":42,"length":2,"type":"custom_emoji","custom_emoji_id":"5440660757194744323"},
  {"offset":46,"length":2,"type":"custom_emoji","custom_emoji_id":"5206607081334906820"},
  {"offset":70,"length":2,"type":"custom_emoji","custom_emoji_id":"5224607267797606837"},
  {"offset":88,"length":2,"type":"custom_emoji","custom_emoji_id":"5453965363286925977"},
  {"offset":131,"length":13,"type":"phone_number"},
  {"offset":146,"length":2,"type":"custom_emoji","custom_emoji_id":"5397782960512444700"},
  {"offset":193,"length":9,"type":"text_link","url":"https://www.instagram.com/ssmart_karshi?igsh=MWJidGY5a2JpY2pybw=="},
  {"offset":203,"length":2,"type":"custom_emoji","custom_emoji_id":"5339466285409377607"},
  {"offset":208,"length":8,"type":"text_link","url":"https://t.me/ssmart_karshi"},
  {"offset":217,"length":1,"type":"custom_emoji","custom_emoji_id":"5335018876839141938"},
  {"offset":221,"length":7,"type":"text_link","url":"http://www.youtube.com/@ssmart_karshi"},
  {"offset":229,"length":2,"type":"custom_emoji","custom_emoji_id":"5334885900356688822"},
  {"offset":234,"length":12,"type":"text_link","url":"https://t.me/ssmart_group"},
  {"offset":247,"length":2,"type":"custom_emoji","custom_emoji_id":"5332524123610430820"}
];

// extra — admin yozgan qo'shimcha matn (ixtiyoriy), doimiy matn ustiga qo'yiladi
function buildCaption(extra) {
  extra = String(extra || "").trim();
  if (!extra) return { caption: CAPTION, entities: ENTITIES };
  const prefix = extra + "\n\n";
  return { caption: prefix + CAPTION, entities: ENTITIES.map(e => ({ ...e, offset: e.offset + prefix.length })) };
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
  const { caption, entities } = buildCaption(String(form.get("caption") || "").slice(0, 700));
  if (!photos.length || photos.length > 10) return json({ ok: false, error: "1–10 ta rasm kerak" }, 400);
  for (const p of photos) if (p.size > 10 * 1024 * 1024 || !/^image\/(png|jpeg)$/.test(p.type)) return json({ ok: false, error: "Faqat PNG/JPEG, 10 MB gacha" }, 400);

  // 3) Telegramga yuborish
  const api = "https://api.telegram.org/bot" + TG_BOT_TOKEN + "/";
  const TG_CHAT_ID = env.TG_CHAT_ID || DEFAULT_CHAT_ID;
  const method = photos.length === 1 ? "sendPhoto" : "sendMediaGroup";
  const send = async ents => {
    const tg = new FormData();
    tg.append("chat_id", TG_CHAT_ID);
    if (photos.length === 1) {
      tg.append("photo", photos[0], photos[0].name || "ssmart.jpg");
      tg.append("caption", caption);
      tg.append("caption_entities", JSON.stringify(ents));
    } else {
      tg.append("media", JSON.stringify(photos.map((_, i) => ({
        type: "photo", media: "attach://p" + i, ...(i === 0 ? { caption, caption_entities: ents } : {})
      }))));
      photos.forEach((p, i) => tg.append("p" + i, p, p.name || "p" + i + ".jpg"));
    }
    const r = await fetch(api + method, { method: "POST", body: tg });
    const out = await r.json().catch(() => ({}));
    return { ok: !!out.ok, error: out.description || "HTTP " + r.status };
  };
  // Premium emoji (custom_emoji) Telegram'da hujjat hisoblanadi; bot ularni ishlata olmasa
  // "DOCUMENT_INVALID" qaytadi — shunda oddiy emoji bilan qayta yuboriladi (havolalar qoladi).
  let res = await send(entities), premium = true;
  if (!res.ok && /DOCUMENT_INVALID|CUSTOM_EMOJI|EMOJI|entit/i.test(res.error)) {
    premium = false;
    res = await send(entities.filter(e => e.type !== "custom_emoji"));
  }
  if (!res.ok) return json({ ok: false, error: "Telegram: " + res.error }, 502);
  return json({ ok: true, premium, chat_id: TG_CHAT_ID });
}

// GET /api/telegram (x-admin-code bilan) — tekshiruv: hech narsa yubormaydi.
// Bot kimligi, guruh topiladimi, bot guruhda kimligi va bot ko'rgan guruhlar ro'yxati.
export async function onRequestGet({ request, env }) {
  const bad = await checkCode(request, env, request.headers.get("x-admin-code"));
  if (bad) return bad;
  if (!env.TG_BOT_TOKEN) return json({ ok: false, error: "TG_BOT_TOKEN yo'q" });
  const api = "https://api.telegram.org/bot" + env.TG_BOT_TOKEN + "/";
  const call = async (m, q = "") => (await fetch(api + m + q)).json().catch(() => ({}));
  const chatId = env.TG_CHAT_ID || DEFAULT_CHAT_ID;
  const me = await call("getMe");
  const chat = await call("getChat", "?chat_id=" + encodeURIComponent(chatId));
  const member = me.ok ? await call("getChatMember", "?chat_id=" + encodeURIComponent(chatId) + "&user_id=" + me.result.id) : null;
  const upd = await call("getUpdates");
  const seen = {};
  for (const u of upd.result || []) {
    const c = (u.message || u.my_chat_member || u.chat_member || u.channel_post || {}).chat;
    if (c && c.type !== "private") seen[c.id] = c.title + " (" + c.type + ")";
  }
  return json({
    bot: me.ok ? "@" + me.result.username : "XATO: " + me.description,
    chat_id: chatId,
    chat: chat.ok ? chat.result.title + " (" + chat.result.type + ")" : "XATO: " + chat.description,
    migrate_to: chat.parameters && chat.parameters.migrate_to_chat_id || null,
    bot_status: member && member.ok ? member.result.status : member && ("XATO: " + member.description),
    seen_groups: upd.ok ? seen : "getUpdates XATO: " + upd.description
  });
}

export const onRequest = () => json({ ok: false, error: "Faqat POST" }, 405);
