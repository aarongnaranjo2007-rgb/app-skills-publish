export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="c-spinner" role="status">
      <span className="u-visually-hidden">{label}</span>
    </div>
  )
}
