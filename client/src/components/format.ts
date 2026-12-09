const dateFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : '')

export const formatDownloads = (n: number) => `${n.toLocaleString('es-ES')} ${n === 1 ? 'descarga' : 'descargas'}`
