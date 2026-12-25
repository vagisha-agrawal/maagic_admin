import { Search, X } from 'lucide-react';

const baseInputClasses =
  'w-full min-h-[42px] rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-navy-900/15 focus:border-navy-900 disabled:bg-slate-50 disabled:text-slate-500';

export function FieldWrapper({ id, label, required, error, helperText, children, className = '' }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700">
          {label}
          {required && (
            <span className="ml-0.5 text-rose-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
}

export function FormInput({
  id,
  name,
  label,
  required = false,
  error,
  helperText,
  className = '',
  inputClassName = '',
  ...props
}) {
  const fieldId = id || name;
  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      required={required}
      error={error}
      helperText={helperText}
      className={className}
    >
      <input
        id={fieldId}
        name={name}
        aria-invalid={Boolean(error)}
        className={`${baseInputClasses} ${
          error ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-500/15' : 'border-slate-300'
        } ${inputClassName}`}
        {...props}
      />
    </FieldWrapper>
  );
}

export function Select({
  id,
  name,
  label,
  required = false,
  error,
  helperText,
  options = [],
  placeholder = 'Select an option',
  className = '',
  ...props
}) {
  const fieldId = id || name;
  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      required={required}
      error={error}
      helperText={helperText}
      className={className}
    >
      <select
        id={fieldId}
        name={name}
        aria-invalid={Boolean(error)}
        className={`${baseInputClasses} ${
          error ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-500/15' : 'border-slate-300'
        }`}
        {...props}
      >
        {placeholder !== null && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          const val = typeof opt === 'object' ? opt.value : opt;
          const lbl = typeof opt === 'object' ? opt.label : opt;
          return (
            <option key={val} value={val}>
              {lbl}
            </option>
          );
        })}
      </select>
    </FieldWrapper>
  );
}

export function Textarea({
  id,
  name,
  label,
  required = false,
  error,
  helperText,
  rows = 3,
  className = '',
  ...props
}) {
  const fieldId = id || name;
  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      required={required}
      error={error}
      helperText={helperText}
      className={className}
    >
      <textarea
        id={fieldId}
        name={name}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={`${baseInputClasses} min-h-[88px] resize-y ${
          error ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-500/15' : 'border-slate-300'
        }`}
        {...props}
      />
    </FieldWrapper>
  );
}

export function DateInput(props) {
  return <FormInput type="date" {...props} />;
}

export function CurrencyInput({
  id,
  name,
  label,
  required = false,
  error,
  helperText,
  className = '',
  ...props
}) {
  const fieldId = id || name;
  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      required={required}
      error={error}
      helperText={helperText}
      className={className}
    >
      <div className="relative">
        <span
          className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 font-mono text-sm font-semibold text-slate-500"
          aria-hidden="true"
        >
          ₹
        </span>
        <input
          id={fieldId}
          name={name}
          type="number"
          step="any"
          min="0"
          aria-invalid={Boolean(error)}
          className={`${baseInputClasses} pl-8 font-mono tabular-nums ${
            error
              ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-500/15'
              : 'border-slate-300'
          }`}
          {...props}
        />
      </div>
    </FieldWrapper>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search...', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white pl-10 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-900/15"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
