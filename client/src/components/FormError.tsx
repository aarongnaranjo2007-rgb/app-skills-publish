export function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="c-form__error" role="alert">
      {message}
    </p>
  )
}
