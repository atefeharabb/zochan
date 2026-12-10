# Admin guide

Console URL: `/admin` · Sign-in: `/admin/login` · First run: `/admin/setup`

The interface is intentionally in English so that all operators share one vocabulary. Every field that appears on the public site is editable here; nothing is hard-coded.

## Roles

| Role | Can do |
| --- | --- |
| **Super Admin** | Everything, including users, roles and settings |
| **Admin** | Catalogue, content, media, gallery, translations, quotes, messages, settings — not user management |
| **Content Manager** | Articles, pages, FAQ, events, media, gallery, translations, SEO |
| **Product Manager** | Products, categories, media, product translations |

Menus and actions are filtered by permission on the server, not just hidden in the UI. If a role lacks access, the console redirects with a clear notice.

## Products

`Products → New product`

1. **Slug** is the public URL segment: `/en/products/brass-alloys`. English letters, numbers and hyphens only.
2. **Category** groups the catalogue and powers the filter bar.
3. **Hero image** is chosen from the curated media library — no arbitrary URLs.
4. **Translations** are three independent tabs. Each tab carries its own status: Completed / Draft / Needs review / Missing. A product with no Persian translation renders a “not available in this language” card in Persian rather than showing English text.
5. **Specification rows** build the chemical and mechanical tables. Add a row per element or property: label, symbol, minimum, maximum, single value, unit. **Leave tables empty until the laboratory confirms the numbers** — empty tables are hidden on the public site and replaced by an honest “specification available on request” block.
6. **Datasheet** accepts the path or uploaded PDF for the download button on the product page.

Archiving a product is a soft delete: it disappears from the catalogue but remains in the database and quote history.

## Categories

`Catalogue → Categories` — trilingual names, ordering, and activation. Deleting a category keeps its products and simply detaches them.

## Articles

`Content → Articles` — slug, category, cover image, publish date and status:

- **Draft** — invisible publicly.
- **Scheduled** — appears once the publish date passes.
- **Published** — live.

Body text supports a safe Markdown subset: `## heading`, `- list`, `**bold**`, blank-line paragraphs. Each language has its own title, excerpt, body, tags, SEO title and meta description.

Article categories are managed at the bottom of the list screen.

## Pages, FAQ and exhibitions

`Content → Pages`

- **Pages** — legal and informational pages (`privacy`, `terms`, …). Same trilingual editor. Deleting a page is permanent.
- **FAQ** — question/answer triples with ordering and an active switch. Inactive questions disappear from the accordion.
- **Exhibitions** (`Content → Exhibitions`) — events with title, summary, location, dates, cover and optional external link. Only publish participation the company can confirm.

## Media library

`Content → Media library`

- Uploads accept JPG, PNG, WebP and PDF up to `UPLOAD_MAX_BYTES` (10 MB by default). The server verifies the real file signature, rejects executables, and re-encodes images to WebP.
- Every image needs alt text in three languages. Alt text should describe what is actually visible — it is read by screen readers and used by image search.
- Category (`production`, `products`, `infrastructure`, `quality`, `exhibition`, `certificates`, `general`) keeps the library navigable.
- Deleting a file also removes it from galleries.

## Gallery

`Content → Gallery`

Pick a library image, add captions per language, then order the set with the arrow buttons. Order is what visitors see in the lightbox strip.

## Quote requests

`Commercial → Quote requests` — filter by status or search by tracking code, company or email.

Each request keeps: product, alloy grade, shape, dimensions, quantity and unit, technical requirements, buyer identity, country, locale, attachments and history.

Statuses: New → Reviewing → Quoted → Negotiating → Approved / Rejected → Completed.

- Changing status writes a timeline entry and, when SMTP is configured, emails the buyer in their own language.
- **Note to the buyer** is included in the notification; tick *Keep this note internal* for anything the customer must not read.
- Attachments are private: they live outside the web root and download only for signed-in administrators.
- Prices are never generated automatically — a quote is a human decision.

## Messages

`Commercial → Messages` — contact, partnership, agency and career enquiries. Set status (new / read / replied / archived) and reply by email or phone from the detail page.

Tick the checkboxes (or **Select all**) and use the toolbar to mark the selection read, archive it, or delete it. Delete asks for confirmation and is written to the audit log. The plain-PHP panel on cPanel offers the same bulk actions.

## Translations report

`Content → Translations` shows coverage per product, article and page with a per-language status column and an overall percentage. Use it before launch to find gaps. Gaps are never filled silently with another language's text.

## Users

`Platform → Users & roles`

- Create a user with a temporary password: 12+ characters, upper case, lower case, number, symbol.
- Changing a password or disabling an account revokes all of that user's sessions immediately.
- The last active Super Admin cannot be demoted or archived — the console refuses with an explanation.
- Archiving is a soft delete: the audit trail stays intact.

## Settings

`Platform → Site settings`

| Tab | Controls |
| --- | --- |
| Contact | Phone (display + dial), email, address in three languages, opening hours, Google Maps query, social links |
| Company | Registration number, national ID, legal name per language, optional founded note |
| Modules | Toggle quote, news, gallery, exhibitions, FAQ, careers, cooperation — disabled modules leave navigation and the sitemap |
| Statistics | Homepage statistics band. Disabled by default. A row publishes only with an English label and a value; empty rows are ignored |
| SEO | Google site verification token, default social share image |
| Email | Sales inbox for new requests, buyer confirmation switch |

Empty social links and empty statistics are hidden — no placeholder icons or invented numbers.

## Audit log

`Overview → Audit log` lists the last 150 administrative actions with user, action, entity and IP. Entries are written by the server and cannot be edited or deleted from the console.

## Operational notes

- Sessions last 8 hours and are stored hashed; signing out deletes the server-side session.
- Uploaded public files live in `public/uploads/`; private customer attachments in `.storage/`. Both need to be in the backup set.
- Reordering content, saving settings and publishing trigger on-demand revalidation, so changes appear without redeploying.
