# Firebase configuration (Google sign-in only)

Dias no longer uses Firebase Authentication for email/password accounts, Firestore, or Firebase Storage. Cloudflare Workers, D1, R2 and Cloudflare Email Service are the marketplace backend.

Use the current setup guide instead: [CLOUDFLARE_SETUP.md](./CLOUDFLARE_SETUP.md).

Firebase is retained only to authenticate Google users. Enable Google as the only Firebase Authentication provider and supply the public Firebase Web App configuration to the React build. The Firebase ID token is exchanged with the Dias Cloudflare Worker, which verifies it and creates the actual Dias account and session in D1.

Do not deploy the old `firestore.rules` or `storage.rules` as part of the new architecture. They are legacy files and must not be treated as the security boundary for the Cloudflare marketplace.
