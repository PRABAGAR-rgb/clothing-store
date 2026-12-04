import { useId, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { FitFeedback, ProductReview } from '@/types/product';

export interface ProductReviewsProps {
  productId: string;
  productName: string;
  reviews: ProductReview[];
  onSubmitReview: (
    review: Omit<ProductReview, 'id' | 'verifiedBuyer' | 'createdAt'>,
  ) => Promise<void>;
}

function StarRow({ rating }: { rating: number }) {
  return (
    <span className="pdp-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={14}
          strokeWidth={1.6}
          fill={star <= Math.round(rating) ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function ProductReviews({
  productId,
  productName,
  reviews,
  onSubmitReview,
}: ProductReviewsProps) {
  const commentId = useId();
  const [formOpen, setFormOpen] = useState(false);
  const [author, setAuthor] = useState('');
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [fitFeedback, setFitFeedback] = useState<FitFeedback>('True to Size');
  const [sizePurchased, setSizePurchased] = useState('');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const stats = useMemo(() => {
    if (reviews.length === 0) {
      return {
        avg: 0,
        counts: [0, 0, 0, 0, 0],
        fitSummary: 'True to Size',
      };
    }

    const total = reviews.reduce((sum, r) => sum + r.rating, 0);
    const counts = [5, 4, 3, 2, 1].map(
      (star) => reviews.filter((r) => r.rating === star).length,
    );

    const fitCounts = new Map<FitFeedback, number>();
    for (const r of reviews) {
      fitCounts.set(r.fitFeedback, (fitCounts.get(r.fitFeedback) ?? 0) + 1);
    }
    let topFit: FitFeedback = 'True to Size';
    let topFitCount = 0;
    for (const [fit, count] of fitCounts.entries()) {
      if (count > topFitCount) {
        topFit = fit;
        topFitCount = count;
      }
    }

    return {
      avg: Number((total / reviews.length).toFixed(1)),
      counts,
      fitSummary: topFit,
    };
  }, [reviews]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!author.trim() || !title.trim() || !comment.trim()) {
      setFormError('Please enter your name, review headline, and comment.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await onSubmitReview({
        productId,
        author: author.trim(),
        rating,
        title: title.trim(),
        comment: comment.trim(),
        fitFeedback,
        sizePurchased: sizePurchased.trim() || undefined,
      });
      setAuthor('');
      setTitle('');
      setComment('');
      setSizePurchased('');
      setRating(5);
      setFitFeedback('True to Size');
      setFormOpen(false);
      setSubmittedNotice(true);
    } catch {
      setFormError('Could not save your review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="pdp-reviews" aria-labelledby="pdp-reviews-heading">
      <div className="section-header section-header--split">
        <div>
          <span className="eyebrow">Client Feedback</span>
          <h2 id="pdp-reviews-heading" className="section-header__title">
            Customer Reviews ({reviews.length})
          </h2>
        </div>

        <Button
          variant="secondary"
          size="sm"
          aria-expanded={formOpen}
          onClick={() => {
            setFormOpen((prev) => !prev);
            setSubmittedNotice(false);
          }}
        >
          {formOpen ? 'Cancel Review' : 'Write a Review'}
        </Button>
      </div>

      {submittedNotice && (
        <div
          className="pdp-feedback pdp-feedback--success"
          role="status"
          style={{ marginBottom: 'var(--space-6)' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <CheckCircle2 size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>Thank you — your review for {productName} has been posted.</span>
          </span>
        </div>
      )}

      {/* Rating Overview */}
      <div className="pdp-reviews__summary">
        <div className="pdp-reviews__score-box">
          <div className="pdp-reviews__avg">{stats.avg.toFixed(1)}</div>
          <StarRow rating={stats.avg} />
          <p className="pdp-reviews__meta">
            Based on {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'} &middot; Fits{' '}
            <strong>{stats.fitSummary}</strong>
          </p>
        </div>

        <div className="pdp-reviews__bars" aria-label="Rating breakdown">
          {[5, 4, 3, 2, 1].map((star, idx) => {
            const count = stats.counts[idx];
            const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
            return (
              <div key={star} className="pdp-reviews__bar-row">
                <span className="pdp-reviews__bar-label">{star} ★</span>
                <div className="pdp-reviews__bar-track" aria-hidden="true">
                  <div className="pdp-reviews__bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="pdp-reviews__bar-count">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Write a Review Form */}
      {formOpen && (
        <form className="pdp-review-form" onSubmit={handleSubmit} noValidate>
          <h3 className="pdp-review-form__title">Review {productName}</h3>

          <div className="pdp-review-form__row">
            <div className="field">
              <span className="field__label">Overall Rating</span>
              <div className="pdp-rating-picker" role="group" aria-label="Select star rating">
                {([1, 2, 3, 4, 5] as const).map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`pdp-rating-btn ${star <= rating ? 'is-active' : ''}`}
                    aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                    aria-pressed={star === rating}
                    onClick={() => setRating(star)}
                  >
                    <Star
                      size={16}
                      strokeWidth={1.6}
                      fill={star <= rating ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>

            <Select
              label="Fit Feedback"
              value={fitFeedback}
              onChange={(event) => setFitFeedback(event.target.value as FitFeedback)}
              options={[
                { label: 'Runs Small', value: 'Runs Small' },
                { label: 'True to Size', value: 'True to Size' },
                { label: 'Runs Large', value: 'Runs Large' },
              ]}
            />
          </div>

          <div className="pdp-review-form__row">
            <Input
              label="Your Name"
              placeholder="e.g. Rohan Sharma"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              required
            />
            <Input
              label="Size Purchased (Optional)"
              placeholder="e.g. L, 32x32, 9"
              value={sizePurchased}
              onChange={(event) => setSizePurchased(event.target.value)}
            />
          </div>

          <Input
            label="Review Headline"
            placeholder="Summarize your impression"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />

          <div className="field">
            <label htmlFor={commentId} className="field__label">
              Your Review
            </label>
            <textarea
              id={commentId}
              rows={4}
              className="field__input pdp-review-textarea"
              placeholder="Share thoughts on fabric weight, sizing, stitching, or styling..."
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              required
            />
          </div>

          {formError && (
            <p className="field__error" role="alert">
              {formError}
            </p>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit Review'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* Review Cards */}
      <div className="pdp-review-list">
        {reviews.map((review) => (
          <article key={review.id} className="pdp-review-card">
            <div className="pdp-review-card__top">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <StarRow rating={review.rating} />
                <h3 className="pdp-review-card__title">{review.title}</h3>
              </div>
              <span className="pdp-review-card__date">{review.createdAt}</span>
            </div>

            <p className="pdp-review-card__body">{review.comment}</p>

            <div className="pdp-review-card__footer">
              <span className="pdp-review-card__author">{review.author}</span>
              {review.verifiedBuyer && <Badge tone="success">Verified Buyer</Badge>}
              <Badge tone="neutral">Fit: {review.fitFeedback}</Badge>
              {review.sizePurchased && (
                <span className="pdp-review-card__size">Size: {review.sizePurchased}</span>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
