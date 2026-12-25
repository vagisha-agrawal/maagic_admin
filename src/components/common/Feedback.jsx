import { AlertCircle, CheckCircle2, Info, Inbox, TriangleAlert, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';
import { Button } from './Button.jsx';

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'Get started by adding your first record.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-500">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-slate-500 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="primary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export function LoadingState({ rows = 5 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 animate-pulse"
        >
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-1/3 rounded bg-slate-200" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
          </div>
          <div className="h-6 w-20 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

const TOAST_STYLES = {
  success: {
    wrap: 'border-emerald-200 bg-white text-slate-900',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
  error: {
    wrap: 'border-rose-200 bg-white text-slate-900',
    icon: AlertCircle,
    iconColor: 'text-rose-600',
  },
  warning: {
    wrap: 'border-amber-200 bg-white text-slate-900',
    icon: TriangleAlert,
    iconColor: 'text-amber-600',
  },
  info: {
    wrap: 'border-navy-100 bg-white text-slate-900',
    icon: Info,
    iconColor: 'text-navy-700',
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed right-4 top-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5"
      aria-live="polite"
    >
      {toasts.map((item) => {
        const cfg = TOAST_STYLES[item.type] || TOAST_STYLES.info;
        const Icon = cfg.icon;
        return (
          <div
            key={item.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${cfg.wrap}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.iconColor}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              {item.title && <p className="text-xs font-semibold text-slate-900">{item.title}</p>}
              {item.message && (
                <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{item.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Dismiss notification"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
