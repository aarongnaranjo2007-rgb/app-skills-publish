import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context.ts'
import { redirectTarget } from '../auth/redirect.ts'
import { useAuthForm } from '../auth/useAuthForm.ts'
import { validateRegister } from '../auth/validation.ts'
import { Field } from '../components/Field.tsx'
import { FormError } from '../components/FormError.tsx'

export default function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const target = redirectTarget(location.state)

  const { bind, onSubmit, formError, submitting } = useAuthForm(
    { username: '', email: '', password: '' },
    validateRegister,
    async ({ username, email, password }) => {
      await register({ username, email: email.trim(), password })
      navigate(target, { replace: true })
    },
    (message) => (/email/i.test(message) ? 'email' : /usuario/i.test(message) ? 'username' : undefined),
  )

  if (user) return <Navigate to={target} replace />

  return (
    <section className="c-form-page">
      <h1 className="c-page__title">Crear cuenta</h1>
      <form className="c-form" onSubmit={onSubmit} noValidate>
        <FormError message={formError} />
        <Field
          label="Nombre de usuario"
          autoComplete="username"
          hint="3-30 caracteres: minúsculas, números, _ o -"
          required
          {...bind('username')}
        />
        <Field label="Email" type="email" autoComplete="email" required {...bind('email')} />
        <Field
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          hint="Mínimo 8 caracteres"
          required
          {...bind('password')}
        />
        <button type="submit" className="c-button" disabled={submitting}>
          {submitting ? 'Creando…' : 'Crear cuenta'}
        </button>
        <p className="c-form__footer">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" state={location.state}>
            Entra
          </Link>
        </p>
      </form>
    </section>
  )
}
