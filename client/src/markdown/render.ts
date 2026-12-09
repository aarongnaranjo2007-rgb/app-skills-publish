import DOMPurify from 'dompurify'
import { Marked } from 'marked'

// Lista blanca: solo lo que produce Markdown. Nada de script, iframe, form, svg, style ni atributos on*.
const ALLOWED_TAGS = [
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'blockquote',
  'strong', 'em', 'del', 's', 'code', 'pre', 'kbd',
  'ul', 'ol', 'li', 'a', 'img',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
]
const ALLOWED_ATTR = ['href', 'title', 'alt', 'src', 'align', 'start', 'class']
// Solo http(s), mailto, anclas y rutas relativas. Cualquier otro esquema (javascript:, data:, vbscript:…) se elimina.
const SAFE_URL = /^(?:https?:|mailto:|#|\/(?!\/)|\.{0,2}\/)/i

const marked = new Marked({ gfm: true, breaks: false })

let hooked = false
function ensureHooks() {
  if (hooked) return
  hooked = true
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      node.setAttribute('rel', 'noopener noreferrer nofollow')
      if (/^https?:/i.test(node.getAttribute('href') ?? '')) node.setAttribute('target', '_blank')
    }
    // Las clases solo sirven para el lenguaje del bloque de código (language-xxx).
    const cls = node.getAttribute('class')
    if (cls && !/^language-[\w-]+$/.test(cls)) node.removeAttribute('class')
  })
}

/** Markdown → HTML seguro para `dangerouslySetInnerHTML`. Toda la sanitización pasa por aquí. */
export function renderMarkdown(markdown: string): string {
  ensureHooks()
  const html = marked.parse(markdown, { async: false })
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR, // target y rel no: los fija el hook, el autor no puede elegirlos
    ALLOWED_URI_REGEXP: SAFE_URL,
    ALLOW_DATA_ATTR: false,
  })
}
