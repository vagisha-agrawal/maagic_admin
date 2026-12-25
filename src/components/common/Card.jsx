export function Card({ title, subtitle, action, children, className = '', bodyClassName = '' }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="text-base font-semibold text-slate-900 truncate">{title}</h2>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
        </div>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

const ACCENT_MAP = {
  navy: {
    iconWrap: 'bg-navy-50 text-navy-900',
    valueText: 'text-slate-900',
  },
  green: {
    iconWrap: 'bg-emerald-50 text-emerald-700',
    valueText: 'text-emerald-800',
  },
  amber: {
    iconWrap: 'bg-amber-50 text-amber-700',
    valueText: 'text-amber-800',
  },
  red: {
    iconWrap: 'bg-rose-50 text-rose-700',
    valueText: 'text-rose-700',
  },
  slate: {
    iconWrap: 'bg-slate-100 text-slate-700',
    valueText: 'text-slate-900',
  },
};

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'navy',
  onClick,
  className = '',
}) {
  const palette = ACCENT_MAP[accent] || ACCENT_MAP.navy;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors ${
        onClick
          ? 'hover:border-navy-700/40 hover:bg-slate-50/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-900 cursor-pointer'
          : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums ${palette.valueText}`}
          >
            {value}
          </p>
          {subtext && <p className="mt-1.5 text-xs text-slate-500">{subtext}</p>}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${palette.iconWrap}`}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </Wrapper>
  );
}
