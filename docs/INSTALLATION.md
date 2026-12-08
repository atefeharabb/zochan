# Installation guide

## 1. Requirements

- Node.js **20 or newer** (built and verified on Node 22)
- npm 10+
- Windows, macOS or Linux
- ~500 MB disk for dependencies plus the media library

No database server is required for local work: development uses SQLite. PostgreSQL is used in production (see `DEPLOYMENT.md`).

## 2. Install dependencies

```bash
npm install
```

`sharp` ships prebuilt binaries for common platforms. If installation of `sharp` fails, install the platform build tools and re-run `npm install`.

## 3. Configure the environment

```bash
cp .env.example .env
```

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Development default: `file:./dev.db` (relative to `prisma/`) |
| `AUTH_SECRET` | yes | 32+ random characters. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `NEXT_PUBLIC_SITE_URL` | yes | Canonical origin, e.g. `https://zouchan.com`. Used for canonical URLs, hreflang, sitemap, Open Graph |
| `UPLOAD_MAX_BYTES` | no | Default 10485760 (10 MB) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_NAME`, `SMTP_FROM_EMAIL`, `SALES_NOTIFICATION_EMAIL` | no | Without these the site still stores requests and simply skips email |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` | no | Only read by `npm run db:seed` to create the first administrator |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | no | Only read by `npm run admin:create` |

`.env` is git-ignored. `.env.example` contains placeholders only.

## 4. Create the database

```bash
npm run db:push      # development: sync schema without a migration history
npm run db:seed      # roles, permissions, catalogue, articles, FAQ, events, media, gallery
```

The seed is idempotent — it can be run repeatedly. It never overwrites content you edited in the console, except for role permissions and seeded product/article/page bodies which are upserted by slug.

`npm run db:seed` loads `.env` through `tsx --env-file=.env`. If you prefer a different loader, pass `DATABASE_URL` in the environment.

## 5. Create the first administrator

No default password exists in this repository.

**Option A — browser** (recommended): start the server and open `http://127.0.0.1:3000/admin/setup`. The screen is only available while no active Super Admin exists. Requirements: 12+ characters with upper case, lower case, a number and a symbol.

**Option B — CLI**:

```bash
ADMIN_EMAIL=you@company.com ADMIN_PASSWORD='a-long-strong-passphrase' ADMIN_NAME='Your Name' npm run admin:create
```

Either path stores a bcrypt hash only. Delete any shell history that contained the password.

## 6. Run

```bash
npm run dev
# http://127.0.0.1:3000  → language gateway
# http://127.0.0.1:3000/admin → console
```

Production locally:

```bash
npm run build
npm start
```

## 7. Verify the installation

1. The language gateway appears; choose فارسی — layout becomes RTL.
2. Switch to English and Türkçe from the header — direction and typography follow.
3. `/en/products` lists five product families; open one product.
4. Submit a quote at `/en/quote` — you receive a tracking code, and the request appears in `/admin/quotes`.
5. Submit the contact form — it appears in `/admin/messages`.
6. Sign in to `/admin`; the dashboard shows counts and deployment checks.

## 8. Photography pipeline

The optimized images in `public/media/` are generated from the company photo folder. To rebuild them (or after adding new photos):

```bash
npm run media:build
```

See `docs/IMAGES.md` for the folder layout, output naming and where each photo is used.

## 9. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `Environment variable not found: DATABASE_URL` in a script | The script was run without `.env`. Use the npm scripts (they pass `--env-file=.env`) or export `DATABASE_URL` |
| `/admin/setup` says setup is closed | An active Super Admin already exists. Use `/admin/login`, or `npm run admin:create` to reset a password |
| Emails are not delivered | SMTP variables missing or wrong. Requests are still stored; check `SMTP_*` and the host's outbound mail policy |
| Images missing after a fresh clone | Run `npm run media:build` if `public/media/` is absent; otherwise confirm the folder was not excluded from the archive |
| `next build` fails on a page that reads the database | The build prerenders content, so `DATABASE_URL` must be reachable during the build. On CI, run `npm run db:push` and `npm run db:seed` (or point at a migrated database) first |
| Persian font falls back to a system font | `next/font` fetches Vazirmatn at build time; an offline build needs network access once, then the font is served from the build output |
