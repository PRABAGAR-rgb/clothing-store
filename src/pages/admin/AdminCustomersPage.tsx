import { useEffect, useMemo, useState } from 'react';
import { Eye, Lock, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { useAdminContext } from '@/layouts/AdminLayout';
import { Button } from '@/components/ui/Button';
import { adminService } from '@/services/adminService';
import { formatINR } from '@/utils/currency';
import type { AdminCustomer, AdminOrder, CustomerAccountStatus } from '@/types/admin';

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '•••@•••';
  return `${local.slice(0, 1)}***@${domain}`;
}

function maskPhone(phone: string): string {
  const digits = phone.slice(-4);
  return `••••• ${digits}`;
}

export function AdminCustomersPage() {
  const { adminRole, canViewPersonalInfo } = useAdminContext();
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CustomerAccountStatus>('all');
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomer | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<AdminCustomer | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([adminService.listCustomers(), adminService.listOrders()]).then(
      ([custs, ords]) => {
        setCustomers(custs);
        setOrders(ords);
        setLoading(false);
      },
    );
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        (canViewPersonalInfo && c.email.toLowerCase().includes(q))
      );
    });
  }, [customers, statusFilter, searchQuery, canViewPersonalInfo]);

  const customerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    return orders.filter(
      (o) =>
        o.customerId === selectedCustomer.id ||
        o.customerName.toLowerCase() === selectedCustomer.name.toLowerCase(),
    );
  }, [orders, selectedCustomer]);

  const handleStatusChange = async (customer: AdminCustomer, nextStatus: CustomerAccountStatus) => {
    const updated = await adminService.updateCustomerStatus(customer.id, nextStatus);
    setCustomers(updated);
    const refreshed = updated.find((c) => c.id === customer.id) ?? null;
    if (selectedCustomer?.id === customer.id) {
      setSelectedCustomer(refreshed);
    }
    setFeedback(`Updated account status for ${customer.name} to ${nextStatus}.`);
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Customers</h2>
          <p className="admin-page-head__sub">
            Review client accounts, order history, and account status. Access to personal contact info follows role permissions.
          </p>
        </div>
      </div>

      {!canViewPersonalInfo && (
        <div className="admin-banner admin-banner--warning" role="status">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={16} aria-hidden="true" />
            <span>
              <strong>Restricted PII Mode ({adminRole}):</strong> Email, phone, and street
              addresses are masked. Switch role in the top bar to Store Director for full access.
            </span>
          </span>
        </div>
      )}

      {feedback && (
        <div className="admin-banner admin-banner--success" role="status">
          <span>{feedback}</span>
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={() => setFeedback(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="admin-toolbar__filters">
            <div className="field">
              <label htmlFor="cust-search" className="field__label field__label--plain">
                Search Customers
              </label>
              <input
                id="cust-search"
                type="search"
                className="admin-input"
                placeholder={canViewPersonalInfo ? 'Name, city, or email...' : 'Name or city...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="cust-status" className="field__label field__label--plain">
                Account Status
              </label>
              <select
                id="cust-status"
                className="admin-input"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | CustomerAccountStatus)
                }
              >
                <option value="all">All Accounts</option>
                <option value="Active">Active</option>
                <option value="VIP">VIP</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          </div>

          <span style={{ fontSize: '0.8125rem', color: 'var(--admin-ink-secondary)' }}>
            {loading ? 'Loading…' : `${filteredCustomers.length} customers`}
          </span>
        </div>

        {filteredCustomers.length === 0 && !loading ? (
          <div className="admin-empty-box">
            <p>No customers match your search.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Contact</th>
                  <th scope="col">City</th>
                  <th scope="col">Orders</th>
                  <th scope="col">Lifetime Spend</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{customer.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                        Joined {customer.joinedAt}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      <div>
                        {canViewPersonalInfo ? customer.email : maskEmail(customer.email)}
                      </div>
                      <div style={{ color: 'var(--admin-ink-muted)' }}>
                        {canViewPersonalInfo ? customer.phone : maskPhone(customer.phone)}
                      </div>
                    </td>
                    <td>{customer.city}</td>
                    <td>{customer.orderCount}</td>
                    <td style={{ fontWeight: 600 }}>{formatINR(customer.lifetimeSpend)}</td>
                    <td>
                      <StatusBadge status={customer.status} />
                    </td>
                    <td>
                      <Button
                        variant="admin-secondary"
                        size="sm"
                        onClick={() => setSelectedCustomer(customer)}
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>Details</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Account Details Modal */}
      {selectedCustomer && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCustomer(null);
          }}
        >
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="cust-detail-title">
            <div className="admin-modal__header">
              <h3 id="cust-detail-title" className="admin-panel-title">
                Customer Profile — {selectedCustomer.name}
              </h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close"
                onClick={() => setSelectedCustomer(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-modal__body">
              <div className="admin-form-grid">
                <div>
                  <div className="metric-card__label">Email</div>
                  <div style={{ fontSize: '0.875rem' }}>
                    {canViewPersonalInfo
                      ? selectedCustomer.email
                      : maskEmail(selectedCustomer.email)}
                  </div>
                </div>
                <div>
                  <div className="metric-card__label">Phone</div>
                  <div style={{ fontSize: '0.875rem' }}>
                    {canViewPersonalInfo
                      ? selectedCustomer.phone
                      : maskPhone(selectedCustomer.phone)}
                  </div>
                </div>
                <div className="admin-form-grid__full">
                  <div className="metric-card__label">Address</div>
                  <div style={{ fontSize: '0.875rem' }}>
                    {canViewPersonalInfo
                      ? `${selectedCustomer.address}, ${selectedCustomer.city}`
                      : `${selectedCustomer.city} (Street address hidden for ${adminRole})`}
                  </div>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                  Order History ({customerOrders.length} matched)
                </h4>
                {customerOrders.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--admin-ink-muted)' }}>
                    No recent orders found in the current view.
                  </p>
                ) : (
                  <div className="admin-table-wrap" style={{ border: '1px solid var(--admin-border)', borderRadius: 'var(--radius-sm)' }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th scope="col">Order</th>
                          <th scope="col">Date</th>
                          <th scope="col">Fulfillment</th>
                          <th scope="col">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {customerOrders.map((ord) => (
                          <tr key={ord.id}>
                            <td style={{ fontWeight: 600 }}>#{ord.orderNumber}</td>
                            <td>{ord.placedAt}</td>
                            <td>
                              <StatusBadge status={ord.fulfillmentStatus} />
                            </td>
                            <td style={{ fontWeight: 600 }}>{formatINR(ord.subtotal + ord.codFeeRs)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid var(--admin-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Account Status:</span>
                  <StatusBadge status={selectedCustomer.status} />
                </div>

                <div className="admin-action-row">
                  {selectedCustomer.status !== 'Active' && (
                    <Button
                      variant="admin-secondary"
                      size="sm"
                      onClick={() => handleStatusChange(selectedCustomer, 'Active')}
                    >
                      Set Active
                    </Button>
                  )}
                  {selectedCustomer.status !== 'VIP' && (
                    <Button
                      variant="admin-secondary"
                      size="sm"
                      onClick={() => handleStatusChange(selectedCustomer, 'VIP')}
                    >
                      Promote to VIP
                    </Button>
                  )}
                  {selectedCustomer.status !== 'Suspended' && (
                    <Button
                      variant="admin-primary"
                      size="sm"
                      className="btn--admin-danger"
                      onClick={() => setSuspendTarget(selectedCustomer)}
                    >
                      Suspend Account
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="admin-modal__footer">
              <Button variant="admin-secondary" onClick={() => setSelectedCustomer(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(suspendTarget)}
        title="Suspend Customer Account?"
        description={`Suspending ${suspendTarget?.name} disables future storefront checkouts until reactivated by a Store Director.`}
        confirmLabel="Suspend Account"
        onCancel={() => setSuspendTarget(null)}
        onConfirm={() => {
          if (suspendTarget) {
            handleStatusChange(suspendTarget, 'Suspended');
          }
          setSuspendTarget(null);
        }}
      />
    </>
  );
}
