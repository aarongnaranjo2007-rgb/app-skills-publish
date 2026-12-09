import { useMemo } from 'react'
import { renderMarkdown } from '../markdown/render.ts'

/** Único punto donde se inyecta HTML: siempre pasa por renderMarkdown (marked + DOMPurify). */
export function Markdown({ source }: { source: string }) {
  const html = useMemo(() => renderMarkdown(source), [source])
  return <div className="c-markdown" dangerouslySetInnerHTML={{ __html: html }} />
}
