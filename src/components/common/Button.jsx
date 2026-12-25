import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-navy-900 text-white border border-navy-900 hover:bg-navy-800 active:bg-navy-950 focus-visible:outline-navy-900',
  secondary:
    'bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200 active:bg-slate-300 focus-visible:outline-slate-500',
  success:
    'bg-emerald-700 text-white border border-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 focus-visible:outline-emerald-700',
  danger:
    'bg-rose-600 text-white border border-rose-600 hover:bg-rose-700 active:bg-rose-800 focus-visible:outline-rose-600',
  warning:
    'bg-amber-600 text-white border border-amber-600 hover:bg-amber-700 active:bg-amber-800 focus-visible:outline-amber-600',
  ghost:
    'bg-transparent text-slate-700 border border-transparent hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-slate-400',
  outline:
    'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 hover:border-slate-400 focus-visible:outline-navy-900',
};

const SIZE_CLASSES = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs gap-1.5',
  md: 'min-h-[42px] px-4 py-2 text-sm gap-2',
  lg: 'min-h-[46px] px-5 py-2.5 text-sm gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  icon: Icon,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}

export default Button;
