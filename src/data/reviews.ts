import type { MenswearCategorySlug, ProductReview } from '@/types/product';

export const SEED_PRODUCT_REVIEWS: Record<string, ProductReview[]> = {
  'prod-101': [
    {
      id: 'rev-101-1',
      productId: 'prod-101',
      author: 'Arjun Mehta',
      rating: 5,
      title: 'Heavyweight cotton feels substantial',
      comment:
        'The 240 GSM jersey drapes cleanly without clinging and the collar stays crisp after two cold washes. Print detail on the back is sharp.',
      fitFeedback: 'True to Size',
      sizePurchased: 'L',
      verifiedBuyer: true,
      createdAt: '2026-11-28',
    },
    {
      id: 'rev-101-2',
      productId: 'prod-101',
      author: 'Liam K.',
      rating: 5,
      title: 'Great boxy drop-shoulder cut',
      comment:
        'Picked up the Midnight Navy colorway. Ideal length over straight-leg denim and comfortable all day.',
      fitFeedback: 'True to Size',
      sizePurchased: 'M',
      verifiedBuyer: true,
      createdAt: '2026-11-22',
    },
    {
      id: 'rev-101-3',
      productId: 'prod-101',
      author: 'Rohan Kapoor',
      rating: 4,
      title: 'Slightly roomy as intended',
      comment:
        'Fabric quality is top notch. If you prefer a closer fit rather than oversized, go one size down.',
      fitFeedback: 'Runs Large',
      sizePurchased: 'M',
      verifiedBuyer: true,
      createdAt: '2026-11-15',
    },
  ],
  'prod-102': [
    {
      id: 'rev-102-1',
      productId: 'prod-102',
      author: 'Daniel Vance',
      rating: 5,
      title: 'Clean collar embroidery',
      comment:
        'Wore the Sage colorway unbuttoned over a white tee. Lightweight cotton twill breathes easily and feels well-constructed.',
      fitFeedback: 'True to Size',
      sizePurchased: 'L',
      verifiedBuyer: true,
      createdAt: '2026-11-30',
    },
    {
      id: 'rev-102-2',
      productId: 'prod-102',
      author: 'Kabir S.',
      rating: 5,
      title: 'Smart-casual staple',
      comment:
        'Stitching around the botanical motifs is neat with zero loose threads. Pairs well with chinos or dark jeans.',
      fitFeedback: 'True to Size',
      sizePurchased: 'M',
      verifiedBuyer: true,
      createdAt: '2026-11-24',
    },
  ],
  'prod-103': [
    {
      id: 'rev-103-1',
      productId: 'prod-103',
      author: 'Ethan Brooks',
      rating: 5,
      title: 'Thick flannel that works as a jacket',
      comment:
        'Substantial weight for evening layering. The Espresso plaid pattern and appliqué patches stand out nicely without being loud.',
      fitFeedback: 'True to Size',
      sizePurchased: 'L',
      verifiedBuyer: true,
      createdAt: '2026-11-19',
    },
  ],
  'prod-127': [
    {
      id: 'rev-127-1',
      productId: 'prod-127',
      author: 'Vikram Nair',
      rating: 5,
      title: 'Sleek profile and supportive ankle strap',
      comment:
        'Comfortable right out of the box with zero heel rub. Looks sharp with relaxed denim or cargos.',
      fitFeedback: 'True to Size',
      sizePurchased: '9',
      verifiedBuyer: true,
      createdAt: '2026-12-01',
    },
    {
      id: 'rev-127-2',
      productId: 'prod-127',
      author: 'Noah Takahashi',
      rating: 4,
      title: 'Clean motorsport styling',
      comment:
        'Great everyday sneaker. True to Indian sizing with a snug midfoot feel.',
      fitFeedback: 'True to Size',
      sizePurchased: '8',
      verifiedBuyer: true,
      createdAt: '2026-11-29',
    },
  ],
};

export function getDefaultCategoryReviews(
  productId: string,
  productName: string,
  category: MenswearCategorySlug,
  defaultSize: string,
): ProductReview[] {
  if (category === 'footwear') {
    return [
      {
        id: `rev-${productId}-1`,
        productId,
        author: 'Siddharth R.',
        rating: 5,
        title: 'Comfortable cushioning all day',
        comment: `Picked up the ${productName} in my usual size. Great arch support, clean finish, and holds up well on daily walks.`,
        fitFeedback: 'True to Size',
        sizePurchased: defaultSize,
        verifiedBuyer: true,
        createdAt: '2026-11-25',
      },
      {
        id: `rev-${productId}-2`,
        productId,
        author: 'Marcus Chen',
        rating: 4,
        title: 'Solid build quality',
        comment: 'Outsole grip feels sturdy and the colorway matches the photos closely.',
        fitFeedback: 'True to Size',
        sizePurchased: defaultSize,
        verifiedBuyer: true,
        createdAt: '2026-11-18',
      },
    ];
  }

  if (category === 'jeans' || category === 'denim') {
    return [
      {
        id: `rev-${productId}-1`,
        productId,
        author: 'Owen Carter',
        rating: 5,
        title: 'Rich denim weight and clean taper',
        comment: `The ${productName} sits comfortably at the waist and stacks neatly over trainers.`,
        fitFeedback: 'True to Size',
        sizePurchased: defaultSize,
        verifiedBuyer: true,
        createdAt: '2026-11-23',
      },
      {
        id: `rev-${productId}-2`,
        productId,
        author: 'Dev Patel',
        rating: 4,
        title: 'Structured feel out of the box',
        comment: 'Dense weave softened nicely after the first couple of wears.',
        fitFeedback: 'True to Size',
        sizePurchased: defaultSize,
        verifiedBuyer: true,
        createdAt: '2026-11-14',
      },
    ];
  }

  return [
    {
      id: `rev-${productId}-1`,
      productId,
      author: 'Karan Verma',
      rating: 5,
      title: 'Accurate fit and quality fabric',
      comment: `The ${productName} feels durable, holds its structure well, and matches the styling shown in the gallery.`,
      fitFeedback: 'True to Size',
      sizePurchased: defaultSize,
      verifiedBuyer: true,
      createdAt: '2026-11-24',
    },
    {
      id: `rev-${productId}-2`,
      productId,
      author: 'Julian Mercer',
      rating: 4,
      title: 'Easy everyday menswear piece',
      comment: 'Clean stitching, comfortable drape, and fast delivery.',
      fitFeedback: 'True to Size',
      sizePurchased: defaultSize,
      verifiedBuyer: true,
      createdAt: '2026-11-17',
    },
  ];
}
