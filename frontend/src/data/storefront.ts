import { SAMPLE_COLLECTIONS, SAMPLE_PRODUCTS } from '@/data/catalog';
import type { StorefrontHomePayload } from '@/types/storefront';

export const SAMPLE_STOREFRONT_HOME: StorefrontHomePayload = {
  announcement: 'SWAG FASHION — New Men’s Streetwear & Casual Drop Now Live',
  hero: {
    eyebrow: 'SWAG FASHION · Men’s Collection',
    title: 'Elevated Street & Casual Menswear',
    subtitle:
      'Heavyweight drop-shoulder tees, embroidered casual shirts, plaid overshirts, and structured fleece hoodies crafted exclusively for men.',
    primaryCtaLabel: 'Shop Casual',
    primaryCtaTo: '/collections/casual',
    secondaryCtaLabel: 'Shop T-shirts',
    secondaryCtaTo: '/collections/t-shirts',
    imageUrl: '/images/look-04.jpg',
    imageAlt: 'SWAG FASHION men’s heavyweight graphic oversized t-shirts in black, white, sand, and crimson',
  },
  featuredCollections: SAMPLE_COLLECTIONS,
  featuredGarments: SAMPLE_PRODUCTS.slice(0, 8),
  pillars: [
    {
      id: 'pillar-fabric',
      index: '01',
      title: '240–420 GSM Heavyweight Fabrics',
      description:
        'Combed cotton jersey tees, crisp twill button-downs, and brushed fleece hoodies built to hold their boxy silhouette wash after wash.',
    },
    {
      id: 'pillar-fit',
      index: '02',
      title: 'Modern Men’s Drop-Shoulder Cuts',
      description:
        'Relaxed shoulders, clean collar framing, and balanced garment lengths engineered exclusively for contemporary menswear.',
    },
    {
      id: 'pillar-detail',
      index: '03',
      title: 'High-Density Prints & Embroidery',
      description:
        'From botanical collar stitching to crisp multi-pass screen prints and appliqué patches, every garment is finished with precision.',
    },
  ],
};
