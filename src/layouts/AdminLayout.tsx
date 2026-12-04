import { useEffect, useState, type FormEvent } from 'react';
import { Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { AdminTopBar } from '@/components/admin/AdminTopBar';
import { ADMIN_NAV_ITEMS } from '@/data/navigation';
import type { AdminRole } from '@/types/admin';
import { authService } from '@/services/apiClient';
import { Button } from '@/components/ui/Button';
import '@/components/admin/admin.css';

export interface AdminOutletContext {
  adminRole: AdminRole;
  canViewPersonalInfo: boolean;
}

export function useAdminContext() {
  return useOutletContext<AdminOutletContext>();
}

export function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [sessionReady, setSessionReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [apiError, setApiError] = useState('');
  const location = useLocation();

  const currentNavItem =
    ADMIN_NAV_ITEMS.find((item) => item.to === location.pathname) ?? ADMIN_NAV_ITEMS[0];

  useEffect(() => {
    setDrawerOpen(false);
    setApiError('');
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    authService.me().then((user) => {
      if (!active) return;
      setAuthenticated(user.role === 'admin');
      setAdminName(user.name);
      setSessionReady(true);
    }).catch(() => {
      if (active) setSessionReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const showError = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      setApiError(detail || 'A request failed. Please try again.');
    };
    window.addEventListener('swag-api-error', showError);
    return () => window.removeEventListener('swag-api-error', showError);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginBusy(true);
    setLoginError('');
    try {
      const user = await authService.login(email, password);
      if (user.role !== 'admin') {
        await authService.logout();
        throw new Error('This account does not have administrator access.');
      }
      setAdminName(user.name);
      setAuthenticated(true);
      setPassword('');
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Unable to sign in.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
    } finally {
      setAuthenticated(false);
      setAdminName('');
    }
  };

  if (!sessionReady) {
    return <main className="admin-login"><p>Checking administrator session…</p></main>;
  }

  if (!authenticated) {
    return (
      <main className="admin-login">
        <form className="admin-card" onSubmit={handleLogin} style={{ maxWidth: '28rem', width: '100%', margin: '10vh auto', padding: '2rem' }}>
          <span className="eyebrow">SWAG FASHION / ADMIN</span>
          <h1 className="admin-page-head__title">Administrator sign in</h1>
          <p className="admin-page-head__sub">Use the administrator account configured for this store.</p>
          <label className="field">
            <span className="field__label field__label--plain">Email</span>
            <input className="admin-input" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="field">
            <span className="field__label field__label--plain">Password</span>
            <input className="admin-input" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {loginError && <p className="admin-banner admin-banner--error" role="alert">{loginError}</p>}
          <Button type="submit" variant="admin-primary" disabled={loginBusy}>
            {loginBusy ? 'Signing in…' : 'Sign in'}
          </Button>
          <p className="admin-page-head__sub">If the API is unavailable, start the backend and check its database configuration.</p>
        </form>
      </main>
    );
  }

  return (
    <div className="admin-shell">
      <a href="#admin-main-content" className="skip-link">
        Skip to admin workspace
      </a>

      <AdminSidebar />

      {drawerOpen && (
        <div
          id="admin-mobile-sidebar"
          className="admin-sidebar-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation drawer"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setDrawerOpen(false);
            }
          }}
        >
          <AdminSidebar isDrawer onClose={() => setDrawerOpen(false)} />
        </div>
      )}

      <div className="admin-workspace">
        <AdminTopBar
          pageTitle={currentNavItem.label}
          onOpenMenu={() => setDrawerOpen(true)}
          menuOpen={drawerOpen}
          adminName={adminName}
          onLogout={() => void handleLogout()}
        />

        <main id="admin-main-content" className="admin-main" tabIndex={-1}>
          <div className="admin-content-inner">
            {apiError && (
              <div className="admin-banner admin-banner--error" role="alert">
                {apiError}
                <button type="button" onClick={() => setApiError('')} aria-label="Dismiss error" style={{ float: 'right' }}>Dismiss</button>
              </div>
            )}
            <Outlet
              context={{
                adminRole: 'Store Director' as AdminRole,
                canViewPersonalInfo: true,
              } satisfies AdminOutletContext}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
