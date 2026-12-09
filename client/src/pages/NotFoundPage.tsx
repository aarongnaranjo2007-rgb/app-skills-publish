import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <section className="c-empty">
      <h1 className="c-page__title">Página no encontrada</h1>
      <p>La dirección no existe o ya no está disponible.</p>
      <Link to="/" className="c-button">
        Volver al inicio
      </Link>
    </section>
  )
}
