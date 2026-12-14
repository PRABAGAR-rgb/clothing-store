import { SAMPLE_PRODUCTS } from '@/data/catalog';
import type {
  AdminCollection,
  AdminCustomer,
  AdminOffer,
  AdminOrder,
  AdminProductRecord,
  AdminStoreSection,
  CatalogChangeEvent,
  PriceAuditEntry,
} from '@/types/admin';

export const SEED_ADMIN_COLLECTIONS: AdminCollection[] = [
  {
    id: 'col-casual',
    slug: 'casual',
    title: 'Casual Shirts & Everyday Edit',
    description:
      'Relaxed-fit button-down shirts with botanical embroidery, tonal checks, and effortless drape.',
    imageUrl: '/images/look-06.jpg',
    featured: true,
    productIds: ['prod-102', 'prod-105', 'prod-101', 'prod-108'],
    updatedAt: '2026-12-01',
  },
  {
    id: 'col-tshirts',
    slug: 't-shirts',
    title: 'Heavyweight Graphic Tees',
    description:
      '240 GSM drop-shoulder combed cotton tees featuring motorsport crests and bold back prints.',
    imageUrl: '/images/look-14.jpg',
    featured: true,
    productIds: ['prod-101', 'prod-108', 'prod-109', 'prod-110', 'prod-111', 'prod-113', 'prod-114'],
    updatedAt: '2026-12-02',
  },
  {
    id: 'col-outerwear',
    slug: 'jackets-outerwear',
    title: 'Overshirts & Fleece Hoodies',
    description:
      'Cross-patch plaid overshirts, splatter-check shackets, and 420 GSM French terry hoodies.',
    imageUrl: '/images/look-08.jpg',
    featured: true,
    productIds: ['prod-103', 'prod-104', 'prod-106', 'prod-107'],
    updatedAt: '2026-11-30',
  },
  {
    id: 'col-footwear',
    slug: 'footwear',
    title: 'Men’s Street & Motorsport Footwear',
    description:
      'Sculpted chunky runners, high-top driving sneakers, platform clogs, and cushioned slides.',
    imageUrl: '/images/footwear-03.jpg',
    featured: false,
    productIds: ['prod-127', 'prod-128', 'prod-125', 'prod-126', 'prod-129', 'prod-131', 'prod-132'],
    updatedAt: '2026-12-03',
  },
];

export function buildSeedAdminProducts(): AdminProductRecord[] {
  return SAMPLE_PRODUCTS.map((product) => {
    const primaryColor = product.colors[0]?.name ?? 'Default';
    const regularPrice = product.originalPrice ?? product.price;
    const salePrice = product.onSale ? product.price : null;

    const variantStock = product.sizes.map((size, idx) => {
      const isUnavailable =
        !product.inStock || Boolean(product.unavailableSizes?.includes(size));
      let stock = isUnavailable ? 0 : 8 + ((product.recommendedRank + idx * 3) % 16);
      if (product.id === 'prod-103' && size === 'L') stock = 2;
      if (product.id === 'prod-104' && size === 'XL') stock = 3;
      if (product.id === 'prod-127' && size === '9') stock = 3;

      return {
        sku: `${product.sku}-${String(size).replace(/\s+/g, '')}`,
        color: primaryColor,
        size: String(size),
        price: regularPrice,
        salePrice,
        stock,
        available: stock > 0,
      };
    });

    const collectionIds = SEED_ADMIN_COLLECTIONS.filter((col) =>
      col.productIds.includes(product.id),
    ).map((col) => col.id);

    const galleryImages = product.images
      .filter((img) => Boolean(img.url))
      .map((img, idx) => ({
        id: img.id,
        url: img.url as string,
        alt: img.alt || product.name,
        isPrimary: idx === 0,
        storageMode: 'saved' as const,
      }));

    if (galleryImages.length === 0) {
      galleryImages.push({
        id: `${product.id}-primary`,
        url: product.imageUrl ?? '/images/look-04.jpg',
        alt: product.imageAlt || product.name,
        isPrimary: true,
        storageMode: 'saved',
      });
    }

    const tags = [
      product.categoryLabel,
      `${product.fit} Fit`,
      ...(product.onSale ? ['Sale'] : []),
      ...(product.isNewArrival ? ['New Arrival'] : []),
    ];

    return {
      id: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      subtitle: product.subtitle,
      description: product.description,
      category: product.category,
      categoryLabel: product.categoryLabel,
      collectionIds,
      price: regularPrice,
      salePrice,
      currency: 'INR',
      fabric: product.fabric,
      fit: product.fit,
      careInstructions: product.careInstructions,
      sizeNotes:
        product.category === 'footwear'
          ? 'Standard Indian men’s footwear sizing (6–12). Wide feet may size up for a relaxed toe box.'
          : `${product.fit} menswear cut. True to standard Indian chest/waist sizing; check Size Guide for garment measurements.`,
      weightGrams: product.category === 'footwear' ? 780 : 340,
      shippingSummary: product.shippingSummary,
      tags,
      featured: product.recommendedRank <= 6 || product.badge === 'Best Seller',
      colors: product.colors,
      sizes: product.sizes,
      imageUrl: galleryImages[0]?.url ?? product.imageUrl ?? '/images/look-04.jpg',
      galleryImages,
      variantStock,
      visibility: 'Visible',
      availabilityStatus: product.inStock ? 'Available' : 'Draft',
      archived: false,
      salesCount: product.salesCount,
      updatedAt: product.createdAt,
    };
  });
}

export const SEED_STORE_SECTIONS: AdminStoreSection[] = [
  {
    id: 'sec-announcement',
    key: 'announcement',
    label: 'Announcement Bar',
    heading: 'SWAG FASHION — New Men’s Casual, Tees & Outerwear Drop Now Live',
    subheading: 'Top ribbon across all storefront pages',
    ctaLabel: 'Shop Casual',
    ctaTarget: '/collections/casual',
    supportsCta: true,
    published: true,
    updatedAt: '2026-12-03',
  },
  {
    id: 'sec-hero',
    key: 'hero',
    label: 'Homepage Hero Banner',
    heading: 'Elevated Street & Casual Menswear',
    subheading:
      'Heavyweight drop-shoulder tees, embroidered casual shirts, plaid overshirts, and structured fleece hoodies crafted exclusively for men.',
    ctaLabel: 'Shop Casual',
    ctaTarget: '/collections/casual',
    supportsCta: true,
    imageUrl: '/images/look-04.jpg',
    imageAlt:
      'SWAG FASHION men’s heavyweight graphic oversized t-shirts in black, white, sand, and crimson',
    imageStorageMode: 'asset',
    published: true,
    updatedAt: '2026-12-03',
  },
  {
    id: 'sec-featured-collections',
    key: 'featured-collections',
    label: 'Featured Collections Grid',
    heading: 'Core Menswear Departments',
    subheading: 'Displays featured collections marked in Collections Manager.',
    ctaLabel: 'Browse All Menswear',
    ctaTarget: '/collections/all',
    supportsCta: true,
    imageUrl: '/images/look-06.jpg',
    imageAlt: 'SWAG FASHION men’s casual shirts and featured department edit',
    imageStorageMode: 'asset',
    published: true,
    maxItems: 3,
    updatedAt: '2026-12-02',
  },
  {
    id: 'sec-new-arrivals',
    key: 'new-arrivals',
    label: 'New Arrivals Shelf',
    heading: 'New Arrivals',
    subheading: 'Latest seasonal menswear releases across tees, shirts, and sneakers.',
    ctaLabel: 'View New Arrivals',
    ctaTarget: '/collections/new-arrivals',
    supportsCta: true,
    imageUrl: '/images/look-14.jpg',
    imageAlt: 'SWAG FASHION men’s motorsport graphic tees from the new arrivals drop',
    imageStorageMode: 'asset',
    published: true,
    maxItems: 8,
    updatedAt: '2026-12-02',
  },
  {
    id: 'sec-best-sellers',
    key: 'best-sellers',
    label: 'Best Sellers Showcase',
    heading: 'Best Sellers',
    subheading: 'Top-performing silhouettes ranked by verified unit volume.',
    ctaLabel: 'View Best Sellers',
    ctaTarget: '/collections/best-sellers',
    supportsCta: true,
    imageUrl: '/images/footwear-08.jpg',
    imageAlt: 'SWAG FASHION best-selling men’s tri-stripe sculpted trainers',
    imageStorageMode: 'asset',
    published: true,
    maxItems: 8,
    updatedAt: '2026-12-01',
  },
];

export const SEED_ADMIN_OFFERS: AdminOffer[] = [
  {
    id: 'off-101',
    name: 'Winter Streetwear Drop 15% Off',
    code: 'SWAG15',
    discountType: 'percentage',
    discountValue: 15,
    startDate: '2026-11-15',
    endDate: '2026-12-31',
    scope: 'collections',
    eligibleIds: ['col-tshirts', 'col-outerwear'],
    minPurchase: 2000,
    usageCount: 142,
  },
  {
    id: 'off-102',
    name: 'Footwear Launch ₹400 Credit',
    code: 'KICKS400',
    discountType: 'fixed',
    discountValue: 400,
    startDate: '2026-12-01',
    endDate: '2026-12-25',
    scope: 'collections',
    eligibleIds: ['col-footwear'],
    minPurchase: 2500,
    usageCount: 38,
  },
  {
    id: 'off-103',
    name: 'New Year Denim Event',
    code: 'INDIGO10',
    discountType: 'percentage',
    discountValue: 10,
    startDate: '2027-01-01',
    endDate: '2027-01-20',
    scope: 'all',
    eligibleIds: [],
    minPurchase: 3000,
    usageCount: 0,
  },
  {
    id: 'off-104',
    name: 'Autumn Archive Clearance',
    code: 'ARCHIVE25',
    discountType: 'percentage',
    discountValue: 25,
    startDate: '2026-10-01',
    endDate: '2026-11-10',
    scope: 'all',
    eligibleIds: [],
    minPurchase: null,
    usageCount: 219,
  },
];

export const SEED_PRICE_AUDIT: PriceAuditEntry[] = [
  {
    id: 'aud-1',
    productId: 'prod-103',
    productName: 'Cross-Patch Tartan Overshirt',
    sku: 'SF-OTW-008',
    adminName: 'Store Director',
    timestamp: '2026-12-02 16:40',
    previousRegularPrice: 2699,
    newRegularPrice: 2699,
    previousSalePrice: null,
    newSalePrice: 2199,
    reason: 'Seasonal outerwear markdown campaign',
  },
  {
    id: 'aud-2',
    productId: 'prod-107',
    productName: 'Flame Sleeve Fleece Hoodie — Core',
    sku: 'SF-OTW-010',
    adminName: 'Store Director',
    timestamp: '2026-12-01 11:15',
    previousRegularPrice: 2399,
    newRegularPrice: 2399,
    previousSalePrice: null,
    newSalePrice: 1999,
    reason: 'Bundle alignment with winter fleece promo',
  },
];

export const SEED_ADMIN_CUSTOMERS: AdminCustomer[] = [
  {
    id: 'cust-1',
    name: 'Julian Mercer',
    email: 'julian.mercer@example.com',
    phone: '+91 98201 44120',
    city: 'Mumbai',
    address: '402 Horizon Residency, Bandra West',
    status: 'VIP',
    joinedAt: '2026-04-12',
    orderCount: 6,
    lifetimeSpend: 15840,
  },
  {
    id: 'cust-2',
    name: 'Arjun Mehta',
    email: 'arjun.mehta@example.com',
    phone: '+91 98765 43210',
    city: 'Bengaluru',
    address: '19 Indiranagar 12th Main, HAL 2nd Stage',
    status: 'VIP',
    joinedAt: '2026-06-18',
    orderCount: 4,
    lifetimeSpend: 10796,
  },
  {
    id: 'cust-3',
    name: 'Marcus Holloway',
    email: 'marcus.holloway@example.com',
    phone: '+91 98112 77091',
    city: 'New Delhi',
    address: 'B-14 Defence Colony',
    status: 'Active',
    joinedAt: '2026-08-05',
    orderCount: 2,
    lifetimeSpend: 5198,
  },
  {
    id: 'cust-4',
    name: 'Rohan Kapoor',
    email: 'rohan.kapoor@example.com',
    phone: '+91 97400 88213',
    city: 'Pune',
    address: '77 Koregaon Park Lane 5',
    status: 'Active',
    joinedAt: '2026-09-22',
    orderCount: 2,
    lifetimeSpend: 3998,
  },
  {
    id: 'cust-5',
    name: 'Vikram Nair',
    email: 'vikram.nair@example.com',
    phone: '+91 99001 55312',
    city: 'Kochi',
    address: '11 Marine Drive Avenue',
    status: 'Suspended',
    joinedAt: '2026-10-03',
    orderCount: 1,
    lifetimeSpend: 3299,
  },
];

export const SEED_ADMIN_ORDERS: AdminOrder[] = [
  {
    id: 'ord-9481',
    orderNumber: 'SF-948102',
    placedAt: '2026-12-03 14:20',
    customerId: 'cust-1',
    customerName: 'Julian Mercer',
    customerEmail: 'julian.mercer@example.com',
    shippingCity: 'Mumbai',
    shippingAddress: '402 Horizon Residency, Bandra West',
    items: [
      {
        productName: 'Cross-Patch Tartan Overshirt',
        sku: 'SF-OTW-008-L',
        color: 'Espresso',
        size: 'L',
        quantity: 1,
        unitPrice: 2199,
      },
    ],
    subtotal: 2199,
    codFeeRs: 12,
    paymentMethod: 'Cash on Delivery',
    paymentStatus: 'COD Due',
    fulfillmentStatus: 'Packing',
  },
  {
    id: 'ord-9480',
    orderNumber: 'SF-948089',
    placedAt: '2026-12-03 11:05',
    customerId: 'cust-3',
    customerName: 'Marcus Holloway',
    customerEmail: 'marcus.holloway@example.com',
    shippingCity: 'New Delhi',
    shippingAddress: 'B-14 Defence Colony',
    items: [
      {
        productName: 'Stuttgart Crest Oversized Tee',
        sku: 'SF-TSH-014-L',
        color: 'Jet Black',
        size: 'L',
        quantity: 1,
        unitPrice: 1299,
      },
      {
        productName: 'Botanical Collar Casual Shirt',
        sku: 'SF-CAS-006-M',
        color: 'Sage Green',
        size: 'M',
        quantity: 1,
        unitPrice: 1799,
      },
    ],
    subtotal: 3098,
    codFeeRs: 0,
    paymentMethod: 'UPI',
    paymentStatus: 'Paid',
    fulfillmentStatus: 'Shipped',
  },
  {
    id: 'ord-9479',
    orderNumber: 'SF-947912',
    placedAt: '2026-12-02 18:45',
    customerId: 'cust-2',
    customerName: 'Arjun Mehta',
    customerEmail: 'arjun.mehta@example.com',
    shippingCity: 'Bengaluru',
    shippingAddress: '19 Indiranagar 12th Main, HAL 2nd Stage',
    items: [
      {
        productName: 'Motorsport High-Top Sneakers — Onyx',
        sku: 'SF-FTW-003-9',
        color: 'Optic White',
        size: '9',
        quantity: 1,
        unitPrice: 3299,
      },
      {
        productName: 'Flame Sleeve Heavyweight Hoodie',
        sku: 'SF-OTW-009-L',
        color: 'Burgundy',
        size: 'L',
        quantity: 1,
        unitPrice: 2399,
      },
    ],
    subtotal: 5698,
    codFeeRs: 0,
    paymentMethod: 'Net Banking',
    paymentStatus: 'Paid',
    fulfillmentStatus: 'Delivered',
  },
  {
    id: 'ord-9478',
    orderNumber: 'SF-947804',
    placedAt: '2026-12-01 09:30',
    customerId: 'cust-4',
    customerName: 'Rohan Kapoor',
    customerEmail: 'rohan.kapoor@example.com',
    shippingCity: 'Pune',
    shippingAddress: '77 Koregaon Park Lane 5',
    items: [
      {
        productName: 'Palm Hem Embroidered Shirt',
        sku: 'SF-CAS-005-M',
        color: 'Warm Sand',
        size: 'M',
        quantity: 1,
        unitPrice: 1899,
      },
    ],
    subtotal: 1899,
    codFeeRs: 12,
    paymentMethod: 'Cash on Delivery',
    paymentStatus: 'COD Due',
    fulfillmentStatus: 'Unfulfilled',
  },
];

export const SEED_CATALOG_CHANGES: CatalogChangeEvent[] = [
  {
    id: 'chg-1',
    summary: 'Added 10 new footwear SKUs to Men’s Footwear collection',
    actor: 'Store Director',
    timestamp: 'Today, 18:50',
    area: 'Products',
  },
  {
    id: 'chg-2',
    summary: 'Applied sale price (₹2,199) on Cross-Patch Tartan Overshirt',
    actor: 'Store Director',
    timestamp: 'Yesterday, 16:40',
    area: 'Pricing',
  },
  {
    id: 'chg-3',
    summary: 'Published Homepage Hero Banner & New Arrivals shelf',
    actor: 'Catalog Merchandiser',
    timestamp: 'Dec 02, 10:15',
    area: 'Store Sections',
  },
  {
    id: 'chg-4',
    summary: 'Activated Footwear Launch code KICKS400 (₹400 off)',
    actor: 'Store Director',
    timestamp: 'Dec 01, 09:00',
    area: 'Offers',
  },
];
