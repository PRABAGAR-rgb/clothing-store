import { useEffect, useState } from 'react';
import { CollectionCard } from '@/components/storefront/CollectionCard';
import { ProductCard } from '@/components/storefront/ProductCard';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { storefrontService } from '@/services/storefrontService';
import type { StorefrontHomePayload } from '@/types/storefront';

export function HomePage() {
  const [homeData, setHomeData] = useState<StorefrontHomePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    storefrontService.getHomeData()
      .then((data) => {
        if (active) setHomeData(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load the storefront.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  if (loading) {
    return <main className="catalog-state-card" role="status">Loading SWAG FASHION storefront…</main>;
  }
  if (error || !homeData) {
    return (
      <main className="catalog-state-card" role="alert">
        <h1 className="catalog-state-card__title">Storefront unavailable</h1>
        <p className="catalog-state-card__desc">{error || 'No storefront data is available.'}</p>
        <Button variant="primary" onClick={() => setRetry((value) => value + 1)}>Retry</Button>
      </main>
    );
  }

  const { hero, featuredCollections, featuredGarments, pillars } = homeData;

  return (
    <>
      {/* Editorial Hero */}
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero__grid">
          <div className="hero__content">
            <span className="eyebrow">{hero.eyebrow}</span>
            <h1 id="hero-heading" className="hero__title">
              {hero.title}
            </h1>
            <p className="hero__subtitle">{hero.subtitle}</p>
            <div className="hero__actions">
              {hero.primaryCtaLabel && hero.primaryCtaTo && (
                <Button to={hero.primaryCtaTo} variant="primary" size="lg">
                  {hero.primaryCtaLabel}
                </Button>
              )}
              <Button to={hero.secondaryCtaTo} variant="secondary" size="lg">
                {hero.secondaryCtaLabel}
              </Button>
            </div>
          </div>

          {hero.imageUrl && (
            <div className="hero__media">
              <img
                src={hero.imageUrl}
                alt={hero.imageAlt}
                className="hero__image"
              />
            </div>
          )}
        </div>
      </section>

      {/* Featured Menswear Collections */}
      <section className="section-block" aria-labelledby="collections-heading">
        <Container width="wide">
          <div className="section-header section-header--split">
            <div>
              <span className="eyebrow">Seasonal Edit</span>
              <h2 id="collections-heading" className="section-header__title">
                Core Menswear Departments
              </h2>
            </div>
            <p className="section-header__desc">
              A focused men’s wardrobe built around relaxed casual shirting, heavyweight graphic
              tees, and statement outerwear—designed exclusively for men.
            </p>
          </div>

          <div className="collections-grid">
            {featuredCollections.map((collection) => (
              <CollectionCard key={collection.slug} collection={collection} />
            ))}
          </div>
        </Container>
      </section>

      {/* Curated Garments Preview */}
      <section
        className="section-block section-block--stone"
        aria-labelledby="featured-garments-heading"
      >
        <Container width="wide">
          <div className="section-header section-header--split">
            <div>
              <span className="eyebrow">Atelier Selection</span>
              <h2 id="featured-garments-heading" className="section-header__title">
                Signature Pieces
              </h2>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Button to="/collections/new-arrivals" variant="secondary" size="sm">
                New Arrivals
              </Button>
              <Button to="/collections/best-sellers" variant="secondary" size="sm">
                Best Sellers
              </Button>
              <Button to="/collections/all" variant="primary" size="sm">
                Browse All Menswear
              </Button>
            </div>
          </div>

          <div className="products-grid">
            {featuredGarments.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </Container>
      </section>

      {/* House Craftsmanship Pillars */}
      <section className="section-block" aria-labelledby="pillars-heading">
        <Container width="wide">
          <div className="section-header">
            <span className="eyebrow">The House Standard</span>
            <h2 id="pillars-heading" className="section-header__title">
              Built for Longevity &amp; Proportion
            </h2>
          </div>

          <div className="pillars-grid">
            {pillars.map((pillar) => (
              <article key={pillar.id} className="pillar-item">
                <span className="pillar-item__index">{pillar.index}</span>
                <h3 className="pillar-item__title">{pillar.title}</h3>
                <p className="pillar-item__desc">{pillar.description}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
