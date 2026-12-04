import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import {
  FOOTER_LINK_GROUPS,
  STORE_BRAND_NAME,
  STORE_LOGO_URL,
} from '@/data/navigation';

export function StoreFooter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleNewsletterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="store-footer">
      <Container width="wide">
        <div className="store-footer__grid">
          <div className="store-footer__brand">
            <div className="store-footer__brand-lockup">
              <img
                src={STORE_LOGO_URL}
                alt={STORE_BRAND_NAME}
                className="store-footer__logo-img"
              />
              <div className="store-footer__wordmark">{STORE_BRAND_NAME}</div>
            </div>
            <p className="store-footer__lead">
              Contemporary men’s casualwear, heavyweight graphic tees, embroidered shirts,
              and structured outerwear crafted for everyday presence.
            </p>

            <form
              className="store-footer__newsletter"
              onSubmit={handleNewsletterSubmit}
              aria-label="Private client dispatches signup"
            >
              <label htmlFor="footer-newsletter-email" className="eyebrow" style={{ color: '#C2BCB2' }}>
                Private Client Dispatches
              </label>
              <div className="store-footer__newsletter-row">
                <input
                  id="footer-newsletter-email"
                  type="email"
                  className="store-footer__input"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (subscribed) setSubscribed(false);
                  }}
                  required
                />
                <Button type="submit" variant="inverse" size="md">
                  Join
                </Button>
              </div>
              {subscribed && (
                <p className="field__hint" style={{ color: '#FAF8F5' }} role="status">
                  Preview notice: Dispatch registration will connect to the backend in a later phase.
                </p>
              )}
            </form>
          </div>

          {FOOTER_LINK_GROUPS.map((group) => (
            <div key={group.heading}>
              <h2 className="store-footer__col-heading">{group.heading}</h2>
              <ul className="store-footer__links">
                {group.links.map((link) => (
                  <li key={link.to + link.label}>
                    <Link to={link.to} className="store-footer__link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="store-footer__bottom">
          <span>&copy; 2026 {STORE_BRAND_NAME}. Men’s Clothing Only.</span>
          <span>Foundation Preview · Sample Storefront Data</span>
        </div>
      </Container>
    </footer>
  );
}
