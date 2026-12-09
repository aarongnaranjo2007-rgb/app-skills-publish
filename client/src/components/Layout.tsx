import { Outlet } from 'react-router'
import { Header } from './Header.tsx'

export function Layout() {
  return (
    <>
      <a href="#contenido" className="c-skip-link">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" className="c-page o-container">
        <Outlet />
      </main>
    </>
  )
}
