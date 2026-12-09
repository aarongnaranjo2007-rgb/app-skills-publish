import { describe, expect, it } from 'vitest'
import { renderMarkdown } from './render.ts'

const dom = (html: string) => {
  const div = document.createElement('div')
  div.innerHTML = html
  return div
}

describe('renderMarkdown', () => {
  it('renderiza Markdown normal: títulos, énfasis, listas, código y enlaces', () => {
    const html = renderMarkdown('# Título\n\n**negrita** y `código`\n\n- uno\n- dos\n\n```js\nconst a = 1\n```\n\n[web](https://example.com)')
    const el = dom(html)
    expect(el.querySelector('h1')?.textContent).toBe('Título')
    expect(el.querySelector('strong')?.textContent).toBe('negrita')
    expect(el.querySelectorAll('li')).toHaveLength(2)
    expect(el.querySelector('pre code')?.textContent).toContain('const a = 1')
    expect(el.querySelector('a')?.getAttribute('href')).toBe('https://example.com')
  })

  it('los enlaces externos llevan rel="noopener noreferrer nofollow"', () => {
    expect(dom(renderMarkdown('[web](https://example.com)')).querySelector('a')?.getAttribute('rel')).toBe(
      'noopener noreferrer nofollow',
    )
  })

  it.each([
    ['<script>', '<script>alert(1)</script>'],
    ['onerror', '<img src=x onerror="alert(1)">'],
    ['onclick', '<a href="#" onclick="alert(1)">x</a>'],
    ['iframe', '<iframe src="https://evil.example"></iframe>'],
    ['style', '<p style="background:url(javascript:alert(1))">x</p>'],
    ['svg onload', '<svg onload="alert(1)"><circle /></svg>'],
    ['form', '<form action="https://evil.example"><input name="x"></form>'],
    ['object', '<object data="evil.swf"></object>'],
  ])('elimina %s', (_caso, input) => {
    const html = renderMarkdown(input)
    expect(html).not.toMatch(/<script|onerror|onclick|onload|<iframe|style=|<svg|<form|<input|<object|javascript:/i)
  })

  it.each([
    ['[a](javascript:alert(1))'],
    ['[a](JaVaScRiPt:alert(1))'],
    ['[a](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)'],
    ['[a](vbscript:msgbox(1))'],
    ['<a href="&#106;avascript:alert(1)">x</a>'],
  ])('neutraliza URLs peligrosas: %s', (input) => {
    const a = dom(renderMarkdown(input)).querySelector('a')
    const href = a?.getAttribute('href') ?? ''
    expect(href).not.toMatch(/^(javascript|data|vbscript):/i)
  })

  it('el texto con < y > se escapa, no se interpreta', () => {
    const el = dom(renderMarkdown('Usa `<div>` para agrupar'))
    expect(el.querySelector('code')?.textContent).toBe('<div>')
    expect(el.querySelector('div')).toBeNull()
  })
})
