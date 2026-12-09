import { useState } from 'react'
import { Link } from 'react-router'
import { ApiError, apiFetch, toQuery } from '../api/client.ts'
import type { Page, SkillSummary } from '../api/types.ts'
import { FormError } from '../components/FormError.tsx'
import { formatDate, formatDownloads } from '../components/format.ts'
import { Pagination } from '../components/Pagination.tsx'
import { Spinner } from '../components/Spinner.tsx'
import { StatusBadge } from '../components/StatusBadge.tsx'
import { useApi } from '../hooks/useApi.ts'

export default function MySkillsPage() {
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [busySlug, setBusySlug] = useState<string>()
  const [actionError, setActionError] = useState<string>()
  const state = useApi<Page<SkillSummary>>(`/users/me/skills${toQuery({ page })}`, reloadKey)

  // Si se borra la última Skill de una página que no es la primera, se vuelve a la anterior.
  if (state.status === 'success' && state.data.items.length === 0 && page > 1) setPage(page - 1)

  async function run(slug: string, action: () => Promise<unknown>) {
    setBusySlug(slug)
    setActionError(undefined)
    try {
      await action()
      setReloadKey((k) => k + 1)
    } catch (err) {
      if (!(err instanceof ApiError)) throw err
      setActionError(err.message)
    } finally {
      setBusySlug(undefined)
    }
  }

  const togglePublish = (s: SkillSummary) =>
    run(s.slug, () => apiFetch(`/skills/${s.slug}/${s.status === 'published' ? 'unpublish' : 'publish'}`, { method: 'POST' }))

  const remove = (s: SkillSummary) => {
    if (!window.confirm(`¿Borrar "${s.title}"? No se puede deshacer.`)) return
    void run(s.slug, () => apiFetch(`/skills/${s.slug}`, { method: 'DELETE' }))
  }

  return (
    <section className="c-my-skills">
      <header className="c-my-skills__header">
        <h1 className="c-page__title">Mis Skills</h1>
        <Link to="/new" className="c-button">
          Nueva Skill
        </Link>
      </header>
      <FormError message={actionError} />

      {state.status === 'loading' && <Spinner />}
      {state.status === 'error' && (
        <p className="c-empty c-empty--error" role="alert">
          {state.error.message}
        </p>
      )}
      {state.status === 'success' && state.data.total === 0 && (
        <div className="c-empty">
          <p>Todavía no has creado ninguna Skill.</p>
          <Link to="/new" className="c-button">
            Crear mi primera Skill
          </Link>
        </div>
      )}
      {state.status === 'success' && state.data.total > 0 && (
        <>
          <ul className="c-my-skills__list">
            {state.data.items.map((s) => (
              <li key={s.id} className="c-my-skills__item">
                <div className="c-my-skills__info">
                  <Link to={`/skills/${s.slug}`} className="c-my-skills__title">
                    {s.title}
                  </Link>
                  <StatusBadge status={s.status} />
                  <span className="c-my-skills__meta">
                    {formatDownloads(s.downloads)} · actualizada el {formatDate(s.updatedAt)}
                  </span>
                </div>
                <div className="c-my-skills__actions">
                  <Link to={`/skills/${s.slug}/edit`} className="c-button c-button--ghost c-button--small">
                    Editar
                  </Link>
                  <button
                    type="button"
                    className="c-button c-button--ghost c-button--small"
                    disabled={busySlug === s.slug}
                    onClick={() => void togglePublish(s)}
                  >
                    {s.status === 'published' ? 'Despublicar' : 'Publicar'}
                  </button>
                  <button
                    type="button"
                    className="c-button c-button--danger c-button--small"
                    disabled={busySlug === s.slug}
                    onClick={() => remove(s)}
                  >
                    Borrar
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={state.data.page} totalPages={state.data.totalPages} onChange={setPage} />
        </>
      )}
    </section>
  )
}
