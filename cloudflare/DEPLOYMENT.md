# Dias Cloudflare deployment checklist

This project uses Cloudflare for marketplace data and services. Firebase is used only to establish Google identity; the Worker verifies Firebase ID tokens and creates Dias sessions in D1.

## 1. Create Cloudflare resources

Create a D1 database named `diaspora-mall` and two R2 buckets:

- `dias-public-media` — listing and profile images
- `dias-private-files` — seller identity documents and payment receipts

Update `cloudflare/wrangler.toml` with the real D1 database ID. Keep the bucket names aligned with the resources above.

Apply the schema from the repository root:

```sh
cd cloudflare
npx wrangler d1 migrations apply diaspora-mall --remote
```

Deploy the API Worker from the `cloudflare` directory:

```sh
npx wrangler deploy
```

## 2. Configure Worker bindings and variables

The `wrangler.toml` file declares the D1 binding (`DB`), R2 bindings (`PUBLIC_MEDIA`, `PRIVATE_FILES`) and Cloudflare Email binding (`EMAIL`). Confirm each binding is attached to the intended resource in the Cloudflare dashboard.

Set these Worker variables:

| Variable | Value |
| --- | --- |
| `APP_ORIGIN` | Exact production web-app origin, e.g. `https://your-marketplace.pages.dev` |
| `ALLOWED_ORIGINS` | Comma-separated exact browser origins that may call the API; include the production Pages origin and any approved custom domain |
| `PUBLIC_MEDIA_BASE_URL` | HTTPS public R2 custom domain serving `dias-public-media`, without a trailing slash |
| `FIREBASE_PROJECT_ID` | Firebase project ID used for Google sign-in token verification |
| `MAIL_FROM` | Verified sender address permitted by Cloudflare Email Service |

Do not put private credentials or service tokens in `wrangler.toml`, the frontend, or Git. Configure secrets through Wrangler/Cloudflare secret settings where a secret is required.

## 3. Configure the web app and Android build

Set the web Pages environment variable:

- `VITE_DIAS_API_URL` = the deployed API Worker HTTPS origin (no trailing slash)

**Production session-cookie requirement:** use a custom API hostname under the same registrable domain as the web app (for example, app at `https://dias.example.com` and API at `https://api.example.com`). Configure that hostname as a Worker custom domain and include the exact app origin in `ALLOWED_ORIGINS`. A `*.pages.dev` app calling a `*.workers.dev` API is cross-site; browsers that block third-party cookies can silently prevent the HttpOnly Dias session cookie from being stored or sent. Do not announce browser authentication as production-ready until the real custom-domain session flow has been tested.

The Android GitHub Actions build reads these repository Actions secrets:

- `DIAS_API_URL` — same deployed API Worker origin
- `FIREBASE_API_KEY`
- `FIREBASE_APP_ID`
- `FIREBASE_MESSAGING_SENDER_ID`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_WEB_CLIENT_ID` — OAuth web client ID used by Google sign-in on Android

Firebase Firestore and Firebase Storage are not marketplace data stores. Listing photos, profile photos, verification documents, receipts, conversations, orders and account records go through the Cloudflare API.

## 4. Bootstrap the first administrator safely

First register the intended administrator account through the app and complete email verification. Then run this one-time statement against the production D1 database, replacing the placeholder with the exact email address of that account:

```sql
UPDATE users
SET role = 'admin', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE email = lower('YOUR_VERIFIED_ADMIN_EMAIL')
  AND email_verified = 1
  AND disabled_at IS NULL;
```

Verify the change:

```sql
SELECT email, role, email_verified, disabled_at
FROM users
WHERE email = lower('YOUR_VERIFIED_ADMIN_EMAIL');
```

The API checks the role stored in D1 on every administrator request. Never grant admin access from a client-side profile field or public registration form.

## 5. Verify the live services

After deploying, check:

1. `GET /api/health` returns `ok: true`.
2. Registration sends a real verification email; the link verifies the account.
3. Google sign-in exchanges a verified Firebase ID token for a Dias D1 session.
4. Listing and profile images upload to the public R2 bucket and return URLs on the configured media domain.
5. Seller documents and transfer receipts upload to the private R2 bucket and are not publicly accessible.
6. A seller verification submission appears in the admin queue; approval changes the account's seller role in D1.
7. Manual transfer requests remain pending until an administrator reviews them. Paystack must remain marked **Coming Soon** until a real payment integration is configured.
8. Buyer/seller messages, orders, reviews, notifications and saved listings persist in D1 across sessions.

## Important

A successful GitHub Actions build validates code; it does not prove that Cloudflare resources, sender verification, domain routing, environment variables or production permissions are configured. Complete the checks above against the deployed Worker before announcing the marketplace as live.
