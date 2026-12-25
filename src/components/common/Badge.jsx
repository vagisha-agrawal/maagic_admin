import {
  Award,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  MinusCircle,
  User,
  XCircle,
} from 'lucide-react';

const STATUS_STYLES = {
  'Life Member': {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: Award,
  },
  'General Member': {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: User,
  },
  'Non-Member': {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: User,
  },
  Upcoming: {
    classes: 'bg-navy-50 text-navy-800 border-navy-100',
    icon: CalendarClock,
  },
  Ongoing: {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
  },
  Completed: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  Cancelled: {
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: XCircle,
  },
  Draft: {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: FileText,
  },
  Published: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  Archived: {
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: MinusCircle,
  },
  Active: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  Inactive: {
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: MinusCircle,
  },
};

export function Badge({ children, tone = 'slate', className = '' }) {
  const tones = {
    navy: 'bg-navy-50 text-navy-900 border-navy-100',
    green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    red: 'bg-rose-50 text-rose-700 border-rose-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${
        tones[tone] || tones.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, showIcon = true, className = '' }) {
  const cfg = STATUS_STYLES[status] || {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: null,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${cfg.classes} ${className}`}
    >
      {showIcon && Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{status}</span>
    </span>
  );
}
