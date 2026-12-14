import type {
  MenswearCategorySlug,
  ProductColor,
  ProductFit,
  ProductSize,
  WatchDetails,
} from '@/types/product';

export type AdminRole = 'Store Director' | 'Catalog Merchandiser';

export type AdminDateRange = '7d' | '30d' | '90d' | 'ytd';

export type OrderPaymentStatus = 'Paid' | 'Pending' | 'COD Due' | 'Refunded';
export type OrderFulfillmentStatus =
  | 'Unfulfilled'
  | 'Packing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type InventoryAlertLevel = 'Healthy' | 'Low Stock' | 'Out of Stock';

export interface AdminProductImage {
  id: string;
  url: string;
  alt: string;
  isPrimary?: boolean;
  fileName?: string;
  storageMode: 'saved' | 'local-preview' | 'remote';
  mimeType?: string;
  fileSize?: number;
}

export interface VariantStockRow {
  sku: string;
  color: string;
  size: string;
  price?: number;
  salePrice?: number | null;
  stock: number;
  available?: boolean;
}

export interface AdminProductRecord {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  category: MenswearCategorySlug;
  categoryLabel: string;
  collectionIds: string[];
  price: number;
  salePrice: number | null;
  currency: 'INR';
  fabric: string;
  fit: ProductFit;
  careInstructions: string[];
  sizeNotes?: string;
  weightGrams?: number | null;
  shippingSummary?: string;
  tags?: string[];
  featured?: boolean;
  watchDetails?: WatchDetails | null;
  colors: ProductColor[];
  sizes: ProductSize[];
  imageUrl: string;
  galleryImages?: AdminProductImage[];
  variantStock: VariantStockRow[];
  visibility: 'Visible' | 'Hidden';
  availabilityStatus: 'Available' | 'Draft' | 'Archived';
  archived: boolean;
  salesCount: number;
  updatedAt: string;
}

export interface AdminCollection {
  id: string;
  slug: string;
  title: string;
  description: string;
  imageUrl: string;
  featured: boolean;
  productIds: string[];
  updatedAt: string;
}

export interface AdminStoreSection {
  id: string;
  key: 'announcement' | 'hero' | 'featured-collections' | 'new-arrivals' | 'best-sellers';
  label: string;
  heading: string;
  subheading: string;
  ctaLabel: string;
  ctaTarget: string;
  supportsCta?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  imageFileName?: string;
  imageStorageMode?: 'asset' | 'saved' | 'local-preview' | 'remote';
  published: boolean;
  maxItems?: number;
  updatedAt: string;
}

export type OfferDiscountType = 'percentage' | 'fixed';
export type OfferStatus = 'Active' | 'Scheduled' | 'Expired';
export type OfferScope = 'all' | 'collections' | 'products';

export interface AdminOffer {
  id: string;
  name: string;
  code: string;
  discountType: OfferDiscountType;
  discountValue: number;
  startDate: string;
  endDate: string;
  scope: OfferScope;
  eligibleIds: string[];
  minPurchase: number | null;
  usageCount: number;
}

export interface PriceAuditEntry {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  adminName: string;
  timestamp: string;
  previousRegularPrice: number;
  newRegularPrice: number;
  previousSalePrice: number | null;
  newSalePrice: number | null;
  reason: string;
}

export interface AdminOrderLineItem {
  productName: string;
  sku?: string;
  color: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  placedAt: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingAddress: string;
  items: AdminOrderLineItem[];
  subtotal: number;
  codFeeRs: number;
  paymentMethod: 'UPI' | 'Net Banking' | 'Cash on Delivery';
  paymentStatus: OrderPaymentStatus;
  fulfillmentStatus: OrderFulfillmentStatus;
}

export type CustomerAccountStatus = 'Active' | 'VIP' | 'Suspended';

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  status: CustomerAccountStatus;
  joinedAt: string;
  orderCount: number;
  lifetimeSpend: number;
}

export interface CatalogChangeEvent {
  id: string;
  summary: string;
  actor: string;
  timestamp: string;
  area: 'Products' | 'Collections' | 'Pricing' | 'Store Sections' | 'Offers';
}

export interface AdminMetric {
  id: string;
  label: string;
  value: string;
  delta: string;
  deltaTrend: 'up' | 'down' | 'neutral';
  helperText: string;
}

export interface AdminOverviewPayload {
  dateRange: AdminDateRange;
  storefrontStatus: string;
  metrics: AdminMetric[];
  bestSellingProducts: Array<{
    id: string;
    name: string;
    category: string;
    unitsSold: number;
    revenue: number;
  }>;
  lowStockProducts: Array<{
    productId: string;
    sku: string;
    name: string;
    category: string;
    remainingUnits: number;
    level: InventoryAlertLevel;
  }>;
  recentOrders: AdminOrder[];
  recentCatalogChanges: CatalogChangeEvent[];
}

export interface AnalyticsReportPayload {
  dateRange: AdminDateRange;
  isSampleData: boolean;
  totalSales: number;
  totalOrders: number;
  averageOrderValue: number;
  totalDiscountsGranted: number;
  trendPoints: Array<{ label: string; sales: number; orders: number }>;
  categoryBreakdown: Array<{ category: string; revenue: number; units: number }>;
  collectionBreakdown: Array<{ collection: string; revenue: number; orders: number }>;
  topProducts: Array<{ name: string; sku: string; units: number; revenue: number }>;
  lowPerformingProducts: Array<{ name: string; sku: string; units: number; stock: number }>;
  offerPerformance: Array<{
    name: string;
    code: string;
    status: OfferStatus;
    usageCount: number;
    estimatedDiscountTotal: number;
  }>;
  inventorySummary: Array<{
    name: string;
    sku: string;
    totalStock: number;
    level: InventoryAlertLevel;
  }>;
}
