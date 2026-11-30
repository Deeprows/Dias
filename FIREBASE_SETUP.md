# Firebase setup — Diaspora Mall

The app now has the Firebase client SDK, a deferred configuration layer, reusable email/Google authentication functions, and starter Firestore/Storage security rules. Firebase remains inactive until the web-app configuration values are supplied.

## 1. Create or select a Firebase project

1. Open https://console.firebase.google.com/
2. Create a project for Diaspora Mall (or select the existing project).
3. In Project settings → General → Your apps, add a **Web app**.
4. Copy its Firebase web configuration values.

The web config is intended for a browser app. Never put a Firebase Admin SDK service-account JSON, private key, or other server secret in Vite variables.

## 2. Add environment values

Copy `.env.example` to `.env.local` and replace these placeholders:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID` (optional)

For hosted builds, add the same `VITE_FIREBASE_*` values to the hosting provider's build environment/secrets. Vite embeds these public client configuration values into the frontend bundle.

## 3. Enable authentication providers

In Firebase Console → Authentication → Sign-in method:

- Enable **Email/Password**.
- Enable **Google**.
- Add every production and preview hostname to Authentication → Settings → Authorized domains.
- Configure the project's email template and sender details.

Email registration sends a Firebase verification email. Email sign-in does not automatically grant seller privileges.

## 4. Create Firestore and Storage

- Create a Cloud Firestore database.
- Create a Firebase Storage bucket.
- Publish the repository's `firestore.rules` in Firestore → Rules.
- Publish `storage.rules` in Storage → Rules.

The included rules are deliberately restrictive starter rules. Seller verification submissions and document uploads must be reviewed before the full submission UI is connected. Do not loosen these rules to make a client-side admin switch work.

## 5. Authentication/profile model

The starter client service in `src/lib/auth.ts` supports:

- Email/password registration and sign-in.
- Google popup sign-in.
- Local persistent Firebase Auth sessions.
- Initial Firestore user document creation.
- A buyer-first default role and separate seller-verification state.

A new profile starts with `role: buyer`, `profileCompleted: false`, and `sellerVerificationStatus: not_submitted`. Seller verification approval must be performed by trusted admin/server tooling, never by a user-editable frontend field.

## 6. Before launch

- Add Firebase config to the deployment environment.
- Test Google sign-in on the real deployed domain (popups can be blocked by embedded previews).
- Configure authorized domains and email verification templates.
- Add App Check and abuse protections.
- Implement trusted admin claims / Cloud Functions for seller review.
- Connect the existing registration and seller-document UI to the new service.
- Review the starter security rules against the final data model before production.

Firebase is intentionally not activated in this commit because the project credentials will be added later.
