import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, isFirebaseConfigured, firebaseSetupMessage } from "./firebase";
import { diasApi, jsonBody } from "./api";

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

function notifyAuthChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("dias-auth-changed"));
}

function toAuthUser(profile: DiasporaAccountProfile): DiasAuthUser {
  return { uid: profile.uid, email: profile.email, displayName: profile.displayName };
}

export async function registerWithEmail(fullName: string, email: string, password: string) {
  const result = await diasApi<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: jsonBody({ name: fullName.trim(), email: email.trim(), password }),
  });
  notifyAuthChanged();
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
  notifyAuthChanged();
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

export async function resendDiasVerification() {
  return diasApi<{ ok: boolean; message: string }>("/api/auth/verify-email/resend", { method: "POST" });
}

export async function verifyDiasEmail(token: string) {
  const result = await diasApi<{ ok: boolean; message: string }>("/api/auth/verify-email", {
    method: "POST",
    body: jsonBody({ token }),
  });
  notifyAuthChanged();
  return result;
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
    const idToken = await firebaseUser.getIdToken(true);
    const result = await diasApi<AuthResponse>("/api/auth/google", {
      method: "POST",
      body: jsonBody({ idToken }),
    });
    notifyAuthChanged();
    return { user: toAuthUser(result.user), profile: result.user };
  } finally {
    if (firebaseUser) await signOut(auth);
  }
}

export async function logoutFromDiasporaMall() {
  await diasApi<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
  if (auth) await signOut(auth).catch(() => undefined);
  notifyAuthChanged();
}

export async function updateDiasAccountProfile(values: {
  displayName?: string;
  phone?: string;
  photoURL?: string;
  countryCode?: string;
  city?: string;
  address?: string;
  bio?: string;
  profession?: string;
}) {
  const result = await diasApi<{ user: DiasporaAccountProfile }>("/api/profile", {
    method: "PATCH",
    body: jsonBody(values),
  });
  notifyAuthChanged();
  return result.user;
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
  let active = true;
  let busy = false;
  const refresh = async () => {
    if (!active || busy) return;
    busy = true;
    try {
      const result = await diasApi<{ user: DiasporaAccountProfile }>("/api/auth/me");
      if (active) onChange(toAuthUser(result.user), result.user);
    } catch (error) {
      if (error instanceof Error && "status" in error && (error as { status?: number }).status === 401) {
        if (active) onChange(null, null);
      } else if (active) {
        onError?.(error instanceof Error ? error : new Error("Unable to load your Dias account."));
      }
    } finally {
      busy = false;
    }
  };
  const onFocus = () => void refresh();
  window.addEventListener("focus", onFocus);
  window.addEventListener("dias-auth-changed", onFocus);
  const timer = window.setInterval(() => void refresh(), 30000);
  void refresh();
  return () => {
    active = false;
    window.clearInterval(timer);
    window.removeEventListener("focus", onFocus);
    window.removeEventListener("dias-auth-changed", onFocus);
  };
}
