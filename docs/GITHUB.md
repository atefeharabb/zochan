# GitHub — repository and the Pages demo

This project runs on Node.js with a database, so it is **not** a static site. GitHub can host:

1. the **source code** (the whole application) in a repository — always recommended;
2. a **read-only, static copy of the public website** on GitHub Pages — useful for showing the design and content to clients without a server.

The admin console, the quote/contact forms and the database need a real host; see [DEPLOYMENT.md](DEPLOYMENT.md).

For a plain cPanel host there is a second build that needs no Node.js: `npm run build:host` writes the
static site plus a small PHP backend to `out/`. That build has its own admin panel at `/admin/` and
its own SQLite database. Guide: [HOSTING-FA.md](HOSTING-FA.md). GitHub Pages still serves only files,
so the Pages demo has no forms and no admin panel.

---

## 1. Create the repository

The ZIP archive contains exactly what belongs in the repository — no `node_modules`, no `.next`, no database and no `.env`.

```bash
# after extracting the archive
cd zouchan-copper-website
git init
git add .
git commit -m "Zouchan Copper Industries — corporate website"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

`AUTH_SECRET`, SMTP credentials and the database are **never** committed; `.env.example` documents every variable.

## 2. Turn on GitHub Pages

1. Open the repository on GitHub → **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or run **Actions → Deploy static site to GitHub Pages → Run workflow**).
4. The first run takes three to five minutes; the site appears at
   `https://<user>.github.io/<repo>/`.

The workflow `.github/workflows/deploy-pages.yml` does the whole job on the runner:

- installs dependencies;
- creates a temporary SQLite database, applies the Prisma schema and runs the seed, so the export contains the same catalogue, articles and copy the seed defines;
- migrates and seeds nothing outside the runner — no data leaves the build;
- runs `npm run export:pages`, which builds with `output: "export"` and publishes `out/`.

`NEXT_PUBLIC_BASE_PATH` is calculated automatically: `/<repo>` for a project site, empty for a `<user>.github.io` site, so links and images resolve either way.

## 3. What the Pages demo can and cannot do

| Works | Does not work |
| --- | --- |
| Home, about, products, industries, technology, quality, news, gallery, exhibitions, careers, cooperation, contact, FAQ, quote and legal pages | `/admin` console |
| All three languages (`/fa`, `/en`, `/tr`), language switcher and gateway | Submitting the quote or contact form (there is no server to receive it) |
| Product and article pages as they existed at build time | Anything that writes to the database |
| Responsive layout, search-engine metadata, sitemap | Product search and category filters (they are read from the server's query string) |
| Responsive WebP photography, metadata, sitemap and structured data | Password login, file downloads that require a session |

Because the demo is a build-time snapshot, content edited in the admin console appears on the Pages site only after the next push (or a manual workflow run).

The static build is produced by `scripts/export-static.mjs`. It temporarily moves `src/app/admin`, `src/app/api` and `src/middleware.ts` out of the project, drops the `force-dynamic` markers those routes need, builds, and restores everything — even if the build fails. Your working tree is never left modified; `.static-backup/` is ignored by git.

## 4. Running the real website

Use a Node.js host (VPS, Docker, Render, a company server) with PostgreSQL:

```bash
npm ci
npm run db:deploy
npm run db:seed      # only the first time
npm run build
npm start
```

Full instructions, reverse proxy and backups: [DEPLOYMENT.md](DEPLOYMENT.md).

## 5. Local check of the Pages build

```bash
# Windows (Git Bash) / macOS / Linux
NEXT_PUBLIC_BASE_PATH= npm run export:pages
npx serve out        # or: python -m http.server -d out 8080
```

To reproduce the exact project-site behaviour, use the base path:

```bash
NEXT_PUBLIC_BASE_PATH=/zouchan NEXT_PUBLIC_SITE_URL=https://user.github.io npm run export:pages
```

Then open `http://127.0.0.1:3000/zouchan/` in a static server and confirm the Persian home page loads, the language switcher reaches `/en` and `/tr`, and product pages open.
