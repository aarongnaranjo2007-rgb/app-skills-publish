import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toQuery } from '../api/client.ts'
import type { Page, SkillSummary } from '../api/types.ts'
import { Pagination } from '../components/Pagination.tsx'
import { SkillCard } from '../components/SkillCard.tsx'
import { Spinner } from '../components/Spinner.tsx'
import { useApi } from '../hooks/useApi.ts'
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts'

type Sort = 'recent' | 'downloads'

export default function HomePage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const tag = params.get('tag') ?? ''
  const sort: Sort = params.get('sort') === 'downloads' ? 'downloads' : 'recent'
  const page = Math.max(1, Number(params.get('page')) || 1)

  const [search, setSearch] = useState(q)
  const debounced = useDebouncedValue(search.trim(), 300)

  /** Cambia filtros en la URL; cualquier filtro nuevo vuelve a la página 1. */
  function update(changes: Partial<{ q: string; tag: string; sort: Sort; page: number }>, replace = false) {
    const next = { q, tag, sort, page: 1, ...changes }
    setParams(toQuery({ q: next.q, tag: next.tag, sort: next.sort, page: next.page }), { replace })
  }

  // Texto "asentado" → URL (replace: escribir no llena el historial).
  useEffect(() => {
    if (debounced !== q) update({ q: debounced }, true)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- solo reacciona al texto ya asentado
  }, [debounced])

  // URL → caja de búsqueda (botones Atrás/Adelante o enlaces con ?q=): ajuste durante el render.
  const [prevQ, setPrevQ] = useState(q)
  if (q !== prevQ) {
    setPrevQ(q)
    if (search.trim() !== q) setSearch(q)
  }

  const state = useApi<Page<SkillSummary>>(`/skills${toQuery({ q, tag, sort, page })}`)

  return (
    <section className="c-explore">
      <header className="c-explore__header">
        <h1 className="c-page__title">Skills Hub</h1>
        <p className="c-page__subtitle">Comparte y descarga Skills para agentes de IA.</p>
      </header>

      <form className="c-search" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="u-visually-hidden" htmlFor="search">
          Buscar Skills
        </label>
        <input
          id="search"
          type="search"
          className="c-search__input"
          placeholder="Buscar por título, descripción o etiqueta…"
          value={search}
          maxLength={100}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label className="c-search__sort">
          <span>Ordenar por</span>
          <select
            className="c-search__select"
            aria-label="Ordenar por"
            value={sort}
            onChange={(e) => update({ sort: e.target.value as Sort })}
          >
            <option value="recent">Más recientes</option>
            <option value="downloads">Más descargadas</option>
          </select>
        </label>
      </form>

      {tag && (
        <p className="c-explore__filter">
          Etiqueta: <strong>#{tag}</strong>{' '}
          <button
            type="button"
            className="c-button c-button--ghost c-button--small"
            aria-label={`Quitar filtro ${tag}`}
            onClick={() => update({ tag: '' })}
          >
            ✕
          </button>
        </p>
      )}

      {state.status === 'loading' && <Spinner />}
      {state.status === 'error' && (
        <p className="c-empty c-empty--error" role="alert">
          {state.error.message}
        </p>
      )}
      {state.status === 'success' &&
        (state.data.items.length === 0 ? (
          <p className="c-empty">No hay Skills que coincidan con la búsqueda.</p>
        ) : (
          <>
            <p className="c-explore__count">
              {state.data.total} {state.data.total === 1 ? 'Skill' : 'Skills'}
            </p>
            <div className="o-grid">
              {state.data.items.map((skill) => (
                <SkillCard key={skill.id} skill={skill} onTag={(t) => update({ tag: t })} />
              ))}
            </div>
            <Pagination page={state.data.page} totalPages={state.data.totalPages} onChange={(p) => update({ page: p })} />
          </>
        ))}
    </section>
  )
}
