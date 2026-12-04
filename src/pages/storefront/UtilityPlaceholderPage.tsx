import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { ProductCard } from '@/components/storefront/ProductCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Input } from '@/components/ui/Input';
import { useCart } from '@/context/CartContext';
import { storefrontService } from '@/services/storefrontService';
import { formatINR } from '@/utils/currency';
import type { Product } from '@/types/product';

export interface UtilityPlaceholderPageProps {
  mode: 'search' | 'account' | 'cart';
}

export function UtilityPlaceholderPage({ mode }: UtilityPlaceholderPageProps) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const { items, subtotal, updateQuantity, removeItem, clearCart, syncError } = useCart();

  useEffect(() => {
    if (mode !== 'search') return;
    let active = true;
    setSearching(true);
    setSearchError(null);

    storefrontService.searchProducts(query)
      .then((results) => {
        if (!active) return;
        setSearchResults(results);
      })
      .catch((cause: unknown) => {
        if (active) setSearchError(cause instanceof Error ? cause.message : 'Unable to search the catalog.');
      })
      .finally(() => {
        if (active) setSearching(false);
      });

    return () => {
      active = false;
    };
  }, [mode, query]);

  const formatPrice = (amount: number) => formatINR(amount);

  if (mode === 'search') {
    return (
      <section className="placeholder-band" aria-labelledby="search-heading">
        <Container width="wide">
          <div className="placeholder-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Badge tone="neutral">Archive Search</Badge>
              <span className="eyebrow">SWAG FASHION · Men’s Catalog</span>
            </div>

            <h1 id="search-heading" className="section-header__title">
              Search Menswear Catalog
            </h1>

            <div style={{ maxWidth: '30rem' }}>
              <Input
                label="Search Garments & Footwear"
                placeholder="e.g. Oversized tee, tartan, hoodie, sneakers..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                hint={
                  searching
                    ? 'Searching catalog…'
                    : `${searchResults.length} matching ${searchResults.length === 1 ? 'item' : 'items'}`
                }
              />
            </div>
          </div>

          {searchError ? (
            <div className="catalog-state-card" role="alert">{searchError}</div>
          ) : searchResults.length === 0 && !searching ? (
            <div className="catalog-state-card">
              <h2 className="catalog-state-card__title">No matching items found</h2>
              <p className="catalog-state-card__desc">
                Try another keyword or explore our full men’s clothing and footwear catalog.
              </p>
              <Button to="/collections/all" variant="primary">
                Browse All Menswear
              </Button>
            </div>
          ) : (
            <div className="products-grid">
              {searchResults.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </Container>
      </section>
    );
  }

  if (mode === 'cart') {
    return (
      <section className="placeholder-band" aria-labelledby="cart-heading">
        <Container width="standard">
          <div className="placeholder-panel">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <span className="eyebrow">Garment Bag</span>
                <h1 id="cart-heading" className="section-header__title">
                  Your Shopping Bag
                </h1>
              </div>

              {items.length > 0 && (
                <Button variant="ghost" size="sm" onClick={clearCart}>
                  Clear Bag
                </Button>
              )}
            </div>

            {items.length === 0 ? (
              <div style={{ display: 'grid', gap: '1rem', paddingTop: '0.5rem' }}>
                <p className="section-header__desc">
                  Your shopping bag is currently empty. Select a garment and size from any
                  product page to add it here.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <Button to="/collections/all" variant="primary">
                    Shop Menswear
                  </Button>
                  <Button to="/collections/footwear" variant="secondary">
                    Shop Footwear
                  </Button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '1rem' }}>
                  {syncError && (
                    <div className="pdp-feedback pdp-feedback--error" role="alert">
                      Cart is currently using this browser’s saved fallback and is not synced to the server: {syncError}
                    </div>
                  )}
                {items.map((item) => (
                  <div
                    key={item.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      paddingBlock: '0.85rem',
                      borderBottom: '1px solid var(--color-border-hairline)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      {item.imageUrl && (
                        <Link to={`/products/${item.productSlug}`}>
                          <img
                            src={item.imageUrl}
                            alt={item.imageAlt}
                            style={{
                              width: '4.25rem',
                              height: '5.5rem',
                              objectFit: 'cover',
                              border: '1px solid var(--color-border-hairline)',
                            }}
                          />
                        </Link>
                      )}
                      <div>
                        <Link
                          to={`/products/${item.productSlug}`}
                          style={{ fontWeight: 600, fontSize: '0.95rem' }}
                        >
                          {item.name}
                        </Link>
                        <div
                          style={{
                            fontSize: '0.8rem',
                            color: 'var(--color-ink-secondary)',
                            marginTop: '0.2rem',
                          }}
                        >
                          Color: {item.color} &middot; Size: {item.size}
                        </div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 500, marginTop: '0.25rem' }}>
                          {formatPrice(item.price)}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          aria-label={`Decrease quantity for ${item.name}`}
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        >
                          -
                        </Button>
                        <span style={{ minWidth: '1.5rem', textAlign: 'center', fontWeight: 600 }}>
                          {item.quantity}
                        </span>
                        <Button
                          variant="secondary"
                          size="sm"
                          aria-label={`Increase quantity for ${item.name}`}
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        >
                          +
                        </Button>
                      </div>

                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Remove ${item.name} from bag`}
                        onClick={() => removeItem(item.key)}
                      >
                        <Trash2 size={16} strokeWidth={1.7} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '0.75rem',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <div className="eyebrow">Estimated Subtotal</div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 600 }}>
                      {formatPrice(subtotal)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <Button to="/collections/all" variant="secondary">
                      Continue Shopping
                    </Button>
                    <Button to="/checkout" variant="primary">
                      Proceed to Buy
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="placeholder-band" aria-labelledby="utility-heading">
      <Container width="narrow">
        <div className="placeholder-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Badge tone="neutral">Auth Deferred</Badge>
            <span className="eyebrow">Private Client Portal</span>
          </div>

          <h1 id="utility-heading" className="section-header__title">
            Client Account &amp; Measurements
          </h1>

          <p className="section-header__desc">
            Placeholder view for client sign-in, saved tailoring measurements, and order history.
            Authentication will be integrated in a later step.
          </p>

          <div style={{ maxWidth: '28rem', marginTop: '0.5rem' }}>
            <Input
              label="Client Email"
              type="email"
              placeholder="client@swagfashion.com"
              hint="Sign-in functionality is intentionally omitted in this foundation step."
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
            <Button to="/" variant="primary">
              Return to Storefront
            </Button>
            <Button to="/collections/casual" variant="secondary">
              Browse Casual
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
