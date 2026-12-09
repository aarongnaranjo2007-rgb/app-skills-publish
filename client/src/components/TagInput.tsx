import { type KeyboardEvent, useId, useState } from 'react'
import { isValidTag, LIMITS, normalizeTag, TAG_HINT } from '../skills/validation.ts'

interface TagInputProps {
  label: string
  tags: string[]
  onChange: (tags: string[]) => void
  error?: string
}

/** Etiquetas como "chips": Enter o coma para añadir, botón para quitar. */
export function TagInput({ label, tags, onChange, error }: TagInputProps) {
  const id = useId()
  const [text, setText] = useState('')
  const [localError, setLocalError] = useState<string>()
  const full = tags.length >= LIMITS.tags
  const shownError = localError ?? error

  /** Añade varias de una vez (pegar "a,b,c"): un solo onChange para no perder ninguna. */
  function add(...raws: string[]) {
    const next = [...tags]
    let invalid = false
    for (const raw of raws) {
      const tag = normalizeTag(raw)
      if (!tag) continue
      if (!isValidTag(tag)) invalid = true
      else if (!next.includes(tag) && next.length < LIMITS.tags) next.push(tag)
    }
    setLocalError(invalid ? TAG_HINT : undefined)
    if (next.length !== tags.length) onChange(next)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      add(text)
      setText('')
    } else if (e.key === 'Backspace' && text === '' && tags.length > 0) {
      onChange(tags.slice(0, -1))
    }
  }

  function onInput(value: string) {
    if (!value.includes(',')) return setText(value)
    const parts = value.split(',')
    add(...parts.slice(0, -1))
    setText(parts.at(-1) ?? '')
  }

  return (
    <div className={`c-field${shownError ? ' c-field--invalid' : ''}`}>
      <label htmlFor={id} className="c-field__label">
        {label}
      </label>
      <div className="c-tag-input">
        {tags.length > 0 && (
          <ul className="c-tag-input__list">
            {tags.map((tag) => (
              <li key={tag} className="c-tag-input__chip">
                #{tag}
                <button
                  type="button"
                  className="c-tag-input__remove"
                  aria-label={`Quitar etiqueta ${tag}`}
                  onClick={() => onChange(tags.filter((t) => t !== tag))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          id={id}
          className="c-tag-input__input"
          value={text}
          disabled={full}
          placeholder={full ? 'Máximo 10 etiquetas' : 'Escribe y pulsa Enter'}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={`${id}-hint${shownError ? ` ${id}-error` : ''}`}
          onChange={(e) => onInput(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </div>
      <p id={`${id}-hint`} className="c-field__hint">
        Enter o coma para añadir · {tags.length}/{LIMITS.tags}
      </p>
      {shownError && (
        <p id={`${id}-error`} className="c-field__error">
          {shownError}
        </p>
      )}
    </div>
  )
}
