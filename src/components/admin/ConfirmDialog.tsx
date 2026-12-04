import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className="admin-modal admin-modal--sm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
      >
        <div className="admin-modal__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {destructive && (
              <AlertTriangle
                size={18}
                strokeWidth={1.8}
                style={{ color: 'var(--status-danger-text)' }}
                aria-hidden="true"
              />
            )}
            <h2 id="confirm-dialog-title" className="admin-panel-title">
              {title}
            </h2>
          </div>

          <button
            type="button"
            className="icon-btn"
            aria-label="Close confirmation dialog"
            onClick={onCancel}
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="admin-modal__body">
          <p id="confirm-dialog-desc" style={{ fontSize: '0.875rem', color: 'var(--admin-ink-secondary)', lineHeight: 1.6 }}>
            {description}
          </p>
        </div>

        <div className="admin-modal__footer">
          <Button variant="admin-secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant="admin-primary"
            className={destructive ? 'btn--admin-danger' : ''}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
