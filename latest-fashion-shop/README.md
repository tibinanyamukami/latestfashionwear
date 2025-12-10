# Latest Fashion Wear — Demo Store (Combined)
This archive contains a demo storefront and example server showing how to integrate **Flutterwave** (cards, M-Pesa, bank transfers) and **Binance Pay** (crypto) and a secure admin area to store your **Kenyan bank details** and **ERC20 address** encrypted on the server.

**Important security note:** This project is a *demo*. Do **not** use it in production without following the security checklist below (HTTPS, proper auth, encrypted DB, webhook verification).

## Files in this zip
- `public/index.html` — Main storefront (products, cart, payment buttons)
- `public/admin.html` — Admin page to save encrypted receiving details (server-side)
- `public/success.html` — Payment success landing page
- `public/cancel.html` — Payment cancel page
- `server.js` — Node.js Express server that creates Flutterwave & Binance Pay orders and stores admin data encrypted (file-based demo)
- `package.json` — npm config
- `.env.example` — Example environment variables to fill in
- `README.md` — This file

---

## Step-by-step: How to set up, edit, and run locally (recommended)
1. **Download & unzip** this project to your machine.
2. Install Node.js (v16+ recommended) and `npm`.
3. Open a terminal in the project folder and run:
   ```bash
   npm install
   ```
4. Copy `.env.example` to `.env` and edit the values with your real credentials:
   - `ADMIN_PASSWORD` — choose a strong password for the admin page.
   - `ENCRYPTION_KEY` — a 32+ character secret used to encrypt admin data on the server.
   - `DOMAIN` — your site domain (or `http://localhost:4242` during local testing).
   - `FLUTTERWAVE_SECRET` — your Flutterwave secret key (from your dashboard).
   - `FLUTTERWAVE_PUBLIC` — your Flutterwave public key (optional).
   - `BINANCE_API_KEY`, `BINANCE_SECRET`, `BINANCE_MERCHANT_ID` — credentials from Binance Pay merchant portal.
5. Start the server:
   ```bash
   npm start
   ```
   The server will start on the port in `.env` (default `4242`).
6. Open your browser to `http://localhost:4242/` to view the storefront.
7. Open admin page at `http://localhost:4242/admin.html` to save your Kenyan bank details and ERC20 address:
   - Enter the `ADMIN_PASSWORD` you set in `.env` and the bank / crypto info, then press **Save**.
   - The server stores those details encrypted in `secure_store.json` (demo).

## How payments work in this demo
- **Flutterwave**: Press **Pay with Flutterwave** — the frontend sends the cart total and buyer email to `/pay/flutterwave`. The server calls Flutterwave API and returns a hosted checkout link. Customer is redirected to Flutterwave to pay (card, M-Pesa, bank transfer depending on method availability and dashboard settings).
- **Binance Pay**: Press **Pay with Binance Pay** — the frontend posts order to `/binancepay/create-order`. The server creates a Binance Pay order and returns a `universalUrl`/QR for the buyer to pay with Binance App / wallet.

## How to replace with your real payment details
1. Get API keys / merchant credentials:
   - Flutterwave: Sign up for a business account and get your **secret key** (FLWSECK_xxx) and enable M-Pesa / bank transfer for Kenya if required.
   - Binance Pay: Register as a merchant, create API credentials / certificate SN and signing secret.
2. Put them into `.env` (copy `.env.example` to `.env` first).
3. Restart the server after changing `.env`.
4. Use `admin.html` to save your receiving bank & ERC20 address (these values are encrypted on the server). The checkout endpoints will use the configured payment providers and you will receive payouts in your Flutterwave / Binance merchant accounts (payouts are managed on their dashboards).

## Testing & sandbox
- Use small amounts to test both flows in sandbox/test modes if the providers offer them. Verify webhooks and payment confirmations in server logs.
- Always verify webhook authenticity before marking orders paid (the demo logs webhook payloads but does not fully verify cryptographic signatures).

## Production checklist (must do before public launch)
- Serve the site under HTTPS (TLS).
- Replace file-backed store with an encrypted database or secret manager (AWS/GCP/Azure).
- Harden admin authentication (JWT/OAuth, strong passwords, 2FA, IP allowlist).
- Implement webhook signature verification for Flutterwave & Binance Pay (follow provider docs).
- Rate-limit endpoints and add logging/monitoring.
- Do not store raw card numbers — use Stripe/hosted checkout or provider SDKs.
- Consult with a security engineer for PCI and regional compliance if needed.

## Need help?
If you want, I can:
- Walk you step-by-step over a screen-share-like checklist (text instructions), or
- Convert the encrypted file storage to MongoDB + JWT admin auth, or
- Add webhook signature verification code for Flutterwave & Binance Pay.

Reply which of the above you'd like next and I'll generate the code or instructions.
