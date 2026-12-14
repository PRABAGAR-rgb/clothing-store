import { apiRequest } from '@/services/apiClient';
import {
  extractAvailableFacets,
  filterProducts,
  sortProducts,
} from '@/services/catalogFilterUtils';
import type { AdminCollection, AdminOffer } from '@/types/admin';
import type { CollectionQueryParams, CollectionQueryResult } from '@/types/filters';
import type { Product, ProductReview, ProductSize } from '@/types/product';
import type { StorefrontHomePayload } from '@/types/storefront';

interface CollectionResponse extends AdminCollection {
  products: Product[];
}

export interface CartPayload {
  items: Array<{
    key: string;
    productId: string;
    productSlug: string;
    name: string;
    price: number;
    currency: 'INR';
    color: string;
    size: ProductSize;
    quantity: number;
    imageUrl?: string;
    imageAlt: string;
  }>;
  totalQuantity: number;
  subtotal: number;
}

export interface CheckoutOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethod: 'upi' | 'net-banking' | 'cod';
  paymentStatus: string;
  codFeeRs: number;
  promoCode?: string;
  discountRs: number;
  subtotal: number;
  totalAmount: number;
  items: Array<{
    productId: string;
    name: string;
    sku: string;
    color: string;
    size: string;
    quantity: number;
    price: number;
  }>;
  confirmedAt: string;
  developmentMock: boolean;
}

export const storefrontService = {
  getHomeData(): Promise<StorefrontHomePayload> {
    return apiRequest<StorefrontHomePayload>('/storefront/home');
  },

  async queryCollectionProducts(
    params: CollectionQueryParams,
    options?: { simulateError?: boolean },
  ): Promise<CollectionQueryResult> {
    if (options?.simulateError) throw new Error('Unable to load menswear collection products right now.');
    const slug = params.collectionSlug === 'polo-shirts' ? 'polo-fit' : params.collectionSlug;
    const encodedSlug = encodeURIComponent(slug);
    const collection =
      slug === 'all'
        ? null
        : await apiRequest<CollectionResponse>(`/collections/${encodedSlug}`);
    const productResponse = collection
      ? { products: collection.products }
      : await apiRequest<{ products: Product[]; total: number }>('/products?pageSize=100');
    const collectionProducts = productResponse.products;
    const filteredList = filterProducts(collectionProducts, params.filters);
    const ordered =
      collection && params.sortBy === 'recommended'
        ? filteredList
        : sortProducts(filteredList, params.sortBy);
    return {
      collectionTitle: collection?.title ?? 'All Men’s Clothing',
      collectionDescription: collection?.description ?? 'Explore the full SWAG FASHION menswear collection.',
      collectionImageUrl: collection?.imageUrl || undefined,
      collectionImageAlt: collection?.imageUrl ? `${collection.title} collection cover` : undefined,
      totalInCollection: collectionProducts.length,
      products: ordered,
      facets: extractAvailableFacets(collectionProducts),
    };
  },

  async getProductBySlugOrId(slugOrId: string): Promise<{
    product: Product | null;
    similarProducts: Product[];
    relatedProducts: Product[];
    reviews: ProductReview[];
  }> {
    return apiRequest(`/products/${encodeURIComponent(slugOrId)}`);
  },

  submitProductReview(
    input: Omit<ProductReview, 'id' | 'verifiedBuyer' | 'createdAt'>,
  ): Promise<ProductReview> {
    return apiRequest(`/products/${encodeURIComponent(input.productId)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async searchProducts(query: string): Promise<Product[]> {
    const result = await apiRequest<{ products: Product[] }>(
      `/products?q=${encodeURIComponent(query)}&pageSize=20`,
    );
    return result.products;
  },

  listCollections(): Promise<AdminCollection[]> {
    return apiRequest('/collections');
  },

  listOffers(): Promise<AdminOffer[]> {
    return apiRequest('/offers');
  },

  getCart(): Promise<CartPayload> {
    return apiRequest<CartPayload>('/cart');
  },

  addCartItem(input: { productId: string; color: string; size: string; quantity: number }): Promise<CartPayload> {
    return apiRequest<CartPayload>('/cart/items', { method: 'POST', body: JSON.stringify(input) });
  },

  updateCartItem(input: { productId: string; color: string; size: string; quantity: number }): Promise<CartPayload> {
    return apiRequest<CartPayload>('/cart/items', { method: 'PUT', body: JSON.stringify(input) });
  },

  removeCartItem(input: { productId: string; color: string; size: string }): Promise<CartPayload> {
    return apiRequest<CartPayload>('/cart/items', { method: 'DELETE', body: JSON.stringify({ ...input, quantity: 1 }) });
  },

  clearCart(): Promise<CartPayload> {
    return apiRequest<CartPayload>('/cart', { method: 'DELETE' });
  },

  quoteCheckout(input: { paymentMethod: string; promoCode?: string }) {
    return apiRequest<{ subtotal: number; discountAmount: number; shippingAmount: number; codFee: number; totalAmount: number; offer: { code: string; name: string } | null }>(
      '/checkout/quote',
      { method: 'POST', body: JSON.stringify(input) },
    );
  },

  createOrder(input: {
    customerName: string;
    customerEmail: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    region: string;
    postalCode: string;
    paymentMethod: string;
    promoCode?: string;
  }): Promise<CheckoutOrder> {
    return apiRequest<CheckoutOrder>('/checkout', { method: 'POST', body: JSON.stringify(input) });
  },
};
