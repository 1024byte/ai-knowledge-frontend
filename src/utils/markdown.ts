import { marked } from 'marked'
import hljs from 'highlight.js'
import DOMPurify from 'dompurify'

// marked 11 仍在运行时支持 highlight 选项（仅标记 deprecated），但类型上已移除该字段以引导迁移到 marked-highlight。
// 为保持渲染行为不变，这里仅做类型层面的放宽。
marked.setOptions({
  // 保留模型输出的单换行（CommonMark 默认会把段内换行合并成空格，导致内容粘成一段）
  breaks: true,
  gfm: true,
  highlight: (code: string, lang: string) => {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value
    }
    return hljs.highlightAuto(code).value
  }
} as Parameters<typeof marked.setOptions>[0])

/** 水平分隔线：不参与后续的列表符号修正 */
const HR_RE = /^\s{0,3}(-{3,}|\*{3,}|_{3,})\s*$/
/** 无序列表符号：仅修 `-` / `+`，`*` 与强调语法冲突故不自动补空格 */
const UL_RE = /^(\s{0,3})([-+])(?=[^\s\-+])/
/** 有序列表符号 */
const OL_RE = /^(\s{0,3})(\d+)([.)])(?=\S)/
/** 标题符号：仅在 `#` 后紧跟非空白、非 `#` 时补空格，避免把 `#### 标题` 误判为需要修正 */
const HEADING_RE = /^(\s{0,3})(#{1,6})(?=[^\s#])/
const LIST_LINE_RE = /^\s{0,3}([-*+]|\d+[.)])\s/
const FENCE_RE = /^\s*(```|~~~)/

/**
 * 归一化模型输出的 Markdown，修复常见的"排版塌陷"：
 * 1. 列表符号后补空格（`-内容` → `- 内容`），否则不会被解析为列表
 * 2. 标题符号后补空格（`#标题` → `# 标题`）
 * 3. 列表块紧跟在普通段落行后时补空行，避免被并入同一段落
 * 4. 合并多余空行
 *
 * 代码围栏内的内容不做任何处理，避免破坏命令与缩进。
 */
export function normalizeMarkdown(content: string): string {
  const lines = content.split(/\r?\n/)
  const out: string[] = []
  let inFence = false

  for (const raw of lines) {
    if (FENCE_RE.test(raw)) {
      inFence = !inFence
      out.push(raw)
      continue
    }
    if (inFence) {
      out.push(raw)
      continue
    }

    let line = raw
    if (!HR_RE.test(line)) {
      // 仅在标记后插入一个空格，不消费行内其余内容，避免尾部被重复拼接
      line = line
        .replace(UL_RE, '$1$2 ')
        .replace(OL_RE, '$1$2$3 ')
        .replace(HEADING_RE, '$1$2 ')
    }

    // 列表首个条目紧跟在段落行之后 → 补空行，否则整块会被当作段落文本
    if (LIST_LINE_RE.test(line) && out.length > 0) {
      const prev = out[out.length - 1]
      if (prev.trim() !== '' && !LIST_LINE_RE.test(prev)) {
        out.push('')
      }
    }

    out.push(line)
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n')
}

export function renderMarkdown(content: string): string {
  const html = marked.parse(normalizeMarkdown(content)) as string
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'code', 'pre',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr',
      'ul', 'ol', 'li', 'a', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td'
    ],
    ALLOWED_ATTR: ['href', 'class', 'id']
  })
}