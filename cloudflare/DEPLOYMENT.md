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

Add these Worker secrets (never commit them to Git):

```sh
npx wrangler secret put PAYSTACK_SECRET_KEY
npx wrangler secret put PAYSTACK_WEBHOOK_SECRET
```

Use Paystack **test** keys and the matching test webhook signing secret first. The secret key is used only by the Worker to initialize and verify transactions. The webhook signing secret verifies Paystack's signed event callbacks.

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

The founder's first administrator account is `deeprows@gmail.com`. This is a one-time server-side role change, not a public registration option. The account must already exist from successful Google sign-in and have a verified Gmail identity. In the Cloudflare dashboard, open **Workers & Pages → D1 → diaspora-mall → Console** and run:

```sql
UPDATE users
SET role = 'admin', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE email = lower('deeprows@gmail.com')
  AND email_verified = 1
  AND disabled_at IS NULL;
```

Then verify the result:

```sql
SELECT email, role, email_verified, disabled_at
FROM users
WHERE email = lower('deeprows@gmail.com');
```

The result must show `role = admin`, `email_verified = 1`, and `disabled_at` as NULL. If no row is returned, sign into Dias once with that Gmail account first. Never grant admin access from a client-side profile field or public registration form.

## 5. Administrator applications

Apply migration `0010_admin_applications.sql` to the production D1 database before deploying the updated Worker. Members sign in with their verified Gmail account, submit their experience and reason for applying from **Profile → Apply for Admin Position**, and remain ordinary members while the application is pending. Existing administrators receive an in-app notification. Only an existing administrator can approve or reject an application; approval updates the member's role in D1 and sends the applicant an in-app notification. Administrators use the same Gmail sign-in and open **Profile → Admin Login**. No separate admin password is created.


Verify the change:

```sql
SELECT email, role, email_verified, disabled_at
FROM users
WHERE email = lower('YOUR_VERIFIED_ADMIN_EMAIL');
```

The API checks the role stored in D1 on every administrator request. Never grant admin access from a client-side profile field or public registration form.

## 6. Verify the live services

After deploying, check:

1. `GET /api/health` returns `ok: true`.
2. Registration sends a real verification email; the link verifies the account.
3. Google sign-in exchanges a verified Firebase ID token for a Dias D1 session.
4. Listing and profile images upload to the public R2 bucket and return URLs on the configured media domain.
5. Seller documents and transfer receipts upload to the private R2 bucket and are not publicly accessible.
6. A seller verification submission appears in the admin queue; approval changes the account's seller role in D1.
7. Apply migrations `0004_paystack_order_payments.sql`, `0005_order_refunds.sql`, `0006_dias_delivery_inspection_disputes.sql`, `0007_seller_payouts_and_settlements.sql` and `0008_dias_deal_service_fees.sql` before enabling Dias Deal checkout, fee accounting and dispute handling.
8. Configure the Paystack webhook URL as `https://YOUR_API_HOST/api/webhooks/paystack` in the Paystack Dashboard.
9. Complete a test checkout. Confirm that Paystack redirects to `/payment/callback`, the Worker verifies the transaction server-side, and only then creates orders and clears the buyer's cart.
10. Confirm that a valid `charge.success` webhook is accepted and duplicate webhook deliveries do not create duplicate orders.
11. Confirm that invalid signatures, mismatched amounts, and failed transactions do not create orders.
12. Cancel a paid order and decline a paid order in test mode; confirm that Paystack queues a partial refund for the seller-specific amount and that refund webhooks update the order history.
13. Buyer/seller messages, paid orders, refunds, reviews, notifications and saved listings persist in D1 across sessions.

## Optional transaction models

Dias supports two distinct ways to buy:

- **Direct Deal:** the buyer contacts the seller and independently negotiates, pays, and arranges delivery or collection. Dias does not collect the payment, create a Dias paid order, hold funds, or adjudicate a private direct transaction. WhatsApp and in-app messaging remain available for this route.
- **Dias Deal:** the buyer chooses Dias checkout. Paystack payment confirmation creates a Dias order. The seller can update preparation and delivery status. When the seller marks an item delivered or collected, the buyer receives a 24-hour inspection window to confirm receipt or open a dispute. Dias administrators can review disputes; a buyer-favour decision requests a Paystack refund.

The two models are optional per purchase. A buyer can use Direct Deal for one listing and Dias Deal for another. Direct Deals do not appear in the Dias Orders page because Dias is not a party to those private transactions.

**Buyer-choice requirement (preserve this behaviour):** the product page must present both routes side by side and let the buyer decide. The seller must not be able to force every buyer into Dias checkout, and Dias must not silently convert a Direct Deal into a paid Dias order. Choosing Direct Deal opens seller contact/messaging and does not create a cart order or Paystack payment. Choosing Dias Deal adds the listing to the Dias cart and requires an explicit checkout/payment confirmation. The buyer may choose a different route for each listing or purchase.

Before release, test both routes with separate buyer accounts: (a) Direct Deal opens WhatsApp or in-app seller messaging, creates no paid order, and triggers no Dias checkout; (b) Dias Deal shows the configured fee and final amount before Paystack, creates an order only after verified payment, and appears in Orders; (c) changing the route on another listing does not alter an existing order or silently change the first listing's route.

## Jiji-style marketplace monetization

Dias follows a classifieds-first model: basic listings are available within the free seller allowance, and platform revenue primarily comes from optional paid seller services such as listing boosts, top/featured placements, promotional packages and seller plans. Direct Deals carry no Dias transaction commission.

Dias Deal can optionally add a buyer-facing service fee. Administrators configure a percentage and/or fixed NGN fee in **Admin → Dias Deal Fees**. Both default to zero. The checkout displays the item subtotal, Dias Deal service fee and exact total before redirecting to Paystack. The server calculates the authoritative fee and stores it against the payment reference; changing the configuration does not change an already-created pending payment. The fee applies only to Dias Deal, never to Direct Deals. Seller settlement remains based on the item subtotal; the buyer service fee is recorded separately and is not deducted from seller earnings.

Jiji also offers pay-per-click advertising in some markets. Dias currently has fixed-duration promotion packages and seller plans; a true pay-per-click campaign/billing engine is not included in this release.

**Important settlement limitation:** Dias Deal currently collects funds into the configured Dias merchant account. The inspection/dispute workflow does not itself create legal escrow or automatically release funds to sellers. Seller payouts, payout approval, reconciliation and a compliant safeguarded-funds arrangement remain separate launch requirements. The configurable buyer service fee is not escrow and does not change where Paystack deposits the payment. Do not market this as escrow or automated seller settlement until those arrangements are implemented, approved by the payment provider, and tested end to end.

## Payment and seller settlement

Paystack checkout now collects the buyer's payment into the configured Dias merchant account. This is **not yet an automatic seller-payout/escrow system**: do not advertise seller payouts as automated or enable live trading until seller beneficiary onboarding, platform fees, payout approval, transfer execution and transfer webhooks have been implemented and tested. Refunds are initiated through Paystack and tracked in Dias. Where an order is refunded, its allocated Dias Deal buyer service fee is included in the refund amount. The team must monitor `needs-attention` or failed refunds and resolve them in Paystack. Keep the Paystack account in test mode until the full buyer-payment and seller-settlement lifecycle has passed end-to-end testing.

## Seller payout and settlement configuration

Seller payout accounts are verified through Paystack's Resolve Account Number API and registered as Paystack transfer recipients. Dias stores the Paystack recipient code and a masked account number; the full bank account number is not stored in the Dias D1 database.

The seller settlement ledger only creates available balances for successful Dias Deal orders that are completed, marked delivered or collected, and past the full 24-hour inspection deadline. Direct Deals are excluded. Pending/reviewing disputes and buyer-favour resolutions block settlement; pending, processing, processed or attention-required refunds also block settlement. Payout requests re-check eligibility while reserving funds and verify that the reserved ledger total exactly matches the requested payout, returning a conflict rather than paying if eligibility changed. A seller-favour dispute resolution does not itself bypass any remaining refund or payment checks. Buyer confirmation cannot bypass the inspection deadline. No seller-side transaction commission is currently deducted; seller net remains equal to the eligible item subtotal. Any Dias Deal buyer service fee is separate and is recorded on the successful payment record.

**Transfers are disabled by default.** The Worker variable `PAYSTACK_TRANSFER_ENABLED` is set to `false`. Keep it false until Paystack has enabled transfers for the Dias business account, the account meets Paystack's business eligibility requirements, and the transfer process has passed test-mode checks. Paystack transfers debit the merchant's Paystack balance, including applicable transfer fees; a successful API response may still be pending or require the business-owner OTP.

After approval and test verification, set `PAYSTACK_TRANSFER_ENABLED=true` in the Cloudflare Worker environment. The admin Seller Payouts tab can then approve a seller's request, initiate the transfer, enter a Paystack OTP when required, and refresh the transfer status. The verified Paystack webhook at `/api/webhooks/paystack` records `transfer.success`, `transfer.failed`, and `transfer.reversed`; a payout is only recorded as paid on a confirmed success event or verification response.

Before enabling live transfers:
1. Confirm the Paystack business account is eligible for Transfers and has sufficient available balance.
2. Apply migration `0007_seller_payouts_and_settlements.sql`.
3. Test bank list retrieval, account resolution, recipient creation and masked beneficiary display using Paystack test keys.
4. Test payout request locking, admin rejection, OTP-required transfer, successful transfer, failed transfer and reversed transfer.
5. Confirm failed/reversed transfers return their linked settlements to the seller's available balance without creating duplicate transfers.
6. Test that open disputes, buyer-favour dispute resolutions, refund-pending/processing/processed/needs-attention records, unpaid payments, Direct Deals, and orders still within inspection are excluded from settlement and payout requests.
7. Confirm a payout request cannot reserve a partial/stale balance if an order becomes ineligible during reservation.
6. Confirm the Paystack webhook is configured to call the same API webhook URL and that its signature is verified.
7. Keep transfers disabled if Paystack requires additional business verification or approval.

## Important

A successful GitHub Actions build validates code; it does not prove that Cloudflare resources, sender verification, domain routing, environment variables or production permissions are configured. Complete the checks above against the deployed Worker before announcing the marketplace as live.
