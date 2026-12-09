/** Ruta a la que volver tras entrar: solo rutas internas (evita redirecciones abiertas). */
export function redirectTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/'
}
