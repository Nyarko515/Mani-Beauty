# Mani Beauty

Website and booking platform for **Mani Beauty**, a hair and beauty salon in Accra, Ghana. Customers browse services and products, book appointments, order products, pay online with Paystack, and contact the salon. Staff manage bookings, orders and the price list from a private admin area.

**Live site:** [manibeauty.co](https://manibeauty.co)

> **Managing the website, not changing the code?** Read the **[Manager's guide](docs/MANAGER-GUIDE.md)**. It explains bookings, orders, prices, the first-week handover checklist and what to do when something goes wrong, in plain language.

## Screenshots

| Home | Hair extensions |
| :---: | :---: |
| ![Mani Beauty homepage](docs/screenshots/home.png) | ![Hair extensions collection](docs/screenshots/hair-extensions.png) |

| Salon services | Beauty products |
| :---: | :---: |
| ![Salon services and prices](docs/screenshots/salon-services.png) | ![Beauty products shop](docs/screenshots/beauty-products.png) |

| About | Contact |
| :---: | :---: |
| ![About Mani Beauty](docs/screenshots/about.png) | ![Contact page and enquiry form](docs/screenshots/contact.png) |

To update a screenshot, save a new one over the file with the same name in `docs/screenshots/`.

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [Configuration](#configuration)
- [Payments (Paystack)](#payments-paystack)
- [Database](#database)
- [Security](#security)
- [Logs and troubleshooting](#logs-and-troubleshooting)
- [Project structure](#project-structure)

## Features

**For customers**
- Service menu with prices, hair extensions and a product shop with cart
- Appointment booking with date and time rules (closed on Sundays), plus custom requests with a reference photo
- Online payment with Paystack (card and mobile money) for bookings and product orders
- Contact form, reviews, and location pages for Haatso, Atomic, Legon and Madina
- Email and SMS confirmations to the customer and alerts to the salon
- Search-engine friendly: a pre-rendered page with its own title and description for every route

**For staff (admin area)**
- Dashboard of bookings with payment status; mark appointments completed or cancelled
- Product order management
- Catalog manager: edit services, products, hair extensions, prices and photos without a developer
- Activity history of admin logins and changes
- Password reset by email

## Tech stack

| Part | Technology | Hosted on |
|---|---|---|
| Front end | React 18, Vite 7, React Router 7 (static build in `dist/`) | StormerHost (Apache, `public_html`) |
| API | Express 5 (`server/app.js`), wrapped for Lambda with `serverless-http` (`server/lambda.js`) | AWS Lambda (Node.js 22) + API Gateway HTTP API, `us-east-1`, stack `mani-beauty`, deployed with AWS SAM |
| Database, admin auth, image storage | Supabase (Postgres, Auth, Storage bucket `media`) | supabase.com |
| Payments | Paystack (initialize, verify, webhook) | paystack.com |
| Email / SMS | Resend / mNotify (BulkieMsg as an optional fallback) | |

## Architecture

```text
Browser ──► manibeauty.co (StormerHost)     static React site
   │
   └──────► API Gateway ──► AWS Lambda (Express API)
                               ├──► Supabase      bookings, orders, catalog, audit log, images
                               ├──► Paystack      payments (+ webhook back to the API)
                               ├──► Resend        email
                               └──► mNotify       SMS
```

- The browser calls the API directly at its API Gateway address (`VITE_API_URL`).
- The browser uses the public Supabase key **only for admin login**. Every database read and write goes through the API, which uses the service role key. Public database access is locked by `supabase/rls-policies.sql`.
- Prices are always calculated on the server from the stored catalog, never taken from the browser.

## Getting started

**Requirements**
- Node.js 22 and npm (Vite 7 needs Node 20.19 or newer)
- AWS CLI and AWS SAM CLI, logged in with `aws configure` (only to deploy the API)

**Run locally**

```bash
npm install
cp .env.local.example .env.local   # then fill it in (see Configuration)
npm run dev
```

- Website: <http://localhost:3000>. API: <http://localhost:3001>. Vite proxies `/api/*` to the API.
- `npm run dev` uses `.env.local` if it exists, otherwise `.env`.
- Use **Paystack test keys** locally. Live keys take real payments.
- To open the admin pages without Supabase, set `ALLOW_DEV_ADMIN=true` in `.env.local`. It only works outside production. **Never** set it on the live server.

**Scripts**

| Command | What it does |
|---|---|
| `npm run dev` | Website and API together |
| `npm run dev:client` / `npm run dev:server` | Website or API on its own |
| `npm run build` | Build the website into `dist/` and pre-render the SEO pages |
| `npm run sam:build` / `npm run sam:local` | Build / run the Lambda API locally |
| `npm run sam:deploy` | Deploy the API to AWS |
| `npm audit` | Check dependencies for known vulnerabilities |

## Deployment

### Website (StormerHost)

1. Make sure `.env` has the **live** values: `NEXT_PUBLIC_SITE_URL=https://manibeauty.co` and `VITE_API_URL` set to the API Gateway `ApiEndpoint`. `npm run build` reads `.env`.
2. Run `npm run build`.
3. In StormerHost's File Manager (or FTP), upload **the contents of** `dist/` into `public_html`, replacing the old files.
4. Make sure the hidden **`.htaccess`** file is included. It forces HTTPS, sets the security headers and makes page links work.
5. Check the home, booking, products and contact pages on a phone and a computer.

### API (AWS Lambda)

**With AWS SAM (recommended)**

```bash
npm run sam:build
npm run sam:deploy
```

- `sam:deploy` asks for the secret values (template parameters `SupabaseUrl`, `SupabaseAnonKey`, `SupabaseServiceRoleKey`, `ResendApiKey`, `MnotifyApiKey`, `AdminNotificationPhone`, `PaystackPublicKey`, `PaystackSecretKey`) and saves the answers in `samconfig.toml`.
- `samconfig.toml` contains secrets. It is git-ignored and must **never** be committed or shared.
- Non-secret settings (notification addresses, `ADMIN_EMAIL_ALLOWLIST`, `CORS_ORIGINS`) are set in `template.yaml` under `Globals > Function > Environment`.
- When it finishes, SAM prints `ApiEndpoint` and `HealthEndpoint`. `HealthEndpoint` should return `"status":"ok"`.

**Without SAM (console upload)**

Bundle the API into one file and upload it in the Lambda console (function `mani-beauty-backend`, **Code → Upload from → .zip file**, handler `lambda.handler`, runtime Node.js 22.x):

```bash
npx esbuild server/lambda.js --bundle --platform=node --format=cjs --target=es2022 --outfile=build/lambda.js
mkdir -p build/data && cp data/catalog.json build/data/
cd build && zip -r ../server-upload.zip lambda.js data/catalog.json
```

This replaces the code only. Settings already stored on the function are kept.

## Configuration

Copy `.env.example` to `.env` (live build) or `.env.local` (local testing). Neither file is committed. Only the names are listed here; never put real values in this README.

| Name | Used by | What it is |
|---|---|---|
| `VITE_API_URL` | Website build | API Gateway address the browser calls (empty locally) |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_NAME` | Both | Website address and name |
| `NEXT_PUBLIC_EMAIL`, `NEXT_PUBLIC_PHONE` | Both | Public salon contact details |
| `CORS_ORIGINS` | API | Website addresses allowed to call the API |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Both | Supabase project address and **public** key (admin login only) |
| `SUPABASE_SERVICE_ROLE_KEY` 🔒 | API | Full database access |
| `SUPABASE_STORAGE_BUCKET` | API | Image bucket name (`media`) |
| `SUPABASE_DATABASE_URL`, `DATABASE_URL` 🔒 | Scripts only | Direct database connection for `scripts/` |
| `ADMIN_EMAIL_ALLOWLIST` | API | Comma-separated emails allowed into the admin area |
| `ALLOW_DEV_ADMIN` | API (local only) | `true` opens admin pages without Supabase. Ignored in production |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Both | Paystack public key |
| `PAYSTACK_SECRET_KEY` 🔒 | API | Paystack secret key (also verifies webhooks) |
| `RESEND_API_KEY` 🔒 | API | Email sending key |
| `BOOKING_NOTIFICATION_FROM/TO`, `CONTACT_NOTIFICATION_FROM/TO`, `PRODUCT_ORDER_NOTIFICATION_FROM/TO` | API | Sender and salon addresses for each type of email |
| `MNOTIFY_API_KEY` 🔒, `MNOTIFY_SENDER_ID` | API | SMS key and sender name |
| `BOOKING_SMS_TO`, `PRODUCT_ORDER_SMS_TO`, `CONTACT_NOTIFICATION_SMS_TO` | API | Salon number(s) that receive SMS alerts |
| `BULKIEMSG_API_KEY` 🔒, `BULKIEMSG_SENDER_ID` | API | Backup SMS provider (optional) |
| `BOOKING_WHATSAPP_TO`, `PRODUCT_ORDER_WHATSAPP_TO` | API | Reserved for WhatsApp alerts (not active) |
| `ADMIN_API_KEY` 🔒 | none | Not currently used. Leave empty |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` 🔒 | API | **Recommended.** Shared rate-limit counter across Lambda instances (free Upstash account). Add both to `template.yaml` as parameters to use them on AWS |
| `PORT`, `HOST`, `NODE_ENV`, `STAGE_NAME` | API | Set automatically |

🔒 = secret. Keep it only in `.env`/`.env.local`, `samconfig.toml` and AWS, and never in code, chat messages or GitHub.

## Payments (Paystack)

- The amount to charge is always calculated **on the server** from the stored catalog (`lib/paystackOrder.js`), never taken from the browser.
- `lib/price.js` is the single price reader used by the pages, the cart, checkout and Paystack, so the amount shown is always the amount charged. Prices are text such as `From GHS 150` or `GH₵180`; the first amount is the one charged.
- Items without an amount (for example hair extensions marked "Price on request") are ordered without payment and priced by the salon.
- Webhook URL to set in Paystack (**Settings → API Keys & Webhooks**): `<ApiEndpoint>/api/paystack/webhook`. Webhooks are verified with an HMAC signature.
- Callback page after payment: `https://manibeauty.co/payment-result` (set automatically).

## Database

- `supabase/schema.sql` creates the tables (`bookings`, `product_orders`, `catalog`, `audit_logs`) and locks them.
- `supabase/payment-tracking-migration.sql` adds the payment columns.
- `supabase/rls-policies.sql` enables row-level security, revokes all public access and includes check queries. Run it again after any manual table change.
- In Supabase Auth, **Allow new users to sign up** must stay off. Admin users are added by hand.
- `data/catalog.json` is the default price list, used when the database is unavailable. `data/bookings.json`, `product-orders.json` and `audit-logs.json` are local-only, hold customer data and are git-ignored. Never commit them.

## Security

- **Admin API:** requires a Supabase login whose email is in `ADMIN_EMAIL_ALLOWLIST`, plus a CSRF token (double-submit cookie) for every change. Admin pages are loaded separately from the public site.
- **Catalog saves** are validated on the server (`lib/catalogValidation.js`): unknown fields are dropped, text is cleaned, photo links must be `/images/...` or `https://`, names must be unique, every payable price must be between 0 and GH₵100,000, a missing currency is added, and the request size is limited.
- **Public forms** (booking, contact, order, photo upload) are rate limited by the visitor's real address from API Gateway, include a hidden spam-bot field (`lib/botTrap.js`), and are validated on the server. Uploaded images are checked by their actual contents, not their file name.
- **Messages:** emails escape all customer text, and messages sent to customers strip links (`lib/notifications/safeText.js`). Customer phone numbers are not written to logs.
- **Errors:** visitors only see safe, general messages; technical details go to the logs.
- **Headers:** `public/.htaccess` forces HTTPS and sets the website's security headers (including CSP); `server/app.js` sets them for the API.
- **CI:** `.github/workflows/security.yml` runs on every push to `main`: `npm audit`, a production build, and a gitleaks scan for committed secrets.
- `vite.config.js` lists the **only** settings copied into the files visitors download. Never add a secret there.

## Logs and troubleshooting

- **API logs:** AWS Console → CloudWatch → Log groups → `/aws/lambda/mani-beauty-backend`. Errors are logged with `console.error`.
- **Health check:** `<ApiEndpoint>/api/health` returns `"status":"ok"`, or `degraded` if Supabase cannot be reached (free Supabase projects pause after a week without use).
- **Email problems:** check the Resend domain is verified and the `..._FROM` addresses use that domain.
- **SMS problems:** check the mNotify credit balance and that the sender ID is approved.
- **Payment not marked as paid:** check the payment in the Paystack dashboard and confirm the webhook URL is set.

## Project structure

```text
app/                 Pages (one folder per page) and API routes
  api/               API: bookings, contact, catalog, product orders, payments, uploads, admin
  admin/             Admin pages: login, dashboard, catalog, product orders, audit logs
  components/        Header, footer and shared components
src/                 App entry, routes (main.jsx) and SEO data (seo-data.js)
lib/                 Shared code: data store, auth, prices, payments, email/SMS, rate limits
server/              Express API and the AWS Lambda wrapper
public/              Images, .htaccess, robots.txt, sitemap.xml (copied into dist/ on build)
data/                Default catalog and local-only data
supabase/            Database schema and lock-down SQL
scripts/             Development helpers and one-off database scripts
docs/                Manager's guide and screenshots
template.yaml        AWS SAM template for the API
```

**Where to change common things**

| What | File(s) |
|---|---|
| Phone, email, WhatsApp links | `app/components/Header.js`, `app/components/Footer.js`, `app/contact/page.js`, `app/booking/page.js`, `src/seo.jsx`, `lib/config.js` |
| Page titles and descriptions for Google | `src/seo-data.js` |
| A page's text | `app/<page name>/page.js` |
| Styles | `app/globals.css`, `app/styles/*.module.css` |
| A new page | Add it in `app/`, then to `src/main.jsx`, `src/seo-data.js`, `public/sitemap.xml` and `public/.htaccess` |

## License

Private project. All rights reserved by Mani Beauty.
