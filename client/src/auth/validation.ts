// Validación en el cliente solo por UX: las mismas reglas que el servidor, que es quien decide.
export type Errors<K extends string> = Partial<Record<K, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME = /^[a-z0-9_-]{3,30}$/

export function validateLogin({ email, password }: { email: string; password: string }): Errors<'email' | 'password'> {
  const errors: Errors<'email' | 'password'> = {}
  if (!EMAIL.test(email.trim())) errors.email = 'Introduce un email válido'
  if (!password) errors.password = 'Introduce tu contraseña'
  return errors
}

export function validateRegister({
  username,
  email,
  password,
}: {
  username: string
  email: string
  password: string
}): Errors<'username' | 'email' | 'password'> {
  const errors: Errors<'username' | 'email' | 'password'> = {}
  if (!USERNAME.test(username)) errors.username = 'De 3 a 30 caracteres: minúsculas, números, "_" o "-"'
  if (!EMAIL.test(email.trim())) errors.email = 'Introduce un email válido'
  if (password.length < 8) errors.password = 'Mínimo 8 caracteres'
  else if (new TextEncoder().encode(password).length > 72) errors.password = 'Máximo 72 bytes'
  return errors
}
