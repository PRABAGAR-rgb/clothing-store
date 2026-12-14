import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { ActiveFilterChips } from '@/components/storefront/ActiveFilterChips';
import { FilterControls } from '@/components/storefront/FilterControls';
import { HorizontalFilterBar } from '@/components/storefront/HorizontalFilterBar';
import { ProductCard } from '@/components/storefront/ProductCard';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { ApiError } from '@/services/apiClient';
import {
  EMPTY_FILTER_STATE,
  SORT_OPTIONS,
  countActiveFilters,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
} from '@/services/catalogFilterUtils';
import { storefrontService } from '@/services/storefrontService';
import type {
  AvailabilityFilterValue,
  CollectionQueryResult,
  ProductFilterState,
  SortOption,
} from '@/types/filters';
import type { MenswearCategorySlug, ProductFit, ProductSize } from '@/types/product';
import '@/components/storefront/catalog.css';

function toggleArrayValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function CollectionPage() {
  const { slug = 'all' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const sortSelectId = useId();
  const mobileSortSelectId = useId();

  const { filters, sortBy } = useMemo(
    () => parseFiltersFromSearchParams(searchParams),
    [searchParams],
  );

  const simulateError = searchParams.get('simulateError') === '1';

  const [result, setResult] = useState<CollectionQueryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [coverImageFailed, setCoverImageFailed] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const activeCount = useMemo(() => countActiveFilters(filters), [filters]);

  const commitQuery = useCallback(
    (nextFilters: ProductFilterState, nextSort: SortOption) => {
      const nextParams = serializeFiltersToSearchParams(nextFilters, nextSort);
      setSearchParams(nextParams, { replace: false });
    },
    [setSearchParams],
  );

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [slug]);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileDrawerOpen]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setNotFound(false);
    setCoverImageFailed(false);

    storefrontService
      .queryCollectionProducts(
        {
          collectionSlug: slug,
          filters,
          sortBy,
        },
        { simulateError },
      )
      .then((data) => {
        if (!active) return;
        setResult(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          setResult(null);
        }
        setError(err instanceof Error ? err.message : 'Unable to load products.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, filters, sortBy, simulateError, retryToken]);

  const handleToggleCategory = (cat: MenswearCategorySlug) => {
    commitQuery(
      { ...filters, categories: toggleArrayValue(filters.categories, cat) },
      sortBy,
    );
  };

  const handleToggleSize = (size: ProductSize) => {
    commitQuery(
      { ...filters, sizes: toggleArrayValue(filters.sizes, size) },
      sortBy,
    );
  };

  const handleToggleColor = (colorName: string) => {
    commitQuery(
      { ...filters, colors: toggleArrayValue(filters.colors, colorName) },
      sortBy,
    );
  };

  const handleToggleFit = (fit: ProductFit) => {
    commitQuery(
      { ...filters, fits: toggleArrayValue(filters.fits, fit) },
      sortBy,
    );
  };

  const handleToggleAvailability = (val: AvailabilityFilterValue) => {
    commitQuery(
      { ...filters, availability: toggleArrayValue(filters.availability, val) },
      sortBy,
    );
  };

  const handleChangePrice = (minPrice: number | null, maxPrice: number | null) => {
    commitQuery({ ...filters, minPrice, maxPrice }, sortBy);
  };

  const handleToggleBrand = (brand: string) => {
    commitQuery({ ...filters, brands: toggleArrayValue(filters.brands, brand) }, sortBy);
  };

  const handleToggleMovement = (movement: string) => {
    commitQuery(
      { ...filters, movements: toggleArrayValue(filters.movements, movement) },
      sortBy,
    );
  };

  const handleToggleStrap = (strap: string) => {
    commitQuery(
      { ...filters, strapMaterials: toggleArrayValue(filters.strapMaterials, strap) },
      sortBy,
    );
  };

  const handleClearAll = () => {
    commitQuery(EMPTY_FILTER_STATE, sortBy);
  };

  const isWatchesCollection = slug === 'watches';

  const handleSortChange = (nextSort: SortOption) => {
    commitQuery(filters, nextSort);
  };

  const matchingCount = result?.products.length ?? 0;
  const totalInCollection = result?.totalInCollection ?? 0;
  const countText =
    activeCount > 0
      ? `Showing ${matchingCount} of ${totalInCollection} ${totalInCollection === 1 ? 'product' : 'products'}`
      : `${matchingCount} ${matchingCount === 1 ? 'product' : 'products'}`;

  return (
    <section className="collection-page" aria-labelledby="collection-heading">
      <Container width="wide">
        <header className="collection-header">
          <div className="collection-header__top">
            <div className="collection-header__copy">
              <span className="eyebrow">
                {isWatchesCollection ? 'SWAG FASHION · Watches & Horology' : 'SWAG FASHION · Men’s Collection'}
              </span>
              <h1 id="collection-heading" className="collection-header__title">
                {notFound ? 'Collection Not Found' : (result?.collectionTitle ?? 'Menswear Collection')}
              </h1>
              <p className="collection-header__desc">
                {notFound
                  ? 'The menswear collection you requested could not be found or is no longer available.'
                  : (result?.collectionDescription ??
                    'Explore modern menswear crafted for fit, fabric weight, and lasting presence.')}
              </p>
            </div>

            <div className="collection-header__actions">
              {slug !== 'all' && (
                <Button to="/collections/all" variant="secondary" size="sm">
                  View All Menswear
                </Button>
              )}
              <Button to="/" variant="ghost" size="sm">
                Home
              </Button>
            </div>
          </div>

          {!notFound && result?.collectionImageUrl && !coverImageFailed && (
            <div className="collection-cover">
              <img
                src={result.collectionImageUrl}
                alt={result.collectionImageAlt || result.collectionTitle}
                className="collection-cover__img"
                onError={() => setCoverImageFailed(true)}
              />
            </div>
          )}
        </header>

        {/* Horizontal Clickable Filter & Sort Bar */}
        {!notFound && !error && (
          <>
            <div className="catalog-bar">
              <div className="catalog-bar__filters">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm catalog-mobile-filter-btn"
                  aria-expanded={mobileDrawerOpen}
                  aria-controls="mobile-filter-drawer"
                  onClick={() => setMobileDrawerOpen(true)}
                >
                  <SlidersHorizontal size={15} strokeWidth={1.7} aria-hidden="true" />
                  <span>
                    Filter &amp; Sort{activeCount > 0 ? ` (${activeCount})` : ''}
                  </span>
                </button>

                <div className="catalog-desktop-filters">
                  {result && (
                    <HorizontalFilterBar
                      facets={result.facets}
                      filters={filters}
                      hideCategoryFilter={isWatchesCollection}
                      onToggleCategory={handleToggleCategory}
                      onToggleSize={handleToggleSize}
                      onToggleColor={handleToggleColor}
                      onToggleBrand={handleToggleBrand}
                      onToggleMovement={handleToggleMovement}
                      onToggleStrap={handleToggleStrap}
                      onChangePrice={handleChangePrice}
                    />
                  )}
                </div>
              </div>

              <div className="catalog-bar__meta">
                <p className="catalog-count" role="status" aria-live="polite">
                  {loading ? 'Updating…' : countText}
                </p>

                <div className="catalog-sort">
                  <label htmlFor={sortSelectId} className="catalog-sort__label">
                    Sort by
                  </label>
                  <select
                    id={sortSelectId}
                    className="field__select catalog-sort__select"
                    value={sortBy}
                    onChange={(event) => handleSortChange(event.target.value as SortOption)}
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <ActiveFilterChips
              filters={filters}
              onRemoveCategory={handleToggleCategory}
              onRemoveSize={handleToggleSize}
              onRemoveColor={handleToggleColor}
              onRemovePrice={() => handleChangePrice(null, null)}
              onRemoveFit={handleToggleFit}
              onRemoveAvailability={handleToggleAvailability}
              onRemoveBrand={handleToggleBrand}
              onRemoveMovement={handleToggleMovement}
              onRemoveStrap={handleToggleStrap}
              onClearAll={handleClearAll}
            />
          </>
        )}

        {/* Loading State */}
        {loading && (
          <div
            className="catalog-grid"
            aria-busy="true"
            aria-label="Loading menswear products"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="skeleton-card">
                <div className="skeleton-box skeleton-box--media" />
                <div className="skeleton-box skeleton-box--line" />
                <div className="skeleton-box skeleton-box--line-sm" />
              </div>
            ))}
          </div>
        )}

        {/* Missing Collection (404) or API Error State */}
        {!loading && error && (
          <div className="catalog-state-card" role="alert">
            <span className="eyebrow">{notFound ? '404 · Not Found' : 'Catalog Error'}</span>
            <h2 className="catalog-state-card__title">
              {notFound ? 'Collection does not exist' : 'Could not load collection'}
            </h2>
            <p className="catalog-state-card__desc">{error}</p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {!notFound && (
                <Button
                  variant="primary"
                  onClick={() => {
                    if (simulateError) {
                      const clean = serializeFiltersToSearchParams(filters, sortBy);
                      setSearchParams(clean);
                    } else {
                      setRetryToken((t) => t + 1);
                    }
                  }}
                >
                  Try Again
                </Button>
              )}
              <Button to="/collections/all" variant={notFound ? 'primary' : 'secondary'}>
                Browse All Menswear
              </Button>
              <Button to="/" variant="secondary">
                Return Home
              </Button>
            </div>
          </div>
        )}

        {/* Empty Collection vs No Filter Matches */}
        {!loading && !error && result && result.products.length === 0 && (
          <div className="catalog-state-card">
            <span className="eyebrow">
              {totalInCollection === 0 ? 'Empty Collection' : 'No Matches'}
            </span>
            <h2 className="catalog-state-card__title">
              {totalInCollection === 0
                ? isWatchesCollection
                  ? 'No watches in this collection yet'
                  : 'No products in this collection yet'
                : isWatchesCollection
                  ? 'No watches match your current filters'
                  : 'No garments match your current filters'}
            </h2>
            <p className="catalog-state-card__desc">
              {totalInCollection === 0
                ? isWatchesCollection
                  ? 'New men’s timepieces are added regularly. Browse the rest of the store in the meantime.'
                  : 'This collection is ready for curated menswear pieces. Browse all departments while new styles are added.'
                : activeCount > 0
                  ? 'Try removing one or more filters or clearing your selection to see all available items in this collection.'
                  : 'There are currently no visible in-stock products in this department.'}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {activeCount > 0 && (
                <Button variant="primary" onClick={handleClearAll}>
                  Clear all filters
                </Button>
              )}
              <Button to="/collections/all" variant={activeCount > 0 ? 'secondary' : 'primary'}>
                Browse All Menswear
              </Button>
            </div>
          </div>
        )}

        {/* Product Grid */}
        {!loading && !error && result && result.products.length > 0 && (
          <div className="catalog-grid">
            {result.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </Container>

      {/* Mobile Filter & Sort Drawer */}
      {mobileDrawerOpen && (
        <div
          className="filter-drawer-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setMobileDrawerOpen(false);
            }
          }}
        >
          <div
            id="mobile-filter-drawer"
            className="filter-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Filter and sort menswear"
          >
            <div className="filter-drawer__header">
              <h2 className="filter-drawer__title">Filter &amp; Sort</h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close filter and sort panel"
                onClick={() => setMobileDrawerOpen(false)}
              >
                <X size={20} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            <div className="filter-drawer__body">
              <div className="filter-drawer__sort">
                <label htmlFor={mobileSortSelectId} className="filter-group__legend">
                  Sort by
                </label>
                <select
                  id={mobileSortSelectId}
                  className="field__select"
                  value={sortBy}
                  onChange={(event) => handleSortChange(event.target.value as SortOption)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {result && (
                <FilterControls
                  facets={result.facets}
                  filters={filters}
                  hideCategoryFilter={isWatchesCollection}
                  onToggleCategory={handleToggleCategory}
                  onToggleSize={handleToggleSize}
                  onToggleColor={handleToggleColor}
                  onToggleBrand={handleToggleBrand}
                  onToggleMovement={handleToggleMovement}
                  onToggleStrap={handleToggleStrap}
                  onChangePrice={handleChangePrice}
                  onClearAll={handleClearAll}
                  activeCount={activeCount}
                />
              )}
            </div>

            <div className="filter-drawer__footer">
              <Button
                variant="secondary"
                onClick={handleClearAll}
                disabled={activeCount === 0}
              >
                Clear all
              </Button>
              <Button
                variant="primary"
                onClick={() => setMobileDrawerOpen(false)}
              >
                Show {matchingCount} {matchingCount === 1 ? 'Item' : 'Items'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
