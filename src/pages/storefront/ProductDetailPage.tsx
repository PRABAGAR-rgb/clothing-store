import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { GarmentIllustration } from '@/components/storefront/GarmentIllustration';
import { ProductCard } from '@/components/storefront/ProductCard';
import { ProductReviews } from '@/components/storefront/ProductReviews';
import { SizeGuideModal } from '@/components/storefront/SizeGuideModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { useCart } from '@/context/CartContext';
import { storefrontService } from '@/services/storefrontService';
import { formatINR } from '@/utils/currency';
import type { Product, ProductReview, ProductSize } from '@/types/product';
import '@/components/storefront/productDetail.css';

const ACCEPTED_PAYMENT_METHODS = [
  'Visa',
  'Mastercard',
  'Amex',
  'Apple Pay',
  'Google Pay',
  'UPI / Instant Bank',
  'Cash on Delivery',
];

export function ProductDetailPage() {
  const { slugOrId = '' } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [quantity, setQuantity] = useState(1);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [missingColor, setMissingColor] = useState(false);
  const [missingSize, setMissingSize] = useState(false);
  const [addedBanner, setAddedBanner] = useState<string | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const variantSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slugOrId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setActiveImageIdx(0);
    setQuantity(1);
    setValidationError(null);
    setMissingColor(false);
    setMissingSize(false);
    setAddedBanner(null);

    storefrontService
      .getProductBySlugOrId(slugOrId)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setSimilarProducts(res.similarProducts);
        setRelatedProducts(res.relatedProducts);
        setReviews(res.reviews);

        if (res.product) {
          const availableColors = res.product.colors.filter(
            (c) => !res.product?.unavailableColors?.includes(c.name),
          );
          const availableSizes = res.product.sizes.filter(
            (s) => !res.product?.unavailableSizes?.includes(s),
          );

          // Auto-select only when there is exactly 1 available option;
          // otherwise require explicit shopper selection.
          setSelectedColor(availableColors.length === 1 ? availableColors[0].name : null);
          setSelectedSize(availableSizes.length === 1 ? availableSizes[0] : null);
        } else {
          setSelectedColor(null);
          setSelectedSize(null);
        }

        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load product.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slugOrId]);

  const formatPrice = (amount: number) => formatINR(amount);

  const validateAndAddToBag = (): boolean => {
    if (!product || !product.inStock) return false;

    const needsColor = product.colors.length > 0 && !selectedColor;
    const needsSize = product.sizes.length > 0 && !selectedSize;

    if (needsColor || needsSize) {
      setMissingColor(needsColor);
      setMissingSize(needsSize);
      setAddedBanner(null);

      if (needsColor && needsSize) {
        setValidationError('Please select a color and size before continuing.');
      } else if (needsColor) {
        setValidationError('Please select an available color before continuing.');
      } else {
        setValidationError('Please select an available size before continuing.');
      }

      variantSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }

    const chosenColor = selectedColor ?? product.colorway;
    const chosenSize = selectedSize ?? 'One Size';

    addItem({
      product,
      color: chosenColor,
      size: chosenSize,
      quantity,
    });

    setValidationError(null);
    setMissingColor(false);
    setMissingSize(false);
    setAddedBanner(
      `Added ${quantity} × ${product.name} (${chosenColor}, ${chosenSize}) to your bag.`,
    );
    return true;
  };

  const handleAddToCart = () => {
    validateAndAddToBag();
  };

  const handleProceedToBuy = () => {
    if (validateAndAddToBag()) {
      navigate('/checkout');
    }
  };

  if (loading) {
    return (
      <section className="pdp-section" aria-busy="true" aria-label="Loading product details">
        <Container width="wide">
          <div className="pdp-layout">
            <div className="skeleton-box skeleton-box--media" />
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div className="skeleton-box skeleton-box--line" />
              <div className="skeleton-box skeleton-box--line-sm" />
              <div className="skeleton-box" style={{ height: '8rem' }} />
            </div>
          </div>
        </Container>
      </section>
    );
  }

  if (error || !product) {
    return (
      <section className="pdp-section">
        <Container width="narrow">
          <div className="catalog-state-card" role={error ? 'alert' : undefined}>
            <span className="eyebrow">SWAG FASHION · Product Lookup</span>
            <h1 className="catalog-state-card__title">
              {error ? 'Unable to load product' : 'Product Not Found'}
            </h1>
            <p className="catalog-state-card__desc">
              {error ??
                'We could not find a menswear item matching that product link or ID. Explore the current collection to continue shopping.'}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Button to="/collections/all" variant="primary">
                Browse All Menswear
              </Button>
              <Button to="/" variant="secondary">
                Return Home
              </Button>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  const gallery = product.images;
  const activeMedia = gallery[activeImageIdx] ?? gallery[0];
  const isZoomedDetailView =
    activeMedia &&
    activeImageIdx > 0 &&
    activeMedia.url === product.imageUrl &&
    activeMedia.caption === 'Fabric & Construction';

  return (
    <>
      <section className="pdp-section" aria-labelledby="pdp-product-title">
        <Container width="wide">
          <nav className="pdp-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/collections/${product.category}`}>{product.categoryLabel}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" style={{ color: 'var(--color-ink-primary)' }}>
              {product.name}
            </span>
          </nav>

          <div className="pdp-layout">
            {/* Gallery Column */}
            <div className="pdp-gallery">
              <div className="pdp-main-media">
                {activeMedia?.url ? (
                  <img
                    src={activeMedia.url}
                    alt={activeMedia.alt}
                    className={`pdp-main-media__img ${
                      isZoomedDetailView ? 'pdp-main-media__img--detail' : ''
                    }`}
                  />
                ) : (
                  <GarmentIllustration
                    type={activeMedia?.illustrationType ?? product.illustrationType ?? 'formal'}
                    label={activeMedia?.alt ?? product.imageAlt}
                    accentHex={activeMedia?.accentHex ?? product.colors[0]?.hex}
                  />
                )}

                {activeMedia?.caption && (
                  <span className="pdp-main-media__caption">{activeMedia.caption}</span>
                )}
              </div>

              {gallery.length > 1 && (
                <div className="pdp-thumbs" role="group" aria-label="Product gallery thumbnails">
                  {gallery.map((media, idx) => {
                    const isActive = idx === activeImageIdx;
                    return (
                      <button
                        key={media.id}
                        type="button"
                        className={`pdp-thumb-btn ${isActive ? 'is-active' : ''}`}
                        aria-label={`View image ${idx + 1}: ${media.caption ?? product.name}`}
                        aria-pressed={isActive}
                        onClick={() => setActiveImageIdx(idx)}
                      >
                        {media.url ? (
                          <img
                            src={media.url}
                            alt=""
                            className="pdp-thumb-btn__img"
                          />
                        ) : (
                          <GarmentIllustration
                            type={media.illustrationType ?? product.illustrationType ?? 'formal'}
                            label={media.alt}
                            accentHex={media.accentHex ?? product.colors[0]?.hex}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Product Info & Purchase Column */}
            <div className="pdp-info">
              <div className="pdp-header">
                <div className="pdp-header__top">
                  <span className="eyebrow">
                    {product.categoryLabel} &middot; {product.sku}
                  </span>
                  <Badge tone={product.inStock ? 'success' : 'danger'}>
                    {product.inStock ? 'In Stock — Ready to Ship' : 'Currently Out of Stock'}
                  </Badge>
                </div>

                <h1 id="pdp-product-title" className="pdp-title">
                  {product.name}
                </h1>
                <p className="pdp-subtitle">{product.subtitle}</p>

                <div className="pdp-price-row">
                  <span className="pdp-price">
                    {formatPrice(product.price)}
                  </span>
                  {product.originalPrice && (
                    <span className="pdp-price-original">
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                  {product.onSale && <Badge tone="danger">Sale</Badge>}
                </div>
              </div>

              <p className="pdp-description">{product.description}</p>

              {/* Variant Selectors */}
              <div ref={variantSectionRef} style={{ display: 'grid', gap: '1.25rem' }}>
                {product.colors.length > 0 && (
                  <div
                    className={`pdp-variant-group ${missingColor ? 'has-error' : ''}`}
                    role="group"
                    aria-labelledby="pdp-color-label"
                  >
                    <div className="pdp-variant-head">
                      <span id="pdp-color-label" className="pdp-variant-label">
                        Color:{' '}
                        <span className="pdp-variant-selected">
                          {selectedColor ?? 'Select a color'}
                        </span>
                      </span>
                    </div>

                    <div className="pdp-color-list">
                      {product.colors.map((color) => {
                        const unavailable =
                          !product.inStock ||
                          Boolean(product.unavailableColors?.includes(color.name));
                        const isSelected = selectedColor === color.name;

                        return (
                          <button
                            key={color.name}
                            type="button"
                            className={`pdp-color-btn ${isSelected ? 'is-selected' : ''}`}
                            disabled={unavailable}
                            aria-pressed={isSelected}
                            onClick={() => {
                              setSelectedColor(color.name);
                              setMissingColor(false);
                              setValidationError(null);
                              setAddedBanner(null);
                            }}
                          >
                            <span
                              className="pdp-color-dot"
                              style={{ backgroundColor: color.hex }}
                              aria-hidden="true"
                            />
                            <span>{color.name}</span>
                            {unavailable && <span className="sr-only"> (Unavailable)</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {product.sizes.length > 0 && (
                  <div
                    className={`pdp-variant-group ${missingSize ? 'has-error' : ''}`}
                    role="group"
                    aria-labelledby="pdp-size-label"
                  >
                    <div className="pdp-variant-head">
                      <span id="pdp-size-label" className="pdp-variant-label">
                        Size:{' '}
                        <span className="pdp-variant-selected">
                          {selectedSize ?? 'Select a size'}
                        </span>
                      </span>

                      <button
                        type="button"
                        className="pdp-size-guide-btn"
                        onClick={() => setSizeGuideOpen(true)}
                      >
                        <Ruler size={14} strokeWidth={1.6} aria-hidden="true" />
                        <span>Size Guide</span>
                      </button>
                    </div>

                    <div className="pdp-size-grid">
                      {product.sizes.map((size) => {
                        const unavailable =
                          !product.inStock ||
                          Boolean(product.unavailableSizes?.includes(size));
                        const isSelected = selectedSize === size;

                        return (
                          <button
                            key={size}
                            type="button"
                            className={`pdp-size-btn ${isSelected ? 'is-selected' : ''}`}
                            disabled={unavailable}
                            aria-pressed={isSelected}
                            onClick={() => {
                              setSelectedSize(size);
                              setMissingSize(false);
                              setValidationError(null);
                              setAddedBanner(null);
                            }}
                          >
                            {size}
                            {unavailable && <span className="sr-only"> (Unavailable)</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Quantity & Add to Cart */}
              <div className="pdp-purchase-row">
                <div className="pdp-qty" aria-label="Quantity selector">
                  <button
                    type="button"
                    className="pdp-qty__btn"
                    aria-label="Decrease quantity"
                    disabled={!product.inStock || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    <Minus size={15} strokeWidth={1.7} aria-hidden="true" />
                  </button>
                  <span className="pdp-qty__val" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    className="pdp-qty__btn"
                    aria-label="Increase quantity"
                    disabled={!product.inStock || quantity >= 10}
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  >
                    <Plus size={15} strokeWidth={1.7} aria-hidden="true" />
                  </button>
                </div>

                <Button
                  variant="secondary"
                  size="lg"
                  disabled={!product.inStock}
                  onClick={handleAddToCart}
                >
                  {product.inStock
                    ? `Add to Bag — ${formatPrice(product.price * quantity)}`
                    : 'Currently Out of Stock'}
                </Button>
              </div>

              {product.inStock && (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleProceedToBuy}
                  style={{ width: '100%' }}
                >
                  Proceed to Buy &mdash; {formatPrice(product.price * quantity)}
                </Button>
              )}

              {validationError && (
                <div className="pdp-feedback pdp-feedback--error" role="alert">
                  <span>{validationError}</span>
                </div>
              )}

              {addedBanner && (
                <div className="pdp-feedback pdp-feedback--success" role="status">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    <CheckCircle2 size={16} strokeWidth={1.8} aria-hidden="true" />
                    <span>{addedBanner}</span>
                  </span>
                  <div style={{ display: 'inline-flex', gap: '0.85rem' }}>
                    <Link to="/cart" className="pdp-feedback__link">
                      View Bag
                    </Link>
                    <Link to="/checkout" className="pdp-feedback__link">
                      Proceed to Buy
                    </Link>
                  </div>
                </div>
              )}

              {/* Garment Specs, Care & Delivery */}
              <div className="pdp-details-list">
                <div className="pdp-detail-block">
                  <div className="pdp-detail-block__title">
                    <Sparkles size={14} strokeWidth={1.7} aria-hidden="true" />
                    <span>Fit &amp; Material</span>
                  </div>
                  <p className="pdp-detail-block__text">
                    {product.fit} Fit &middot; {product.fabric} &middot; Colorway: {product.colorway}
                  </p>
                </div>

                <div className="pdp-detail-block">
                  <div className="pdp-detail-block__title">
                    <ShieldCheck size={14} strokeWidth={1.7} aria-hidden="true" />
                    <span>Care Instructions</span>
                  </div>
                  <ul className="pdp-care-list">
                    {product.careInstructions.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </div>

                <div className="pdp-detail-block">
                  <div className="pdp-detail-block__title">
                    <Truck size={14} strokeWidth={1.7} aria-hidden="true" />
                    <span>Delivery &amp; Returns</span>
                  </div>
                  <p className="pdp-detail-block__text">{product.shippingSummary}</p>
                </div>

                <div className="pdp-detail-block">
                  <div className="pdp-detail-block__title">
                    <CreditCard size={14} strokeWidth={1.7} aria-hidden="true" />
                    <span>Payment Methods</span>
                  </div>
                  <p className="pdp-detail-block__text">
                    256-bit encrypted checkout with cards, digital wallets, Cash on Delivery, or 3
                    interest-free installments on orders over &#8377;2,000.
                  </p>
                  <div className="pdp-payment-pills" aria-label="Accepted payment methods">
                    {ACCEPTED_PAYMENT_METHODS.map((method) => (
                      <span key={method} className="pdp-payment-pill">
                        {method}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Similar Kind of Dress / Styles */}
          {similarProducts.length > 0 && (
            <section className="pdp-related" aria-labelledby="pdp-similar-heading">
              <div className="section-header section-header--split">
                <div>
                  <span className="eyebrow">Similar Styles</span>
                  <h2 id="pdp-similar-heading" className="section-header__title">
                    Similar in {product.categoryLabel}
                  </h2>
                </div>
                <Button to={`/collections/${product.category}`} variant="secondary" size="sm">
                  View All {product.categoryLabel}
                </Button>
              </div>

              <div className="products-grid">
                {similarProducts.map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </section>
          )}

          {/* Product Reviews */}
          <ProductReviews
            productId={product.id}
            productName={product.name}
            reviews={reviews}
            onSubmitReview={async (input) => {
              const saved = await storefrontService.submitProductReview(input);
              setReviews((prev) => [saved, ...prev]);
            }}
          />

          {/* Complete the Look / Cross-Category Pairings */}
          {relatedProducts.length > 0 && (
            <section className="pdp-related" aria-labelledby="pdp-related-heading">
              <div className="section-header section-header--split">
                <div>
                  <span className="eyebrow">Styled Pairings</span>
                  <h2 id="pdp-related-heading" className="section-header__title">
                    Complete the Look
                  </h2>
                </div>
                <Button to="/collections/all" variant="secondary" size="sm">
                  Shop All Menswear
                </Button>
              </div>

              <div className="products-grid">
                {relatedProducts.map((rel) => (
                  <ProductCard key={rel.id} product={rel} />
                ))}
              </div>
            </section>
          )}
        </Container>
      </section>

      {/* Mobile Sticky Purchase Bar */}
      <div className="pdp-mobile-sticky" role="region" aria-label="Quick purchase bar">
        <div className="pdp-mobile-sticky__meta">
          <span className="pdp-mobile-sticky__name">{product.name}</span>
          <span className="pdp-mobile-sticky__price">
            {formatPrice(product.price)}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
          <Button
            variant="secondary"
            size="sm"
            disabled={!product.inStock}
            onClick={handleAddToCart}
          >
            Add
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!product.inStock}
            onClick={handleProceedToBuy}
          >
            {product.inStock ? 'Proceed to Buy' : 'Out of Stock'}
          </Button>
        </div>
      </div>

      <SizeGuideModal
        open={sizeGuideOpen}
        category={product.category}
        onClose={() => setSizeGuideOpen(false)}
      />
    </>
  );
}
