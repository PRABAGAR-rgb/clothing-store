import type {
  MenswearCategorySlug,
  ProductColor,
  ProductFit,
  ProductSize,
} from '@/types/product';

export type AvailabilityFilterValue = 'in-stock' | 'sale' | 'new-arrivals';

export type SortOption =
  | 'recommended'
  | 'newest'
  | 'best-selling'
  | 'price-asc'
  | 'price-desc';

export interface ProductFilterState {
  categories: MenswearCategorySlug[];
  sizes: ProductSize[];
  colors: string[];
  minPrice: number | null;
  maxPrice: number | null;
  fits: ProductFit[];
  availability: AvailabilityFilterValue[];
  brands: string[];
  movements: string[];
  strapMaterials: string[];
}

export interface PricePreset {
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}

export interface WatchFacetOption {
  value: string;
  count: number;
}

export interface AvailableFilterFacets {
  categories: Array<{ slug: MenswearCategorySlug; label: string; count: number }>;
  clothingSizes: Array<{ size: ProductSize; count: number }>;
  waistInseamSizes: Array<{ size: ProductSize; count: number }>;
  otherSizes: Array<{ size: ProductSize; count: number }>;
  colors: Array<ProductColor & { count: number }>;
  fits: Array<{ fit: ProductFit; count: number }>;
  availability: Array<{ value: AvailabilityFilterValue; label: string; count: number }>;
  watchBrands: WatchFacetOption[];
  watchMovements: WatchFacetOption[];
  watchStraps: WatchFacetOption[];
  priceRange: { min: number; max: number };
  pricePresets: PricePreset[];
}

export interface CollectionQueryParams {
  collectionSlug: string;
  filters: ProductFilterState;
  sortBy: SortOption;
}

export interface CollectionQueryResult {
  collectionTitle: string;
  collectionDescription: string;
  collectionImageUrl?: string;
  collectionImageAlt?: string;
  totalInCollection: number;
  products: import('./product').Product[];
  facets: AvailableFilterFacets;
}
