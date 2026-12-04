export interface HeroBanner {
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryCtaLabel: string;
  primaryCtaTo: string;
  secondaryCtaLabel: string;
  secondaryCtaTo: string;
  imageUrl: string;
  imageAlt: string;
}

export interface EditorialPillar {
  id: string;
  index: string;
  title: string;
  description: string;
}

export interface StorefrontHomePayload {
  announcement: string;
  hero: HeroBanner;
  featuredCollections: import('./product').CollectionHighlight[];
  featuredGarments: import('./product').Product[];
  pillars: EditorialPillar[];
}
