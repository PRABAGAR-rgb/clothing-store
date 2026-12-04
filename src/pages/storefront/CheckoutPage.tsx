import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, Building2, CheckCircle2, Smartphone, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Input } from '@/components/ui/Input';
import { useCart, type CartItem } from '@/context/CartContext';
import { getOfferStatus } from '@/services/adminService';
import { storefrontService } from '@/services/storefrontService';
import type { AdminCollection, AdminOffer } from '@/types/admin';
import { formatINR } from '@/utils/currency';
import '@/components/storefront/checkout.css';

export type PaymentMethod = 'upi' | 'net-banking' | 'cod';

const COD_FEE_RS = 12;

interface ConfirmedOrder {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  codFeeRs: number;
  promoCode?: string;
  discountRs: number;
  subtotal: number;
  totalAmount: number;
  paymentStatus: string;
  items: CartItem[];
  confirmedAt: string;
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  upi: 'UPI (Bank / UPI gateway pending integration)',
  'net-banking': 'Net Banking (Bank portal pending integration)',
  cod: `Cash on Delivery (COD · ₹${COD_FEE_RS} handling charge)`,
};

export function CheckoutPage() {
  const { items, subtotal, clearCart, syncError } = useCart();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [offers, setOffers] = useState<AdminOffer[]>([]);
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [promoInput, setPromoInput] = useState('');
  const [appliedOffer, setAppliedOffer] = useState<AdminOffer | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);
  const [checkoutQuote, setCheckoutQuote] = useState<{
    subtotal: number;
    discountAmount: number;
    shippingAmount: number;
    codFee: number;
    totalAmount: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([storefrontService.listOffers(), storefrontService.listCollections()])
      .then(([offerList, colList]) => {
        setOffers(offerList);
        setCollections(colList);
      })
      .catch((error: unknown) => {
        setFormError(error instanceof Error ? error.message : 'Unable to load current offers.');
      });
  }, []);

  useEffect(() => {
    if (items.length === 0) {
      setCheckoutQuote(null);
      return;
    }
    let active = true;
    storefrontService.quoteCheckout({
      paymentMethod,
      promoCode: appliedOffer?.code,
    }).then((quote) => {
    if (active) {
      setCheckoutQuote(quote);
      setFormError(null);
    }
    }).catch((error: unknown) => {
      if (active) setFormError(error instanceof Error ? error.message : 'Unable to calculate checkout total.');
    });
    return () => {
      active = false;
    };
  }, [items, paymentMethod, appliedOffer]);

  const formatPrice = (amount: number) => formatINR(amount);

  const computeDiscountForOffer = (offer: AdminOffer | null): { discount: number; eligibleSubtotal: number } => {
    if (!offer || items.length === 0) return { discount: 0, eligibleSubtotal: 0 };

    let eligibleSubtotal = subtotal;
    if (offer.scope === 'products') {
      eligibleSubtotal = items
        .filter((item) => offer.eligibleIds.includes(item.productId))
        .reduce((sum, item) => sum + item.price * item.quantity, 0);
    } else if (offer.scope === 'collections') {
      const eligibleProductIds = new Set(
        collections
          .filter((col) => offer.eligibleIds.includes(col.id))
          .flatMap((col) => col.productIds),
      );
      eligibleSubtotal = items
        .filter((item) => eligibleProductIds.has(item.productId))
        .reduce((sum, item) => sum + item.price * item.quantity, 0);
    }

    if (eligibleSubtotal <= 0) return { discount: 0, eligibleSubtotal: 0 };
    if (offer.minPurchase && subtotal < offer.minPurchase) {
      return { discount: 0, eligibleSubtotal };
    }

    const discount =
      offer.discountType === 'percentage'
        ? Math.round((eligibleSubtotal * offer.discountValue) / 100)
        : Math.min(eligibleSubtotal, offer.discountValue);

    return { discount: Math.max(0, discount), eligibleSubtotal };
  };

  const { discount: promoDiscount } = computeDiscountForOffer(appliedOffer);
  const codFee = paymentMethod === 'cod' ? COD_FEE_RS : 0;
  const checkoutSubtotal = checkoutQuote?.subtotal ?? subtotal;
  const checkoutDiscount = checkoutQuote?.discountAmount ?? promoDiscount;
  const checkoutCodFee = checkoutQuote?.codFee ?? codFee;
  const totalPayable = checkoutQuote?.totalAmount ?? Math.max(0, subtotal - promoDiscount) + codFee;

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoFeedback({ type: 'error', text: 'Enter an offer code (for example SWAG15).' });
      return;
    }

    const match = offers.find((o) => o.code.toUpperCase() === code);
    if (!match) {
      setAppliedOffer(null);
      setPromoFeedback({ type: 'error', text: `Offer code "${code}" was not found.` });
      return;
    }

    const status = getOfferStatus(match);
    if (status === 'Expired') {
      setAppliedOffer(null);
      setPromoFeedback({ type: 'error', text: `Offer code "${code}" expired on ${match.endDate}.` });
      return;
    }
    if (status === 'Scheduled') {
      setAppliedOffer(null);
      setPromoFeedback({ type: 'error', text: `Offer code "${code}" starts on ${match.startDate}.` });
      return;
    }

    const { discount, eligibleSubtotal } = computeDiscountForOffer(match);
    if (eligibleSubtotal <= 0) {
      setAppliedOffer(null);
      setPromoFeedback({
        type: 'error',
        text: `None of the items in your bag are eligible for "${code}" (${match.name}).`,
      });
      return;
    }
    if (match.minPurchase && subtotal < match.minPurchase) {
      setAppliedOffer(null);
      setPromoFeedback({
        type: 'error',
        text: `Add ${formatINR(match.minPurchase - subtotal)} more to meet the ${formatINR(match.minPurchase)} minimum for "${code}".`,
      });
      return;
    }

    setAppliedOffer(match);
    setPromoFeedback({
      type: 'success',
      text: `Applied ${match.code} — saving ${formatINR(discount)} (${match.name}).`,
    });
  };

  const handleRemovePromo = () => {
    setAppliedOffer(null);
    setPromoInput('');
    setPromoFeedback(null);
  };

  const handleConfirmOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (items.length === 0) return;

    if (!fullName.trim() || !phone.trim() || !address.trim() || !city.trim() || !postalCode.trim()) {
      setFormError('Please fill in your name, mobile number, and full delivery address.');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const order = await storefrontService.createOrder({
        customerName: fullName.trim(),
        customerEmail: email.trim(),
        phone: phone.trim(),
        addressLine1: address.trim(),
        city: city.trim(),
        region: 'India',
        postalCode: postalCode.trim(),
        paymentMethod,
        promoCode: appliedOffer?.code,
      });
      setConfirmedOrder({
        ...order,
        items: order.items.map((item, index) => ({
          key: `${order.orderNumber}-${index}`,
          productId: item.productId,
          productSlug: '',
          name: item.name,
          price: item.price,
          currency: 'INR',
          color: item.color,
          size: item.size as CartItem['size'],
          quantity: item.quantity,
          imageAlt: item.name,
        })),
      });
      clearCart();
    } catch (error: unknown) {
      setFormError(error instanceof Error ? error.message : 'Unable to create the order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <section className="checkout-section" aria-labelledby="order-confirmed-heading">
        <Container width="narrow">
          <div className="order-confirmed-card" role="status">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <CheckCircle2 size={24} strokeWidth={1.8} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
              <Badge tone="success">Order Confirmed</Badge>
              <span className="eyebrow">Order #{confirmedOrder.orderNumber}</span>
            </div>

            <h1 id="order-confirmed-heading" className="section-header__title">
              Thank you, {confirmedOrder.customerName}
            </h1>

            <p className="section-header__desc">
              Development checkout created this order in MySQL. No payment was processed; connect a payment provider before enabling production checkout.
            </p>

            <div className="order-confirmed__meta">
              <div>
                <div className="eyebrow">Payment Method</div>
                <div style={{ fontSize: '0.875rem', fontWeight: 500, marginTop: '0.25rem' }}>
                  {PAYMENT_LABELS[confirmedOrder.paymentMethod]}
                </div>
              </div>
              <div>
                <div className="eyebrow">Deliver To</div>
                <div style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>
                  {confirmedOrder.address}, {confirmedOrder.city} — {confirmedOrder.postalCode}
                </div>
              </div>
              <div>
                <div className="eyebrow">Order Total</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, marginTop: '0.25rem' }}>
                  {formatPrice(confirmedOrder.totalAmount)}
                </div>
              </div>
            </div>

            <div className="checkout-summary__items">
              {confirmedOrder.items.map((item) => (
                <div key={item.key} className="checkout-summary__item">
                  <span>
                    {item.quantity} &times; {item.name} ({item.color}, {item.size})
                  </span>
                  <strong>{formatPrice(item.price * item.quantity)}</strong>
                </div>
              ))}
              {confirmedOrder.discountRs > 0 && (
                <div className="checkout-summary__item" style={{ color: 'var(--status-success-text)' }}>
                  <span>Promo Code ({confirmedOrder.promoCode})</span>
                  <strong>- {formatPrice(confirmedOrder.discountRs)}</strong>
                </div>
              )}
              {confirmedOrder.codFeeRs > 0 && (
                <div className="checkout-summary__item">
                  <span>Cash on Delivery (COD) Charge</span>
                  <strong>&#8377;{confirmedOrder.codFeeRs}</strong>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Button to="/collections/all" variant="primary">
                Continue Shopping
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

  if (items.length === 0) {
    return (
      <section className="checkout-section">
        <Container width="narrow">
          <div className="catalog-state-card">
            <span className="eyebrow">SWAG FASHION · Checkout</span>
            <h1 className="catalog-state-card__title">Your bag is empty</h1>
            <p className="catalog-state-card__desc">
              Select a garment or footwear item first, then click Proceed to Buy to choose your
              payment method and confirm your order.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Button to="/collections/all" variant="primary">
                Browse Menswear
              </Button>
              <Button to="/collections/footwear" variant="secondary">
                Browse Footwear
              </Button>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="checkout-section" aria-labelledby="checkout-heading">
      <Container width="wide">
        <div>
          <span className="eyebrow">SWAG FASHION · Order Checkout</span>
          <h1 id="checkout-heading" className="section-header__title">
            Delivery &amp; Payment Method
          </h1>
        </div>

        <form className="checkout-layout" onSubmit={handleConfirmOrder} noValidate>
          {/* Left Column: Address + Payment Selection */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <section className="checkout-card" aria-labelledby="checkout-address-title">
              <h2 id="checkout-address-title" className="checkout-card__title">
                1. Delivery Details
              </h2>

              <div className="checkout-form-grid">
                <Input
                  label="Full Name"
                  placeholder="e.g. Arjun Mehta"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <Input
                  label="Mobile Number"
                  type="tel"
                  placeholder="e.g. +91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <div className="checkout-form-grid__full">
                  <Input
                    label="Street Address"
                    placeholder="House / Flat No., Street, Landmark"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </div>
                <Input
                  label="City"
                  placeholder="e.g. Bengaluru"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
                <Input
                  label="PIN / Postal Code"
                  placeholder="e.g. 560001"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  required
                />
              </div>
            </section>

            {syncError && (
              <div className="pdp-feedback pdp-feedback--error" role="alert">
                Cart sync failed; the server must have your cart before you can place an order: {syncError}
              </div>
            )}

            <section className="checkout-card" aria-labelledby="checkout-payment-title">
              <h2 id="checkout-payment-title" className="checkout-card__title">
                2. Select Payment Method
              </h2>

              <fieldset className="payment-options">
                <legend className="sr-only">Choose a payment method</legend>

                <label className={`payment-option ${paymentMethod === 'upi' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="upi"
                    checked={paymentMethod === 'upi'}
                    onChange={() => setPaymentMethod('upi')}
                  />
                  <div className="payment-option__body">
                    <div className="payment-option__head">
                      <span className="payment-option__title">
                        <Smartphone size={16} strokeWidth={1.7} aria-hidden="true" />
                        <span>UPI</span>
                      </span>
                      <Badge tone="success">No extra fee</Badge>
                    </div>
                    <p className="payment-option__desc">
                        Development mock only: this creates an unpaid order and does not charge your UPI account.
                    </p>
                  </div>
                </label>

                <label
                  className={`payment-option ${
                    paymentMethod === 'net-banking' ? 'is-selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="net-banking"
                    checked={paymentMethod === 'net-banking'}
                    onChange={() => setPaymentMethod('net-banking')}
                  />
                  <div className="payment-option__body">
                    <div className="payment-option__head">
                      <span className="payment-option__title">
                        <Building2 size={16} strokeWidth={1.7} aria-hidden="true" />
                        <span>Net Banking</span>
                      </span>
                      <Badge tone="success">No extra fee</Badge>
                    </div>
                    <p className="payment-option__desc">
                      Development mock only: no bank redirect or payment is performed.
                    </p>
                  </div>
                </label>

                <label className={`payment-option ${paymentMethod === 'cod' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                  />
                  <div className="payment-option__body">
                    <div className="payment-option__head">
                      <span className="payment-option__title">
                        <Banknote size={16} strokeWidth={1.7} aria-hidden="true" />
                        <span>Cash on Delivery (COD)</span>
                      </span>
                      <Badge tone="warning">+ &#8377;{COD_FEE_RS} COD Charge</Badge>
                    </div>
                    <p className="payment-option__desc">
                      Pay in cash or UPI upon delivery. A &#8377;{COD_FEE_RS} (12rs) Cash on
                      Delivery handling charge applies when COD is selected.
                    </p>
                  </div>
                </label>
              </fieldset>
            </section>
          </div>

          {/* Right Column: Order Summary + Confirm */}
          <aside className="checkout-summary" aria-label="Order summary">
            <h2 className="checkout-card__title">Order Summary</h2>

            <div className="checkout-summary__items">
              {items.map((item) => (
                <div key={item.key} className="checkout-summary__item">
                  <div className="checkout-summary__item-left">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.imageAlt}
                        className="checkout-summary__thumb"
                      />
                    )}
                    <div>
                      <Link to={`/products/${item.productSlug}`} style={{ fontWeight: 600 }}>
                        {item.name}
                      </Link>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                        {item.color} &middot; {item.size} &middot; Qty {item.quantity}
                      </div>
                    </div>
                  </div>
                  <strong>{formatPrice(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>

            <div
              style={{
                paddingTop: '0.5rem',
                paddingBottom: '0.75rem',
                borderBottom: '1px solid var(--color-border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                htmlFor="checkout-promo"
                className="eyebrow"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Tag size={12} aria-hidden="true" />
                <span>Offer / Promo Code</span>
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="checkout-promo"
                  type="text"
                  className="input__control"
                  style={{ flex: 1, minHeight: '2.35rem', padding: '0.35rem 0.65rem', textTransform: 'uppercase' }}
                  placeholder="Try SWAG15 or KICKS400"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
                {appliedOffer ? (
                  <Button type="button" variant="secondary" size="sm" onClick={handleRemovePromo}>
                    Remove
                  </Button>
                ) : (
                  <Button type="button" variant="secondary" size="sm" onClick={handleApplyPromo}>
                    Apply
                  </Button>
                )}
              </div>
              {promoFeedback && (
                <div
                  style={{
                    fontSize: '0.75rem',
                    color:
                      promoFeedback.type === 'success'
                        ? 'var(--status-success-text)'
                        : 'var(--status-danger-text, #991B1B)',
                    fontWeight: 500,
                  }}
                >
                  {promoFeedback.text}
                </div>
              )}
            </div>

            <div className="checkout-summary__rows">
              <div className="checkout-summary__row">
                <span>Items Subtotal</span>
                <span>{formatPrice(checkoutSubtotal)}</span>
              </div>
              {checkoutDiscount > 0 && appliedOffer && (
                <div
                  className="checkout-summary__row"
                  style={{ color: 'var(--status-success-text)', fontWeight: 500 }}
                >
                  <span>Offer ({appliedOffer.code})</span>
                  <span>- {formatPrice(checkoutDiscount)}</span>
                </div>
              )}
              <div className="checkout-summary__row">
                <span>Express Delivery</span>
                <span>Free</span>
              </div>
              {checkoutCodFee > 0 && (
                <div className="checkout-summary__row" style={{ color: 'var(--status-warning-text)', fontWeight: 500 }}>
                  <span>Cash on Delivery (COD) Charge</span>
                  <span>+ &#8377;{COD_FEE_RS}</span>
                </div>
              )}
            </div>

            <div className="checkout-summary__total">
              <span>Order Total</span>
              <span>{formatPrice(totalPayable)}</span>
            </div>

            {formError && (
              <div className="pdp-feedback pdp-feedback--error" role="alert">
                <span>{formError}</span>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" disabled={submitting} style={{ width: '100%' }}>
              {submitting ? 'Creating order…' : 'Confirm Development Order'}
            </Button>

            <p className="checkout-note">
              Development-only mock checkout: the server recalculates totals and reserves inventory, but no payment is processed.
            </p>
          </aside>
        </form>
      </Container>
    </section>
  );
}
