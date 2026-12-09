import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context.ts'

const navClass = ({ isActive }: { isActive: boolean }) => `c-header__link${isActive ? ' c-header__link--active' : ''}`

export function Header() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <header className="c-header">
      <div className="c-header__inner o-container">
        <Link to="/" className="c-header__brand">
          Skills Hub
        </Link>
        <nav className="c-header__nav" aria-label="Principal">
          <NavLink to="/" end className={navClass}>
            Explorar
          </NavLink>
          {user && (
            <>
              <NavLink to="/new" className={navClass}>
                Nueva Skill
              </NavLink>
              <NavLink to="/me" className={navClass}>
                Mis Skills
              </NavLink>
            </>
          )}
        </nav>
        <div className="c-header__session">
          {user === null && (
            <>
              <Link to="/login" className="c-button c-button--ghost">
                Entrar
              </Link>
              <Link to="/register" className="c-button">
                Registrarse
              </Link>
            </>
          )}
          {user && (
            <>
              <span className="c-header__user">{user.username}</span>
              <button type="button" className="c-button c-button--ghost" onClick={handleLogout}>
                Salir
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
