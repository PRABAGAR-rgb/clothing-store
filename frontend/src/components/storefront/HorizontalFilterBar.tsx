import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type {
  AvailableFilterFacets,
  PricePreset,
  ProductFilterState,
} from '@/types/filters';
import type { MenswearCategorySlug, ProductSize } from '@/types/product';

type FilterDropdownKey =
  | 'category'
  | 'size'
  | 'color'
  | 'brand'
  | 'movement'
  | 'strap'
  | 'price';

export interface HorizontalFilterBarProps {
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
}

export function HorizontalFilterBar({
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
}: HorizontalFilterBarProps) {
  const [openKey, setOpenKey] = useState<FilterDropdownKey | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const minId = useId();
  const maxId = useId();

  useEffect(() => {
    if (!openKey) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenKey(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenKey(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openKey]);

  const toggleMenu = (key: FilterDropdownKey) => {
    setOpenKey((prev) => (prev === key ? null : key));
  };

  const hasSizes =
    facets.clothingSizes.length > 0 ||
    facets.waistInseamSizes.length > 0 ||
    facets.otherSizes.length > 0;

  const priceActiveCount =
    filters.minPrice !== null || filters.maxPrice !== null ? 1 : 0;

  const isPresetActive = (preset: PricePreset) =>
    filters.minPrice === preset.min && filters.maxPrice === preset.max;

  const parsePriceInput = (raw: string): number | null => {
    if (raw.trim() === '') return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  };

  return (
    <div ref={barRef} className="hfilter-group" role="group" aria-label="Filter products">
      {/* Category (hidden on dedicated Watches-only view) */}
      {!hideCategoryFilter && facets.categories.length > 0 && (
        <div className="hfilter-item">
          <button
            type="button"
            className={`hfilter-trigger ${openKey === 'category' ? 'is-open' : ''} ${
              filters.categories.length > 0 ? 'has-selection' : ''
            }`}
            aria-expanded={openKey === 'category'}
            aria-controls="hfilter-popover-category"
            onClick={() => toggleMenu('category')}
          >
            <span>Category</span>
            {filters.categories.length > 0 && (
              <span className="hfilter-badge">{filters.categories.length}</span>
            )}
            <ChevronDown size={14} strokeWidth={1.8} className="hfilter-chevron" aria-hidden="true" />
          </button>

          {openKey === 'category' && (
            <div
              id="hfilter-popover-category"
              className="hfilter-popover hfilter-popover--wide"
              role="region"
              aria-label="Category filter options"
            >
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
            </div>
          )}
        </div>
      )}

      {/* Size */}
      {hasSizes && (
        <div className="hfilter-item">
          <button
            type="button"
            className={`hfilter-trigger ${openKey === 'size' ? 'is-open' : ''} ${
              filters.sizes.length > 0 ? 'has-selection' : ''
            }`}
            aria-expanded={openKey === 'size'}
            aria-controls="hfilter-popover-size"
            onClick={() => toggleMenu('size')}
          >
            <span>Size</span>
            {filters.sizes.length > 0 && (
              <span className="hfilter-badge">{filters.sizes.length}</span>
            )}
            <ChevronDown size={14} strokeWidth={1.8} className="hfilter-chevron" aria-hidden="true" />
          </button>

          {openKey === 'size' && (
            <div
              id="hfilter-popover-size"
              className="hfilter-popover hfilter-popover--wide"
              role="region"
              aria-label="Size filter options"
            >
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
            </div>
          )}
        </div>
      )}

      {/* Color */}
      {facets.colors.length > 0 && (
        <div className="hfilter-item">
          <button
            type="button"
            className={`hfilter-trigger ${openKey === 'color' ? 'is-open' : ''} ${
              filters.colors.length > 0 ? 'has-selection' : ''
            }`}
            aria-expanded={openKey === 'color'}
            aria-controls="hfilter-popover-color"
            onClick={() => toggleMenu('color')}
          >
            <span>Color</span>
            {filters.colors.length > 0 && (
              <span className="hfilter-badge">{filters.colors.length}</span>
            )}
            <ChevronDown size={14} strokeWidth={1.8} className="hfilter-chevron" aria-hidden="true" />
          </button>

          {openKey === 'color' && (
            <div
              id="hfilter-popover-color"
              className="hfilter-popover hfilter-popover--wide"
              role="region"
              aria-label="Color filter options"
            >
              <div className="hfilter-swatch-grid">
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
            </div>
          )}
        </div>
      )}

      {/* Watch Brand */}
      {facets.watchBrands.length > 0 && (
        <div className="hfilter-item">
          <button
            type="button"
            className={`hfilter-trigger ${openKey === 'brand' ? 'is-open' : ''} ${
              filters.brands.length > 0 ? 'has-selection' : ''
            }`}
            aria-expanded={openKey === 'brand'}
            aria-controls="hfilter-popover-brand"
            onClick={() => toggleMenu('brand')}
          >
            <span>Brand</span>
            {filters.brands.length > 0 && (
              <span className="hfilter-badge">{filters.brands.length}</span>
            )}
            <ChevronDown size={14} strokeWidth={1.8} className="hfilter-chevron" aria-hidden="true" />
          </button>

          {openKey === 'brand' && (
            <div
              id="hfilter-popover-brand"
              className="hfilter-popover hfilter-popover--wide"
              role="region"
              aria-label="Watch brand filter options"
            >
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
            </div>
          )}
        </div>
      )}

      {/* Watch Movement */}
      {facets.watchMovements.length > 0 && (
        <div className="hfilter-item">
          <button
            type="button"
            className={`hfilter-trigger ${openKey === 'movement' ? 'is-open' : ''} ${
              filters.movements.length > 0 ? 'has-selection' : ''
            }`}
            aria-expanded={openKey === 'movement'}
            aria-controls="hfilter-popover-movement"
            onClick={() => toggleMenu('movement')}
          >
            <span>Movement</span>
            {filters.movements.length > 0 && (
              <span className="hfilter-badge">{filters.movements.length}</span>
            )}
            <ChevronDown size={14} strokeWidth={1.8} className="hfilter-chevron" aria-hidden="true" />
          </button>

          {openKey === 'movement' && (
            <div
              id="hfilter-popover-movement"
              className="hfilter-popover hfilter-popover--wide"
              role="region"
              aria-label="Watch movement filter options"
            >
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
            </div>
          )}
        </div>
      )}

      {/* Watch Strap Material */}
      {facets.watchStraps.length > 0 && (
        <div className="hfilter-item">
          <button
            type="button"
            className={`hfilter-trigger ${openKey === 'strap' ? 'is-open' : ''} ${
              filters.strapMaterials.length > 0 ? 'has-selection' : ''
            }`}
            aria-expanded={openKey === 'strap'}
            aria-controls="hfilter-popover-strap"
            onClick={() => toggleMenu('strap')}
          >
            <span>Strap</span>
            {filters.strapMaterials.length > 0 && (
              <span className="hfilter-badge">{filters.strapMaterials.length}</span>
            )}
            <ChevronDown size={14} strokeWidth={1.8} className="hfilter-chevron" aria-hidden="true" />
          </button>

          {openKey === 'strap' && (
            <div
              id="hfilter-popover-strap"
              className="hfilter-popover hfilter-popover--wide"
              role="region"
              aria-label="Watch strap material filter options"
            >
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
            </div>
          )}
        </div>
      )}

      {/* Price */}
      {facets.priceRange.max > 0 && (
        <div className="hfilter-item">
          <button
            type="button"
            className={`hfilter-trigger ${openKey === 'price' ? 'is-open' : ''} ${
              priceActiveCount > 0 ? 'has-selection' : ''
            }`}
            aria-expanded={openKey === 'price'}
            aria-controls="hfilter-popover-price"
            onClick={() => toggleMenu('price')}
          >
            <span>Price</span>
            {priceActiveCount > 0 && (
              <span className="hfilter-badge">{priceActiveCount}</span>
            )}
            <ChevronDown size={14} strokeWidth={1.8} className="hfilter-chevron" aria-hidden="true" />
          </button>

          {openKey === 'price' && (
            <div
              id="hfilter-popover-price"
              className="hfilter-popover hfilter-popover--wide"
              role="region"
              aria-label="Price filter options"
            >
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
            </div>
          )}
        </div>
      )}

    </div>
  );
}
