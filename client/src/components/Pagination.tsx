interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null
  return (
    <nav className="c-pagination" aria-label="Paginación">
      <button type="button" className="c-button c-button--ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Anterior
      </button>
      <span className="c-pagination__status" aria-current="page">
        Página {page} de {totalPages}
      </span>
      <button
        type="button"
        className="c-button c-button--ghost"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Siguiente
      </button>
    </nav>
  )
}
