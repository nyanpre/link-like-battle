// src/context/FeedbackContext.tsx
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastVariant = 'info' | 'success' | 'error';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (accepted: boolean) => void;
}

interface FeedbackContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export const FeedbackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const nextIdRef = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      setPendingConfirm({ ...options, resolve });
    });
  }, []);

  const settleConfirm = useCallback(
    (accepted: boolean) => {
      if (!pendingConfirm) return;
      const resolver = pendingConfirm.resolve;
      setPendingConfirm(null);
      resolver(accepted);
    },
    [pendingConfirm]
  );

  // Close confirm dialog with Escape key
  useEffect(() => {
    if (!pendingConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        settleConfirm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingConfirm, settleConfirm]);

  return (
    <FeedbackContext.Provider value={{ showToast, confirm }}>
      {children}

      {/* Non-blocking Toast Viewport */}
      <div className="toast-viewport" role="region" aria-label="通知" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast-item toast-${toast.variant}`} role="status">
            {toast.variant === 'success' && (
              <CheckCircle2 size={18} className="toast-icon-success" aria-hidden="true" />
            )}
            {toast.variant === 'error' && (
              <AlertTriangle size={18} className="toast-icon-error" aria-hidden="true" />
            )}
            {toast.variant === 'info' && (
              <Info size={18} className="toast-icon-info" aria-hidden="true" />
            )}
            <span className="toast-text">{toast.message}</span>
            <button
              type="button"
              className="toast-dismiss"
              onClick={() => dismissToast(toast.id)}
              aria-label="通知を閉じる"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      {/* Accessible Confirm Dialog (Replaces window.confirm) */}
      {pendingConfirm && (
        <div
          className="dialog-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          onClick={() => settleConfirm(false)}
        >
          <div className="dialog-panel" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-header">
              <h2 id="confirm-dialog-title" className="dialog-title">
                {pendingConfirm.destructive && (
                  <AlertTriangle size={18} color="var(--destructive)" aria-hidden="true" />
                )}
                {pendingConfirm.title}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => settleConfirm(false)}
                aria-label="閉じる"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="dialog-body">
              <p className="dialog-message">{pendingConfirm.message}</p>
            </div>
            <div className="dialog-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => settleConfirm(false)}
              >
                {pendingConfirm.cancelLabel || 'キャンセル'}
              </button>
              <button
                type="button"
                className={`btn ${pendingConfirm.destructive ? 'btn-destructive' : 'btn-primary'}`}
                onClick={() => settleConfirm(true)}
                autoFocus
              >
                {pendingConfirm.confirmLabel || 'OK'}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
};

export const useFeedback = (): FeedbackContextValue => {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useFeedback must be used within a FeedbackProvider');
  return ctx;
};
