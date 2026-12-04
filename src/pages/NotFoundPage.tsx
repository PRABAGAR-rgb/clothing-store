import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { STORE_BRAND_NAME } from '@/data/navigation';

export function NotFoundPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        backgroundColor: 'var(--color-bg-ivory)',
        color: 'var(--color-ink-primary)',
        paddingBlock: 'var(--space-16)',
      }}
    >
      <Container width="narrow">
        <main
          style={{
            backgroundColor: 'var(--color-bg-white)',
            border: '1px solid var(--color-border-hairline)',
            borderRadius: 'var(--radius-xs)',
            padding: 'var(--space-10)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
          }}
        >
          <span className="eyebrow">{STORE_BRAND_NAME} &middot; 404</span>
          <h1
            className="font-display"
            style={{
              fontSize: 'clamp(2rem, 4vw, 3rem)',
              fontWeight: 400,
              lineHeight: 'var(--leading-tight)',
            }}
          >
            Page Not Found
          </h1>
          <p
            style={{
              fontSize: 'var(--text-base)',
              color: 'var(--color-ink-secondary)',
              maxWidth: '46ch',
              lineHeight: 'var(--leading-relaxed)',
            }}
          >
            The page or garment archive you requested could not be located. Return to the
            menswear storefront or navigate to the store administration console.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', paddingTop: 'var(--space-2)' }}>
            <Button to="/" variant="primary">
              Return to Storefront
            </Button>
            <Button to="/admin" variant="secondary">
              Open Admin Overview
            </Button>
          </div>
        </main>
      </Container>
    </div>
  );
}
