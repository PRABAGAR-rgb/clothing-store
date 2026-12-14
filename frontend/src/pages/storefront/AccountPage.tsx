import { useEffect, useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Input } from '@/components/ui/Input';
import { apiRequest, authService } from '@/services/apiClient';

interface AccountProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

interface AccountOrder {
  id: string;
  orderNumber: string;
  placedAt: string;
  paymentMethod: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  totalAmount: number;
  items: Array<{ productName: string; sku: string; color: string; size: string; quantity: number; unitPrice: number }>;
}

export function AccountPage() {
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadAccount = async () => {
    const user = await authService.me();
    if (user.role !== 'customer') throw new Error('Sign in with a customer account to view orders.');
    const [account, orderList] = await Promise.all([
      apiRequest<AccountProfile>('/account'),
      apiRequest<AccountOrder[]>('/account/orders'),
    ]);
    setProfile(account);
    setOrders(orderList);
  };

  useEffect(() => {
    let active = true;
    loadAccount().catch((cause: unknown) => {
      if (active && cause instanceof Error && !cause.message.includes('not signed in')) setError(cause.message);
    }).finally(() => {
      if (active) setBusy(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const user = mode === 'register'
        ? await authService.register(name, email, phone, password)
        : await authService.login(email, password);
      if (user.role !== 'customer') throw new Error('This page is for customer accounts.');
      await loadAccount();
      setPassword('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to access your account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      setProfile(null);
      setOrders([]);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign out.');
    }
  };

  if (busy) {
    return <main className="catalog-state-card" role="status">Loading your account…</main>;
  }

  return (
    <section className="placeholder-band" aria-labelledby="account-heading">
      <Container width="standard">
        <div className="placeholder-panel">
          <span className="eyebrow">SWAG FASHION / CUSTOMER ACCOUNT</span>
          <h1 id="account-heading" className="section-header__title">
            {profile ? `Welcome, ${profile.name}` : 'Your Account'}
          </h1>
          {profile ? (
            <>
              <p className="section-header__desc">{profile.email} · {profile.phone || 'No phone number saved'}</p>
              <Button variant="secondary" onClick={() => void handleLogout()}>Sign out</Button>
              <h2 className="checkout-card__title" style={{ marginTop: '2rem' }}>Order History</h2>
              {orders.length === 0 ? (
                <p className="section-header__desc">No orders are linked to this account yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {orders.map((order) => (
                    <article key={order.id} className="admin-card" style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                        <strong>Order {order.orderNumber}</strong>
                        <Badge tone={order.paymentStatus === 'Paid' ? 'success' : 'warning'}>{order.paymentStatus}</Badge>
                      </div>
                      <p className="section-header__desc">
                        {new Date(order.placedAt).toLocaleDateString()} · {order.fulfillmentStatus} · ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                      </p>
                      {order.items.map((item, index) => (
                        <div key={`${item.sku}-${index}`} style={{ fontSize: '0.85rem' }}>
                          {item.quantity} × {item.productName} — {item.color}, {item.size}
                        </div>
                      ))}
                    </article>
                  ))}
                </div>
              )}
            </>
          ) : (
            <form onSubmit={handleSubmit} style={{ maxWidth: '28rem', display: 'grid', gap: '1rem' }}>
              {mode === 'register' && (
                <>
                  <Input label="Full Name" required value={name} onChange={(event) => setName(event.target.value)} />
                  <Input label="Mobile Number" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} />
                </>
              )}
              <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              <Input label="Password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} hint="Use at least 12 characters." />
              {error && <p className="pdp-feedback pdp-feedback--error" role="alert">{error}</p>}
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
                {mode === 'login' ? 'Create a customer account' : 'I already have an account'}
              </Button>
            </form>
          )}
        </div>
      </Container>
    </section>
  );
}
