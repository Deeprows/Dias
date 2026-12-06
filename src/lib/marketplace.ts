import {
  addDoc,
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, firebaseSetupMessage } from './firebase';
import type { Product, PromotionPackage, SellerPlanConfig } from '../types';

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


export interface MarketplaceChatMessage {
  id: string;
  senderUid: string;
  text: string;
  createdAt: string;
}

export interface MarketplaceConversation {
  id: string;
  participantUids: string[];
  buyerUid: string;
  sellerUid: string;
  productId: string;
  productTitle: string;
  productPrice: number;
  productImage: string;
  buyerName: string;
  sellerName: string;
  sellerPhoto: string;
  lastMessage: string;
  updatedAt: string;
  unreadCountByUid: Record<string, number>;
}

function conversationFromSnapshot(id: string, data: Record<string, any>): MarketplaceConversation {
  return {
    ...data,
    id,
    updatedAt: data.updatedAt?.toDate?.().toISOString?.() || data.updatedAt || '',
  } as MarketplaceConversation;
}

/** Open or create the buyer's conversation for one listing. */
export async function openMarketplaceConversation(
  product: Product,
  buyerUid: string,
  buyerName: string,
): Promise<string> {
  const firestore = requireDb();
  const sellerUid = product.seller.id;
  if (!sellerUid) throw new Error('This listing does not have a valid seller account.');
  if (sellerUid === buyerUid) throw new Error('You cannot message yourself about your own listing.');

  const conversationId = `${product.id}_${buyerUid}`;
  const conversationRef = doc(firestore, 'conversations', conversationId);
  const existing = await getDoc(conversationRef);
  if (!existing.exists()) {
    await setDoc(conversationRef, {
      participantUids: [buyerUid, sellerUid],
      buyerUid,
      sellerUid,
      productId: product.id,
      productTitle: product.title,
      productPrice: product.price,
      productImage: product.images?.[0] || '',
      buyerName: buyerName || 'Dias buyer',
      sellerName: product.seller.storeName || 'Seller',
      sellerPhoto: product.seller.logo || '',
      lastMessage: '',
      updatedAt: serverTimestamp(),
      unreadCountByUid: { [buyerUid]: 0, [sellerUid]: 0 },
      createdAt: serverTimestamp(),
    });
  } else if (
    !Array.isArray(existing.data().participantUids) ||
    !existing.data().participantUids.includes(buyerUid) ||
    existing.data().sellerUid !== sellerUid
  ) {
    throw new Error('This conversation could not be verified.');
  }
  return conversationId;
}

export function subscribeMarketplaceConversations(
  userId: string,
  onChange: (items: MarketplaceConversation[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  return onSnapshot(
    query(collection(firestore, 'conversations'), where('participantUids', 'array-contains', userId)),
    (snapshot) => {
      const items = snapshot.docs.map((item) => conversationFromSnapshot(item.id, item.data()));
      onChange(items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    },
    onError,
  );
}

export function subscribeMarketplaceMessages(
  conversationId: string,
  onChange: (items: MarketplaceChatMessage[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  return onSnapshot(
    query(collection(firestore, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'asc')),
    (snapshot) => onChange(snapshot.docs.map((item) => ({
      id: item.id,
      senderUid: item.data().senderUid,
      text: item.data().text,
      createdAt: item.data().createdAt?.toDate?.().toISOString?.() || '',
    }))),
    onError,
  );
}

export async function sendMarketplaceMessage(
  conversationId: string,
  senderUid: string,
  text: string,
) {
  const firestore = requireDb();
  const cleanText = text.trim();
  if (!cleanText) throw new Error('Enter a message before sending.');
  if (cleanText.length > 4000) throw new Error('Messages must be 4,000 characters or fewer.');

  const conversationRef = doc(firestore, 'conversations', conversationId);
  const conversationSnapshot = await getDoc(conversationRef);
  if (!conversationSnapshot.exists() || !conversationSnapshot.data().participantUids?.includes(senderUid)) {
    throw new Error('You do not have access to this conversation.');
  }
  const recipientUid = conversationSnapshot.data().participantUids.find((uid: string) => uid !== senderUid);
  if (!recipientUid) throw new Error('The recipient could not be verified.');

  await addDoc(collection(firestore, 'conversations', conversationId, 'messages'), {
    senderUid,
    text: cleanText,
    createdAt: serverTimestamp(),
  });
  await updateDoc(conversationRef, {
    lastMessage: cleanText,
    updatedAt: serverTimestamp(),
    [`unreadCountByUid.${recipientUid}`]: increment(1),
    [`unreadCountByUid.${senderUid}`]: 0,
  });
}

export async function markMarketplaceConversationRead(conversationId: string, userId: string) {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'conversations', conversationId), {
    [`unreadCountByUid.${userId}`]: 0,
  });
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

/** Atomically activates the paid service, records revenue and closes the request. */
export async function approveManualPaymentRequest(
  request: ManualPaymentRequest,
  activation:
    | { kind: 'promotion'; pkg: PromotionPackage }
    | { kind: 'subscription'; plan: SellerPlanConfig; interval: 'monthly' | 'annual' },
) {
  const firestore = requireDb();
  const requestRef = doc(firestore, 'payment_requests', request.id);
  const transactionRef = doc(firestore, 'transactions', request.id);

  await runTransaction(firestore, async (transaction) => {
    const requestSnapshot = await transaction.get(requestRef);
    if (!requestSnapshot.exists() || requestSnapshot.data().status !== 'pending') {
      throw new Error('This payment request has already been reviewed.');
    }

    if (activation.kind === 'promotion') {
      if (!request.listingId) throw new Error('The payment request is missing its listing ID.');
      if (request.amount !== activation.pkg.price) throw new Error('The submitted amount does not match the current promotion price.');
      const listingRef = doc(firestore, 'listings', request.listingId);
      const listingSnapshot = await transaction.get(listingRef);
      if (!listingSnapshot.exists() || listingSnapshot.data().ownerUid !== request.userId) {
        throw new Error('The listing could not be verified as belonging to this seller.');
      }
      const activatedAt = new Date();
      const expiresAt = new Date(activatedAt.getTime() + activation.pkg.durationDays * 86400000);
      transaction.update(listingRef, {
        isPromoted: true,
        isPaidPromotion: true,
        promoType: activation.pkg.title,
        promotion: {
          type: activation.pkg.type,
          packageTitle: activation.pkg.title,
          activatedAt: activatedAt.toISOString(),
          expiresAt: expiresAt.toISOString(),
          isExpired: false,
        },
        updatedAt: serverTimestamp(),
      });
    } else {
      const expectedAmount = activation.interval === 'monthly'
        ? activation.plan.priceMonthly
        : activation.plan.priceAnnual;
      if (request.amount !== expectedAmount) throw new Error('The submitted amount does not match the current seller-plan price.');
      const durationDays = activation.interval === 'monthly' ? 30 : 365;
      const renewalDate = new Date(Date.now() + durationDays * 86400000).toISOString();
      transaction.set(doc(firestore, 'seller_subscriptions', request.userId), {
        userId: request.userId,
        planId: activation.plan.id,
        tier: activation.plan.tier,
        name: activation.plan.name,
        billingInterval: activation.interval,
        pricePaid: request.amount,
        currency: 'NGN',
        listingLimit: activation.plan.listingLimit,
        boostsRemaining: activation.plan.monthlyBoosts,
        renewalDate,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    }

    transaction.set(transactionRef, {
      userId: request.userId,
      sellerId: request.userId,
      amount: request.amount,
      currency: 'NGN',
      type: request.purpose === 'listing_promotion' ? 'promotion' : 'subscription',
      description: request.packageName,
      status: 'successful',
      timestamp: serverTimestamp(),
      invoiceNumber: request.reference,
      paymentRequestId: request.id,
    });
    transaction.update(requestRef, {
      status: 'approved',
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}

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

/** Store a seller's verification submission for administrator review. */
export async function submitSellerVerification(
  userId: string,
  details: {
    fullName: string;
    phone: string;
    address: string;
    profileImage?: string;
    idType: string;
    idNumber: string;
  },
) {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'seller_verification_submissions', userId), {
    uid: userId,
    ...details,
    status: 'pending_review',
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export interface SellerVerificationSubmission {
  id: string;
  uid: string;
  fullName: string;
  phone: string;
  address: string;
  profileImage?: string;
  idType: string;
  idNumber: string;
  status: 'pending_review' | 'approved' | 'rejected';
  submittedAt: string;
}

export function subscribePendingSellerVerifications(
  onChange: (items: SellerVerificationSubmission[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  return onSnapshot(
    query(collection(firestore, 'seller_verification_submissions'), where('status', '==', 'pending_review')),
    (snapshot) => onChange(snapshot.docs.map((item) => ({
      ...item.data(),
      id: item.id,
      submittedAt: item.data().submittedAt?.toDate?.().toISOString?.() || '',
    } as SellerVerificationSubmission)).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))),
    onError,
  );
}

export async function reviewSellerVerification(
  submission: SellerVerificationSubmission,
  decision: 'approved' | 'rejected',
) {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  batch.update(doc(firestore, 'seller_verification_submissions', submission.id), {
    status: decision,
    reviewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(firestore, 'users', submission.uid), {
    sellerVerificationStatus: decision,
    ...(decision === 'approved' ? { role: 'seller', profileCompleted: true } : {}),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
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


/** Atomically spend one seller boost credit and promote the seller's own listing. */
export async function activatePromotionWithSellerCredit(
  listingId: string,
  userId: string,
  pkg: PromotionPackage,
) {
  const firestore = requireDb();
  const listingRef = doc(firestore, 'listings', listingId);
  const subscriptionRef = doc(firestore, 'seller_subscriptions', userId);

  await runTransaction(firestore, async (transaction) => {
    const [listingSnapshot, subscriptionSnapshot] = await Promise.all([
      transaction.get(listingRef),
      transaction.get(subscriptionRef),
    ]);
    if (!listingSnapshot.exists() || listingSnapshot.data().ownerUid !== userId) {
      throw new Error('You can only promote a listing that belongs to your account.');
    }
    if (!subscriptionSnapshot.exists() || Number(subscriptionSnapshot.data().boostsRemaining || 0) < 1) {
      throw new Error('You do not have any promotion credits remaining.');
    }
    if (listingSnapshot.data().isPromoted === true) {
      throw new Error('This listing is already promoted.');
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + pkg.durationDays * 86400000);
    transaction.update(subscriptionRef, {
      boostsRemaining: Number(subscriptionSnapshot.data().boostsRemaining) - 1,
      updatedAt: serverTimestamp(),
    });
    transaction.update(listingRef, {
      isPromoted: true,
      isPaidPromotion: false,
      promoType: pkg.title,
      promotion: {
        type: pkg.type,
        packageTitle: pkg.title,
        activatedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        isExpired: false,
      },
      updatedAt: serverTimestamp(),
    });
  });
}

export async function activatePromotionAfterPayment(
  request: ManualPaymentRequest,
  pkg: PromotionPackage,
) {
  if (!request.listingId) throw new Error('The payment request is missing its listing ID.');
  const firestore = requireDb();
  const activatedAt = new Date();
  const expiresAt = new Date(activatedAt.getTime() + pkg.durationDays * 86400000);
  await updateDoc(doc(firestore, 'listings', request.listingId), {
    isPromoted: true,
    isPaidPromotion: true,
    promoType: pkg.title,
    promotion: {
      type: pkg.type,
      packageTitle: pkg.title,
      activatedAt: activatedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      isExpired: false,
    },
    updatedAt: serverTimestamp(),
  });
}

export async function activateSellerPlanAfterPayment(
  request: ManualPaymentRequest,
  plan: SellerPlanConfig,
  interval: 'monthly' | 'annual',
) {
  const firestore = requireDb();
  const durationDays = interval === 'monthly' ? 30 : 365;
  const renewalDate = new Date(Date.now() + durationDays * 86400000).toISOString();
  await setDoc(doc(firestore, 'seller_subscriptions', request.userId), {
    userId: request.userId,
    planId: plan.id,
    tier: plan.tier,
    name: plan.name,
    billingInterval: interval,
    pricePaid: request.amount,
    currency: 'NGN',
    listingLimit: plan.listingLimit,
    boostsRemaining: plan.monthlyBoosts,
    renewalDate,
    status: 'active',
    updatedAt: serverTimestamp(),
  });
}

export async function recordConfirmedPaymentTransaction(request: ManualPaymentRequest) {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'transactions', request.id), {
    userId: request.userId,
    sellerId: request.userId,
    amount: request.amount,
    currency: 'NGN',
    type: request.purpose === 'listing_promotion' ? 'promotion' : 'subscription',
    description: request.packageName,
    status: 'successful',
    timestamp: serverTimestamp(),
    invoiceNumber: request.reference,
    paymentRequestId: request.id,
  });
}


export function subscribeSellerSubscription(
  userId: string,
  onChange: (subscription: Record<string, any> | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  return onSnapshot(doc(firestore, 'seller_subscriptions', userId), (snapshot) => {
    onChange(snapshot.exists() ? snapshot.data() : null);
  }, onError);
}


export function subscribePlatformTransactions(
  onChange: (items: import('../types').MonetizationTransaction[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  return onSnapshot(collection(firestore, 'transactions'), (snapshot) => {
    const items = snapshot.docs.map((item) => {
      const data = item.data();
      const timestamp = data.timestamp?.toDate?.().toISOString?.() || data.timestamp || '';
      return {
        ...data,
        id: item.id,
        timestamp: typeof timestamp === 'string' ? timestamp : '',
      } as import('../types').MonetizationTransaction;
    });
    onChange(items.sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
  }, onError);
}
