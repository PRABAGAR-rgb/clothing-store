import { apiRequest } from '@/services/apiClient';
import type {
  AdminCollection,
  AdminCustomer,
  AdminDateRange,
  AdminOffer,
  AdminOrder,
  AdminOverviewPayload,
  AdminProductRecord,
  AdminStoreSection,
  AnalyticsReportPayload,
  CustomerAccountStatus,
  OrderFulfillmentStatus,
  PriceAuditEntry,
} from '@/types/admin';

export function getOfferStatus(offer: AdminOffer, refDate = new Date().toISOString().slice(0, 10)) {
  if (refDate < offer.startDate) return 'Scheduled' as const;
  if (refDate > offer.endDate) return 'Expired' as const;
  return 'Active' as const;
}

export const adminService = {
  getOverview(dateRange: AdminDateRange = '30d'): Promise<AdminOverviewPayload> {
    return apiRequest(`/admin/analytics/overview?range=${dateRange}`);
  },
  listProducts(): Promise<AdminProductRecord[]> {
    return apiRequest('/admin/products');
  },
  getProductById(id: string): Promise<AdminProductRecord | null> {
    return apiRequest(`/admin/products/${encodeURIComponent(id)}`);
  },
  saveProduct(product: AdminProductRecord): Promise<AdminProductRecord> {
    return apiRequest(`/admin/products/${encodeURIComponent(product.id)}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    });
  },
  async setProductArchived(productId: string, archived: boolean): Promise<AdminProductRecord[]> {
    return apiRequest(`/admin/products/${encodeURIComponent(productId)}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ archived }),
    });
  },
  listCollections(): Promise<AdminCollection[]> {
    return apiRequest('/admin/collections');
  },
  saveCollection(collection: AdminCollection): Promise<AdminCollection[]> {
    return apiRequest(`/admin/collections/${encodeURIComponent(collection.id)}`, {
      method: 'PUT',
      body: JSON.stringify(collection),
    });
  },
  deleteCollection(collectionId: string): Promise<AdminCollection[]> {
    return apiRequest(`/admin/collections/${encodeURIComponent(collectionId)}`, { method: 'DELETE' });
  },
  listStoreSections(): Promise<AdminStoreSection[]> {
    return apiRequest('/admin/sections');
  },
  saveStoreSection(section: AdminStoreSection): Promise<AdminStoreSection[]> {
    return apiRequest(`/admin/sections/${encodeURIComponent(section.id)}`, {
      method: 'PUT',
      body: JSON.stringify(section),
    });
  },
  listOffers(): Promise<AdminOffer[]> {
    return apiRequest('/admin/offers');
  },
  saveOffer(offer: AdminOffer): Promise<AdminOffer[]> {
    return apiRequest(`/admin/offers/${encodeURIComponent(offer.id)}`, {
      method: 'PUT',
      body: JSON.stringify(offer),
    });
  },
  deleteOffer(offerId: string): Promise<AdminOffer[]> {
    return apiRequest(`/admin/offers/${encodeURIComponent(offerId)}`, { method: 'DELETE' });
  },
  listPriceAudit(): Promise<PriceAuditEntry[]> {
    return apiRequest('/admin/price-audit');
  },
  applyPriceUpdates(
    updates: Array<{ productId: string; newRegularPrice: number; newSalePrice: number | null; reason: string }>,
    _adminName: string,
  ): Promise<{ products: AdminProductRecord[]; audit: PriceAuditEntry[] }> {
    return apiRequest('/admin/prices', { method: 'POST', body: JSON.stringify({ updates }) });
  },
  listOrders(): Promise<AdminOrder[]> {
    return apiRequest('/admin/orders');
  },
  updateOrderFulfillment(orderId: string, fulfillmentStatus: OrderFulfillmentStatus): Promise<AdminOrder[]> {
    return apiRequest(`/admin/orders/${encodeURIComponent(orderId)}/fulfillment`, {
      method: 'PATCH',
      body: JSON.stringify({ fulfillmentStatus }),
    });
  },
  listCustomers(): Promise<AdminCustomer[]> {
    return apiRequest('/admin/customers');
  },
  updateCustomerStatus(customerId: string, status: CustomerAccountStatus): Promise<AdminCustomer[]> {
    return apiRequest(`/admin/customers/${encodeURIComponent(customerId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  getAnalyticsReport(dateRange: AdminDateRange = '30d', categoryFilter = 'all'): Promise<AnalyticsReportPayload> {
    return apiRequest(`/admin/analytics/report?range=${dateRange}&category=${encodeURIComponent(categoryFilter)}`);
  },
  uploadImage(file: File): Promise<{ id: string; url: string; fileName: string; mimeType: string; fileSize: number; storageMode: 'saved' }> {
    const form = new FormData();
    form.append('file', file);
    return apiRequest('/admin/uploads', { method: 'POST', body: form });
  },
};
