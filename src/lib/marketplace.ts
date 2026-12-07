import type { Product, PromotionPackage, SellerPlanConfig, MonetizationTransaction, SellerSubscription, CartItem, AdBannerCampaign, DiasDealFeeConfig } from "../types";
import { diasApi, subscribeByPolling, jsonBody } from "./api";

type Unsubscribe = () => void;

function toProduct(row: any): Product {
  const createdAt = String(row.created_at || row.createdAt || new Date().toISOString());
  const countryCode = String(row.country_code || "NG").toUpperCase();
  const countryName = countryCode === "NG" ? "Nigeria" : countryCode;
  const price = Number(row.price_minor ?? row.price ?? 0) / (row.price_minor != null ? 100 : 1);
  const images = Array.isArray(row.images) ? row.images : [];
  return {
    id: String(row.id),
    title: String(row.title || ""),
    slug: String(row.slug || row.title || row.id).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    description: String(row.description || ""),
    price,
    priceFormatted: `${row.currency === "USD" ? "$" : "₦"} ${price.toLocaleString()}`,
    isNegotiable: !!row.negotiable,
    categoryId: String(row.category || row.categoryId || "other"),
    categoryName: String(row.category || row.categoryName || "Other"),
    condition: (row.condition || "Good") as Product["condition"],
    conditionBadge: String(row.condition || "Good"),
    stock: 1,
    images,
    seller: {
      id: String(row.owner_id || row.ownerUid || row.seller?.id || ""),
      storeName: String(row.seller_name || row.display_name || row.seller?.storeName || "Dias Seller"),
      logo: String(row.seller_photo || row.seller?.logo || ""),
      description: "",
      rating: 0,
      reviewCount: 0,
      completedOrders: 0,
      location: { country: countryName, countryCode, city: String(row.city || ""), flag: countryCode === "NG" ? "🇳🇬" : "🌍" },
      memberSince: createdAt.slice(0, 10),
      isIdentityVerified: row.seller_verification_status === "approved",
      isSellerVerified: row.seller_verification_status === "approved",
      responseTime: "Not available",
      phoneContact: String(row.phone || ""),
    },
    location: { country: countryName, countryCode, city: String(row.city || ""), flag: countryCode === "NG" ? "🇳🇬" : "🌍" },
    isInspected: false,
    inspectionType: "none",
    deliveryOptions: { hubPickupAvailable: true, localDelivery: true, internationalShipping: false, estimatedDays: "To be agreed", shippingFeeUSD: 0 },
    isPromoted: !!row.is_promoted,
    isPaidPromotion: !!row.is_promoted,
    promoType: row.promotion_type || undefined,
    viewsCount: Number(row.view_count || 0),
    likesCount: Number(row.favorite_count || 0),
    status: row.status,
    createdAt,
  };
}

function asError(error: unknown) {
  return error instanceof Error ? error : new Error("Unable to load marketplace data.");
}

export async function refreshMarketplaceListings(userId: string | null, isAdmin = false): Promise<Product[]> {
  if (isAdmin) {
    const result = await diasApi<{ listings: any[] }>("/api/admin/listings?status=all");
    return result.listings.map(toProduct);
  }
  const publicResult = await diasApi<{ listings: any[] }>("/api/listings?limit=100");
  const ownResult = userId
    ? await diasApi<{ listings: any[] }>("/api/listings?mine=1&limit=100")
    : { listings: [] };
  const merged = new Map<string, Product>();
  [...publicResult.listings, ...ownResult.listings].forEach(row => merged.set(String(row.id), toProduct(row)));
  return [...merged.values()].sort((a,b) => b.createdAt.localeCompare(a.createdAt));
}

export function subscribeMarketplaceListings(
  userId: string | null,
  onChange: (products: Product[]) => void,
  onError: (error: Error) => void,
  isAdmin = false,
): Unsubscribe {
  return subscribeByPolling(
    () => refreshMarketplaceListings(userId, isAdmin),
    onChange,
    onError,
    10000,
  );
}

function imageKeyFromUrl(value: string): string | null {
  try {
    const url = new URL(value);
    const key = decodeURIComponent(url.pathname.replace(/^\//, ""));
    return key && /^[a-f0-9-]+\/(listing|profile)\/[A-Za-z0-9._-]+$/.test(key) ? key : null;
  } catch {
    return null;
  }
}

export async function createMarketplaceListing(listing: Omit<Product, "id">, ownerUid: string): Promise<string> {
  const imageKeys = (listing.images || []).map(imageKeyFromUrl).filter((key): key is string => !!key);
  if (!imageKeys.length) throw new Error("Upload at least one real listing photo before submitting.");
  const result = await diasApi<{ id: string }>("/api/listings", {
    method: "POST",
    body: jsonBody({
      title: listing.title,
      description: listing.description,
      category: listing.categoryId,
      condition: listing.condition,
      priceMinor: Math.round(Number(listing.price) * 100),
      currency: "NGN",
      negotiable: listing.isNegotiable,
      countryCode: listing.location.countryCode,
      city: listing.location.city,
      location: listing.location.city,
      imageKeys,
      attributes: listing.specs || {},
    }),
  });
  return result.id;
}

export async function recordMarketplaceListingView(listingId: string) {
  await diasApi(`/api/listings/${encodeURIComponent(listingId)}/view`, { method: "POST", body: jsonBody({}) });
}
export function subscribeSellerAnalytics(userId: string, onChange: (data: any) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => diasApi("/api/seller/analytics"), onChange, onError, 20000);
}

export function subscribePriceAlertIds(userId: string, onChange: (ids: string[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ listingIds: string[] }>("/api/price-alerts");
    return result.listingIds;
  }, onChange, onError, 20000);
}
export async function setListingPriceAlert(listingId: string, enabled: boolean) {
  if (enabled) {
    await diasApi("/api/price-alerts", { method: "POST", body: jsonBody({ listingId }) });
  } else {
    await diasApi(`/api/price-alerts/${encodeURIComponent(listingId)}`, { method: "DELETE" });
  }
}
export async function reportMarketplaceListing(listingId: string, reason: string, details: string) {
  await diasApi(`/api/listings/${encodeURIComponent(listingId)}/report`, {
    method: "POST", body: jsonBody({ reason, details }),
  });
}
export async function submitMarketplaceReview(listingId: string, rating: number, comment: string) {
  await diasApi(`/api/listings/${encodeURIComponent(listingId)}/reviews`, {
    method: "POST", body: jsonBody({ rating, comment }),
  });
}
export async function getMarketplaceReviews(listingId: string) {
  const result = await diasApi<{ reviews: any[] }>(`/api/listings/${encodeURIComponent(listingId)}/reviews`);
  return result.reviews;
}

export function subscribeCart(userId: string, onChange: (items: CartItem[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ items: Array<{ quantity: number; product: any }> }>("/api/cart");
    return result.items.map(item => ({
      product: toProduct(item.product),
      quantity: Number(item.quantity || 1),
      includeHubInspection: false,
    }));
  }, onChange, onError, 10000);
}
export async function addListingToCart(listingId: string) {
  await diasApi("/api/cart", { method: "POST", body: jsonBody({ listingId }) });
}
export async function updateCartQuantity(listingId: string, quantity: number) {
  await diasApi(`/api/cart/${encodeURIComponent(listingId)}`, { method: "PATCH", body: jsonBody({ quantity }) });
}
export async function removeCartListing(listingId: string) {
  await diasApi(`/api/cart/${encodeURIComponent(listingId)}`, { method: "DELETE" });
}
export async function clearDiasCart() {
  await diasApi("/api/cart", { method: "DELETE" });
}
export async function createDiasOrder() {
  return diasApi<{ ok: boolean; reference: string; authorizationUrl: string; amountMinor: number; serviceFeeMinor: number; currency: string; reused?: boolean }>("/api/checkout/paystack", { method: "POST", body: jsonBody({}) });
}
export async function verifyDiasPayment(reference: string) {
  return diasApi<{ status: string; orderIds: string[] }>(`/api/payments/verify?reference=${encodeURIComponent(reference)}`);
}
export async function updateDiasOrder(orderId: string, status: 'accepted' | 'rejected' | 'cancelled' | 'completed') {
  await diasApi(`/api/orders/${encodeURIComponent(orderId)}`, { method: "PATCH", body: jsonBody({ status }) });
}
export async function updateDiasOrderDelivery(orderId: string, status: 'preparing' | 'shipped' | 'delivered' | 'collected', deliveryReference = '', note = '') {
  await diasApi(`/api/orders/${encodeURIComponent(orderId)}/delivery`, {
    method: "PATCH", body: jsonBody({ status, deliveryReference, note }),
  });
}
export async function openDiasOrderDispute(orderId: string, reason: string, details: string) {
  return diasApi<{ ok: boolean; id: string }>(`/api/orders/${encodeURIComponent(orderId)}/disputes`, {
    method: "POST", body: jsonBody({ reason, details }),
  });
}

export interface SellerPayoutBank {
  name: string;
  code: string;
}
export interface SellerPayoutAccount {
  bankCode: string;
  bankName: string;
  accountName: string;
  maskedAccountNumber: string;
  currency: string;
  status: string;
  verifiedAt?: string;
}
export interface SellerSettlement {
  id: string;
  order_id: string;
  gross_amount_minor: number;
  platform_fee_minor: number;
  net_amount_minor: number;
  currency: string;
  status: string;
  available_at: string;
}
export interface SellerPayoutRequest {
  id: string;
  seller_id?: string;
  seller_email?: string;
  seller_name?: string;
  amount_minor: number;
  currency: string;
  status: string;
  reference: string;
  bank_name?: string;
  account_name?: string;
  masked_account_number?: string;
  admin_note?: string;
  failure_message?: string;
  requested_at: string;
  processed_at?: string;
}
export interface SellerSettlementSummary {
  account: SellerPayoutAccount | null;
  settlements: SellerSettlement[];
  payoutRequests: SellerPayoutRequest[];
  totals: { availableMinor: number; pendingMinor: number; paidMinor: number };
}
export async function getSellerPayoutBanks() {
  return diasApi<{ banks: SellerPayoutBank[] }>("/api/payout/banks");
}
export async function resolveSellerPayoutBankAccount(accountNumber: string, bankCode: string) {
  return diasApi<{ verified: boolean; accountName: string; accountNumber: string; bankCode: string }>("/api/seller/payout-account/resolve", {
    method: "POST", body: jsonBody({ accountNumber, bankCode }),
  });
}
export async function saveSellerPayoutBankAccount(accountNumber: string, bankCode: string) {
  return diasApi<{ ok: boolean; account: SellerPayoutAccount }>("/api/seller/payout-account", {
    method: "POST", body: jsonBody({ accountNumber, bankCode }),
  });
}
export async function getSellerSettlements() {
  return diasApi<SellerSettlementSummary>("/api/seller/settlements");
}
export async function requestSellerPayout() {
  return diasApi<{ ok: boolean; id: string; reference: string; amountMinor: number; status: string }>("/api/seller/payout-requests", {
    method: "POST", body: jsonBody({}),
  });
}
export async function getAdminSellerPayouts(status = "all") {
  return diasApi<{ payouts: SellerPayoutRequest[] }>(`/api/admin/seller-payouts?status=${encodeURIComponent(status)}`);
}
export function subscribeAdminSellerPayouts(onChange: (payouts: SellerPayoutRequest[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => (await getAdminSellerPayouts("all")).payouts, onChange, onError, 10000);
}
export async function reviewAdminSellerPayout(payoutId: string, action: "approve" | "reject" | "finalize" | "verify", value = "") {
  const body = action === "finalize" ? { otp: value } : action === "reject" ? { note: value } : {};
  return diasApi<{ ok: boolean; status: string }>(`/api/admin/seller-payouts/${encodeURIComponent(payoutId)}/${action}`, {
    method: "POST", body: jsonBody(body),
  });
}

export async function getAdminDiasOrderDisputes(status = 'pending') {
  return diasApi<{ disputes: any[] }>(`/api/admin/order-disputes?status=${encodeURIComponent(status)}`);
}
export function subscribeAdminDiasOrderDisputes(onChange: (disputes: any[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await getAdminDiasOrderDisputes('all');
    return result.disputes;
  }, onChange, onError, 10000);
}
export async function reviewDiasOrderDispute(disputeId: string, status: 'reviewing' | 'resolved_buyer' | 'resolved_seller', resolutionNote = '', adminNote = '') {
  await diasApi(`/api/admin/order-disputes/${encodeURIComponent(disputeId)}`, {
    method: "PATCH", body: jsonBody({ status, resolutionNote, adminNote }),
  });
}
export function subscribeDiasOrders(userId: string, onChange: (orders: any[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ orders: any[] }>("/api/orders");
    return result.orders;
  }, onChange, onError, 15000);
}

export function subscribeDiasNotifications(onChange: (items: import("../types").AppNotification[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ notifications: import("../types").AppNotification[] }>("/api/notifications");
    return result.notifications;
  }, onChange, onError, 10000);
}
export async function markAllDiasNotificationsRead() {
  await diasApi("/api/notifications/read-all", { method: "POST" });
}

export function subscribeSavedListingIds(userId: string, onChange: (ids: string[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ listingIds: string[] }>("/api/favorites");
    return result.listingIds;
  }, onChange, onError, 15000);
}
export async function setSavedListing(listingId: string, saved: boolean) {
  if (saved) {
    await diasApi("/api/favorites", { method: "POST", body: jsonBody({ listingId }) });
  } else {
    await diasApi(`/api/favorites/${encodeURIComponent(listingId)}`, { method: "DELETE" });
  }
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
  buyerPhoto: string;
  lastMessage: string;
  updatedAt: string;
  unreadCountByUid: Record<string, number>;
}

export async function openMarketplaceConversation(product: Product, buyerUid: string, _buyerName: string): Promise<string> {
  if (!product.seller.id || product.seller.id === buyerUid) throw new Error("You cannot message yourself about your own listing.");
  const result = await diasApi<{ id: string }>("/api/conversations", {
    method: "POST",
    body: jsonBody({ listingId: product.id }),
  });
  return result.id;
}

export function subscribeMarketplaceConversations(userId: string, onChange: (items: MarketplaceConversation[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ conversations: MarketplaceConversation[] }>("/api/conversations");
    return result.conversations;
  }, onChange, onError, 5000);
}

export function subscribeMarketplaceMessages(conversationId: string, onChange: (items: MarketplaceChatMessage[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ messages: MarketplaceChatMessage[] }>(`/api/conversations/${encodeURIComponent(conversationId)}/messages`);
    return result.messages;
  }, onChange, onError, 3000);
}

export async function sendMarketplaceMessage(conversationId: string, _senderUid: string, text: string) {
  const cleanText = text.trim();
  if (!cleanText) throw new Error("Enter a message before sending.");
  if (cleanText.length > 4000) throw new Error("Messages must be 4,000 characters or fewer.");
  await diasApi(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: "POST", body: jsonBody({ text: cleanText }),
  });
}

export async function markMarketplaceConversationRead(conversationId: string, _userId: string) {
  await diasApi(`/api/conversations/${encodeURIComponent(conversationId)}/read`, { method: "POST" });
}

export interface MarketplaceConfigData {
  sellerPlans: SellerPlanConfig[] | null;
  promotionPackages: PromotionPackage[] | null;
  adCampaigns: AdBannerCampaign[];
  diasDealFees: DiasDealFeeConfig;
  diasDealRevenue?: { serviceFeeMinor: number; paidCheckouts: number } | null;
}
export function subscribeMarketplaceConfig(onChange: (config: MarketplaceConfigData) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(() => diasApi<MarketplaceConfigData>("/api/marketplace/config"), onChange, onError, 30000);
}
export async function saveMarketplaceConfig(values: { sellerPlans?: SellerPlanConfig[]; promotionPackages?: PromotionPackage[]; diasDealFees?: DiasDealFeeConfig }) {
  await diasApi("/api/admin/marketplace/config", { method: "PUT", body: jsonBody(values) });
}
export async function saveMarketplaceAdCampaigns(campaigns: AdBannerCampaign[]) {
  await diasApi("/api/admin/ad-campaigns", { method: "PUT", body: jsonBody({ campaigns }) });
}
export async function recordMarketplaceAdEvent(campaignId: string, event: "impression" | "click") {
  await diasApi(`/api/ad-campaigns/${encodeURIComponent(campaignId)}/${event}`, { method: "POST", body: jsonBody({}) });
}

export type ManualPaymentPurpose = "seller_subscription" | "listing_promotion";
export type ManualPaymentStatus = "pending" | "approved" | "rejected";
export interface ManualPaymentRequest {
  id: string;
  userId: string;
  purpose: ManualPaymentPurpose;
  amount: number;
  currency: "NGN";
  reference: string;
  packageId: string;
  packageName: string;
  listingId?: string;
  senderName: string;
  transferDate: string;
  receiptUrl?: string;
  receiptKey?: string;
  status: ManualPaymentStatus;
  createdAt: string;
}
function mapPayment(row: any): ManualPaymentRequest {
  return {
    id: row.id, userId: row.user_id, purpose: row.purpose,
    amount: Number(row.amount_minor || 0) / 100, currency: "NGN",
    reference: row.bank_reference || "", packageId: row.package_id, packageName: row.package_name,
    listingId: row.listing_id || undefined, senderName: row.sender_name || "",
    transferDate: row.transfer_date || "", receiptKey: row.receipt_r2_key || undefined,
    status: row.status, createdAt: row.created_at || "",
  };
}

export async function submitManualPaymentRequest(input: Omit<ManualPaymentRequest, "id" | "status" | "createdAt">) {
  const result = await diasApi<{ id: string }>("/api/payment-requests", {
    method: "POST",
    body: jsonBody({
      purpose: input.purpose, amountMinor: Math.round(input.amount * 100), packageId: input.packageId,
      packageName: input.packageName, listingId: input.listingId, senderName: input.senderName,
      transferDate: input.transferDate, bankReference: input.reference, receiptKey: input.receiptKey,
    }),
  });
  return result.id;
}

export function subscribeMyPaymentRequests(userId: string, onChange: (items: ManualPaymentRequest[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ requests: any[] }>("/api/payment-requests");
    return result.requests.map(mapPayment);
  }, onChange, onError, 10000);
}
export function subscribePendingPaymentRequests(onChange: (items: ManualPaymentRequest[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ requests: any[] }>("/api/payment-requests?all=1");
    return result.requests.map(mapPayment).filter(item => item.status === "pending");
  }, onChange, onError, 10000);
}

export async function approveManualPaymentRequest(
  request: ManualPaymentRequest,
  activation: { kind: "promotion"; pkg: PromotionPackage } | { kind: "subscription"; plan: SellerPlanConfig; interval: "monthly" | "annual" },
) {
  const payload = activation.kind === "promotion"
    ? { status: "approved", durationDays: activation.pkg.durationDays }
    : {
        status: "approved", planId: activation.plan.id, planName: activation.plan.name,
        boostsRemaining: activation.plan.monthlyBoosts, listingLimit: activation.plan.listingLimit,
        interval: activation.interval,
      };
  await diasApi(`/api/admin/payment-requests/${encodeURIComponent(request.id)}/review`, { method: "POST", body: jsonBody(payload) });
}
export async function reviewManualPaymentRequest(requestId: string, status: Exclude<ManualPaymentStatus, "pending">, adminNote = "") {
  await diasApi(`/api/admin/payment-requests/${encodeURIComponent(requestId)}/review`, { method: "POST", body: jsonBody({ status, adminNote }) });
}
export async function moderateMarketplaceListing(listingId: string, status: "approved" | "rejected") {
  await diasApi(`/api/admin/listings/${encodeURIComponent(listingId)}/review`, { method: "POST", body: jsonBody({ status }) });
}

export interface SellerVerificationSubmission {
  id: string;
  uid: string;
  fullName: string;
  phone: string;
  address: string;
  profileImage?: string;
  hasDocument?: boolean;
  idType: string;
  idNumber: string;
  profession?: string;
  status: "pending_review" | "approved" | "rejected";
  submittedAt: string;
}
export async function submitSellerVerification(userId: string, details: {
  fullName: string; phone: string; address: string; profileImage?: string;
  idType: string; idNumber: string; country?: string; countryCode?: string;
  profession?: string; bio?: string; documentKey?: string;
}) {
  if (!details.documentKey) throw new Error("Upload your identity document before submitting verification.");
  await diasApi("/api/seller/verification", {
    method: "POST",
    body: jsonBody({
      legalName: details.fullName, phone: details.phone, address: details.address,
      countryCode: details.countryCode || details.country || "NG", profession: details.profession || "",
      bio: details.bio || "", profileImage: details.profileImage || "",
      idType: details.idType, idNumber: details.idNumber, documentKey: details.documentKey,
    }),
  });
}
export function subscribePendingSellerVerifications(onChange: (items: SellerVerificationSubmission[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ submissions: any[] }>("/api/admin/seller-verifications?status=pending_review");
    return result.submissions.map(row => ({
      id: row.id, uid: row.user_id, fullName: row.legal_name, phone: row.phone, address: row.address,
      idType: row.id_type, idNumber: row.id_number, profession: row.profession,
      profileImage: row.photo_url || undefined, documentKey: row.document_r2_key, status: row.status, submittedAt: row.created_at,
    }));
  }, onChange, onError, 10000);
}
export async function reviewSellerVerification(submission: SellerVerificationSubmission, decision: "approved" | "rejected") {
  await diasApi(`/api/admin/seller-verifications/${encodeURIComponent(submission.id)}`, {
    method: "PATCH", body: jsonBody({ status: decision }),
  });
}

export interface PublicPaymentDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  instructions?: string;
}
export async function getPublicPaymentDetails(): Promise<PublicPaymentDetails | null> {
  const result = await diasApi<{ details: PublicPaymentDetails | null }>("/api/payment-details");
  return result.details;
}

export async function updateMarketplaceListing(listingId: string, values: { status?: string; title?: string; description?: string; priceMinor?: number; city?: string; location?: string }) {
  await diasApi(`/api/listings/${encodeURIComponent(listingId)}`, { method: "PATCH", body: jsonBody(values) });
}
export async function deleteMarketplaceListing(listingId: string) {
  await diasApi(`/api/listings/${encodeURIComponent(listingId)}`, { method: "DELETE" });
}
export async function selectFreeSellerPlan() {
  await diasApi("/api/seller/subscription/free", { method: "POST", body: jsonBody({}) });
}

export async function activatePromotionWithSellerCredit(listingId: string, _userId: string, pkg: PromotionPackage) {
  await diasApi(`/api/listings/${encodeURIComponent(listingId)}/promote-credit`, {
    method: "POST", body: jsonBody({ durationDays: pkg.durationDays, packageName: pkg.title }),
  });
}

export function subscribeSellerSubscription(userId: string, onChange: (subscription: Record<string, any> | null) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ subscription: any }>("/api/seller/subscription");
    const row = result.subscription;
    if (!row || row.plan_id === "free") return null;
    return {
      planId: row.plan_id, tier: row.plan_id, name: row.plan_name,
      billingInterval: row.billing_interval, pricePaid: Number(row.price_paid_minor || 0) / 100,
      currency: row.currency || "NGN", listingLimit: Number(row.listing_limit || 5),
      boostsRemaining: Number(row.boosts_remaining || 0), renewalDate: row.expires_at || "",
      status: row.status,
    } as SellerSubscription;
  }, onChange, onError, 15000);
}

function mapMonetizationTransaction(row: any): MonetizationTransaction {
  return {
    id: row.id, sellerId: row.user_id, amount: Number(row.amount_minor || 0) / 100,
    currency: row.currency === "NGN" ? "₦" : row.currency,
    type: row.purpose === "listing_promotion" ? "promotion" : "subscription",
    description: row.description, status: "successful", timestamp: row.confirmed_at,
    invoiceNumber: row.payment_request_id,
  } as MonetizationTransaction;
}
export function subscribePlatformTransactions(onChange: (items: MonetizationTransaction[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ transactions: any[] }>("/api/admin/transactions");
    return result.transactions.map(mapMonetizationTransaction);
  }, onChange, onError, 15000);
}
export function subscribeMyTransactions(userId: string, onChange: (items: MonetizationTransaction[]) => void, onError: (error: Error) => void): Unsubscribe {
  return subscribeByPolling(async () => {
    const result = await diasApi<{ transactions: any[] }>("/api/seller/transactions");
    return result.transactions.map(mapMonetizationTransaction);
  }, onChange, onError, 20000);
}
