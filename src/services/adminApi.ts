import { apiRequest, apiRequestEnvelope, apiUpload } from './api';
import type { Category, Collection } from '../types';
import type {
  AdminAuditLog,
  AdminContactMessage,
  AdminCustomerDetail,
  AdminCustomerSummary,
  AdminDashboardSummary,
  AdminInventoryAdjustInput,
  AdminInventoryMovement,
  AdminInventoryVariant,
  AdminOrderDetail,
  InvoiceInput,
  InvoicePreview,
  TaxInvoiceRecord,
  AdminOrderRecord,
  AdminPaymentRecord,
  AdminProduct,
  AdminProductCreateInput,
  AdminProductStatus,
  AdminCoupon,
  AdminCouponCreateInput,
  AdminCouponRedemption,
  AdminCouponReport,
  AdminCouponStatus,
  AdminCouponUpdateInput,
  AdminNotificationHistory,
  AdminSettings,
  AdminSystemHealth,
  AdminInventorySummary,
  AdminProductUpdateInput,
  AdminReturnRecord,
  AdminReviewRecord,
  AdminShipmentRecord,
  AdminShipmentBaseRecord,
  AdminPaged,
} from '../admin/types';

/**
 * KIEN Sports admin API.
 *
 * Same request layer as the customer API (services/api.ts): same base URL,
 * envelope handling, ApiError parsing, in-memory access token and transparent
 * refresh. Every call is sent with auth: true; the backend independently
 * enforces the ADMIN role for all /admin endpoints.
 */
export const adminApi = {
  dashboard: {
    summary: (signal?: AbortSignal) =>
      apiRequest<AdminDashboardSummary>('/admin/dashboard/summary', { auth: true, signal }),
  },

  taxonomy: {
    createCategory: (body: { name: string; slug: string; description: string; world: Category['world'] }) =>
      apiRequest<Category>('/admin/catalog/categories', { method: 'POST', auth: true, body }),
    createCollection: (body: { name: string; slug: string; description: string }) =>
      apiRequest<Collection>('/admin/catalog/collections', { method: 'POST', auth: true, body }),
  },

  products: {
    list: (
      params: { search?: string; status?: AdminProductStatus; category?: string; page?: number; limit?: number } = {},
      signal?: AbortSignal,
    ) => apiRequestEnvelope<AdminPaged<AdminProduct>>('/admin/catalog/products', { params, auth: true, signal }),
    /** Full product record for the edit form. Accepts the product id or slug. */
    detail: (idOrSlug: string, signal?: AbortSignal) =>
      apiRequest<AdminProduct>(`/admin/catalog/products/${encodeURIComponent(idOrSlug)}`, { auth: true, signal }),
    create: (body: AdminProductCreateInput) =>
      apiRequest<{ id: string; slug: string }>('/admin/products', { method: 'POST', auth: true, body }),
    update: (id: string, body: AdminProductUpdateInput) =>
      apiRequest<{ id: string; slug: string }>(`/admin/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        auth: true,
        body,
      }),
    /** One-click archive (safe alternative to delete for ordered products). */
    archive: (id: string) =>
      apiRequest<{ id: string; slug: string; status: AdminProductStatus }>(`/admin/products/${encodeURIComponent(id)}/archive`, {
        method: 'POST',
        auth: true,
      }),
    /** Hard delete; the backend refuses with 409 when the product has orders. */
    remove: (id: string) =>
      apiRequest<{ id: string; deleted: boolean }>(`/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        auth: true,
      }),
    /** Upload one image; returns the hosted url once storage accepts it. */
    uploadImage: (file: File, onProgress?: (loaded: number, total: number) => void) =>
      apiUpload<{ url: string }>('/admin/images', file, { params: { filename: file.name }, onProgress }),
    /** Upload one image or video; the server detects the type from magic bytes. */
    uploadMedia: (
      file: File,
      onProgress?: (loaded: number, total: number) => void,
    ) =>
      apiUpload<{ url: string; mediaType: 'IMAGE' | 'VIDEO'; publicId: string; resourceType: string; format: string }>(
        '/admin/media',
        file,
        { params: { filename: file.name }, onProgress },
      ),
  },

  inventory: {
    list: (
      params: { search?: string; filter?: 'low' | 'out'; page?: number; limit?: number } = {},
      signal?: AbortSignal,
    ) => apiRequestEnvelope<AdminPaged<AdminInventoryVariant>>('/admin/inventory', { params, auth: true, signal }),
    /** Overview metrics for the page header. No valuation: the catalogue has
     *  no cost prices, so retail-price "inventory value" would be invented. */
    summary: (signal?: AbortSignal) =>
      apiRequest<AdminInventorySummary>('/admin/inventory/summary', { auth: true, signal }),
    movements: (params: { sku?: string; page?: number; limit?: number } = {}, signal?: AbortSignal) =>
      apiRequestEnvelope<AdminPaged<AdminInventoryMovement>>('/admin/inventory/movements', { params, auth: true, signal }),
    lowStock: () => apiRequest<{ sku: string; product: string; availableQty: number; threshold: number }[]>('/admin/inventory/low-stock', { auth: true }),
    adjust: (body: AdminInventoryAdjustInput) =>
      apiRequest<{ sku: string; availableQty: number }>('/admin/inventory/adjust', { method: 'POST', auth: true, body }),
  },

  coupons: {
    list: (
      params: { search?: string; status?: AdminCouponStatus | 'ALL'; sort?: 'createdAt' | 'code' | 'usage' | 'expiresAt'; page?: number; limit?: number } = {},
      signal?: AbortSignal,
    ) => apiRequestEnvelope<AdminPaged<AdminCoupon>>('/admin/coupons', { params, auth: true, signal }),
    detail: (id: string, signal?: AbortSignal) =>
      apiRequest<AdminCoupon>(`/admin/coupons/${encodeURIComponent(id)}`, { auth: true, signal }),
    create: (body: AdminCouponCreateInput) =>
      apiRequest<{ id: string; code: string }>('/admin/coupons', { method: 'POST', auth: true, body }),
    update: (id: string, body: AdminCouponUpdateInput) =>
      apiRequest<{ id: string; code: string }>(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'PATCH', auth: true, body }),
    setActivation: (id: string, isActive: boolean) =>
      apiRequest<{ id: string; code: string; isActive: boolean }>(`/admin/coupons/${encodeURIComponent(id)}/${isActive ? 'enable' : 'disable'}`, { method: 'POST', auth: true }),
    usage: (id: string, params: { page?: number; limit?: number } = {}, signal?: AbortSignal) =>
      apiRequestEnvelope<AdminPaged<AdminCouponRedemption>>(`/admin/coupons/${encodeURIComponent(id)}/usage`, { params, auth: true, signal }),
    report: (id: string, signal?: AbortSignal) =>
      apiRequest<AdminCouponReport>(`/admin/coupons/${encodeURIComponent(id)}/report`, { auth: true, signal }),
  },

  settings: {
    get: (signal?: AbortSignal) => apiRequest<AdminSettings>('/admin/settings', { auth: true, signal }),
    /** Partial per-section patch; the backend validates strictly and audits. */
    update: (body: Partial<AdminSettings>) =>
      apiRequest<AdminSettings>('/admin/settings', { method: 'PATCH', auth: true, body }),
    sendTestEmail: (to: string) =>
      apiRequest<{ accepted: boolean; error: string | null }>('/admin/settings/test-email', { method: 'POST', auth: true, body: { to } }),
    systemHealth: (signal?: AbortSignal) =>
      apiRequest<AdminSystemHealth>('/admin/settings/system-health', { auth: true, signal }),
    notificationHistory: (params: { page?: number; limit?: number } = {}, signal?: AbortSignal) =>
      apiRequestEnvelope<AdminNotificationHistory>('/admin/settings/notification-history', { params, auth: true, signal }),
  },

  orders: {
    list: (params: { status?: string; page?: number; limit?: number } = {}, signal?: AbortSignal) =>
      apiRequestEnvelope<AdminPaged<AdminOrderRecord>>('/admin/orders', { params, auth: true, signal }),
    detail: (orderNumber: string, signal?: AbortSignal) =>
      apiRequest<AdminOrderDetail>(`/admin/orders/${encodeURIComponent(orderNumber)}`, { auth: true, signal }),
    previewInvoice: (orderNumber: string, body: InvoiceInput) =>
      apiRequest<InvoicePreview>(`/admin/orders/${encodeURIComponent(orderNumber)}/invoice/preview`, { method: 'POST', auth: true, body }),
    issueInvoice: (orderNumber: string, body: InvoiceInput) =>
      apiRequest<TaxInvoiceRecord>(`/admin/orders/${encodeURIComponent(orderNumber)}/invoice`, { method: 'POST', auth: true, body }),
    transition: (orderNumber: string, body: { toStatus: string; note?: string }) =>
      apiRequest<{ orderNumber: string; status: string }>(`/admin/orders/${encodeURIComponent(orderNumber)}/transition`, {
        method: 'POST',
        auth: true,
        body,
      }),
  },

  customers: {
    list: (params: { search?: string; page?: number; limit?: number } = {}, signal?: AbortSignal) =>
      apiRequestEnvelope<AdminPaged<AdminCustomerSummary>>('/admin/customers', { params, auth: true, signal }),
    detail: (id: string, signal?: AbortSignal) =>
      apiRequest<AdminCustomerDetail>(`/admin/customers/${encodeURIComponent(id)}`, { auth: true, signal }),
  },

  payments: {
    list: (params: { status?: string; page?: number; limit?: number } = {}, signal?: AbortSignal) =>
      apiRequestEnvelope<AdminPaged<AdminPaymentRecord>>('/admin/payments', { params, auth: true, signal }),
  },

  shipments: {
    prepare: (orderNumber: string) =>
      apiRequest<{ shipment: AdminShipmentBaseRecord }>(`/admin/shipping/orders/${encodeURIComponent(orderNumber)}/shiprocket/prepare`, { method: 'POST', auth: true }),
    pack: (id: string, body: { packagingWeightGrams: number; lengthCm: number; widthCm: number; heightCm: number }) =>
      apiRequest<AdminShipmentBaseRecord>(`/admin/shipments/${encodeURIComponent(id)}/package`, { method: 'PATCH', auth: true, body }),
    quotes: (id: string) =>
      apiRequest<{ id: number; name: string; rate: number | null; etd: string | null }[]>(`/admin/shipments/${encodeURIComponent(id)}/shiprocket/quotes`, { auth: true }),
    create: (orderNumber: string) =>
      apiRequest<{ shipment: AdminShipmentBaseRecord }>(`/admin/shipping/orders/${encodeURIComponent(orderNumber)}/shiprocket/create`, { method: 'POST', auth: true }),
    action: (id: string, body: { action: 'AWB'; courierId: number } | { action: 'PICKUP' | 'LABEL' | 'MANIFEST' }) =>
      apiRequest<AdminShipmentBaseRecord>(`/admin/shipments/${encodeURIComponent(id)}/shiprocket/action`, { method: 'POST', auth: true, body }),
    list: (params: { status?: string; page?: number; limit?: number } = {}, signal?: AbortSignal) =>
      apiRequestEnvelope<AdminPaged<AdminShipmentRecord>>('/admin/shipments', { params, auth: true, signal }),
    update: (id: string, body: { carrier?: string; trackingNumber?: string; status?: string }) =>
      apiRequest<AdminShipmentRecord>(`/admin/shipments/${encodeURIComponent(id)}`, { method: 'PATCH', auth: true, body }),
  },

  returns: {
    list: (params: { status?: string } = {}, signal?: AbortSignal) =>
      apiRequest<AdminReturnRecord[]>('/admin/returns', { params, auth: true, signal }),
    refund: (id: string, action: 'prepare' | 'gateway/process' | 'gateway/reconcile' | 'gateway/attach-provider-id' | 'manual/confirm', body?: { providerRefundId?: string; method?: 'UPI' | 'BANK_TRANSFER'; transactionReference?: string }) =>
      apiRequest<{ status: string }>(`/admin/returns/${encodeURIComponent(id)}/refund/${action}`, { method: 'POST', auth: true, body }),
    update: (id: string, body: { status: string }) =>
      apiRequest<AdminReturnRecord>(`/admin/returns/${encodeURIComponent(id)}`, { method: 'PATCH', auth: true, body }),
  },

  reviews: {
    list: (params: { status?: string } = {}, signal?: AbortSignal) =>
      apiRequest<AdminReviewRecord[]>('/admin/reviews', { params, auth: true, signal }),
    moderate: (id: string, body: { status: 'APPROVED' | 'REJECTED'; note?: string }) =>
      apiRequest<{ id: string; moderationStatus: string }>(`/admin/reviews/${encodeURIComponent(id)}/moderate`, {
        method: 'PATCH',
        auth: true,
        body,
      }),
  },

  contact: {
    list: (params: { status?: string } = {}, signal?: AbortSignal) =>
      apiRequest<AdminContactMessage[]>('/admin/contact', { params, auth: true, signal }),
    update: (id: string, body: { status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' }) =>
      apiRequest<AdminContactMessage>(`/admin/contact/${encodeURIComponent(id)}`, { method: 'PATCH', auth: true, body }),
  },

  newsletter: {
    list: (signal?: AbortSignal) =>
      apiRequest<{ email: string; createdAt: string }[]>('/admin/newsletter/subscribers', { auth: true, signal }),
  },

  auditLogs: {
    list: (page = 1, signal?: AbortSignal) =>
      apiRequestEnvelope<{ data: AdminAuditLog[]; page: number }>('/admin/audit-logs', { params: { page }, auth: true, signal }),
  },
};
