import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, firebaseSetupMessage } from './firebase';

function requireFirebase() {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error(firebaseSetupMessage);
  }
  return { auth, db };
}

export type DiasporaAccountProfile = {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  role: 'buyer' | 'seller' | 'admin';
  profileCompleted: boolean;
  sellerVerificationStatus: 'not_submitted' | 'pending_review' | 'approved' | 'rejected';
};

async function createOrLoadAccount(user: User): Promise<DiasporaAccountProfile> {
  const { db } = requireFirebase();
  const profileRef = doc(db, 'users', user.uid);
  const snapshot = await getDoc(profileRef);

  if (!snapshot.exists()) {
    const initialProfile: DiasporaAccountProfile = {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || '',
      photoURL: user.photoURL,
      role: 'buyer',
      profileCompleted: false,
      sellerVerificationStatus: 'not_submitted',
    };

    await setDoc(profileRef, {
      ...initialProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return initialProfile;
  }

  const saved = snapshot.data();
  return {
    uid: user.uid,
    email: user.email || saved.email || '',
    displayName: saved.displayName || user.displayName || '',
    photoURL: saved.photoURL ?? user.photoURL,
    role: saved.role === 'admin' || saved.role === 'seller' ? saved.role : 'buyer',
    profileCompleted: saved.profileCompleted === true,
    sellerVerificationStatus: saved.sellerVerificationStatus || 'not_submitted',
  };
}

export async function registerWithEmail(
  fullName: string,
  email: string,
  password: string,
) {
  const { auth } = requireFirebase();
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName.trim()) {
    await updateProfile(credential.user, { displayName: fullName.trim() });
  }
  await sendEmailVerification(credential.user);
  const profile = await createOrLoadAccount(credential.user);
  return { user: credential.user, profile, emailVerificationSent: true };
}

export async function sendPasswordReset(email: string) {
  const { auth } = requireFirebase();
  const normalizedEmail = email.trim();
  if (!normalizedEmail) throw new Error('Enter your email address first.');
  await sendPasswordResetEmail(auth, normalizedEmail);
}

export async function loginWithEmail(email: string, password: string) {
  const { auth } = requireFirebase();
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await createOrLoadAccount(credential.user);
  return { user: credential.user, profile };
}

export async function loginWithGoogle() {
  const { auth } = requireFirebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  const profile = await createOrLoadAccount(credential.user);
  return { user: credential.user, profile };
}

export async function logoutFromDiasporaMall() {
  const { auth } = requireFirebase();
  await signOut(auth);
}

export async function getDiasporaAccountProfile(uid: string) {
  const { db } = requireFirebase();
  const snapshot = await getDoc(doc(db, 'users', uid));
  return snapshot.exists() ? snapshot.data() : null;
}


export function subscribeToDiasAccount(
  onChange: (user: User | null, profile: DiasporaAccountProfile | null) => void,
  onError?: (error: Error) => void,
) {
  const { auth, db } = requireFirebase();
  let stopProfile: (() => void) | null = null;
  const stopAuth = onAuthStateChanged(auth, async (user) => {
    stopProfile?.();
    stopProfile = null;
    if (!user) {
      onChange(null, null);
      return;
    }
    try {
      await createOrLoadAccount(user);
      stopProfile = onSnapshot(doc(db, 'users', user.uid), (snapshot) => {
        if (!snapshot.exists()) {
          onChange(user, null);
          return;
        }
        const saved = snapshot.data();
        onChange(user, {
          uid: user.uid,
          email: user.email || saved.email || '',
          displayName: saved.displayName || user.displayName || '',
          photoURL: saved.photoURL ?? user.photoURL,
          role: saved.role === 'admin' || saved.role === 'seller' ? saved.role : 'buyer',
          profileCompleted: saved.profileCompleted === true,
          sellerVerificationStatus: saved.sellerVerificationStatus || 'not_submitted',
        });
      }, (error) => onError?.(error));
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Unable to load your account.'));
    }
  }, (error) => onError?.(error));
  return () => {
    stopProfile?.();
    stopAuth();
  };
}
