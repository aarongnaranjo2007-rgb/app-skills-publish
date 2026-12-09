import { type TextareaHTMLAttributes, useId } from 'react'

interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'value'> {
  label: string
  value: string
  error?: string
  /** Muestra "n / max" como ayuda. */
  max?: number
}

export function TextAreaField({ label, value, error, max, className, ...textarea }: TextAreaFieldProps) {
  const id = useId()
  const describedBy = [max && `${id}-count`, error && `${id}-error`].filter(Boolean).join(' ') || undefined

  return (
    <div className={`c-field${error ? ' c-field--invalid' : ''}${className ? ` ${className}` : ''}`}>
      <label htmlFor={id} className="c-field__label">
        {label}
      </label>
      <textarea
        id={id}
        className="c-field__input c-field__input--textarea"
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...textarea}
      />
      {max !== undefined && (
        <p id={`${id}-count`} className="c-field__hint">
          {value.length.toLocaleString('es-ES')} / {max.toLocaleString('es-ES')}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="c-field__error">
          {error}
        </p>
      )}
    </div>
  )
}
