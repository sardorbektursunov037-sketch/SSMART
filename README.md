# SSMART — narx jadvali (yangi versiya)

```
index.html                 mijozlar sahifasi (+ 🔐 Admin tugmasi, kod 5566)
admin.html / admin.js      admin panel
common.js                  umumiy kod (hisob-kitob, PNG chizish)
functions/_admin.js        admin kodini tekshirish
functions/api/login.js     kodni tekshirish
functions/api/save.js      narxlarni saqlash (Cloudflare KV)
functions/api/prices.js    narxlarni berish
functions/api/telegram.js  Telegramga yuborish (bot tokeni serverda)
```


## Ishga tushirish (bir martalik)

Firebase login kerak emas. Saytda **🔐 Admin** tugmasi → kod **5566** → admin panel.
Narxlar Cloudflare KV'da saqlanadi (birinchi saqlashgacha eski Firebase bazasidan o'qiladi).

### 1. Cloudflare KV (narxlar ombori)
1. Cloudflare → **Storage & Databases → KV** → **Create** → nomi: `ssmart-narx`.
2. Workers & Pages → **ssmart** → **Settings → Bindings** → **Add → KV namespace**:
   Variable name: `NARX`, namespace: `ssmart-narx` → **Save**.

### 2. Telegram
1. Cloudflare → ssmart → **Settings → Variables and Secrets** → `TG_BOT_TOKEN` (Secret) — bor ✅
2. Bot guruhda admin bo'lsin. Guruh ID'si kerak emas — sayt o'zi topadi.
   "Guruh topilmadi" chiqsa, guruhga biror xabar yozib, qayta bosing.
3. Kodni o'zgartirish (ixtiyoriy): `ADMIN_CODE` o'zgaruvchisi. Bo'lmasa `5566`.

### 3. Yangilash
Fayllarni GitHub'ga yuklang → Cloudflare o'zi yangilaydi.
Sozlama qo'shgandan keyin: **Deployments → oxirgi deploy → Retry deployment**.

### 4. Google'da chiqishi uchun
1. https://search.google.com/search-console → **Add property → URL prefix** → `https://ssmart.pages.dev/`
2. Tasdiqlash: **HTML tag** usulini tanlang, berilgan `<meta ...>` qatorini index.html'ning `<head>` qismiga qo'ying va GitHub'ga yuklang.
3. **Sitemaps** → `sitemap.xml` ni yuboring → **URL Inspection** → bosh sahifa → **Request indexing**.
4. Telegram kanal va Instagram profiliga saytga havola qo'ying.

## Kundalik ish
- Saytda **🔐 Admin** → kod `5566` → narxni o'zgartirish → **💾 Saqlash**. Mijozlar sahifasi 1 daqiqa ichida yangilanadi.
- Kurs va 6/12 oy koeffitsiyentlari ham shu yerda o'zgartiriladi.
- **📨 Kanalga yuborish**: tanlangan brendlarning rasmlari va izoh kanalga ketadi.

## Lokal sinov
```
python -m http.server 8787
```
Brauzerda http://127.0.0.1:8787 ni oching. Telegram funksiyasi faqat `npx wrangler pages dev .` bilan ishlaydi.
