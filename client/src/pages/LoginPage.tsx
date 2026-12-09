import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context.ts'
import { redirectTarget } from '../auth/redirect.ts'
import { useAuthForm } from '../auth/useAuthForm.ts'
import { validateLogin } from '../auth/validation.ts'
import { Field } from '../components/Field.tsx'
import { FormError } from '../components/FormError.tsx'

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const target = redirectTarget(location.state)

  const { bind, onSubmit, formError, submitting } = useAuthForm(
    { email: '', password: '' },
    validateLogin,
    async ({ email, password }) => {
      await login(email.trim(), password)
      navigate(target, { replace: true })
    },
  )

  if (user) return <Navigate to={target} replace />

  return (
    <section className="c-form-page">
      <h1 className="c-page__title">Entrar</h1>
      <form className="c-form" onSubmit={onSubmit} noValidate>
        <FormError message={formError} />
        <Field label="Email" type="email" autoComplete="email" required {...bind('email')} />
        <Field label="Contraseña" type="password" autoComplete="current-password" required {...bind('password')} />
        <button type="submit" className="c-button" disabled={submitting}>
          {submitting ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="c-form__footer">
          ¿No tienes cuenta?{' '}
          <Link to="/register" state={location.state}>
            Regístrate
          </Link>
        </p>
      </form>
    </section>
  )
}
