import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ShoppingBag } from 'lucide-react';
import { GarmentIllustration } from '@/components/storefront/GarmentIllustration';
import { Badge } from '@/components/ui/Badge';
import { useCart } from '@/context/CartContext';
import { formatINR } from '@/utils/currency';
import type { Product } from '@/types/product';

export interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const productUrl = `/products/${product.slug}`;

  const formatPrice = (amount: number) => formatINR(amount);

  const badgeLabel = !product.inStock
    ? 'Out of Stock'
    : product.onSale
      ? 'Sale'
      : product.badge;

  const badgeTone = !product.inStock
    ? 'neutral'
    : product.onSale
      ? 'danger'
      : 'accent';

  const firstAvailableColor = product.colors.find(
    (c) => !product.unavailableColors?.includes(c.name),
  );
  const firstAvailableSize = product.sizes.find(
    (s) => !product.unavailableSizes?.includes(s),
  );
  const canQuickAdd =
    product.inStock && Boolean(firstAvailableColor) && Boolean(firstAvailableSize);

  const handleCardClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('a, button, input, select, textarea')) return;
    if (window.getSelection()?.toString()) return;
    navigate(productUrl);
  };

  const handleQuickAdd = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!canQuickAdd || !firstAvailableColor || !firstAvailableSize) {
      navigate(productUrl);
      return;
    }

    addItem({
      product,
      color: firstAvailableColor.name,
      size: firstAvailableSize,
      quantity: 1,
    });

    setJustAdded(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setJustAdded(false);
    }, 1500);
  };

  return (
    <article
      className="product-card product-card--clickable"
      onClick={handleCardClick}
    >
      <Link
        to={productUrl}
        className="product-card__media"
        aria-label={`View ${product.name} details`}
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.imageAlt}
            className="product-card__img"
            loading="lazy"
          />
        ) : (
          <GarmentIllustration
            type={product.illustrationType ?? 'formal'}
            label={product.imageAlt}
            accentHex={product.colors[0]?.hex}
          />
        )}

        {badgeLabel && (
          <div className="product-card__badge">
            <Badge tone={badgeTone}>{badgeLabel}</Badge>
          </div>
        )}
      </Link>

      <div className="product-card__body">
        <div className="product-card__row">
          <h3 className="product-card__title">
            <Link to={productUrl}>{product.name}</Link>
          </h3>
          <div className="product-card__pricing">
            {product.originalPrice && (
              <span className="product-card__price-original">
                {formatPrice(product.originalPrice)}
              </span>
            )}
            <span className="product-card__price">{formatPrice(product.price)}</span>
          </div>
        </div>

        <p className="product-card__subtitle">
          {product.subtitle} &middot; {product.fit} Fit
        </p>

        <div className="product-card__meta-row">
          <span className="product-card__specs">{product.fabric}</span>
          {product.colors.length > 0 && (
            <ul
              className="product-card__swatches"
              aria-label={`Available colors for ${product.name}`}
            >
              {product.colors.map((color) => (
                <li
                  key={color.name}
                  className="product-card__swatch"
                  style={{ backgroundColor: color.hex }}
                  title={color.name}
                >
                  <span className="sr-only">{color.name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="product-card__actions">
          <button
            type="button"
            className={`product-card__quick-add ${justAdded ? 'is-added' : ''}`}
            disabled={!product.inStock}
            onClick={handleQuickAdd}
            aria-label={
              !product.inStock
                ? `${product.name} is out of stock`
                : `Quick add ${product.name} to bag`
            }
          >
            {justAdded ? (
              <>
                <Check size={13} strokeWidth={2} aria-hidden="true" />
                <span>Added to Bag</span>
              </>
            ) : !product.inStock ? (
              <span>Out of Stock</span>
            ) : (
              <>
                <ShoppingBag size={13} strokeWidth={1.7} aria-hidden="true" />
                <span>Add to Bag</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
