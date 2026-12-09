import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ApiError, apiFetch } from '../api/client.ts'
import type { Skill } from '../api/types.ts'
import { useAuth } from '../auth/auth-context.ts'
import { FormError } from '../components/FormError.tsx'
import { formatDate, formatDownloads } from '../components/format.ts'
import { Markdown } from '../components/Markdown.tsx'
import { Spinner } from '../components/Spinner.tsx'
import { StatusBadge } from '../components/StatusBadge.tsx'
import { useApi } from '../hooks/useApi.ts'

export default function SkillPage() {
  const { slug = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string>()

  // Se espera a saber si hay sesión: un borrador propio solo se ve con la cookie.
  const state = useApi<Skill>(user === undefined ? null : `/skills/${encodeURIComponent(slug)}`, reloadKey)

  if (state.status === 'loading') return <Spinner />
  if (state.status === 'error') {
    return (
      <section className="c-empty">
        <h1 className="c-page__title">{state.error.status === 404 ? 'Skill no encontrada' : 'No se pudo cargar'}</h1>
        <p>{state.error.status === 404 ? 'No existe o no es pública.' : state.error.message}</p>
        <Link to="/" className="c-button">
          Volver a Explorar
        </Link>
      </section>
    )
  }

  const skill = state.data
  const isAuthor = user?.id === skill.author.id
  const published = skill.status === 'published'

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setActionError(undefined)
    try {
      await action()
    } catch (err) {
      if (!(err instanceof ApiError)) throw err
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const togglePublish = () =>
    run(async () => {
      await apiFetch(`/skills/${skill.slug}/${published ? 'unpublish' : 'publish'}`, { method: 'POST' })
      setReloadKey((k) => k + 1)
    })

  const remove = () => {
    if (!window.confirm(`¿Borrar "${skill.title}"? No se puede deshacer.`)) return
    return run(async () => {
      await apiFetch(`/skills/${skill.slug}`, { method: 'DELETE' })
      navigate('/me', { replace: true })
    })
  }

  return (
    <article className="c-skill">
      {notice && (
        <p className="c-notice" role="status">
          {notice}
        </p>
      )}
      <header className="c-skill__header">
        <div className="c-skill__heading">
          <h1 className="c-page__title">{skill.title}</h1>
          {isAuthor && <StatusBadge status={skill.status} />}
        </div>
        <p className="c-page__subtitle">{skill.description}</p>
        <ul className="c-tags" aria-label="Etiquetas">
          {skill.tags.map((tag) => (
            <li key={tag}>
              <Link to={`/?tag=${encodeURIComponent(tag)}`} className="c-tags__tag c-tags__tag--button">
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
        <p className="c-skill__meta">
          por <strong>{skill.author.username}</strong> · {formatDownloads(skill.downloads)}
          {skill.publishedAt && published && <> · publicada el {formatDate(skill.publishedAt)}</>} · actualizada el{' '}
          {formatDate(skill.updatedAt)}
        </p>

        <div className="c-skill__actions">
          {published && (
            <a href={`/api/skills/${skill.slug}/download`} className="c-button" download>
              ⬇ Descargar .md
            </a>
          )}
          {isAuthor && (
            <>
              <Link to={`/skills/${skill.slug}/edit`} className="c-button c-button--ghost">
                Editar
              </Link>
              <button type="button" className="c-button c-button--ghost" disabled={busy} onClick={togglePublish}>
                {published ? 'Despublicar' : 'Publicar'}
              </button>
              <button type="button" className="c-button c-button--danger" disabled={busy} onClick={remove}>
                Borrar
              </button>
            </>
          )}
        </div>
        <FormError message={actionError} />
      </header>

      <Markdown source={skill.content} />
    </article>
  )
}
