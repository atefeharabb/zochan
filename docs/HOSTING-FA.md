# راهنمای گذاشتن سایت روی هاست

این پوشه کل برنامه است: سایت سه‌زبانه، فرم‌های استعلام و تماس، و پنل ادمین.
هاست باید **Node.js** داشته باشد (نسخه ۲۰ یا بالاتر). هاست استاتیک یا فقط PHP کافی نیست.

دو مسیر دارید:

- **سی‌پنل با Setup Node.js App** → بخش ۴.۱ (برای هاست اشتراکی).
- **سرور مجازی (VPS)** → بخش ۴.۲.

---

## ۱. پیش‌نیازها

| مورد | مقدار لازم |
| --- | --- |
| Node.js | ۲۰ یا بالاتر (۲۲ تست شده) |
| حافظه | حداقل ۵۰۰ مگابایت برای `node_modules` و build |
| دامنه | یک دامنه یا زیردامنه که به همان هاست وصل باشد |
| HTTPS | لازم است (توضیح در بخش ۷) |

فایل ZIP را روی هاست باز کنید. پوشهٔ `zouchan` را در مسیر برنامه بگذارید
(مثلاً `/home/USER/zouchan` یا `/srv/zouchan`).

---

## ۲. ساخت فایل `.env`

`.env` تنظیمات و رمزهای برنامه است و داخل ZIP نیست. دو راه دارید.

### راه خودکار (پیشنهادی)

در پوشهٔ پروژه این را اجرا کنید و آدرس واقعی سایت خود را بگذارید:

```bash
node hosting/set-env.mjs --site-url=https://example.com
```

این اسکریپت `.env` را از `.env.example` می‌سازد، `AUTH_SECRET` تصادفی می‌سازد و
آدرس سایت را می‌نویسد.

### راه دستی

```bash
cp .env.example .env
```

بعد این کلیدها را پر کنید:

| کلید | مقدار |
| --- | --- |
| `AUTH_SECRET` | ۳۲ کاراکتر تصادفی یا بیشتر. بسازید با: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `NEXT_PUBLIC_SITE_URL` | `https://example.com` (بدون `/` آخر) |
| `SITE_URL` | همان آدرس |
| `DATABASE_URL` | پیش‌فرض `file:./dev.db` (SQLite). برای PostgreSQL در بخش ۸) |

`SMTP_*` اختیاری است. بدون آن فرم‌ها کار می‌کنند و درخواست‌ها ذخیره می‌شوند، فقط ایمیل نمی‌رود.

---

## ۳. نصب، دیتابیس و ساخت اولیه

روی سرور مجازی همهٔ این کارها با یک دستور انجام می‌شود:

```bash
bash hosting/deploy.sh
```

روی سی‌پنل، دستورها را یکی‌یکی در Terminal سی‌پنل بزنید (بخش ۴.۱).
اگر اسکریپت را نمی‌خواهید، این پنج دستور همان کار را می‌کند:

```bash
npm ci                  # یا npm install
npx prisma generate
npm run db:push         # ساخت جدول‌ها
npm run db:seed         # داده‌های اولیه: محصولات، مقالات، نقش‌ها، رسانه
npm run build
```

`db:seed` را فقط بار اول بزنید. تکرارش هم خطا نمی‌دهد.

---

## ۴. اجرای سایت

### ۴.۱ سی‌پنل — Setup Node.js App

این روش برای هاست اشتراکی سی‌پنل است. برنامه با Passenger اجرا می‌شود و
**پورت را خود سی‌پنل می‌دهد**. پورت ثابت لازم نیست.

فایل شروع آماده است: `app.js` در ریشهٔ پروژه. این فایل پورت را از متغیر
`PORT` می‌خواند و اگر خالی بود ۳۰۰۰ می‌گذارد.

**گام ۱ — آپلود**

ZIP را در File Manager سی‌پنل باز کنید. بهتر است پوشهٔ برنامه بیرون از
`public_html` باشد، مثلاً `/home/USER/zouchan`. اگر داخل `public_html`
گذاشتید، پوشهٔ `zouchan` را انتخاب کنید، نه خود `public_html`.

**گام ۲ — ساخت برنامه**

cPanel → **Setup Node.js App** → **CREATE APPLICATION**:

| فیلد | مقدار |
| --- | --- |
| Node.js version | ۲۰ یا بالاتر (اگر ۲۰ نبود، از پشتیبانی هاست بخواهید) |
| Application mode | Production |
| Application root | `zouchan` (پوشه‌ای که `app.js` و `package.json` در آن است) |
| Application URL | دامنه یا زیردامنه، مثلاً `example.com` |
| Application startup file | `app.js` |

بعد **CREATE** را بزنید. سی‌پنل خودش `.htaccess` و مسیر برنامه را می‌سازد.

**گام ۳ — نصب بسته‌ها**

در همان صفحه دکمهٔ **Run NPM Install** را بزنید.
اگر خطا داد، در Terminal سی‌پنل این را بزنید:

```bash
source /home/USER/nodevenv/zouchan/20/bin/activate
cd /home/USER/zouchan
npm install --include=dev
```

`--include=dev` لازم است، چون build به `prisma`، `typescript` و `tailwindcss` نیاز دارد.

**گام ۴ — `.env`، دیتابیس و build**

در همان Terminal (با virtualenv فعال):

```bash
node hosting/set-env.mjs --site-url=https://example.com
npx prisma generate
npm run db:push
npm run db:seed
npm run build
```

اگر build با خطای حافظه ایستاد:

```bash
NODE_OPTIONS=--max-old-space-size=1024 npm run build
```

**گام ۵ — اجرا**

به صفحهٔ **Setup Node.js App** برگردید و **RESTART** را بزنید.
سایت باید روی دامنه بالا بیاید. اگر بالا نیامد، در همان صفحه لاگ برنامه را ببینید.

**نکته‌های سی‌پنل**

- هر بار کد را عوض کردید: `npm run build` و بعد **RESTART**.
- پورت را دستی تنظیم نکنید. `app.js` مقدار `PORT` سی‌پنل را می‌خواند.
- اگر می‌خواهید متغیرها را در پنل بگذارید، در بخش **Environment variables**
  همان صفحه `DATABASE_URL` و `AUTH_SECRET` را اضافه کنید. فایل `.env` هم کار می‌کند.
- فایل `hosting/nginx.conf` و `hosting/zouchan.service` برای سی‌پنل لازم نیست.
- اگر هاست Node.js ۲۰ ندارد، این روش کار نمی‌کند. هاست دیگری با Node ۲۰+ لازم است.

### ۴.۲ سرور مجازی — pm2 یا systemd

```bash
npm start
```

پیش‌فرض روی پورت ۳۰۰۰ بالا می‌آید. برای پورت دیگر: `PORT=8080 npm start`.

برای اینکه بعد از بستن ترمینال خاموش نشود، با pm2 اجرا کنید:

```bash
npm install -g pm2
pm2 start hosting/ecosystem.config.cjs
pm2 save
pm2 startup
```

یا با systemd از فایل آمادهٔ `hosting/zouchan.service` استفاده کنید.
مسیرها و نام کاربر را داخل فایل با سرور خود تطبیق دهید.

---

## ۵. بالا آوردن صفحهٔ ادمین

نشانی‌ها:

| صفحه | نشانی |
| --- | --- |
| پنل ادمین | `https://example.com/admin` |
| ورود | `https://example.com/admin/login` |
| ساخت مدیر اول | `https://example.com/admin/setup` |

مرحله‌ها:

1. یک بار `npm run db:seed` را زده باشید تا نقش‌ها ساخته شوند.
2. سایت را بالا بیاورید (`npm start` یا RESTART در سی‌پنل).
3. در مرورگر `https://example.com/admin/setup` را باز کنید.
4. نام، ایمیل و رمز را پر کنید و «Create administrator» را بزنید.
   رمز باید حداقل ۱۲ کاراکتر باشد و حرف بزرگ، حرف کوچک، عدد و علامت داشته باشد.
5. همان لحظه وارد پنل می‌شوید. از این به بعد صفحهٔ `/admin/setup` بسته است
   و ورود از `/admin/login` انجام می‌شود.

رمز پیش‌فرض در پروژه وجود ندارد. رمز فقط به صورت hash ذخیره می‌شود.

### اگر `/admin/setup` گفت Setup is closed

یعنی یک مدیر فعال از قبل هست. از `/admin/login` وارد شوید.

### اگر رمز را فراموش کردید

از ترمینال سرور یک مدیر بسازید یا رمز را عوض کنید:

```bash
ADMIN_EMAIL=you@company.com ADMIN_PASSWORD='Your-Strong-Pass-123' ADMIN_NAME='Your Name' npm run admin:create
```

رمز را در history شل نگه ندارید. بعد از اجرا، `history -c` بزنید.

### بدون مرورگر

اگر به `/admin/setup` دسترسی ندارید، همان دستور `npm run admin:create` بالا کافی است.

---

## ۶. کارهای روزمره در پنل

| بخش | کار |
| --- | --- |
| Products | محصول، مشخصات فنی، ترجمه سه‌زبانه، تصویر |
| Catalogue | دسته‌بندی محصولات |
| Content | مقالات، صفحات، سوالات متداول، نمایشگاه‌ها، رسانه، گالری |
| Translations | گزارش کامل بودن ترجمه‌ها |
| Commercial | استعلام‌ها و پیام‌های فرم تماس |
| Platform | کاربران و نقش‌ها، تنظیمات سایت |
| Overview | داشبورد و لاگ عملیات |

نقش‌ها: Super Admin (همه چیز)، Admin (بدون مدیریت کاربران)،
Content Manager (محتوا)، Product Manager (محصولات).

راهنمای کامل: `docs/ADMIN.md`.

---

## ۷. نکتهٔ HTTPS

در حالت production کوکی ورود فقط روی HTTPS کار می‌کند (`secure`).
اگر سایت را با `http://` باز کنید، صفحهٔ ورود باز می‌شود ولی بعد از زدن دکمه،
دوباره به login برمی‌گردید.

پس اول SSL را فعال کنید، بعد وارد `/admin` شوید:

- **سی‌پنل:** SSL/TLS Status → Run AutoSSL. بعد در Setup Node.js App
  مطمئن شوید Application URL با `https` باز می‌شود.
- **سرور مجازی:** Let's Encrypt و نمونهٔ Nginx در `hosting/nginx.conf`.

هدرهای `X-Forwarded-Host` و `X-Forwarded-Proto` لازم‌اند، وگرنه ریدایرکت‌ها
به `localhost` می‌روند. سی‌پنل این هدرها را خودش می‌فرستد.

---

## ۸. دیتابیس: SQLite یا PostgreSQL

پیش‌فرض SQLite است: یک فایل `prisma/dev.db`. برای یک شرکت با یک سرور کافی است.
این فایل باید در پشتیبان‌گیری باشد.

برای PostgreSQL:

1. در `prisma/schema.prisma` مقدار `provider` را از `sqlite` به `postgresql` تغییر دهید.
2. در `.env` بنویسید:
   `DATABASE_URL="postgresql://user:pass@127.0.0.1:5432/zouchan?schema=public"`
3. سه دستور بخش ۳ را دوباره بزنید (`npx prisma generate`، `db:push`، `db:seed`).

روی سی‌پنل، PostgreSQL از بخش **PostgreSQL Databases** ساخته می‌شود.

---

## ۹. پوشه‌هایی که باید پشتیبان گرفته شوند

| مسیر | چیست |
| --- | --- |
| `prisma/dev.db` | دیتابیس (اگر SQLite) |
| `public/uploads/` | فایل‌هایی که از پنل آپلود می‌شود |
| `.storage/` | پیوست‌های خصوصی مشتریان (نباید عمومی باشد) |
| `.env` | تنظیمات و رمزها |

فایل استاتیک سایت در `public/media/` است و با `npm run media:build` دوباره ساخته می‌شود.

---

## ۱۰. عیب‌یابی

| مشکل | علت و راه‌حل |
| --- | --- |
| `Environment variable not found: DATABASE_URL` | `.env` ساخته نشده یا اسکریپت بدون `.env` اجرا شده |
| صفحه سفید یا خطای ۵۰۰ | لاگ را ببینید: `pm2 logs zouchan`، `journalctl -u zouchan -n 100` یا لاگ Setup Node.js App |
| ورود ادمین برنمی‌گردد | HTTPS نیست (بخش ۷) |
| `Setup is closed` | یک مدیر فعال هست؛ از `/admin/login` وارد شوید |
| ایمیل نمی‌رود | `SMTP_*` خالی یا نادرست است؛ درخواست‌ها ذخیره می‌شوند |
| تصاویر نیست | پوشهٔ `public/media/` در ZIP هست؟ اگر نه، `npm run media:build` |
| `next build` خطای دیتابیس می‌دهد | قبل از build باید `db:push` و `db:seed` انجام شده باشد |
| فرم استعلام خطا می‌دهد | `NEXT_PUBLIC_SITE_URL` باید دامنهٔ واقعی باشد، نه localhost |
| سی‌پنل: `Cannot find module 'next'` | Run NPM Install را نزده‌اید یا `npm install --include=dev` لازم است |
| سی‌پنل: `Could not find a production build` | `npm run build` را در همان پوشه نزده‌اید |
| سی‌پنل: صفحهٔ ۵۰۳ یا Passenger error | startup file را `app.js` بگذارید و RESTART بزنید |
| سی‌پنل: build با `JavaScript heap out of memory` | `NODE_OPTIONS=--max-old-space-size=1024 npm run build` |
| سی‌پنل: تغییر کد دیده نمی‌شود | بعد از هر تغییر `npm run build` و بعد RESTART |

---

## ۱۱. امنیت

- `.env` را با `chmod 600` محدود کنید و هیچ‌وقت در گیت نگذارید.
- `AUTH_SECRET` باید یکتا و تصادفی باشد، نه مقدار نمونه.
- رمز مدیر را در مدیر رمز نگه دارید.
- پوشهٔ `.storage/` را از دسترس عمومی خارج نگه دارید (Nginx نمونه این کار را نمی‌کند).
- پشتیبان روزانه از دیتابیس و پوشه‌های بخش ۹ بگیرید.
