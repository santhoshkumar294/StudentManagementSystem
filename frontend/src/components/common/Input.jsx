import { useId } from 'react'

/** Labelled input, select (as="select") or textarea (as="textarea"). */
export default function Input({ label, error, hint, as: Tag = 'input', required, className = '', ...props }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}{required && <span className="text-rose-500"> *</span>}
      </label>
      <Tag id={id} {...props} aria-required={required} aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        className={`field ${error ? 'field-error' : ''}`} />
      {(error || hint) && (
        <p id={`${id}-note`} className={`mt-1 text-xs ${error ? 'text-rose-600' : 'text-slate-500'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}
