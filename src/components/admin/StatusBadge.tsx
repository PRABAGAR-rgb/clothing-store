import { Badge, type BadgeTone } from '@/components/ui/Badge';
import type {
  CustomerAccountStatus,
  InventoryAlertLevel,
  OfferStatus,
  OrderFulfillmentStatus,
  OrderPaymentStatus,
} from '@/types/admin';

type AnyStatus =
  | InventoryAlertLevel
  | OrderFulfillmentStatus
  | OrderPaymentStatus
  | OfferStatus
  | CustomerAccountStatus
  | 'Available'
  | 'Draft'
  | 'Archived'
  | 'Published'
  | 'Unpublished'
  | 'Visible'
  | 'Hidden';

const STATUS_TONE_MAP: Record<AnyStatus, BadgeTone> = {
  Healthy: 'success',
  'Low Stock': 'warning',
  'Out of Stock': 'danger',
  Unfulfilled: 'warning',
  Packing: 'info',
  Shipped: 'neutral',
  Delivered: 'success',
  Cancelled: 'danger',
  Paid: 'success',
  Pending: 'warning',
  'COD Due': 'info',
  Refunded: 'neutral',
  Active: 'success',
  Scheduled: 'info',
  Expired: 'neutral',
  VIP: 'accent',
  Suspended: 'danger',
  Available: 'success',
  Draft: 'warning',
  Archived: 'neutral',
  Published: 'success',
  Unpublished: 'neutral',
  Visible: 'success',
  Hidden: 'neutral',
};

export interface StatusBadgeProps {
  status: AnyStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <Badge tone={STATUS_TONE_MAP[status] ?? 'neutral'}>{status}</Badge>;
}
