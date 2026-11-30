import { marked } from 'marked'
import hljs from 'highlight.js'
import DOMPurify from 'dompurify'

// marked 11 仍在运行时支持 highlight 选项（仅标记 deprecated），但类型上已移除该字段以引导迁移到 marked-highlight。
// 为保持渲染行为不变，这里仅做类型层面的放宽。
marked.setOptions({
  highlight: (code: string, lang: string) => {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value
    }
    return hljs.highlightAuto(code).value
  }
} as Parameters<typeof marked.setOptions>[0])

export function renderMarkdown(content: string): string {
  const html = marked.parse(content) as string
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'code', 'pre',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'a', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td'
    ],
    ALLOWED_ATTR: ['href', 'class', 'id']
  })
}