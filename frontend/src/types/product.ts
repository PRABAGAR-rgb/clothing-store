export type MenswearCategorySlug =
  | 'formal'
  | 'casual'
  | 't-shirts'
  | 'jeans'
  | 'polo-fit'
  | 'denim'
  | 'jackets-outerwear'
  | 'knitwear'
  | 'shorts'
  | 'accessories'
  | 'footwear'
  | 'watches';

export interface WatchDetails {
  brand: string;
  movement: string;
  caseSize: string;
  strapMaterial: string;
  waterResistance: string;
  dialColor?: string;
}

export type ProductFit = 'Slim' | 'Regular' | 'Relaxed' | 'Oversized';

export type ClothingSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export type JeansSize =
  | '28x30'
  | '30x30'
  | '30x32'
  | '32x30'
  | '32x32'
  | '34x32'
  | '36x32';

export type FootwearSize = '6' | '7' | '8' | '9' | '10' | '11' | '12';

export type ProductSize = ClothingSize | JeansSize | FootwearSize | 'One Size';

export interface ProductColor {
  name: string;
  hex: string;
}

export type GarmentIllustrationType =
  | 'formal'
  | 'jeans'
  | 'polo'
  | 'denim'
  | 'knitwear'
  | 'shorts'
  | 'accessories'
  | 'footwear';

export interface ProductGalleryImage {
  id: string;
  url?: string;
  illustrationType?: GarmentIllustrationType;
  alt: string;
  caption?: string;
  accentHex?: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  category: MenswearCategorySlug;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  currency: 'INR';
  fabric: string;
  colorway: string;
  colors: ProductColor[];
  unavailableColors?: string[];
  sizes: ProductSize[];
  unavailableSizes?: ProductSize[];
  fit: ProductFit;
  careInstructions: string[];
  sizeNotes?: string;
  shippingSummary: string;
  watchDetails?: WatchDetails | null;
  badge?: string;
  imageUrl?: string;
  illustrationType?: GarmentIllustrationType;
  images: ProductGalleryImage[];
  imageAlt: string;
  inStock: boolean;
  onSale: boolean;
  isNewArrival: boolean;
  createdAt: string;
  salesCount: number;
  recommendedRank: number;
}

export type FitFeedback = 'Runs Small' | 'True to Size' | 'Runs Large';

export interface ProductReview {
  id: string;
  productId: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  comment: string;
  fitFeedback: FitFeedback;
  sizePurchased?: string;
  verifiedBuyer: boolean;
  createdAt: string;
}

export interface CollectionHighlight {
  slug: MenswearCategorySlug;
  title: string;
  eyebrow: string;
  description: string;
  itemCount: number;
  imageUrl: string;
  imageAlt: string;
}
