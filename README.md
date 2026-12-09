# Zouchan Copper Industries — Corporate Website

Trilingual (فارسی / English / Türkçe) corporate website for **شرکت صنایع مس ذوچن** — a copper, brass and bronze alloy producer in Mashhad, Iran.

This is a complete application, not a mock-up: Next.js front end, server actions and API routes, a Prisma database, a role-based admin console, a ten-step B2B quote system, and trilingual SEO.

---

## Hosting on cPanel (no Node.js)

The site can run on a normal cPanel host with no Node.js, no terminal and no manual database work:

```bash
npm run build:host     # builds out/ = static site + PHP backend
```

Upload the contents of `out/` into `public_html`. `api.php` stores the contact and quote forms in
a SQLite database that creates its own tables, and `/admin/` is a small PHP panel where the first
administrator is created on the first visit. Persian guide: [docs/HOSTING-FA.md](docs/HOSTING-FA.md).

---

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, React 19, TypeScript) |
| Styling | Tailwind CSS 3.4 with a custom industrial design system |
| Motion | Framer Motion (reduced-motion aware) |
| Icons | Lucide |
| Database | Prisma ORM — SQLite for development, PostgreSQL for production |
| Auth | Session cookies (httpOnly, sameSite) + bcrypt hashes |
| Validation | Zod on every mutation and public form |
| Mail | Nodemailer (optional; the site works without SMTP) |
| Images | Sharp pipeline producing responsive WebP |

## Feature highlights

- **Language gateway** on first visit, stored in a cookie, switchable from the header, footer and settings page.
- **Strict localization** — a missing translation renders its own placeholder, never another language.
- **Real plant photography** converted to responsive WebP with alt text in three languages.
- **Ten-step quote request** with tracking code, private attachments, status pipeline, internal notes and optional email notifications.
- **Admin console** at `/admin` with four roles: Super Admin, Admin, Content Manager, Product Manager.
- **Per-language content** for products, articles, pages, FAQ, events and SEO metadata, with translation status (Completed / Draft / Needs review / Missing).
- **No invented business facts** — capacity, headcount, certificates, export markets and chemical compositions are intentionally empty until the company supplies verified data.

## Quick start

```bash
npm install
cp .env.example .env          # then set AUTH_SECRET (32+ random chars)
npm run db:push               # create the SQLite schema
npm run db:seed               # roles, catalogue, articles, FAQ, media, gallery
npm run dev                   # http://127.0.0.1:3000
```

Create the first administrator at **http://127.0.0.1:3000/admin/setup** — no default password ships with the project. Alternatively:

```bash
ADMIN_EMAIL=you@company.com ADMIN_PASSWORD='a-strong-passphrase' npm run admin:create
```

## Documentation

| Document | Contents |
| --- | --- |
| [docs/INSTALLATION.md](docs/INSTALLATION.md) | Local setup, environment variables, seeding, troubleshooting |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | PostgreSQL migration, build, reverse proxy, HTTPS, backups |
| [docs/ADMIN.md](docs/ADMIN.md) | Day-to-day use of the console, roles, content workflow |
| [docs/IMAGES.md](docs/IMAGES.md) | Where every real photograph is used and how to add more |
| [docs/GITHUB.md](docs/GITHUB.md) | Publishing the repository and the read-only GitHub Pages demo |
| [docs/HOSTING-FA.md](docs/HOSTING-FA.md) | راهنمای فارسی: گذاشتن سایت روی هاست و بالا آوردن صفحهٔ ادمین |

## Project structure

```
prisma/            schema + idempotent seed
public/media/      optimized WebP photography (generated)
scripts/           media pipeline, admin bootstrap
src/app/           routes: [locale] public site, admin console, API
src/components/    design system, layout, sections, admin UI
src/content/       curated copy: product groups, industries, image alt text
src/i18n/          locale config and three typed dictionaries
src/lib/           settings, SEO, permissions, utilities
src/server/        auth, validation, storage, mail, audit, statuses
```

## Content and data honesty

Product families, applications and industry pages describe metallurgical capability in verifiable, standard terms. Numeric claims that require company confirmation are **not** seeded:

- production capacity, staff count, production lines, customers, export countries;
- ISO and other certificates;
- chemical composition and mechanical property tables per alloy;
- founded year.

All of these are editable from `/admin` (products → specification rows, quality certificates, settings → statistics) and stay hidden on the public site while empty. See `docs/IMAGES.md` and `docs/ADMIN.md` for the exact screens.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm run db:push` | Sync schema (development) |
| `npm run db:migrate` | Create a migration |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:seed` | Seed reference data |
| `npm run db:studio` | Prisma Studio |
| `npm run admin:create` | Create / reset a Super Admin from env vars |
| `npm run media:build` | Rebuild responsive WebP from the source photo folder |
| `npm run export:pages` | Static export of the public site for GitHub Pages (see `docs/GITHUB.md`) |
| `npm run build:host` | Static site + PHP backend in `out/`, ready for cPanel `public_html` |

## GitHub Pages demo

The repository ships with `.github/workflows/deploy-pages.yml`, which publishes a **read-only static copy** of the public site (all three languages) to GitHub Pages on every push to `main`. Enable it once under **Settings → Pages → Source: GitHub Actions**.

The admin console, the database and the quote/contact forms need Node.js and stay on the real host — GitHub Pages only serves files. Setup and limitations: [docs/GITHUB.md](docs/GITHUB.md).

## Security baseline

bcrypt password hashing, server-side sessions with hashed tokens, Zod validation on every input, per-route permission checks, rate limiting on public forms and login, same-origin checks on mutating requests, upload type/size verification, customer attachments stored outside the public web root, immutable audit log, and hardened HTTP headers in `next.config.mjs`.

Never commit `.env`. `AUTH_SECRET` and SMTP credentials belong in the host's environment.

## License

Proprietary — © Zouchan Copper Industries. All photography and brand assets belong to the company.
