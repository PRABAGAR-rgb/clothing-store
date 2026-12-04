import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { CollectionHighlight } from '@/types/product';

export interface CollectionCardProps {
  collection: CollectionHighlight;
}

export function CollectionCard({ collection }: CollectionCardProps) {
  return (
    <article className="collection-card">
      <Link
        to={`/collections/${collection.slug}`}
        className="collection-card__media"
        aria-label={`Explore ${collection.title}`}
      >
        <img
          src={collection.imageUrl}
          alt={collection.imageAlt}
          className="collection-card__img"
          loading="lazy"
        />
      </Link>

      <div className="collection-card__meta">
        <span className="eyebrow">{collection.eyebrow}</span>
        <span className="eyebrow">{collection.itemCount} Pieces</span>
      </div>

      <h3 className="collection-card__title">
        <Link to={`/collections/${collection.slug}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <span>{collection.title}</span>
          <ArrowUpRight size={16} strokeWidth={1.6} aria-hidden="true" />
        </Link>
      </h3>

      <p className="collection-card__desc">{collection.description}</p>
    </article>
  );
}
