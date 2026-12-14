import { useId } from 'react';
import type {
  AvailableFilterFacets,
  PricePreset,
  ProductFilterState,
} from '@/types/filters';
import type { MenswearCategorySlug, ProductSize } from '@/types/product';

export interface FilterControlsProps {
  facets: AvailableFilterFacets;
  filters: ProductFilterState;
  hideCategoryFilter?: boolean;
  onToggleCategory: (slug: MenswearCategorySlug) => void;
  onToggleSize: (size: ProductSize) => void;
  onToggleColor: (colorName: string) => void;
  onToggleBrand: (brand: string) => void;
  onToggleMovement: (movement: string) => void;
  onToggleStrap: (strap: string) => void;
  onChangePrice: (min: number | null, max: number | null) => void;
  onClearAll: () => void;
  activeCount: number;
}

export function FilterControls({
  facets,
  filters,
  hideCategoryFilter = false,
  onToggleCategory,
  onToggleSize,
  onToggleColor,
  onToggleBrand,
  onToggleMovement,
  onToggleStrap,
  onChangePrice,
  onClearAll,
  activeCount,
}: FilterControlsProps) {
  const minId = useId();
  const maxId = useId();

  const isPresetActive = (preset: PricePreset) =>
    filters.minPrice === preset.min && filters.maxPrice === preset.max;

  const parsePriceInput = (raw: string): number | null => {
    if (raw.trim() === '') return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  };

  return (
    <div className="filter-panel">
      <div className="filter-panel__top">
        <span className="eyebrow">Refine Selection</span>
        {activeCount > 0 && (
          <button
            type="button"
            className="filter-clear-link"
            onClick={onClearAll}
          >
            Clear all ({activeCount})
          </button>
        )}
      </div>

      {/* Category Filter — Clickable Pills */}
      {!hideCategoryFilter && facets.categories.length > 0 && (
        <fieldset className="filter-group">
          <legend className="filter-group__legend">Category</legend>
          <div className="hfilter-popover__pills">
            {facets.categories.map((cat) => {
              const active = filters.categories.includes(cat.slug);
              return (
                <button
                  key={cat.slug}
                  type="button"
                  className={`hfilter-option-pill ${active ? 'is-selected' : ''}`}
                  aria-pressed={active}
                  onClick={() => onToggleCategory(cat.slug)}
                >
                  <span>{cat.label}</span>
                  <span className="hfilter-option-count">{cat.count}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Size Filter (Clothing XS-XXL + Jeans Waist x Inseam where relevant) */}
      {(facets.clothingSizes.length > 0 ||
        facets.waistInseamSizes.length > 0 ||
        facets.otherSizes.length > 0) && (
        <fieldset className="filter-group">
          <legend className="filter-group__legend">Size</legend>

          {facets.clothingSizes.length > 0 && (
            <div className="filter-subblock">
              {facets.waistInseamSizes.length > 0 && (
                <span className="filter-sublabel">Clothing (XS–XXL)</span>
              )}
              <div className="filter-pill-grid">
                {facets.clothingSizes.map(({ size }) => {
                  const active = filters.sizes.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      className={`filter-size-btn ${active ? 'is-selected' : ''}`}
                      aria-pressed={active}
                      onClick={() => onToggleSize(size)}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {facets.waistInseamSizes.length > 0 && (
            <div className="filter-subblock">
              <span className="filter-sublabel">Jeans Waist &times; Inseam</span>
              <div className="filter-pill-grid filter-pill-grid--wide">
                {facets.waistInseamSizes.map(({ size }) => {
                  const active = filters.sizes.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      className={`filter-size-btn ${active ? 'is-selected' : ''}`}
                      aria-pressed={active}
                      onClick={() => onToggleSize(size)}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {facets.otherSizes.length > 0 && (
            <div className="filter-subblock">
              {(facets.clothingSizes.length > 0 || facets.waistInseamSizes.length > 0) && (
                <span className="filter-sublabel">Footwear &amp; Accessories</span>
              )}
              <div className="filter-pill-grid filter-pill-grid--wide">
                {facets.otherSizes.map(({ size }) => {
                  const active = filters.sizes.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      className={`filter-size-btn ${active ? 'is-selected' : ''}`}
                      aria-pressed={active}
                      onClick={() => onToggleSize(size)}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </fieldset>
      )}

      {/* Color Swatch Filter */}
      {facets.colors.length > 0 && (
        <fieldset className="filter-group">
          <legend className="filter-group__legend">Color</legend>
          <div className="filter-swatch-list">
            {facets.colors.map((color) => {
              const active = filters.colors.includes(color.name);
              return (
                <button
                  key={color.name}
                  type="button"
                  className={`filter-swatch-btn ${active ? 'is-selected' : ''}`}
                  aria-pressed={active}
                  onClick={() => onToggleColor(color.name)}
                >
                  <span
                    className="filter-swatch-dot"
                    style={{ backgroundColor: color.hex }}
                    aria-hidden="true"
                  />
                  <span className="filter-swatch-name">{color.name}</span>
                  <span className="filter-check__count">{color.count}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Watch Filters (shown only when watch products are in scope) */}
      {facets.watchBrands.length > 0 && (
        <fieldset className="filter-group">
          <legend className="filter-group__legend">Watch Brand</legend>
          <div className="hfilter-popover__pills">
            {facets.watchBrands.map((item) => {
              const active = filters.brands.includes(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  className={`hfilter-option-pill ${active ? 'is-selected' : ''}`}
                  aria-pressed={active}
                  onClick={() => onToggleBrand(item.value)}
                >
                  <span>{item.value}</span>
                  <span className="hfilter-option-count">{item.count}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {facets.watchMovements.length > 0 && (
        <fieldset className="filter-group">
          <legend className="filter-group__legend">Movement</legend>
          <div className="hfilter-popover__pills">
            {facets.watchMovements.map((item) => {
              const active = filters.movements.includes(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  className={`hfilter-option-pill ${active ? 'is-selected' : ''}`}
                  aria-pressed={active}
                  onClick={() => onToggleMovement(item.value)}
                >
                  <span>{item.value}</span>
                  <span className="hfilter-option-count">{item.count}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {facets.watchStraps.length > 0 && (
        <fieldset className="filter-group">
          <legend className="filter-group__legend">Strap Material</legend>
          <div className="hfilter-popover__pills">
            {facets.watchStraps.map((item) => {
              const active = filters.strapMaterials.includes(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  className={`hfilter-option-pill ${active ? 'is-selected' : ''}`}
                  aria-pressed={active}
                  onClick={() => onToggleStrap(item.value)}
                >
                  <span>{item.value}</span>
                  <span className="hfilter-option-count">{item.count}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Price Filter */}
      {facets.priceRange.max > 0 && (
        <fieldset className="filter-group">
          <legend className="filter-group__legend">Price</legend>

          {facets.pricePresets.length > 0 && (
            <div className="filter-preset-list">
              {facets.pricePresets.map((preset) => {
                const active = isPresetActive(preset);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`filter-preset-btn ${active ? 'is-selected' : ''}`}
                    aria-pressed={active}
                    onClick={() =>
                      active
                        ? onChangePrice(null, null)
                        : onChangePrice(preset.min, preset.max)
                    }
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="filter-price-inputs">
            <div className="filter-price-field">
              <label htmlFor={minId} className="filter-sublabel">
                Min (&#8377;)
              </label>
              <input
                id={minId}
                type="number"
                min={0}
                inputMode="numeric"
                className="field__input filter-price-input"
                placeholder={String(facets.priceRange.min)}
                value={filters.minPrice ?? ''}
                onChange={(event) =>
                  onChangePrice(parsePriceInput(event.target.value), filters.maxPrice)
                }
              />
            </div>

            <div className="filter-price-field">
              <label htmlFor={maxId} className="filter-sublabel">
                Max (&#8377;)
              </label>
              <input
                id={maxId}
                type="number"
                min={0}
                inputMode="numeric"
                className="field__input filter-price-input"
                placeholder={String(facets.priceRange.max)}
                value={filters.maxPrice ?? ''}
                onChange={(event) =>
                  onChangePrice(filters.minPrice, parsePriceInput(event.target.value))
                }
              />
            </div>
          </div>
        </fieldset>
      )}

    </div>
  );
}
