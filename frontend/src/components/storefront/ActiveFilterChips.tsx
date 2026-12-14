import { X } from 'lucide-react';
import { CANONICAL_CATEGORY_ORDER } from '@/services/catalogFilterUtils';
import type { AvailabilityFilterValue, ProductFilterState } from '@/types/filters';
import type { MenswearCategorySlug, ProductFit, ProductSize } from '@/types/product';

const AVAILABILITY_LABELS: Record<AvailabilityFilterValue, string> = {
  'in-stock': 'In stock',
  sale: 'Sale',
  'new-arrivals': 'New arrivals',
};

export interface ActiveFilterChipsProps {
  filters: ProductFilterState;
  onRemoveCategory: (slug: MenswearCategorySlug) => void;
  onRemoveSize: (size: ProductSize) => void;
  onRemoveColor: (colorName: string) => void;
  onRemovePrice: () => void;
  onRemoveFit: (fit: ProductFit) => void;
  onRemoveAvailability: (value: AvailabilityFilterValue) => void;
  onRemoveBrand: (brand: string) => void;
  onRemoveMovement: (movement: string) => void;
  onRemoveStrap: (strap: string) => void;
  onClearAll: () => void;
}

export function ActiveFilterChips({
  filters,
  onRemoveCategory,
  onRemoveSize,
  onRemoveColor,
  onRemovePrice,
  onRemoveFit,
  onRemoveAvailability,
  onRemoveBrand,
  onRemoveMovement,
  onRemoveStrap,
  onClearAll,
}: ActiveFilterChipsProps) {
  const chips: Array<{ key: string; label: string; removeLabel: string; onRemove: () => void }> =
    [];

  for (const slug of filters.categories) {
    const label =
      CANONICAL_CATEGORY_ORDER.find((c) => c.slug === slug)?.label ?? slug;
    chips.push({
      key: `cat-${slug}`,
      label: `Category: ${label}`,
      removeLabel: `Remove Category ${label} filter`,
      onRemove: () => onRemoveCategory(slug),
    });
  }

  for (const size of filters.sizes) {
    chips.push({
      key: `size-${size}`,
      label: `Size: ${size}`,
      removeLabel: `Remove Size ${size} filter`,
      onRemove: () => onRemoveSize(size),
    });
  }

  for (const color of filters.colors) {
    chips.push({
      key: `color-${color}`,
      label: `Color: ${color}`,
      removeLabel: `Remove Color ${color} filter`,
      onRemove: () => onRemoveColor(color),
    });
  }

  if (filters.minPrice !== null || filters.maxPrice !== null) {
    const priceLabel =
      filters.minPrice !== null && filters.maxPrice !== null
        ? `₹${filters.minPrice} – ₹${filters.maxPrice}`
        : filters.minPrice !== null
          ? `₹${filters.minPrice}+`
          : `Under ₹${filters.maxPrice}`;

    chips.push({
      key: 'price-range',
      label: `Price: ${priceLabel}`,
      removeLabel: `Remove Price ${priceLabel} filter`,
      onRemove: onRemovePrice,
    });
  }

  for (const fit of filters.fits) {
    chips.push({
      key: `fit-${fit}`,
      label: `Fit: ${fit}`,
      removeLabel: `Remove Fit ${fit} filter`,
      onRemove: () => onRemoveFit(fit),
    });
  }

  for (const item of filters.availability) {
    const label = AVAILABILITY_LABELS[item];
    chips.push({
      key: `avail-${item}`,
      label,
      removeLabel: `Remove ${label} filter`,
      onRemove: () => onRemoveAvailability(item),
    });
  }

  for (const brand of filters.brands) {
    chips.push({
      key: `brand-${brand}`,
      label: `Brand: ${brand}`,
      removeLabel: `Remove Brand ${brand} filter`,
      onRemove: () => onRemoveBrand(brand),
    });
  }

  for (const movement of filters.movements) {
    chips.push({
      key: `movement-${movement}`,
      label: `Movement: ${movement}`,
      removeLabel: `Remove Movement ${movement} filter`,
      onRemove: () => onRemoveMovement(movement),
    });
  }

  for (const strap of filters.strapMaterials) {
    chips.push({
      key: `strap-${strap}`,
      label: `Strap: ${strap}`,
      removeLabel: `Remove Strap ${strap} filter`,
      onRemove: () => onRemoveStrap(strap),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="active-chips-bar" role="region" aria-label="Selected filters">
      <div className="active-chips-list">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className="active-chip"
            aria-label={chip.removeLabel}
            onClick={chip.onRemove}
          >
            <span>{chip.label}</span>
            <X size={13} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ))}

        <button
          type="button"
          className="filter-clear-link"
          onClick={onClearAll}
        >
          Clear all
        </button>
      </div>
    </div>
  );
}
