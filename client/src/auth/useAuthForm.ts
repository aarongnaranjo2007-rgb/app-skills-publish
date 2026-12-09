import { type FormEvent, useState } from 'react'
import { ApiError } from '../api/client.ts'

/**
 * Estado común de los formularios de auth: valores, errores por campo, error general y envío.
 * `mapConflict` decide en qué campo mostrar un 409 (p. ej. "email ya registrado").
 */
export function useAuthForm<K extends string>(
  initial: Record<K, string>,
  validate: (values: Record<K, string>) => Partial<Record<K, string>>,
  submit: (values: Record<K, string>) => Promise<void>,
  mapConflict: (message: string) => K | undefined = () => undefined,
) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({})
  const [formError, setFormError] = useState<string>()
  const [submitting, setSubmitting] = useState(false)

  const bind = (name: K) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [name]: e.target.value })),
  })

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(undefined)
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      await submit(values)
    } catch (err) {
      if (!(err instanceof ApiError)) throw err
      const field = err.status === 409 ? mapConflict(err.message) : undefined
      if (field) setErrors({ [field]: err.message } as Partial<Record<K, string>>)
      else if (err.details.length > 0) setErrors(err.fieldErrors() as Partial<Record<K, string>>)
      else setFormError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return { bind, onSubmit, formError, submitting }
}
