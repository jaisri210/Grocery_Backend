# Grocery Store: Setup Guide

A ready-to-run online grocery store with three parts:

| Folder | What it is |
|---|---|
| `Grocery_Backend-master` | API server (Node.js + MongoDB) |
| `Grocery_User_Frontend-master` | The shop your customers use |
| `Grocery_Admin_Frontend-master` | Admin panel for the store owner |

After setup, **everything is managed from the admin panel, with no code changes**: store name, logo, colours, fonts, homepage text and banners, categories, products, currency, delivery charges, tax and payment methods.

---

## 1. What you need

- [Node.js](https://nodejs.org) 20 or newer
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) database. Copy its connection string.

## 2. Start the backend

```bash
cd Grocery_Backend-master
cp .env.example .env        # then open .env and fill in MONGO_URL and JWT_SECRET
npm install
npm run seed                # optional: adds sample products
npm start                   # runs on http://localhost:3000
```

## 3. Start the shop and the admin panel

In each frontend folder, create a `.env` file with the backend address:

```
VITE_API_URL=http://localhost:3000
```

```bash
cd Grocery_User_Frontend-master  && npm install && npm run dev
cd Grocery_Admin_Frontend-master && npm install && npm run dev
```

## 4. Create the admin account

Open the admin panel and go to `/admin/login`. On a new database it shows **"Create your admin account"**. Fill it in and you're in.

## 5. Make it yours (Admin → Settings)

| Tab | What you can change |
|---|---|
| **Store & Brand** | Name, tagline, logo, favicon, phone, email, WhatsApp chat button, address, hours, social links |
| **Theme & Colors** | One-click colour presets or your own colours, font, button style, with a live preview |
| **Homepage** | Announcement bar, main banner text and image, offer banner, categories, "why shop with us" highlights, login page image |
| **Payments** | Cash on Delivery, online payments (Razorpay), UPI with QR code, bank transfer |
| **Orders & Delivery** | Currency, delivery charge, free-delivery threshold, tax %, minimum order |
| **My Account** | Admin name, login email, password |

Press **Save changes** and the shop updates immediately.

### Accepting online payments
1. Create an account at [razorpay.com](https://razorpay.com).
2. Dashboard → Account & Settings → API Keys → generate keys.
3. Admin → Settings → Payments → turn on "Accept online payments" and paste the Key ID and Key Secret.
   Test keys (`rzp_test_…`) let you try it without real money.

For UPI and bank transfers, customers pay you directly. Confirm the payment in **Orders → View → Mark payment received**. Cash-on-delivery orders are marked paid automatically when you set them to **Delivered**.

---

## Push notifications

Works out of the box, with no accounts or keys to set up.

- **Store owner:** Admin → **Notifications** → turn on alerts for this device (do it on your phone too). You get an alert for every new order and every successful online payment.
- **Customers:** after logging in, they tap the bell in the header, on the order success page or on **My Orders**. They're notified when an order is confirmed, shipped, delivered or cancelled, and when a payment is confirmed.
- **Announcements:** Admin → Notifications → **Send to all customers** for offers and news.

Notes:
- Notifications need the live site on **https** (Vercel, Netlify and Render all provide it) or `localhost`.
- **iPhone/iPad:** Apple only allows web notifications after the customer taps **Share → Add to Home Screen** and opens the store from there (iOS 16.4+). Android, Windows and Mac work in the browser.
- Push keys are created automatically and stored in the database. To manage them yourself, set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (e.g. `mailto:you@shop.com`) on the backend.

---

## Forgot the admin password?

On the computer that has the backend `.env` file:

```bash
cd Grocery_Backend-master
npm run reset-admin -- --list                          # see admin emails
npm run reset-admin -- you@example.com NewPassword123  # reset (or create) an admin
```

Running `npm run reset-admin` with no arguments asks the questions instead.

---

## Going live

- **Backend:** Render, Railway or any Node host. Set the environment variables from `.env.example`. Uploaded images are stored in the database, so they survive redeploys.
- **Frontends:** Vercel, Netlify or Render static sites. Build with `npm run build` and set `VITE_API_URL` to your live backend URL. `vercel.json` is included, so page links and refreshes work on Vercel. On other hosts, send all routes to `index.html` (single-page app).
- Optional: set `CORS_ORIGINS` on the backend to your shop and admin URLs.
