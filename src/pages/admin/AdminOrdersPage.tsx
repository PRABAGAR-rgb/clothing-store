import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, X } from 'lucide-react';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { useAdminContext } from '@/layouts/AdminLayout';
import { Button } from '@/components/ui/Button';
import { adminService } from '@/services/adminService';
import { formatINR } from '@/utils/currency';
import type { AdminOrder, OrderFulfillmentStatus } from '@/types/admin';

const FULFILLMENT_OPTIONS: OrderFulfillmentStatus[] = [
  'Unfulfilled',
  'Packing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminOrdersPage() {
  const { canViewPersonalInfo } = useAdminContext();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderFulfillmentStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [nextFulfillment, setNextFulfillment] = useState<OrderFulfillmentStatus>('Unfulfilled');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    adminService.listOrders().then((data) => {
      setOrders(data);
      setLoading(false);
    });
  }, []);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.fulfillmentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.items.some((item) => item.productName.toLowerCase().includes(q))
      );
    });
  }, [orders, searchQuery, statusFilter]);

  const handleOpenOrder = (order: AdminOrder) => {
    setSelectedOrder(order);
    setNextFulfillment(order.fulfillmentStatus);
  };

  const handleUpdateFulfillment = async () => {
    if (!selectedOrder) return;
    const updated = await adminService.updateOrderFulfillment(
      selectedOrder.id,
      nextFulfillment,
    );
    setOrders(updated);
    const refreshed = updated.find((o) => o.id === selectedOrder.id) ?? null;
    setSelectedOrder(refreshed);
    setFeedback(
      `Updated fulfillment for #${selectedOrder.orderNumber} to "${nextFulfillment}".`,
    );
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Orders</h2>
          <p className="admin-page-head__sub">
            Search orders, inspect line items, and update fulfillment status. Sensitive payment credentials are never stored or shown.
          </p>
        </div>
      </div>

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
              <label htmlFor="ord-search" className="field__label field__label--plain">
                Search Orders
              </label>
              <input
                id="ord-search"
                type="search"
                className="admin-input"
                placeholder="Order #, customer, garment..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="ord-status" className="field__label field__label--plain">
                Fulfillment Status
              </label>
              <select
                id="ord-status"
                className="admin-input"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | OrderFulfillmentStatus)
                }
              >
                <option value="all">All Statuses</option>
                {FULFILLMENT_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <span style={{ fontSize: '0.8125rem', color: 'var(--admin-ink-secondary)' }}>
            {loading ? 'Loading…' : `${filteredOrders.length} orders`}
          </span>
        </div>

        {filteredOrders.length === 0 && !loading ? (
          <div className="admin-empty-box">
            <p>No orders match your search criteria.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Order #</th>
                  <th scope="col">Date</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Payment</th>
                  <th scope="col">Fulfillment</th>
                  <th scope="col">Total</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td style={{ fontWeight: 600 }}>#{order.orderNumber}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--admin-ink-secondary)' }}>
                      {order.placedAt}
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{order.customerName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                        {order.shippingCity}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                        <StatusBadge status={order.paymentStatus} />
                        <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                          {order.paymentMethod}
                        </span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={order.fulfillmentStatus} />
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {formatINR(order.subtotal + order.codFeeRs)}
                    </td>
                    <td>
                      <Button
                        variant="admin-secondary"
                        size="sm"
                        onClick={() => handleOpenOrder(order)}
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>View</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail & Fulfillment Update Modal */}
      {selectedOrder && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="ord-detail-title">
            <div className="admin-modal__header">
              <h3 id="ord-detail-title" className="admin-panel-title">
                Order #{selectedOrder.orderNumber}
              </h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close order details"
                onClick={() => setSelectedOrder(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-modal__body">
              <div className="admin-form-grid">
                <div>
                  <div className="metric-card__label">Customer</div>
                  <div style={{ fontWeight: 600 }}>{selectedOrder.customerName}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--admin-ink-secondary)' }}>
                    {canViewPersonalInfo ? selectedOrder.customerEmail : 'Email restricted by role'}
                  </div>
                </div>
                <div>
                  <div className="metric-card__label">Shipping Destination</div>
                  <div style={{ fontSize: '0.875rem' }}>
                    {canViewPersonalInfo
                      ? `${selectedOrder.shippingAddress}, ${selectedOrder.shippingCity}`
                      : `${selectedOrder.shippingCity} (Street address restricted)`}
                  </div>
                </div>
                <div>
                  <div className="metric-card__label">Payment Method</div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.2rem' }}>
                    <span>{selectedOrder.paymentMethod}</span>
                    <StatusBadge status={selectedOrder.paymentStatus} />
                  </div>
                </div>
                <div>
                  <div className="metric-card__label">Placed At</div>
                  <div style={{ fontSize: '0.875rem' }}>{selectedOrder.placedAt}</div>
                </div>
              </div>

              <div className="admin-table-wrap" style={{ border: '1px solid var(--admin-border)', borderRadius: 'var(--radius-sm)' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Item</th>
                      <th scope="col">Variant</th>
                      <th scope="col">Qty</th>
                      <th scope="col">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items.map((item, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 500 }}>{item.productName}</td>
                        <td style={{ fontSize: '0.8rem' }}>
                          {item.color} / {item.size}
                        </td>
                        <td>{item.quantity}</td>
                        <td style={{ fontWeight: 600 }}>{formatINR(item.unitPrice * item.quantity)}</td>
                      </tr>
                    ))}
                    {selectedOrder.codFeeRs > 0 && (
                      <tr>
                        <td colSpan={3}>Cash on Delivery Handling Charge</td>
                        <td style={{ fontWeight: 600 }}>{formatINR(selectedOrder.codFeeRs)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div className="field" style={{ minWidth: '14rem', flex: 1 }}>
                  <label htmlFor="ord-fulfill-select" className="field__label field__label--plain">
                    Update Fulfillment Status
                  </label>
                  <select
                    id="ord-fulfill-select"
                    className="admin-input"
                    value={nextFulfillment}
                    onChange={(e) =>
                      setNextFulfillment(e.target.value as OrderFulfillmentStatus)
                    }
                  >
                    {FULFILLMENT_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
                <Button variant="admin-primary" onClick={handleUpdateFulfillment}>
                  Save Fulfillment
                </Button>
              </div>
            </div>

            <div className="admin-modal__footer">
              <Button variant="admin-secondary" onClick={() => setSelectedOrder(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
