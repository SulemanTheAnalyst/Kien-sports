/**
 * Types for the KIEN Sports admin panel.
 *
 * All data comes from the real backend; money values are rupee integers
 * unless a field is explicitly suffixed with Paise (raw Prisma records
 * returned by some admin endpoints store paise and are converted at display
 * time).
 */

export interface AdminPaged<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

// ---- Dashboard ----

export interface AdminDashboardSummary {
  orders: {
    total: number;
    byStatus: Record<string, number>;
    pendingFulfilment: number;
  };
  products: { total: number; active: number; lowStockCount: number };
  customers: { total: number };
  /**
   * grossSales  = sum of order totals with paymentStatus PAID, excluding
   *               CANCELLED orders. Pending/failed/COD-unpaid excluded.
   * refundsTotal= sum of PROCESSED refunds.
   * netSales    = grossSales - refundsTotal.
   */
  sales: { grossSales: number; refundsTotal: number; netSales: number; paidOrders: number };
  recentOrders: {
    orderNumber: string;
    email: string;
    status: string;
    paymentStatus: string;
    total: number;
    createdAt: string;
  }[];
  bestSellers: {
    productId: string | null;
    productName: string;
    productSlug: string | null;
    sku: string | null;
    unitsSold: number;
    revenue: number;
  }[];
  salesByDay: { date: string; orders: number; revenue: number }[];
  lowStockItems: { sku: string; product: string; availableQty: number; threshold: number }[];
}

// ---- Products ----

export type AdminProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export interface AdminProductVariant {
  id: string;
  sku: string;
  colorName: string;
  colorHex: string;
  size: string | null;
  /** Rupee price override; null = inherits product price. */
  price: number | null;
  isActive: boolean;
  inventory: {
    availableQty: number;
    reservedQty: number;
    soldQty: number;
    lowStockThreshold: number;
    updatedAt: string;
  } | null;
}

export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  status: AdminProductStatus;
  price: number;
  compareAtPrice: number | null;
  categorySlug: string;
  categoryName: string;
  categoryWorld: string;
  collectionSlug: string | null;
  collectionName: string | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  dimensions: string | null;
  weightGrams: number | null;
  hsnCode?: string | null;
  gstRateBps?: number | null;
  capacity: string | null;
  materials: string[];
  tags: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  images: ({ id: string; url: string; alt: string | null; colorName: string | null; sortOrder: number; mediaType: 'IMAGE' | 'VIDEO'; publicId: string | null; resourceType: string | null; format: string | null })[];
  features: { id: string; title: string; description: string; icon: string | null; sortOrder: number }[];
  variants: AdminProductVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductVariantInput {
  sku: string;
  colorName: string;
  colorHex: string;
  size?: string | null;
  price?: number;
  inventoryQty?: number;
}

export interface AdminProductCreateInput {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  categorySlug: string;
  collectionSlug?: string | null;
  status: AdminProductStatus;
  price: number;
  compareAtPrice?: number | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  dimensions?: string | null;
  weightGrams?: number | null;
  hsnCode?: string | null;
  gstRateBps?: number | null;
  capacity?: string | null;
  materials: string[];
  tags: string[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  images: Omit<AdminProductImageInput, 'id'>[];
  features: { title: string; description: string; icon?: string }[];
  variants: AdminProductVariantInput[];
}

export interface AdminProductImageInput {
  /** Existing ProductImage id: keep + update + reorder. Absent = create new. */
  id?: string;
  url: string;
  alt?: string | null;
  colorName?: string | null;
  mediaType?: 'IMAGE' | 'VIDEO';
  publicId?: string | null;
  resourceType?: string | null;
  format?: string | null;
}

export interface AdminProductFeatureInput {
  /** Existing ProductFeature id: keep + update + reorder. Absent = create new. */
  id?: string;
  title: string;
  description: string;
  icon?: string | null;
}

export type AdminProductUpdateInput = Partial<Omit<AdminProductCreateInput, 'images' | 'features' | 'variants'>> & {
  /**
   * Full replacement semantics: entries with an id are updated and re-ordered
   * by array position, entries without an id are created, and existing rows
   * whose ids are missing from the array are deleted (one atomic transaction).
   * Variants are not editable via PATCH; inventory stays in the inventory workflow.
   */
  images?: AdminProductImageInput[];
  features?: AdminProductFeatureInput[];
};

// ---- Inventory ----

export interface AdminInventoryVariant {
  id: string;
  productId: string;
  sku: string;
  colorName: string;
  colorHex: string;
  size: string | null;
  pricePaise: number | null;
  isActive: boolean;
  product: { id: string; name: string; slug: string; status: string; image: string | null };
  inventory: {
    variantId: string;
    availableQty: number;
    reservedQty: number;
    soldQty: number;
    lowStockThreshold: number;
    updatedAt: string;
  } | null;
}

export interface AdminInventorySummary {
  totalItems: number;
  unitsInStock: number;
  unitsReserved: number;
  lowStockItems: number;
  outOfStockItems: number;
}

export interface AdminInventoryMovement {
  id: string;
  variantId: string;
  deltaQty: number;
  type: string;
  reference: string | null;
  actorId: string | null;
  /** Resolved admin email for auditability (null for system actors). */
  actorEmail?: string | null;
  createdAt: string;
  /** Flat fields (older API shape). */
  sku?: string | null;
  product?: string | null;
  /** Nested shape the movement table renders. Always present in current API. */
  variant: { sku: string; product: { name: string } };
}

export interface AdminInventoryAdjustInput {
  sku: string;
  deltaQty: number;
  type: 'RESTOCK' | 'ADJUST';
  reason?: string;
}

// ---- Orders (raw Prisma records; *Paise fields) ----

export interface AdminOrderItemRecord {
  id: string;
  orderId: string;
  variantId: string | null;
  productName: string;
  productSlug: string;
  sku: string;
  colorName: string;
  size: string | null;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
  discountPaise?: number | null;
  hsnCode?: string | null;
  gstRateBps?: number | null;
}

export interface AdminPaymentBaseRecord {
  id: string;
  orderId: string;
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  method: string;
  purpose?: 'ORDER_PAYMENT' | 'COD_DEPOSIT' | 'COD_BALANCE';
  amountPaise: number;
  status: string;
  webhookVerifiedAt: string | null;
  createdAt: string;
}

export interface AdminShipmentBaseRecord {
  id: string;
  provider?: string | null;
  shiprocketOrderId?: string | null;
  shiprocketShipmentId?: string | null;
  shiprocketReference?: string | null;
  shiprocketCreateStatus?: string;
  shiprocketAction?: string | null;
  shiprocketActionStatus?: string | null;
  shiprocketActionError?: string | null;
  shiprocketAwbCode?: string | null;
  shiprocketCourierName?: string | null;
  shiprocketPickupScheduledAt?: string | null;
  shiprocketPickupRequestedAt?: string | null;
  shiprocketLabelUrl?: string | null;
  shiprocketManifestUrl?: string | null;
  productWeightGrams?: number | null;
  packagingWeightGrams?: number | null;
  weightGrams?: number | null;
  lengthCm?: string | number | null;
  widthCm?: string | number | null;
  heightCm?: string | number | null;
  packageVerifiedAt?: string | null;
  orderId: string;
  carrier: string | null;
  trackingNumber: string | null;
  status: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

export interface AdminOrderRecord {
  id: string;
  paymentMode?: "PREPAID" | "COD";
  codChargePaise?: number;
  couponCode?: string | null;
  codDepositPaise?: number;
  codBalancePaise?: number;
  orderNumber: string;
  userId: string | null;
  email: string;
  status: string;
  paymentStatus: string;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  taxPaise: number;
  totalPaise: number;
  shippingAddress: Record<string, unknown>;
  placedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: AdminOrderItemRecord[];
  payments: AdminPaymentBaseRecord[];
  shipments: AdminShipmentBaseRecord[];
}

export interface AdminOrderStatusEvent {
  id: string;
  orderId: string;
  fromStatus: string;
  toStatus: string;
  note: string | null;
  actorId: string | null;
  createdAt: string;
}

export interface AdminReturnRequestRecord {
  id: string;
  orderId: string;
  orderItemId: string;
  userId: string | null;
  reason: string;
  status: string;
  refundAmountPaise: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrderDetail extends AdminOrderRecord {
  taxInvoice?: TaxInvoiceRecord | null;
  statusEvents: AdminOrderStatusEvent[];
  returnRequests: AdminReturnRequestRecord[];
  user: { id: string; email: string | null; firstName: string; lastName: string } | null;
}

// ---- Customers ----

export interface AdminCustomerSummary {
  id: string;
  email: string | null;
  firstName: string;
  lastName: string;
  phone: string | null;
  emailVerified: boolean;
  isActive: boolean;
  roles: string[];
  totalOrders: number;
  paidOrders: number;
  lifetimeValue: number;
  createdAt: string;
}

export interface AdminCustomerDetail {
  id: string;
  email: string | null;
  firstName: string;
  lastName: string;
  phone: string | null;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  roles: string[];
  addresses: {
    id: string;
    label: string;
    firstName: string;
    lastName: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string;
    pincode: string;
    phone: string;
    isDefault: boolean;
  }[];
  orders: {
    orderNumber: string;
    status: string;
    paymentStatus: string;
    total: number;
    createdAt: string;
  }[];
}

// ---- Payments / shipments / returns ----

export interface AdminPaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  orderEmail: string;
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  method: string;
  amount: number;
  status: string;
  webhookVerifiedAt: string | null;
  createdAt: string;
}

export interface AdminShipmentRecord extends AdminShipmentBaseRecord {
  order: { orderNumber: string; email: string; status: string };
}

export interface AdminRefundRecord {
  id: string;
  returnRequestId: string;
  provider: string;
  providerRefundId: string | null;
  amountPaise: number;
  status: string;
  createdAt: string;
}

export interface AdminReturnRecord {
  id: string;
  orderId: string;
  orderItemId: string;
  userId: string | null;
  reason: string;
  status: string;
  refundAmountPaise: number;
  createdAt: string;
  updatedAt: string;
  order: {
    orderNumber: string;
    items: AdminOrderItemRecord[];
  };
  quantity: number;
  refunds: AdminRefundRecord[];
  paymentRefund: { id: string; amountPaise: number; provider: string; providerRefundId: string | null; status: string; errorMessage: string | null } | null;
  manualRefund: { id: string; amountPaise: number; status: string; method: string; transactionReference: string | null } | null;
}

// ---- Reviews / contact / newsletter / audit ----

export interface AdminReviewRecord {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  title: string | null;
  body: string;
  isVerifiedPurchase: boolean;
  moderationStatus: string;
  publishedAt: string | null;
  createdAt: string;
  product: { name: string; slug: string };
  user: { email: string | null; phone: string | null; firstName: string };
}

export interface AdminContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  diff: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
}

// ---- Coupons ----

export type AdminCouponDiscountType = 'PERCENT' | 'FIXED' | 'FREE_SHIPPING';
export type AdminCouponStatus = 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED';

export interface AdminCoupon {
  id: string;
  code: string;
  internalName: string;
  publicDescription: string | null;
  discountType: AdminCouponDiscountType;
  /** Whole percent for PERCENT; rupees for FIXED/FREE_SHIPPING. */
  discountValue: number;
  minimumOrderRupees: number;
  maximumDiscountRupees: number | null;
  startsAt: string;
  expiresAt: string | null;
  isActive: boolean;
  isPublic: boolean;
  displayPriority: number;
  promoHeadline: string | null;
  totalUsageLimit: number | null;
  perCustomerUsageLimit: number | null;
  firstOrderOnly: boolean;
  timesUsed: number;
  status: AdminCouponStatus;
  createdAt: string;
  updatedAt: string;
  products: { productId: string; name: string; slug: string }[];
}

export interface AdminCouponCreateInput {
  code: string;
  internalName: string;
  publicDescription?: string | null;
  discount: { discountType: AdminCouponDiscountType; discountValue: number };
  minimumOrderRupees?: number;
  maximumDiscountRupees?: number | null;
  startsAt: string;
  expiresAt?: string | null;
  isActive?: boolean;
  isPublic?: boolean;
  displayPriority?: number;
  promoHeadline?: string | null;
  totalUsageLimit?: number | null;
  perCustomerUsageLimit?: number | null;
  firstOrderOnly?: boolean;
  productIds?: string[];
}

export type AdminCouponUpdateInput = Partial<Omit<AdminCouponCreateInput, 'code'>>;

export interface AdminCouponRedemption {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  email: string;
  discountRupees: number;
  createdAt: string;
  releasedAt: string | null;
  releasedReason: string | null;
  status: 'REDEEMED' | 'RELEASED';
}

export interface AdminCouponReport {
  code: string;
  totalRedemptions: number;
  activeRedemptions: number;
  releasedRedemptions: number;
  totalDiscountGivenRupees: number;
  paidOrders: number;
  revenueFromPaidOrdersRupees: number;
}

// ---- Settings ----

export interface AdminSettings {
  general: {
    brandName: string;
    registeredCompanyName: string;
    logoUrl: string;
    supportEmail: string;
    supportPhone: string;
    websiteUrl: string;
    businessAddress: string;
    currency: string;
    timezone: string;
    taxRegistration: string;
  };
  orders: {
    sendOrderConfirmationEmails: boolean;
    sendBusinessOrderAlerts: boolean;
    sendDispatchEmails: boolean;
    orderPrepTimeDays: number;
    returnProcessingDays: number;
    cancellationPolicyNote: string;
  };
  inventory: {
    lowStockThresholdDefault: number;
    lowStockEmailAlerts: boolean;
    outOfStockPurchaseRestricted: boolean;
    adjustmentReasonRequired: boolean;
    alertRecipientsEmail: string;
  };
  checkout: {
    codEnabled: boolean;
    prepaidEnabled: boolean;
    codMinOrderRupees: number;
    codMaxOrderRupees: number;
    flatShippingRupees: number;
    freeShippingThresholdRupees: number;
  };
  shippingReturns: {
    shippingPolicy: string;
    handlingTimeDays: number;
    returnWindowDays: number;
    returnEligibilityRules: string;
    sendReturnRequestNotifications: boolean;
    refundProcessingDays: number;
  };
  notifications: {
    businessNotificationEmail: string;
    supportEmail: string;
    notifyNewOrder: boolean;
    notifyPaymentFailure: boolean;
    notifyLowStock: boolean;
    notifyContactForm: boolean;
    notifyReturnRequest: boolean;
    notifyCartActivity: boolean;
    cartActivityWindowMinutes: number;
    sendCustomerOrderEmails: boolean;
  };
}

export interface AdminSystemHealth {
  api: {
    status: string;
    environment: string;
  };
  database: {
    status: string;
  };
  email: {
    status: string;
    sendingConfigured: boolean;
    inboundConfigured: boolean;
    issues: string[];
    note?: string;
    lastSuccessfulSendAt: string | null;
  };
  payments: {
    provider: string;
    status: string;
    note?: string;
  };
  productMediaStorage: {
    status: string;
    note?: string;
  };
  shippingProvider: {
    status: string;
    note: string;
  };
  backups: {
    status: string;
    note: string;
  };
  businessNotificationEmail: {
    status: string;
    source: string;
  };
}

export interface AdminNotificationHistoryEvent {
  id: string;
  type: string;
  status: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  sentAt: string | null;
}

export interface AdminNotificationHistory {
  /** Outbox rows come directly in `data` (backend envelope style). */
  data: AdminNotificationHistoryEvent[];
  page: number;
  limit: number;
  total: number;
  summary: {
    lastSuccessfulSendAt: string | null;
    lastError: { error: string; at: string; type: string } | null;
  };
}

export interface InvoiceClassification { hsnCode: string; gstRateBps: number }
export interface InvoiceInput {
  items: Array<InvoiceClassification & { itemId: string }>;
  shipping?: InvoiceClassification;
  codCharge?: InvoiceClassification;
  confirmed: true;
  previewHash?: string;
  firstSequence?: number;
}
export interface InvoiceTaxAmounts {
  taxablePaise: number; taxPaise: number; cgstPaise: number; sgstPaise: number;
  utgstPaise: number; igstPaise: number;
}
export interface InvoiceLine extends InvoiceClassification, InvoiceTaxAmounts {
  name: string; sku: string; variant: string; quantity: number; uqc: string;
  unitPricePaise: number; discountPaise: number; grossPaise: number;
}
export interface TaxInvoiceSnapshot extends InvoiceTaxAmounts {
  version: number;
  seller: { name: string; address: string; gstin: string; stateCode: string; state: string; website: string; supportEmail: string; supportPhone: string };
  buyer: { firstName: string; lastName: string; line1: string; line2: string; city: string; state: string; stateCode: string; pincode: string; phone: string };
  placeOfSupply: { state: string; stateCode: string };
  reverseCharge: boolean;
  orderNumber: string; orderDate: string; lines: InvoiceLine[];
  subtotalPaise: number; discountPaise: number; shippingPaise: number; codChargePaise: number; totalPaise: number;
  payment: { mode: 'PREPAID' | 'COD'; status: string; onlinePaise: number; collectedPaise: number; duePaise: number };
  returns: { windowDays: number; eligibility: string; cancellation: string };
}
export interface TaxInvoiceRecord {
  id: string; orderId: string; invoiceNumber: string; financialYear: string; sequence: number;
  issuedAt: string; snapshot: TaxInvoiceSnapshot;
}
export interface InvoicePreview { snapshot: TaxInvoiceSnapshot; previewHash: string }
