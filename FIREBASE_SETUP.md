# Firebase setup — Google sign-in only

Dias uses Cloudflare for the marketplace backend. Firebase is used **only to authenticate Google accounts and issue a Google identity token**. Email/password accounts, user profiles, sessions, listings, images, messaging, payments, subscriptions, orders, reviews and notifications all belong to Cloudflare.

Do not configure or use Firebase Firestore, Firebase Storage, Firebase Functions, Firebase Hosting, Firebase Email/Password Authentication or Firebase Messaging for Dias.

## 1. Create the Firebase project and web app

1. Open https://console.firebase.google.com/ and select the Firebase project for Dias.
2. In Project settings → General → Your apps, register the Dias web app.
3. Add these values to the Cloudflare Pages build environment:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_APP_ID`
4. Add `FIREBASE_PROJECT_ID` to the Cloudflare Worker environment. The Worker uses it to verify Google ID tokens issued by Firebase.

Do not put Firebase service-account credentials in the frontend or in public environment variables.

## 2. Enable Google as the only Firebase provider

In Firebase Console → Authentication → Sign-in method:

- Enable **Google**.
- Leave **Email/Password disabled**. Dias email/password accounts are authenticated by the Cloudflare Worker.
- Add the deployed Dias website domain to Firebase Authentication → Settings → Authorized domains.

The web app obtains a Google ID token through Firebase Authentication and exchanges it with the Cloudflare Worker at `POST /api/auth/google`. The Worker verifies the token and creates the Dias account/session in Cloudflare D1.

## 3. Android Google sign-in

Register the Android app in the same Firebase project using the Android package name in the repository. Add the SHA-1 and SHA-256 fingerprints for the signing certificate used by the Android release build. Enable Google sign-in for this Android app.

Add these GitHub Actions secrets for the Android workflow:

- `FIREBASE_API_KEY`
- `FIREBASE_APP_ID`
- `FIREBASE_MESSAGING_SENDER_ID`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_WEB_CLIENT_ID` — the OAuth 2.0 Web client ID from Google Cloud Console.

The native app signs in with Google through Firebase, exchanges the Firebase ID token with Cloudflare, then uses the Cloudflare-issued Dias session token for all marketplace API calls.

## 4. Cloudflare owns the rest

See [CLOUDFLARE_SETUP.md](./CLOUDFLARE_SETUP.md) for D1, R2, Workers, Email Service, environment variables, admin setup, domain/CORS requirements, and deployment instructions.

Firebase is not the source of truth for Dias user roles or permissions. Admin roles and seller approval are controlled by the Cloudflare backend and protected D1 records.
