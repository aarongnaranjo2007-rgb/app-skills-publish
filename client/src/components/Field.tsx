import { type InputHTMLAttributes, useId } from 'react'

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  error?: string
  hint?: string
}

/** Input con label, ayuda y error accesibles (aria-invalid + aria-describedby). */
export function Field({ label, error, hint, className, ...input }: FieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`c-field${error ? ' c-field--invalid' : ''}${className ? ` ${className}` : ''}`}>
      <label htmlFor={id} className="c-field__label">
        {label}
      </label>
      <input id={id} className="c-field__input" aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...input} />
      {hint && (
        <p id={hintId} className="c-field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="c-field__error">
          {error}
        </p>
      )}
    </div>
  )
}
