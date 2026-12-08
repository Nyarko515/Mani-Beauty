# Mani Beauty: manager's guide

This guide is for the person who runs the **Mani Beauty** website day to day. It needs no technical knowledge.

**Live website:** [manibeauty.co](https://manibeauty.co)
**Admin area:** [manibeauty.co/admin/login](https://manibeauty.co/admin/login)

If you hire a web developer to change the website itself, send them to the [developer guide](../README.md).

## Contents

1. [How the website works](#1-how-the-website-works)
2. [Everyday tasks in the admin area](#2-everyday-tasks-in-the-admin-area)
3. [Your first week: taking over safely](#3-your-first-week-taking-over-safely)
4. [When something goes wrong](#4-when-something-goes-wrong)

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
This takes two steps. The second step needs a developer, or someone comfortable following the [developer guide](../README.md).

1. In **Supabase**, go to your project, then **Authentication**, then **Users**. Use **Add user** to add the person's email and a password, or delete the user to remove them.
2. The person's email must also be on the admin list. A developer changes `ADMIN_EMAIL_ALLOWLIST` in `template.yaml` and puts the update live ([developer guide: API](../README.md#api-aws-lambda)).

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
Some services use secret "keys" instead of passwords. The previous owner may still have copies. Ask a developer to create new keys and put them on the server (they are listed in the [developer guide](../README.md#configuration)):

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
- A developer can see the exact error in the AWS logs ([developer guide: logs](../README.md#logs-and-troubleshooting)).

### Text messages (SMS) are not arriving
- Log in to **mNotify** and check the **SMS credit**. Top up if it is low.
- Check the sender name "Mani Beauty" is still approved in mNotify.

### A customer says they paid, but the booking or order is not marked as paid
1. Log in to **Paystack** and search for the payment by the customer's email or the reference.
2. If Paystack shows the payment as **Successful**, the money is safe. Treat the booking or order as paid, note the Paystack reference, and let the customer know. (The admin area has no "mark as paid" button.)
3. Ask a developer to check the Paystack "webhook" setting ([developer guide: payments](../README.md#payments-paystack)), and to correct the payment status in the database if needed.

### Someone is sending spam through the contact form
The forms already block simple spam bots. If spam continues, ask a developer to add a free bot check such as Cloudflare Turnstile, and to set up Upstash ([developer guide](../README.md#configuration)) to strengthen the limits on how often someone can submit.

### Changes that need a developer
These are part of the website's code. A developer makes the change and then puts the website update live ([developer guide: website](../README.md#website-stormerhost)):
- **Text on the pages** (About, Services description, Privacy, Terms, and so on)
- **The salon's phone number, email, address or opening hours** shown on the site
- **Photos that are not in the price list** (for example the home page slideshow)
- **Colours, layout and new pages**

---
