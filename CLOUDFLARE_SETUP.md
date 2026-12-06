# Dias Cloudflare backend setup

Dias uses Cloudflare for its marketplace backend. Firebase is used only for Google sign-in identity verification. Do not configure Firebase Firestore, Firebase Storage, or Firebase email/password authentication for this architecture.

## Architecture

- Cloudflare Pages: React website hosting.
- Cloudflare Workers: Dias API, authentication, authorization and marketplace business logic.
- Cloudflare D1: relational marketplace database.
- Cloudflare R2: public listing/profile media and private identity/payment documents.
- Cloudflare Email Service: verification, password reset and transactional emails.
- Cloudflare Durable Objects / Queues: later real-time chat fanout and asynchronous notifications.
- Firebase Authentication: Google sign-in only. The Worker verifies Firebase ID tokens and then creates the Dias account/session in D1.

The API currently includes the initial account/session endpoints, Firebase Google-token verification, listing feed/create/update/delete endpoints, and authenticated R2 image/private-file upload endpoints. Other marketplace areas are migrated in subsequent stages; do not treat the entire migration as complete yet.

## 1. Create Cloudflare resources

Install Wrangler locally or use `npx wrangler`. In a terminal:

```bash
cd cloudflare
npx wrangler d1 create diaspora-mall
npx wrangler r2 bucket create dias-public-media
npx wrangler r2 bucket create dias-private-files
```

Copy the D1 `database_id` returned by Wrangler into `cloudflare/wrangler.toml`, replacing `REPLACE_WITH_CLOUDFLARE_D1_DATABASE_ID`.

Keep the public and private R2 buckets separate:
- `dias-public-media`: listing and profile images. Attach a Cloudflare R2 custom domain and set `PUBLIC_MEDIA_BASE_URL` to that exact domain.
- `dias-private-files`: identity documents and payment receipts. Do not enable public bucket access or attach a public custom domain.

## 2. Apply the D1 schema

The initial SQL migration is `cloudflare/migrations/0001_initial.sql`.

```bash
cd cloudflare
npx wrangler d1 migrations apply diaspora-mall --remote
```

Confirm that the migration completes successfully before deploying the Worker.

## 3. Configure Cloudflare Email Service

Use Cloudflare Email Service rather than Firebase or an external email vendor.

1. In the Cloudflare dashboard, open **Compute → Email Service → Email Sending**.
2. Onboard a domain that is managed in Cloudflare DNS.
3. Add/confirm the SPF, DKIM and DMARC records shown by Cloudflare.
4. Set `MAIL_FROM` to a sender address on that onboarded domain.
5. The Worker already declares the `EMAIL` send_email binding in Wrangler.

On the Workers Free plan, outbound messages are limited to verified destination addresses. Sending to arbitrary customer email addresses requires the Workers Paid plan. See Cloudflare's current documentation: https://developers.cloudflare.com/email-service/ and https://developers.cloudflare.com/email-service/api/send-emails/workers-api/.

## 4. Configure Worker variables

Set these in the Cloudflare Worker settings (or `[vars]` in Wrangler):

- `APP_ORIGIN`: exact public Pages URL, including https.
- `ALLOWED_ORIGINS`: comma-separated exact browser origins allowed to call the API. Do not use `*` when browser cookie sessions are enabled.
- `PUBLIC_MEDIA_BASE_URL`: exact public R2 custom domain, without a trailing slash.
- `FIREBASE_PROJECT_ID`: Firebase project ID used only to validate Google sign-in ID tokens.
- `MAIL_FROM`: verified Cloudflare Email Service sender address.

Deploy from the `cloudflare` directory:

```bash
npx wrangler deploy
```

Then check `https://YOUR_API_HOST/api/health`. Do not guess the API hostname; use the Worker URL shown by Cloudflare.

## 5. Firebase: Google only

In Firebase Console:
1. Register/keep the Firebase Web app.
2. Enable **Google** as a sign-in provider.
3. Disable Email/Password and all other providers.
4. Add the Pages domain to Firebase Authentication's authorized domains.
5. Add only the public Firebase web configuration to the React build environment:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_APP_ID`

Never put a Firebase service-account key in the browser or Worker. The Worker validates Google-provider Firebase ID tokens using Google's published signing keys and checks issuer, audience, expiry, email verification and the `google.com` provider claim.

## 6. Configure the React website

Add `VITE_DIAS_API_URL` to Cloudflare Pages build environment variables. It must be the exact Worker API origin, for example the Worker URL Cloudflare gives you. Do not include a trailing slash.

The browser uses secure HttpOnly cookie sessions with `credentials: include`. The API's `ALLOWED_ORIGINS` must include the exact Pages production and preview origins that should be allowed. Do not use wildcard CORS origins.

**Important cookie-domain requirement:** for reliable browser login, put the Pages site and API on the same registrable domain (for example, `market.example.com` and `api.example.com`) or route `/api/*` through the same Pages origin. A `pages.dev` website calling a separate `workers.dev` hostname is cross-site; browser third-party-cookie restrictions can prevent the session cookie from being retained even though the API responds successfully. The Worker cookie is Secure and SameSite=None to support cross-origin calls, but a same-site custom-domain/proxy setup is the recommended production configuration.

## 7. Native Android

The native Flutter app must use the same Worker API and D1 records as the website. Its Google sign-in flow must obtain a Firebase ID token and exchange it with `POST /api/auth/google`; it must never create a separate local-only account. Native sessions should be stored in Android secure storage, not ordinary preferences. Image uploads use the authenticated Worker endpoints.

The existing native app still contains simulated sign-in and local demo marketplace data. Those flows must be migrated before the Android app is considered production-ready.

## 8. Admin security

Never allow a user to set their own role or seller verification status through a public profile update. The Worker must derive the current user from the server-side session. Admin status is assigned through a trusted administrative process, never from client-supplied form fields or email address alone.

For the first admin, create the account normally, then update that account's `role` to `admin` directly in the protected D1 database using a controlled operator session. Keep an audit trail and protect the Cloudflare account with MFA.

## 9. Migration status and release rules

- The D1 schema is the new source of truth.
- The initial Worker is a foundation, not a completed marketplace migration.
- Do not delete Firebase Firestore/Storage data until the matching Cloudflare endpoints and client screens are migrated and verified.
- Do not merge the branch or deploy production without the user's approval.
- Test using separate buyer, seller and admin accounts, and test private document access independently from public listing images.
