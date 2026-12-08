# Deployment guide

Target: a single Linux server (Ubuntu 22.04+ recommended) running Node 20+, PostgreSQL 15+, Nginx as reverse proxy with HTTPS.

## 1. Prepare the server

```bash
sudo apt update && sudo apt install -y postgresql nginx
sudo adduser --system --group --home /srv/zouchan zouchan
```

Create the database and role:

```sql
CREATE ROLE zouchan WITH LOGIN PASSWORD 'replace-with-a-long-password';
CREATE DATABASE zouchan OWNER zouchan;
```

## 2. Switch Prisma to PostgreSQL

The schema deliberately avoids enums and scalar lists, so switching providers needs **one line**:

```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Set the connection string in `.env`:

```
DATABASE_URL="postgresql://zouchan:PASSWORD@127.0.0.1:5432/zouchan?schema=public&connection_limit=5"
```

Then create and apply the initial migration **against the production database**:

```bash
npx prisma migrate dev --name init      # on a development machine or staging DB
npx prisma migrate deploy               # on the server
```

Commit `prisma/migrations/` to version control. Never use `db push` in production.

## 3. Environment variables

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | 48+ random bytes, unique per environment |
| `NEXT_PUBLIC_SITE_URL` | `https://zouchan.com` (the canonical origin — no trailing slash) |
| `UPLOAD_MAX_BYTES` | `10485760` (or per policy) |
| `SMTP_*` | Real mail credentials (see below) |

Store secrets in the process manager's environment file with `chmod 600`, owned by the service user. Never in the repository.

## 4. Build and start

```bash
sudo -u zouchan -H bash
cd /srv/zouchan
npm ci
npm run build            # requires DATABASE_URL to be reachable
npm run db:deploy
npm run db:seed          # first deployment only (safe to repeat)
```

Run with a process manager. Example `systemd` unit `/etc/systemd/system/zouchan.service`:

```ini
[Unit]
Description=Zouchan website
After=network.target postgresql.service

[Service]
Type=simple
User=zouchan
WorkingDirectory=/srv/zouchan
EnvironmentFile=/srv/zouchan/.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=5
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now zouchan
```

## 5. Nginx + HTTPS

```nginx
server {
    listen 80;
    server_name zouchan.com www.zouchan.com;
    return 301 https://zouchan.com$request_uri;
}

server {
    listen 443 ssl http2;
    server_name zouchan.com;

    ssl_certificate     /etc/letsencrypt/live/zouchan.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/zouchan.com/privkey.pem;

    client_max_body_size 12m;      # must exceed UPLOAD_MAX_BYTES

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }

    location /media/ {
        proxy_pass http://127.0.0.1:3000;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

```bash
sudo certbot --nginx -d zouchan.com -d www.zouchan.com
```

HTTPS is required: session cookies are `secure` when `NODE_ENV=production`.

The `X-Forwarded-Host` and `X-Forwarded-Proto` headers matter: Next.js builds absolute redirect URLs (for example `/admin` → `/admin/login`) from them. Without them, redirects can point at `localhost`. If you terminate TLS elsewhere (Cloudflare, a load balancer), make sure the same headers arrive at the app.

## 6. Files and storage

- `public/uploads/` — public media uploaded from the console (images, certificates).
- `.storage/` — **private** customer attachments (quote drawings). Served only through `/api/attachments/...`, which requires an authenticated admin session. Back this folder up and never expose it through Nginx.
- `public/media/` — generated WebP photography; rebuild with `npm run media:build` if the source photos change.

For multi-instance deployments, replace the local filesystem in `src/server/storage.ts` with an S3-compatible bucket and keep private files in a private bucket with signed URLs.

## 7. Backups

```bash
# database
pg_dump -Fc zouchan > /var/backups/zouchan-$(date +%F).dump
# files
tar czf /var/backups/zouchan-files-$(date +%F).tar.gz public/uploads .storage
```

Schedule both daily, keep 30 days off-site, and test a restore before launch.

## 8. Email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_NAME`, `SMTP_FROM_EMAIL` and `SALES_NOTIFICATION_EMAIL`. The sales inbox is configured in **Admin → Settings → Email** (`salesEmail`). Without SMTP the application logs a warning and continues; requests are never lost.

For deliverability, publish SPF, DKIM and DMARC records for the sending domain.

## 9. Launch checklist

- [ ] `AUTH_SECRET` unique and not reused from development
- [ ] `.env` readable only by the service user
- [ ] `prisma migrate deploy` applied; `prisma/migrations/` committed
- [ ] First Super Admin created via `/admin/setup`, password stored in a password manager
- [ ] Company facts confirmed: address, phone, email, registration number, national ID
- [ ] Product specification tables filled only with values confirmed by the technical department
- [ ] Certificates uploaded only if genuine
- [ ] Statistics band left disabled until verified figures exist
- [ ] SMTP tested end to end (quote confirmation + internal notification)
- [ ] `NEXT_PUBLIC_SITE_URL` matches the live canonical domain
- [ ] Sitemap reachable at `/sitemap.xml`, robots at `/robots.txt`
- [ ] Test all three languages on mobile
- [ ] Backups scheduled and a restore rehearsed
- [ ] HTTPS enforced, HSTS active (set once certificates are stable)
