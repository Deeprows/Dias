# Firebase setup — Dias

Dias keeps its current interface and uses Firebase for real accounts, listings, moderation and payment records. The first market is Nigeria (NGN), serving local Nigerian users and Nigerians in the diaspora. Do not add Firebase Admin/service-account secrets to frontend environment variables.

## 1. Firebase project and web app

1. Open https://console.firebase.google.com/ and select the Dias project.
2. In Project settings → General → Your apps, register a Web app.
3. Copy its web configuration into the deployment environment as:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MEASUREMENT_ID` (optional)

For Cloudflare Pages, add these under Settings → Environment variables for both Production and Preview, then trigger a new deployment. For GitHub Actions, add them as repository Actions secrets and map them into the build step. Never commit `.env.local`.

## 2. Enable sign-in

In Firebase Console → Authentication → Sign-in method:
- Enable Email/Password.
- Enable Google.
- Add the deployed Dias domain to Authentication → Settings → Authorized domains.

The sign-in and registration form now calls Firebase Authentication. Registration sends an email verification message.

## 3. Create Firestore and publish rules

Create a Cloud Firestore database, then publish:
- `firestore.rules` in Firestore → Rules.
- `storage.rules` in Storage → Rules.

The marketplace uses these collections:
- `users/{uid}` — account profile and trusted role.
- `listings/{listingId}` — adverts, owner UID and moderation status.
- `payment_requests/{requestId}` — manual bank-transfer claims awaiting admin review.
- `transactions/{transactionId}` — admin-confirmed revenue ledger.
- `seller_subscriptions/{uid}` — active seller plan; administrators manage plan fields, while a seller may only decrement one existing boost credit during an atomic promotion.
- `ad_campaigns/{campaignId}` — sponsored campaigns.
- `seller_verification_submissions/{uid}` — seller identity/contact details awaiting administrator review.
- `conversations/{conversationId}` and `conversations/{conversationId}/messages/{messageId}` — private buyer/seller chats, latest-message previews and unread counts. Only the two conversation participants can read the thread.
- `settings/public_payment_details` — public bank-transfer instructions (never store secret credentials here).

A newly submitted listing is saved with `status: pending`. Only an administrator can approve it. Public users can read approved listings; sellers can read their own listings and pending review status.

## 4. Grant the first administrator safely

There is deliberately no “Enable Admin” button in the app. A user must never be able to grant themselves admin access.

1. Sign up using the email address that will own Dias administration.
2. In Firebase Console → Firestore → `users`, open the document whose ID is that Firebase Authentication UID.
3. Change its `role` field from `buyer` to `admin` using the Firebase Console.
4. Sign out and sign in again. The Admin Moderation Dashboard will appear for that account.

Do not grant admin by changing client-side code, local storage or a public environment variable. Keep the Firebase project owner account protected with multi-factor authentication.

## 5. Manual bank transfer policy (Nigeria launch)

- Currency is NGN for the initial launch.
- Sellers submit a transfer claim with an invoice/reference and proof details.
- A transfer claim remains `pending` until an administrator checks the bank statement and approves it.
- Only after approval may the related subscription or promotion be activated and recorded as revenue.
- Rejected claims must remain in the audit trail with an admin note.
- Never treat a screenshot or client-side success message as proof of payment.
- Paystack is **Coming Soon** and must remain disabled until a verified server-side integration is implemented.

To configure the public bank instructions, create `settings/public_payment_details` in Firestore with fields such as `bankName`, `accountName`, `accountNumber`, `currency: "NGN"`, and `instructions`. Use a business account owned by Dias; do not publish personal banking information without deciding that it is appropriate for customers.

## 6. Before launch

- Add the Firebase web configuration to Cloudflare Pages/GitHub Actions and rebuild.
- Publish Firestore and Storage rules.
- Create the first admin profile as described above.
- Configure the business bank account and customer support contact.
- Test registration, email verification, Google sign-in, listing creation, moderation, payment claims, admin approval and buyer/seller messaging using separate buyer, seller and admin accounts.
- Enable Firebase App Check and set budget alerts.
- Configure Firestore indexes only if the console requests them.
- Do not announce paid plans until the bank transfer review flow and activation process have been tested end-to-end.
