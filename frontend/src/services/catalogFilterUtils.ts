import type {
  AvailableFilterFacets,
  AvailabilityFilterValue,
  PricePreset,
  ProductFilterState,
  SortOption,
} from '@/types/filters';
import type {
  ClothingSize,
  FootwearSize,
  JeansSize,
  MenswearCategorySlug,
  Product,
  ProductColor,
  ProductFit,
  ProductSize,
} from '@/types/product';

export const CANONICAL_CATEGORY_ORDER: Array<{
  slug: MenswearCategorySlug;
  label: string;
}> = [
  { slug: 'formal', label: 'Formal' },
  { slug: 'casual', label: 'Casual' },
  { slug: 't-shirts', label: 'T-shirts' },
  { slug: 'jeans', label: 'Jeans' },
  { slug: 'polo-fit', label: 'Polo fit' },
  { slug: 'denim', label: 'Denim' },
  { slug: 'jackets-outerwear', label: 'Jackets & outerwear' },
  { slug: 'knitwear', label: 'Knitwear' },
  { slug: 'shorts', label: 'Shorts' },
  { slug: 'accessories', label: 'Accessories' },
  { slug: 'footwear', label: 'Footwear' },
  { slug: 'watches', label: 'Watches' },
];

export const CLOTHING_SIZE_ORDER: ClothingSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const JEANS_SIZE_ORDER: JeansSize[] = [
  '28x30',
  '30x30',
  '30x32',
  '32x30',
  '32x32',
  '34x32',
  '36x32',
];

export const FOOTWEAR_SIZE_ORDER: FootwearSize[] = [
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
];

/** Normalizes legacy IND/UK footwear labels (e.g. "IND 9", "UK 9") to plain numbers ("9"). */
export function normalizeIndianFootwearSize(size: string): string {
  return size.replace(/^(?:IND|UK)\s*(6|7|8|9|10|11|12)$/i, '$1');
}

/** Normalizes legacy IND/UK footwear SKU suffixes (e.g. "SF-FTW-003-IND9") to "-9". */
export function normalizeIndianFootwearSku(sku: string): string {
  return sku.replace(/-(?:IND|UK)(6|7|8|9|10|11|12)$/i, '-$1');
}

export const FIT_ORDER: ProductFit[] = ['Slim', 'Regular', 'Relaxed', 'Oversized'];

export const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'newest', label: 'Newest' },
  { value: 'best-selling', label: 'Best selling' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

export const ALL_PRICE_PRESETS: PricePreset[] = [
  { id: 'under-1200', label: 'Under ₹1,200', min: null, max: 1200 },
  { id: '1200-2500', label: '₹1,200 – ₹2,500', min: 1200, max: 2500 },
  { id: '2500-4500', label: '₹2,500 – ₹4,500', min: 2500, max: 4500 },
  { id: '4500-plus', label: '₹4,500+', min: 4500, max: null },
];

export const EMPTY_FILTER_STATE: ProductFilterState = {
  categories: [],
  sizes: [],
  colors: [],
  minPrice: null,
  maxPrice: null,
  fits: [],
  availability: [],
  brands: [],
  movements: [],
  strapMaterials: [],
};

export function getCollectionProducts(
  allProducts: Product[],
  collectionSlug: string,
): Product[] {
  if (collectionSlug === 'all' || collectionSlug === 'all-menswear') {
    return allProducts;
  }
  if (collectionSlug === 'new-arrivals') {
    return allProducts.filter((product) => product.isNewArrival);
  }
  if (collectionSlug === 'best-sellers') {
    return [...allProducts]
      .filter((product) => product.salesCount >= 220)
      .sort((a, b) => b.salesCount - a.salesCount);
  }
  if (collectionSlug === 'sale') {
    return allProducts.filter((product) => product.onSale);
  }
  const normalizedSlug = collectionSlug === 'polo-shirts' ? 'polo-fit' : collectionSlug;
  return allProducts.filter((product) => product.category === normalizedSlug);
}

export function extractAvailableFacets(products: Product[]): AvailableFilterFacets {
  const categoryCounts = new Map<MenswearCategorySlug, number>();
  const sizeCounts = new Map<ProductSize, number>();
  const colorMap = new Map<string, ProductColor & { count: number }>();
  const fitCounts = new Map<ProductFit, number>();
  const watchBrandCounts = new Map<string, number>();
  const watchMovementCounts = new Map<string, number>();
  const watchStrapCounts = new Map<string, number>();

  let inStockCount = 0;
  let saleCount = 0;
  let newArrivalCount = 0;
  let minPrice = products.length > 0 ? Infinity : 0;
  let maxPrice = 0;

  for (const product of products) {
    categoryCounts.set(product.category, (categoryCounts.get(product.category) ?? 0) + 1);

    if (product.category === 'watches') {
      if (product.watchDetails?.brand) {
        watchBrandCounts.set(
          product.watchDetails.brand,
          (watchBrandCounts.get(product.watchDetails.brand) ?? 0) + 1,
        );
      }
      if (product.watchDetails?.movement) {
        watchMovementCounts.set(
          product.watchDetails.movement,
          (watchMovementCounts.get(product.watchDetails.movement) ?? 0) + 1,
        );
      }
      if (product.watchDetails?.strapMaterial) {
        watchStrapCounts.set(
          product.watchDetails.strapMaterial,
          (watchStrapCounts.get(product.watchDetails.strapMaterial) ?? 0) + 1,
        );
      }
    } else {
      fitCounts.set(product.fit, (fitCounts.get(product.fit) ?? 0) + 1);
      for (const size of product.sizes) {
        sizeCounts.set(size, (sizeCounts.get(size) ?? 0) + 1);
      }
    }

    for (const color of product.colors) {
      const existing = colorMap.get(color.name);
      if (existing) {
        existing.count += 1;
      } else {
        colorMap.set(color.name, { ...color, count: 1 });
      }
    }

    if (product.inStock) inStockCount += 1;
    if (product.onSale) saleCount += 1;
    if (product.isNewArrival) newArrivalCount += 1;

    if (product.price < minPrice) minPrice = product.price;
    if (product.price > maxPrice) maxPrice = product.price;
  }

  const categories = CANONICAL_CATEGORY_ORDER.filter((cat) => categoryCounts.has(cat.slug)).map(
    (cat) => ({
      slug: cat.slug,
      label: cat.label,
      count: categoryCounts.get(cat.slug) ?? 0,
    }),
  );

  const clothingSizes = CLOTHING_SIZE_ORDER.filter((size) => sizeCounts.has(size)).map((size) => ({
    size,
    count: sizeCounts.get(size) ?? 0,
  }));

  const waistInseamSizes = JEANS_SIZE_ORDER.filter((size) => sizeCounts.has(size)).map((size) => ({
    size,
    count: sizeCounts.get(size) ?? 0,
  }));

  const otherSizes = [
    ...FOOTWEAR_SIZE_ORDER.filter((size) => sizeCounts.has(size)).map((size) => ({
      size,
      count: sizeCounts.get(size) ?? 0,
    })),
    ...(sizeCounts.has('One Size')
      ? [{ size: 'One Size' as ProductSize, count: sizeCounts.get('One Size') ?? 0 }]
      : []),
  ];

  const colors = Array.from(colorMap.values()).sort((a, b) => a.name.localeCompare(b.name));

  const fits = FIT_ORDER.filter((fit) => fitCounts.has(fit)).map((fit) => ({
    fit,
    count: fitCounts.get(fit) ?? 0,
  }));

  const availability: Array<{ value: AvailabilityFilterValue; label: string; count: number }> = [];
  if (inStockCount > 0) {
    availability.push({ value: 'in-stock', label: 'In stock', count: inStockCount });
  }
  if (saleCount > 0) {
    availability.push({ value: 'sale', label: 'Sale', count: saleCount });
  }
  if (newArrivalCount > 0) {
    availability.push({ value: 'new-arrivals', label: 'New arrivals', count: newArrivalCount });
  }

  const normalizedMin = products.length > 0 ? minPrice : 0;
  const pricePresets = ALL_PRICE_PRESETS.filter((preset) => {
    if (products.length === 0) return false;
    const presetMin = preset.min ?? 0;
    const presetMax = preset.max ?? Infinity;
    return products.some((item) => item.price >= presetMin && item.price <= presetMax);
  });

  const watchBrands = Array.from(watchBrandCounts.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));
  const watchMovements = Array.from(watchMovementCounts.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));
  const watchStraps = Array.from(watchStrapCounts.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));

  return {
    categories,
    clothingSizes,
    waistInseamSizes,
    otherSizes,
    colors,
    fits,
    availability,
    watchBrands,
    watchMovements,
    watchStraps,
    priceRange: { min: normalizedMin, max: maxPrice },
    pricePresets,
  };
}

export function filterProducts(products: Product[], filters: ProductFilterState): Product[] {
  const effectiveMin =
    filters.minPrice !== null && filters.maxPrice !== null && filters.minPrice > filters.maxPrice
      ? filters.maxPrice
      : filters.minPrice;
  const effectiveMax =
    filters.minPrice !== null && filters.maxPrice !== null && filters.minPrice > filters.maxPrice
      ? filters.minPrice
      : filters.maxPrice;

  return products.filter((product) => {
    if (filters.categories.length > 0 && !filters.categories.includes(product.category)) {
      return false;
    }

    if (
      filters.sizes.length > 0 &&
      !filters.sizes.some((selectedSize) => product.sizes.includes(selectedSize))
    ) {
      return false;
    }

    if (
      filters.colors.length > 0 &&
      !product.colors.some((color) => filters.colors.includes(color.name))
    ) {
      return false;
    }

    if (effectiveMin !== null && product.price < effectiveMin) {
      return false;
    }

    if (effectiveMax !== null && product.price > effectiveMax) {
      return false;
    }

    if (filters.fits.length > 0 && (product.category === 'watches' || !filters.fits.includes(product.fit))) {
      return false;
    }

    if (
      filters.brands.length > 0 &&
      (!product.watchDetails?.brand || !filters.brands.includes(product.watchDetails.brand))
    ) {
      return false;
    }

    if (
      filters.movements.length > 0 &&
      (!product.watchDetails?.movement || !filters.movements.includes(product.watchDetails.movement))
    ) {
      return false;
    }

    if (
      filters.strapMaterials.length > 0 &&
      (!product.watchDetails?.strapMaterial ||
        !filters.strapMaterials.includes(product.watchDetails.strapMaterial))
    ) {
      return false;
    }

    if (filters.availability.length > 0) {
      for (const flag of filters.availability) {
        if (flag === 'in-stock' && !product.inStock) return false;
        if (flag === 'sale' && !product.onSale) return false;
        if (flag === 'new-arrivals' && !product.isNewArrival) return false;
      }
    }

    return true;
  });
}

export function sortProducts(products: Product[], sortBy: SortOption): Product[] {
  const copy = [...products];
  switch (sortBy) {
    case 'newest':
      return copy.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    case 'best-selling':
      return copy.sort((a, b) => b.salesCount - a.salesCount);
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price || a.recommendedRank - b.recommendedRank);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price || a.recommendedRank - b.recommendedRank);
    case 'recommended':
    default:
      return copy.sort((a, b) => a.recommendedRank - b.recommendedRank);
  }
}

export function parseFiltersFromSearchParams(params: URLSearchParams): {
  filters: ProductFilterState;
  sortBy: SortOption;
} {
  const splitList = (key: string): string[] => {
    const raw = params.get(key);
    return raw ? raw.split(',').filter(Boolean) : [];
  };

  const parsePrice = (key: string): number | null => {
    const raw = params.get(key);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  };

  const sortRaw = params.get('sort') as SortOption | null;
  const validSort = SORT_OPTIONS.some((option) => option.value === sortRaw)
    ? (sortRaw as SortOption)
    : 'recommended';

  return {
    filters: {
      categories: splitList('category') as MenswearCategorySlug[],
      sizes: splitList('size') as ProductSize[],
      colors: splitList('color'),
      minPrice: parsePrice('minPrice'),
      maxPrice: parsePrice('maxPrice'),
      fits: splitList('fit') as ProductFit[],
      availability: splitList('availability') as AvailabilityFilterValue[],
      brands: splitList('brand'),
      movements: splitList('movement'),
      strapMaterials: splitList('strap'),
    },
    sortBy: validSort,
  };
}

export function serializeFiltersToSearchParams(
  filters: ProductFilterState,
  sortBy: SortOption,
): URLSearchParams {
  const next = new URLSearchParams();

  if (filters.categories.length > 0) next.set('category', filters.categories.join(','));
  if (filters.sizes.length > 0) next.set('size', filters.sizes.join(','));
  if (filters.colors.length > 0) next.set('color', filters.colors.join(','));
  if (filters.minPrice !== null) next.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== null) next.set('maxPrice', String(filters.maxPrice));
  if (filters.fits.length > 0) next.set('fit', filters.fits.join(','));
  if (filters.availability.length > 0) {
    next.set('availability', filters.availability.join(','));
  }
  if (filters.brands.length > 0) next.set('brand', filters.brands.join(','));
  if (filters.movements.length > 0) next.set('movement', filters.movements.join(','));
  if (filters.strapMaterials.length > 0) next.set('strap', filters.strapMaterials.join(','));
  if (sortBy !== 'recommended') next.set('sort', sortBy);

  return next;
}

export function countActiveFilters(filters: ProductFilterState): number {
  return (
    filters.categories.length +
    filters.sizes.length +
    filters.colors.length +
    (filters.minPrice !== null || filters.maxPrice !== null ? 1 : 0) +
    filters.fits.length +
    filters.availability.length +
    filters.brands.length +
    filters.movements.length +
    filters.strapMaterials.length
  );
}
