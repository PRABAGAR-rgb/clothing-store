import type { FooterLinkGroup, NavItem } from '@/types/navigation';

export const STORE_BRAND_NAME = 'SWAG FASHION';
export const STORE_BRAND_TAGLINE = 'Modern Menswear';
export const STORE_LOGO_URL = '/images/swag-fashion-logo.png';

export const CUSTOMER_NAV_ITEMS: NavItem[] = [
  { label: 'Casual', to: '/collections/casual' },
  { label: 'T-shirts', to: '/collections/t-shirts' },
  { label: 'Jeans', to: '/collections/jeans' },
  { label: 'Polo fit', to: '/collections/polo-fit' },
  { label: 'Denim', to: '/collections/denim' },
  { label: 'Jackets & outerwear', to: '/collections/jackets-outerwear' },
  { label: 'Footwear', to: '/collections/footwear' },
  { label: 'Watches', to: '/collections/watches' },
];

export const FOOTER_LINK_GROUPS: FooterLinkGroup[] = [
  {
    heading: 'Menswear',
    links: [
      { label: 'Casual', to: '/collections/casual' },
      { label: 'T-shirts', to: '/collections/t-shirts' },
      { label: 'Polo fit', to: '/collections/polo-fit' },
      { label: 'Jackets & outerwear', to: '/collections/jackets-outerwear' },
    ],
  },
  {
    heading: 'Wardrobe',
    links: [
      { label: 'Jeans', to: '/collections/jeans' },
      { label: 'Denim', to: '/collections/denim' },
      { label: 'Footwear', to: '/collections/footwear' },
      { label: 'Watches', to: '/collections/watches' },
    ],
  },
  {
    heading: 'Client Services',
    links: [
      { label: 'Search Archive', to: '/search' },
      { label: 'Client Account', to: '/account' },
      { label: 'Garment Bag', to: '/cart' },
      { label: 'Admin Console', to: '/admin' },
    ],
  },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/admin' },
  { label: 'Products', to: '/admin/products' },
  { label: 'Collections', to: '/admin/collections' },
  { label: 'Store Sections', to: '/admin/store-sections' },
  { label: 'Offers', to: '/admin/offers' },
  { label: 'Pricing', to: '/admin/pricing' },
  { label: 'Orders', to: '/admin/orders' },
  { label: 'Customers', to: '/admin/customers' },
  { label: 'Analytics & Reports', to: '/admin/analytics' },
];
