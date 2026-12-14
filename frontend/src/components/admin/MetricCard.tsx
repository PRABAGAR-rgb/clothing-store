import { Badge } from '@/components/ui/Badge';
import type { AdminMetric } from '@/types/admin';

export interface MetricCardProps {
  metric: AdminMetric;
}

export function MetricCard({ metric }: MetricCardProps) {
  const tone =
    metric.deltaTrend === 'up'
      ? 'success'
      : metric.deltaTrend === 'down'
        ? 'warning'
        : 'neutral';

  return (
    <article className="admin-card metric-card">
      <div className="metric-card__label">{metric.label}</div>
      <div className="metric-card__row">
        <div className="metric-card__value">{metric.value}</div>
        <Badge tone={tone}>{metric.delta}</Badge>
      </div>
      <div className="metric-card__helper">{metric.helperText}</div>
    </article>
  );
}
