# SSMART — narx jadvali (yangi versiya)

```
  index.html       mijozlar uchun narx sahifasi
  admin.html       admin panel (email + parol bilan kiriladi)
  common.js        umumiy kod (Firebase, hisob-kitob, PNG chizish)
functions/api/telegram.js   bot tokeni shu yerda, server tomonda ishlaydi
firestore.rules    Firestore xavfsizlik qoidalari
```

Narxlar Firestore'dagi `ssmart/narx_v1` hujjatidan o'qiladi (eski sayt bilan bir xil format), shuning uchun hamma model va narxlar avtomatik ko'chadi.

## Ishga tushirish (bir martalik)

### 1. Firebase: admin akkaunt va qoidalar
1. https://console.firebase.google.com → **ssmart-bfa9b** loyihasi.
2. **Authentication → Sign-in method → Email/Password** ni yoqing.
3. **Authentication → Users → Add user**: o'zingizning emailingiz va kuchli parol.
4. `firestore.rules` faylida `ADMIN_EMAIL_SHU_YERGA@gmail.com` ni o'sha email bilan almashtiring.
5. **Firestore Database → Rules** bo'limiga faylning hammasini nusxalab qo'ying → **Publish**.
   (Shundan keyin eski saytdagi PIN-kodli tahrirlash ishlamay qoladi. Bu to'g'ri, chunki u xavfli edi.)
6. **Authentication → Settings → Authorized domains** ro'yxatida `ssmart.pages.dev` borligini tekshiring.

### 2. Telegram bot
1. @BotFather → `/revoke` → eski tokenni bekor qiling (u eski saytda ochiq turibdi) → yangi token oling.
2. Botni kanal yoki guruhga **admin** qilib qo'shing.
3. Tokenni hech kimga yubormang va hech qayerga yozmang. Uni faqat 3-qadamda Cloudflare'ga kiritasiz.

### 3. Cloudflare Pages sozlamalari
Sayt GitHub'ga push qilinganda Cloudflare o'zi yangilaydi.
Cloudflare → Workers & Pages → ssmart → **Settings → Variables and Secrets** → quyidagilarni qo'shing (Production):
- `TG_BOT_TOKEN` — turi **Secret**, @BotFather bergan yangi token
- `TG_CHAT_ID` — kanal/guruh ID (masalan `-100xxxxxxxxxx` yoki `@ssmart_uz`)
- `ADMIN_EMAILS` — admin email(lar), vergul bilan
Keyin **Deployments → oxirgi deploy → Retry deployment**, shunda sozlamalar kuchga kiradi.

### 4. Google'da chiqishi uchun
1. https://search.google.com/search-console → **Add property → URL prefix** → `https://ssmart.pages.dev/`
2. Tasdiqlash: HTML-fayl usulini tanlang, berilgan faylni `public/` papkaga qo'ying va qayta joylang.
3. **Sitemaps** → `sitemap.xml` ni yuboring → **URL Inspection** → bosh sahifa → **Request indexing**.
4. Telegram kanal va Instagram profiliga saytga havola qo'ying.

## Kundalik ish
- `https://ssmart.pages.dev/admin.html` → kirish → narxni o'zgartirish → **💾 Saqlash**. Mijozlar sahifasi darhol yangilanadi.
- Kurs va 6/12 oy koeffitsiyentlari ham shu yerda o'zgartiriladi.
- **📨 Kanalga yuborish**: tanlangan brendlarning rasmlari va izoh kanalga ketadi.

## Lokal sinov
```
python -m http.server 8787
```
Brauzerda http://127.0.0.1:8787 ni oching. Telegram funksiyasi faqat `npx wrangler pages dev .` bilan ishlaydi.
