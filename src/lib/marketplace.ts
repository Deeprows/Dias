import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, firebaseSetupMessage } from './firebase';
import type { Product } from '../types';

function requireDb() {
  if (!isFirebaseConfigured || !db) throw new Error(firebaseSetupMessage);
  return db;
}

function productFromSnapshot(id: string, data: Record<string, any>): Product {
  return {
    ...data,
    id,
    createdAt: data.createdAt?.toDate?.().toISOString?.() || data.createdAt || new Date().toISOString(),
  } as Product;
}

/** Live marketplace feed. Only approved listings are public; a seller also sees their own review queue. */
export function subscribeMarketplaceListings(
  userId: string | null,
  onChange: (products: Product[]) => void,
  onError: (error: Error) => void,
  isAdmin = false,
): Unsubscribe {
  const firestore = requireDb();
  let publicItems: Product[] = [];
  let ownItems: Product[] = [];

  const emit = () => {
    const merged = new Map<string, Product>();
    [...publicItems, ...ownItems].forEach((item) => merged.set(item.id, item));
    onChange([...merged.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  };

  const publicQuery = isAdmin
    ? collection(firestore, 'listings')
    : query(collection(firestore, 'listings'), where('status', '==', 'approved'));
  const stopPublic = onSnapshot(publicQuery, (snapshot) => {
    publicItems = snapshot.docs.map((item) => productFromSnapshot(item.id, item.data()));
    emit();
  }, onError);

  const stopOwn = userId && !isAdmin
    ? onSnapshot(query(
        collection(firestore, 'listings'),
        where('ownerUid', '==', userId),
      ), (snapshot) => {
        ownItems = snapshot.docs.map((item) => productFromSnapshot(item.id, item.data()));
        emit();
      }, onError)
    : () => {};

  return () => {
    stopPublic();
    stopOwn();
  };
}

export async function createMarketplaceListing(
  listing: Omit<Product, 'id'>,
  ownerUid: string,
): Promise<string> {
  const firestore = requireDb();
  const created = await addDoc(collection(firestore, 'listings'), {
    ...listing,
    ownerUid,
    status: 'pending',
    isPromoted: false,
    isPaidPromotion: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return created.id;
}

export type ManualPaymentPurpose = 'seller_subscription' | 'listing_promotion';
export type ManualPaymentStatus = 'pending' | 'approved' | 'rejected';

export interface ManualPaymentRequest {
  id: string;
  userId: string;
  purpose: ManualPaymentPurpose;
  amount: number;
  currency: 'NGN';
  reference: string;
  packageId: string;
  packageName: string;
  listingId?: string;
  senderName: string;
  transferDate: string;
  receiptUrl?: string;
  status: ManualPaymentStatus;
  createdAt: string;
}

/** A transfer is always pending until an administrator verifies it. */
export async function submitManualPaymentRequest(input: Omit<ManualPaymentRequest, 'id' | 'status' | 'createdAt'>) {
  const firestore = requireDb();
  const result = await addDoc(collection(firestore, 'payment_requests'), {
    ...input,
    currency: 'NGN',
    status: 'pending',
    createdAt: serverTimestamp(),
  });
  return result.id;
}

export function subscribeMyPaymentRequests(
  userId: string,
  onChange: (items: ManualPaymentRequest[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'payment_requests'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(q, (snapshot) => {
    onChange(snapshot.docs.map((item) => ({
      ...item.data(),
      id: item.id,
      createdAt: item.data().createdAt?.toDate?.().toISOString?.() || '',
    } as ManualPaymentRequest)));
  }, onError);
}

export function subscribePendingPaymentRequests(
  onChange: (items: ManualPaymentRequest[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'payment_requests'),
    where('status', '==', 'pending'),
    orderBy('createdAt', 'asc'),
  );
  return onSnapshot(q, (snapshot) => {
    onChange(snapshot.docs.map((item) => ({
      ...item.data(),
      id: item.id,
      createdAt: item.data().createdAt?.toDate?.().toISOString?.() || '',
    } as ManualPaymentRequest)));
  }, onError);
}

/** Admin-only review; Firestore rules enforce the administrator role. */
export async function reviewManualPaymentRequest(
  requestId: string,
  status: Exclude<ManualPaymentStatus, 'pending'>,
  adminNote = '',
) {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'payment_requests', requestId), {
    status,
    adminNote,
    reviewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}


export async function moderateMarketplaceListing(
  listingId: string,
  status: 'approved' | 'rejected',
) {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'listings', listingId), {
    status,
    reviewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export interface PublicPaymentDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  instructions?: string;
}

export async function getPublicPaymentDetails(): Promise<PublicPaymentDetails | null> {
  const firestore = requireDb();
  const snapshot = await getDoc(doc(firestore, 'settings', 'public_payment_details'));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  return {
    bankName: String(data.bankName || ''),
    accountName: String(data.accountName || ''),
    accountNumber: String(data.accountNumber || ''),
    instructions: data.instructions ? String(data.instructions) : undefined,
  };
}
