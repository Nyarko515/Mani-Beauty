# Mani Beauty website

This is the website for **Mani Beauty**, a hair and beauty salon in Accra, Ghana. Customers use it to look at services and products, book appointments, order products, pay with Paystack and send messages to the salon.

**Live website:** [manibeauty.co](https://manibeauty.co)
**Admin area:** [manibeauty.co/admin/login](https://manibeauty.co/admin/login)

## What the website looks like

| Home | Hair extensions |
| :---: | :---: |
| ![Mani Beauty homepage](docs/screenshots/home.png) | ![Hair extensions collection](docs/screenshots/hair-extensions.png) |

| Salon services | Beauty products |
| :---: | :---: |
| ![Salon services and prices](docs/screenshots/salon-services.png) | ![Beauty products shop](docs/screenshots/beauty-products.png) |

| About Mani Beauty |
| :---: |
| ![About Mani Beauty](docs/screenshots/about.png) |

| Contact |
| :---: |
| ![Contact page and enquiry form](docs/screenshots/contact.png) |

> The screenshots are in `docs/screenshots/`. To update one, take a new screenshot of the live page and save it over the old file with the **same name**.

### How to use this guide

- **Parts 1 to 4** are for you, the manager. They need no technical knowledge.
- **Part 5** is for a web developer, if you hire one to change the website itself.

---

## Contents

1. [How the website works](#1-how-the-website-works)
2. [Everyday tasks in the admin area](#2-everyday-tasks-in-the-admin-area)
3. [Your first week: taking over safely](#3-your-first-week-taking-over-safely)
4. [When something goes wrong](#4-when-something-goes-wrong)
5. [Technical guide (for a developer)](#5-technical-guide-for-a-developer)

---

## 1. How the website works

The website is made of several online services that work together. You will need a login for each one (see [Part 3](#3-your-first-week-taking-over-safely)).

| Service | What it does for Mani Beauty | Website |
|---|---|---|
| **StormerHost** | Holds the website pages that customers see. | stormerhost.com |
| **Amazon Web Services (AWS)** | Runs the "behind the scenes" part: it receives bookings, orders and messages, and sends the emails and text messages. | aws.amazon.com |
| **Supabase** | The database where bookings, orders and the price list are kept. It also handles the admin logins. | supabase.com |
| **Paystack** | Takes customers' card and mobile money payments. Money goes to the Paystack account. | paystack.com |
| **Resend** | Sends the emails (to the salon and to customers). | resend.com |
| **mNotify** | Sends the text messages (SMS). Needs credit to keep working. | mnotify.com |
| **Domain registrar** | Owns the name `manibeauty.co`. It must be renewed every year or the website disappears. | (ask the previous owner which company) |
| **GitHub** | Keeps a safe copy of the website's code and its history of changes. | github.com |

**What happens when a customer books:**
1. They fill in the booking form on the website.
2. The booking is saved in the database.
3. The salon gets an email and a text message. The customer gets a confirmation.
4. If the service has a price, the customer can pay with Paystack. The booking is then marked as paid.

---

## 2. Everyday tasks in the admin area

Log in at **[manibeauty.co/admin/login](https://manibeauty.co/admin/login)** with the admin email and password.

### See and manage bookings
1. Log in. You land on the **Dashboard**.
2. You will see all bookings, newest first, with the customer's name, phone number, service, date and time, and whether they have paid.
3. When an appointment is done, mark it **Completed**. If it is called off, mark it **Cancelled**.

At the top of the Dashboard are buttons to the other admin pages: **Manage Services & Products**, **Product Orders**, **Activity History** and **Logout**. Each of those pages has a button to go back to the Dashboard.

### See and manage product orders
1. On the Dashboard, click **Product Orders**.
2. Each order shows the customer, the items, and whether it has been paid.
3. Change the status as you process it: **Processing**, **Completed** or **Cancelled**.

### Change prices, services and products
Everything in the price list is edited here. You do **not** need a developer for this.

1. On the Dashboard, click **Manage Services & Products**. The page is called **Catalog Manager**.
2. Find the section: services, **Products Manager** or **Hair Extensions Manager**.
3. To **change** something, click it, edit the name, price, duration or photo, then click **Save Changes**.
4. To **add** something new, click **Add New Service**, **Add New Product** or **Add Hair Extension**, fill in the details, then click **Add Item**.
5. **Important:** when you have finished all your edits, click **Save All Changes** at the bottom. Nothing goes live until you do.
6. Open the live website to check that it looks right.

**Tips for prices:**
- For services, write the price the way you want customers to see it, for example `From GHS 150`. If you type only a number, such as `300`, the website adds the currency for you, so customers see `₵ 300`.
- For products and hair extensions, type just the number, for example `180`. The website shows it as `GH₵180`.
- Online payment uses the first number in the price. `From GHS 150` means the customer pays ₵150.
- Every service and product needs a price above 0. If one is missing or wrong, the website tells you which item to fix and does not save until you fix it.
- A hair extension with no price shows as "Price on request". The customer orders it and the salon confirms the price before they pay.
- Each service, product and hair extension needs its own name. Two items with the same name are not allowed, because payment looks up the price by name.

**Tips for photos:**
- Use JPG, PNG or WEBP photos up to 8 MB.
- Square or 4:3 photos look best. Make them smaller than 1 MB so the website stays fast on phones.

### See who did what (Activity History)
On the Dashboard, click **Activity History**. It lists admin logins, status changes, deletions and price-list changes, with the date and who did it.

### Forgotten password
On the login page, click **Forgot Password?**. An email arrives with a link to set a new password.

### Add or remove a person who can use the admin area
This takes two steps. The second step needs a developer, or someone comfortable following [Part 5](#5-technical-guide-for-a-developer).

1. In **Supabase**, go to your project, then **Authentication**, then **Users**. Use **Add user** to add the person's email and a password, or delete the user to remove them.
2. The person's email must also be on the admin list. A developer changes `ADMIN_EMAIL_ALLOWLIST` in `template.yaml` and puts the update live ([section 5.5](#55-putting-the-server-update-live-aws)).

> **Tip:** for safety, the admin login should use a **private email address**, not the public shop email shown on the website.

---

## 3. Your first week: taking over safely

The previous owner set everything up, so they still know all the passwords and keys. Work through this list so that only you have control.

### Step 1: Get access to every account
Ask the previous owner to **transfer ownership**, or to add you as an owner and then remove themselves, for each account:

- [ ] Domain registrar (`manibeauty.co`). Turn on **auto-renew**.
- [ ] StormerHost
- [ ] AWS
- [ ] Supabase
- [ ] Paystack. Check that the **bank account for payouts** is the salon's.
- [ ] Resend
- [ ] mNotify. Check the SMS credit balance.
- [ ] GitHub (the code)
- [ ] The salon email address (`manibeautygh@gmail.com`)

### Step 2: Change every password
For each account above, change the password and turn on **two-step verification** where it is offered. Also change the website admin password (on the admin login page, use **Forgot Password?**).

### Step 3: Replace the secret keys
Some services use secret "keys" instead of passwords. The previous owner may still have copies. Ask a developer to create new keys and put them on the server (they are listed in [section 5.6](#56-settings-environment-variables)):

- [ ] **Supabase:** service role key
- [ ] **Paystack:** secret key
- [ ] **Resend:** API key
- [ ] **mNotify:** API key

After the keys are replaced, make one test booking and check that the emails and text arrive.

### Step 4: Database safety settings (if not already done)
In **Supabase**:
- [ ] Run the file `supabase/rls-policies.sql` in **SQL Editor**. It locks the database so only the website's server can read it. The file explains how to check it worked.
- [ ] Go to **Authentication**, then **Sign In / Providers**, and make sure **Allow new users to sign up** is turned **off**.

---

## 4. When something goes wrong

### The website does not open at all
- Check the domain has not expired (domain registrar account).
- Check the StormerHost account is paid and active.

### The website opens, but bookings or orders fail
- Open this test address in your browser (a developer can give you the exact link): `https://<your API address>/api/health`. You should see `"status":"ok"`.
- If it says `degraded`, Supabase may be down or paused. Log in to Supabase and check the project is active. Free projects pause after a week with no use.
- Check the AWS account is paid and active.

### The salon is not receiving emails
- In **Resend**, check that the domain `manibeauty.co` still shows as **Verified**.
- Check the Resend account has not hit its monthly sending limit.
- A developer can see the exact error in the AWS logs ([section 5.8](#58-logs-and-troubleshooting)).

### Text messages (SMS) are not arriving
- Log in to **mNotify** and check the **SMS credit**. Top up if it is low.
- Check the sender name "Mani Beauty" is still approved in mNotify.

### A customer says they paid, but the booking or order is not marked as paid
1. Log in to **Paystack** and search for the payment by the customer's email or the reference.
2. If Paystack shows the payment as **Successful**, the money is safe. Treat the booking or order as paid, note the Paystack reference, and let the customer know. (The admin area has no "mark as paid" button.)
3. Ask a developer to check the Paystack "webhook" setting ([section 5.7](#57-paystack-payments)), and to correct the payment status in the database if needed.

### Someone is sending spam through the contact form
The forms already block simple spam bots. If spam continues, ask a developer to add a free bot check such as Cloudflare Turnstile, and to set up Upstash ([section 5.6](#56-settings-environment-variables)) to strengthen the limits on how often someone can submit.

### Changes that need a developer
These are part of the website's code. A developer makes the change and then puts the website update live ([section 5.4](#54-putting-a-website-update-live-stormerhost)):
- **Text on the pages** (About, Services description, Privacy, Terms, and so on)
- **The salon's phone number, email, address or opening hours** shown on the site
- **Photos that are not in the price list** (for example the home page slideshow)
- **Colours, layout and new pages**

---

## 5. Technical guide (for a developer)

### 5.1 Overview

| Part | Technology | Hosted on |
|---|---|---|
| Website (front end) | React 18, Vite 7, React Router 7. Static files built into `dist/`. | StormerHost (Apache, `public_html`) |
| API (back end) | Express 5 in `server/app.js`, wrapped for Lambda in `server/lambda.js` | AWS Lambda + API Gateway (HTTP API), region `us-east-1`, stack `mani-beauty`, deployed with AWS SAM (`template.yaml`) |
| Database, admin auth and image storage | Supabase (Postgres, Auth, Storage bucket `media`) | supabase.com |
| Payments | Paystack (initialize, verify, webhook) | paystack.com |
| Email / SMS | Resend / mNotify (BulkieMsg supported as a fallback) | |

The browser calls the API directly at its API Gateway address (`VITE_API_URL`). The browser uses the public Supabase key **only for admin login**. All database reads and writes go through the API with the service role key.

### 5.2 What you need

- **Node.js 22** (Vite 7 needs 20.19 or newer) and npm
- **AWS SAM CLI** and **AWS CLI**, logged in with `aws configure`, to deploy the API
- Access to the accounts in [Part 1](#1-how-the-website-works)

### 5.3 Run it on your computer

```bash
npm install
cp .env.local.example .env.local   # then fill it in (see 5.6)
npm run dev
```

- Website: <http://localhost:3000>. API: <http://localhost:3001>. Vite passes `/api/*` requests to the API.
- `npm run dev` uses `.env.local` if it exists, otherwise `.env`.
- **Use Paystack test keys locally.** Real keys would take real payments.
- To try the admin pages without Supabase, set `ALLOW_DEV_ADMIN=true` in `.env.local`. **Never** set this on the live server.

Other commands:

| Command | What it does |
|---|---|
| `npm run dev:client` / `npm run dev:server` | Run the website or the API on its own |
| `npm run build` | Build the website into `dist/` and create the search-engine pages |
| `npm run sam:build` / `npm run sam:local` | Build / run the Lambda API locally |
| `npm run sam:deploy` | Deploy the API to AWS |
| `npm audit` | Check packages for known security problems |

### 5.4 Putting a website update live (StormerHost)

1. Make sure `.env` has the **live** values: `NEXT_PUBLIC_SITE_URL=https://manibeauty.co`, plus `VITE_API_URL` set to the API Gateway `ApiEndpoint` (see 5.5). `npm run build` reads `.env`.
2. Run `npm run build`.
3. In StormerHost's File Manager (or FTP), upload **the contents of** `dist/` into `public_html`, replacing the old files.
4. Make sure the hidden file **`.htaccess`** is uploaded too. It forces HTTPS, sends the security headers and makes page links work.
5. Open the site, refresh, and check the home, booking, products and contact pages on a phone and a computer.

### 5.5 Putting the server update live (AWS)

```bash
npm run sam:build
npm run sam:deploy
```

- `sam:deploy` asks for the secret values (template **Parameters**: `SupabaseUrl`, `SupabaseAnonKey`, `SupabaseServiceRoleKey`, `ResendApiKey`, `MnotifyApiKey`, `AdminNotificationPhone`, `PaystackPublicKey`, `PaystackSecretKey`). Answers are saved in `samconfig.toml`.
- `samconfig.toml` contains secrets. It is git-ignored and must **never** be committed or shared.
- Non-secret settings, such as the notification email addresses, `ADMIN_EMAIL_ALLOWLIST` and the allowed website addresses (`CORS_ORIGINS`), are written directly in `template.yaml` under `Globals > Function > Environment`.
- When it finishes, SAM prints `ApiEndpoint` and `HealthEndpoint`. Open `HealthEndpoint` to check that it returns `"status":"ok"`.

### 5.6 Settings (environment variables)

Copy `.env.example` to `.env` (live build) or `.env.local` (local testing). Neither file is ever uploaded to GitHub. Names only are listed here; never put real values in this README.

| Name | Used by | What it is |
|---|---|---|
| `VITE_API_URL` | Website build | API Gateway address the browser calls (empty locally) |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_NAME` | Both | Website address and name |
| `NEXT_PUBLIC_EMAIL`, `NEXT_PUBLIC_PHONE` | Both | Public salon contact details |
| `CORS_ORIGINS` | API | Website addresses allowed to call the API |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Both | Supabase project address and **public** key (admin login only) |
| `SUPABASE_SERVICE_ROLE_KEY` 🔒 | API | Full database access. **Secret** |
| `SUPABASE_STORAGE_BUCKET` | API | Image bucket name (`media`) |
| `SUPABASE_DATABASE_URL`, `DATABASE_URL` 🔒 | Scripts only | Direct database connection for the scripts in `scripts/` |
| `ADMIN_EMAIL_ALLOWLIST` | API | Comma-separated emails allowed into the admin area |
| `ALLOW_DEV_ADMIN` | API (local only) | `true` opens admin pages without Supabase. Never on live |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Both | Paystack public key |
| `PAYSTACK_SECRET_KEY` 🔒 | API | Paystack secret key (also used to check webhooks) |
| `RESEND_API_KEY` 🔒 | API | Email sending key |
| `BOOKING_NOTIFICATION_FROM/TO`, `CONTACT_NOTIFICATION_FROM/TO`, `PRODUCT_ORDER_NOTIFICATION_FROM/TO` | API | Sender and salon addresses for each type of email |
| `MNOTIFY_API_KEY` 🔒, `MNOTIFY_SENDER_ID` | API | SMS key and sender name |
| `BOOKING_SMS_TO`, `PRODUCT_ORDER_SMS_TO`, `CONTACT_NOTIFICATION_SMS_TO` | API | Salon phone number(s) that receive SMS alerts |
| `BULKIEMSG_API_KEY` 🔒, `BULKIEMSG_SENDER_ID` | API | Backup SMS provider (optional) |
| `BOOKING_WHATSAPP_TO`, `PRODUCT_ORDER_WHATSAPP_TO` | API | Reserved for WhatsApp alerts (not active) |
| `ADMIN_API_KEY` 🔒 | — | Not currently used. Leave empty |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` 🔒 | API | **Recommended.** Shared rate-limit counter (free Upstash account). To use it on AWS, add both to `template.yaml` as parameters, like the others |
| `PORT`, `HOST`, `NODE_ENV`, `STAGE_NAME` | API | Set automatically. No need to change |

🔒 = secret. Keep it only in `.env`/`.env.local`, `samconfig.toml` and AWS, and never in code, chat messages or GitHub.

### 5.7 Paystack payments

- Prices are always worked out **on the server** from the catalog, never taken from the browser.
- Every catalog save is checked on the server (`lib/catalogValidation.js`): unknown fields are dropped, text is cleaned, photo links must be `/images/...` or `https://`, names must be unique, every payable price needs an amount between 0 and GH₵100,000, and a missing currency is added. One helper, `lib/price.js`, reads prices for the pages, the cart and Paystack, so the amount shown is always the amount charged.
- Webhook URL to set in Paystack (**Settings > API Keys & Webhooks**): `<ApiEndpoint>/api/paystack/webhook`
- Callback page after payment: `https://manibeauty.co/payment-result` (set automatically).
- To test, use Paystack **test** keys in `.env.local`.

### 5.8 Logs and troubleshooting

- **API logs:** AWS Console > CloudWatch > Log groups > `/aws/lambda/mani-beauty-backend`. Errors are logged with `console.error`, and the technical details live here, not in messages to visitors. Customer phone numbers are deliberately not logged.
- **Email problems:** check the Resend domain is verified and the `..._FROM` addresses use that domain.
- **Health check:** `<ApiEndpoint>/api/health`.

### 5.9 Database

- `supabase/schema.sql` creates the tables (`bookings`, `product_orders`, `catalog`, `audit_logs`) and locks them.
- `supabase/payment-tracking-migration.sql` adds the payment columns.
- `supabase/rls-policies.sql` locks the tables and includes check queries. Run it again after any manual table change.
- The files in `data/` are local fallbacks. `data/catalog.json` is the default price list. `bookings.json`, `product-orders.json` and `audit-logs.json` hold real customer data on the previous owner's computer and are **git-ignored**. Never commit them.

### 5.10 Security notes

- Admin API routes require a Supabase login whose email is in `ADMIN_EMAIL_ALLOWLIST`, plus a CSRF token for changes.
- **Public forms** (booking, contact, order, photo upload):
  - rate limited by the real visitor address from API Gateway
  - protected by a hidden spam-bot field (`lib/botTrap.js`)
  - checked on the server, with uploaded images checked by their real contents
- Emails escape all customer text. Messages sent to customers strip links (`lib/notifications/safeText.js`).
- `public/.htaccess` forces HTTPS and sets the security headers for the website. `server/app.js` sets them for the API.
- **GitHub check:** `.github/workflows/security.yml` runs on every push to `main`. It checks packages (`npm audit`), builds the site and scans for committed secrets (gitleaks).
- `vite.config.js` lists the **only** settings copied into the website files that visitors download. Never add a secret there.

### 5.11 Where things are

```text
app/                 Pages (one folder per page) and the API routes
  api/               API: bookings, contact, catalog, product orders, payments, uploads, admin
  admin/             Admin pages: login, dashboard, catalog, product orders, audit logs
  components/        Header, footer and shared parts
src/                 Website start-up, page list (main.jsx) and search-engine text (seo-data.js)
lib/                 Shared code: database, login checks, payments, email/SMS, rate limits
server/              Express API and the AWS Lambda wrapper
public/              Images, .htaccess, robots.txt, sitemap.xml (copied into dist/ on build)
data/                Default price list (catalog.json) and local-only data
supabase/            Database setup and lock-down SQL
scripts/             Development helpers and one-off database scripts
docs/screenshots/    Screenshots used in this README
template.yaml        AWS setup for the API
```

**Where to change common things in code:**

| What | File(s) |
|---|---|
| Phone, email, WhatsApp links | `app/components/Header.js`, `app/components/Footer.js`, `app/contact/page.js`, `app/booking/page.js`, `src/seo.jsx`, `lib/config.js` |
| Page titles and descriptions for Google | `src/seo-data.js` |
| A page's text | `app/<page name>/page.js` |
| Styles | `app/globals.css`, `app/styles/*.module.css` |
| New page | Add the page in `app/`, then add it to `src/main.jsx`, `src/seo-data.js`, `public/sitemap.xml` and `public/.htaccess` |
