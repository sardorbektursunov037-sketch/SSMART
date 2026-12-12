// Cloudflare Pages Function: POST /api/telegram
// Bot tokeni faqat shu yerda (server muhit o'zgaruvchisida) turadi — saytda ko'rinmaydi.
// Kerakli sozlamalar (Cloudflare → Pages → Settings → Variables and Secrets):
//   TG_BOT_TOKEN   (secret)  — @BotFather bergan token
//   TG_CHAT_ID               — kanal yoki guruh ID (masalan -100... yoki @ssmart_uz)
//   ADMIN_EMAILS             — yuborishga ruxsat berilgan emaillar, vergul bilan
//   FIREBASE_PROJECT_ID      — ssmart-bfa9b

const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let jwksCache = { keys: null, exp: 0 };

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });

function b64urlToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}

async function getKeys() {
  if (jwksCache.keys && Date.now() < jwksCache.exp) return jwksCache.keys;
  const r = await fetch(JWKS_URL);
  const { keys } = await r.json();
  const m = /max-age=(\d+)/.exec(r.headers.get("cache-control") || "");
  jwksCache = { keys, exp: Date.now() + (m ? Number(m[1]) * 1000 : 3600e3) };
  return keys;
}

// Firebase ID tokenini tekshirish (RS256)
async function verifyFirebaseToken(token, projectId) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("bad token");
  const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
  if (header.alg !== "RS256") throw new Error("bad alg");
  const jwk = (await getKeys()).find(k => k.kid === header.kid);
  if (!jwk) throw new Error("unknown key");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(parts[2]),
    new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!ok) throw new Error("bad signature");
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId || payload.iss !== "https://securetoken.google.com/" + projectId) throw new Error("bad audience");
  if (!(payload.exp > now) || !(payload.iat <= now + 60)) throw new Error("expired");
  return payload;
}

export async function onRequestPost({ request, env }) {
  const { TG_BOT_TOKEN, TG_CHAT_ID, ADMIN_EMAILS } = env;
  const FIREBASE_PROJECT_ID = env.FIREBASE_PROJECT_ID || "ssmart-bfa9b";
  if (!TG_BOT_TOKEN || !TG_CHAT_ID || !ADMIN_EMAILS || !FIREBASE_PROJECT_ID)
    return json({ ok: false, error: "Server sozlanmagan (TG_BOT_TOKEN / TG_CHAT_ID / ADMIN_EMAILS)" }, 500);

  // 1) Kim yuboryapti — faqat admin
  const auth = request.headers.get("authorization") || "";
  let user;
  try { user = await verifyFirebaseToken(auth.replace(/^Bearer\s+/i, ""), FIREBASE_PROJECT_ID); }
  catch (e) { return json({ ok: false, error: "Ruxsat yo'q" }, 401); }
  const admins = ADMIN_EMAILS.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!user.email || !admins.includes(String(user.email).toLowerCase()))
    return json({ ok: false, error: "Bu akkauntga ruxsat yo'q" }, 403);

  // 2) Rasmlarni qabul qilish
  const form = await request.formData();
  const photos = form.getAll("photo").filter(f => typeof f === "object" && f.size > 0);
  const caption = String(form.get("caption") || "").slice(0, 1024);
  if (!photos.length || photos.length > 10) return json({ ok: false, error: "1–10 ta rasm kerak" }, 400);
  for (const p of photos) if (p.size > 10 * 1024 * 1024 || !/^image\/png$/.test(p.type)) return json({ ok: false, error: "Faqat PNG, 10 MB gacha" }, 400);

  // 3) Telegramga yuborish
  const api = "https://api.telegram.org/bot" + TG_BOT_TOKEN + "/";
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
  return json({ ok: true });
}

export const onRequest = () => json({ ok: false, error: "Faqat POST" }, 405);
