import {
  GoogleAuthProvider,
  getIdToken,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, isFirebaseConfigured, firebaseSetupMessage } from "./firebase";
import { diasApi, subscribeByPolling, jsonBody } from "./api";

export type DiasporaAccountProfile = {
  uid: string;
  id?: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  photoURL: string | null;
  phone?: string;
  countryCode?: string;
  city?: string;
  address?: string;
  bio?: string;
  profession?: string;
  role: "buyer" | "seller" | "admin";
  profileCompleted: boolean;
  sellerVerificationStatus: "not_submitted" | "pending_review" | "approved" | "rejected";
  createdAt?: string;
};

export type DiasAuthUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
};

type AuthResponse = { user: DiasporaAccountProfile; message?: string };

function toAuthUser(profile: DiasporaAccountProfile): DiasAuthUser {
  return { uid: profile.uid, email: profile.email, displayName: profile.displayName };
}

export async function registerWithEmail(fullName: string, email: string, password: string) {
  const result = await diasApi<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: jsonBody({ name: fullName.trim(), email: email.trim(), password }),
  });
  return {
    user: toAuthUser(result.user),
    profile: result.user,
    emailVerificationSent: true,
    message: result.message,
  };
}

export async function loginWithEmail(email: string, password: string) {
  const result = await diasApi<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: jsonBody({ email: email.trim(), password }),
  });
  return { user: toAuthUser(result.user), profile: result.user, message: result.message };
}

export async function sendPasswordReset(email: string) {
  return diasApi<{ ok: boolean; message: string }>("/api/auth/password/forgot", {
    method: "POST",
    body: jsonBody({ email: email.trim() }),
  });
}

export async function resetDiasPassword(token: string, password: string) {
  return diasApi<{ ok: boolean; message: string }>("/api/auth/password/reset", {
    method: "POST",
    body: jsonBody({ token, password }),
  });
}

export async function verifyDiasEmail(token: string) {
  return diasApi<{ ok: boolean; message: string }>("/api/auth/verify-email", {
    method: "POST",
    body: jsonBody({ token }),
  });
}

/** Firebase is deliberately used only to prove Google identity. Dias creates the actual account/session in Cloudflare D1. */
export async function loginWithGoogle() {
  if (!isFirebaseConfigured || !auth) throw new Error(firebaseSetupMessage);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  let firebaseUser: FirebaseUser | null = null;
  try {
    const credential = await signInWithPopup(auth, provider);
    firebaseUser = credential.user;
    const idToken = await getIdToken(firebaseUser, true);
    const result = await diasApi<AuthResponse>("/api/auth/google", {
      method: "POST",
      body: jsonBody({ idToken }),
    });
    return { user: toAuthUser(result.user), profile: result.user };
  } finally {
    if (firebaseUser) await signOut(auth);
  }
}

export async function logoutFromDiasporaMall() {
  await diasApi<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
  if (auth) await signOut(auth).catch(() => undefined);
}

export async function getDiasporaAccountProfile(uid: string) {
  const result = await diasApi<{ user: DiasporaAccountProfile }>("/api/profile");
  return result.user.uid === uid ? result.user : null;
}

/** Cloudflare cookie session is the source of truth; refresh on focus and periodically. */
export function subscribeToDiasAccount(
  onChange: (user: DiasAuthUser | null, profile: DiasporaAccountProfile | null) => void,
  onError?: (error: Error) => void,
) {
  let first = true;
  return subscribeByPolling(
    async () => {
      try {
        const result = await diasApi<{ user: DiasporaAccountProfile }>("/api/auth/me");
        return result.user;
      } catch (error) {
        if (error instanceof Error && "status" in error && (error as { status?: number }).status === 401) return null;
        throw error;
      }
    },
    (profile) => {
      onChange(profile ? toAuthUser(profile) : null, profile);
      first = false;
    },
    (error) => {
      if (first && "status" in error && (error as { status?: number }).status === 401) {
        onChange(null, null);
        first = false;
        return;
      }
      onError?.(error);
    },
    30000,
  );
}
