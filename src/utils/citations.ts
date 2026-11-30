/** 引用编号匹配：支持 [1]、[1,2]、[1，2] */
const CITE_RE = /\[(\d+(?:\s*[,，]\s*\d+)*)\]/g
const CITE_TEST_RE = /\[(\d+(?:\s*[,，]\s*\d+)*)\]/

/**
 * 把容器内文本节点中的 [1] / [1,2] 替换为可点击角标。
 * 已装饰过的节点（.cite-badge 内部）不会重复处理，因此可安全地在每次 DOM 更新后重复调用。
 *
 * @param validIndexes 当前引用列表里真实存在的编号；不存在的（模型幻觉）渲染为置灰不可点
 */
export function decorateCitations(
  container: HTMLElement,
  onCite: (indexes: number[]) => void,
  validIndexes: Set<number>
): void {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      // 跳过代码块、已有角标
      if (parent.closest('pre, code, .cite-badge')) return NodeFilter.FILTER_REJECT
      if (!CITE_TEST_RE.test(node.nodeValue || '')) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    }
  })

  const targets: Text[] = []
  while (walker.nextNode()) targets.push(walker.currentNode as Text)

  for (const textNode of targets) {
    const text = textNode.nodeValue || ''
    const frag = document.createDocumentFragment()
    let last = 0
    let m: RegExpExecArray | null
    CITE_RE.lastIndex = 0

    while ((m = CITE_RE.exec(text))) {
      if (m.index > last) {
        frag.appendChild(document.createTextNode(text.slice(last, m.index)))
      }
      const nums = m[1]
        .split(/[,，\s]+/)
        .filter(Boolean)
        .map(Number)

      const sup = document.createElement('sup')
      sup.className = 'cite-badge'
      sup.dataset.cite = nums.join(',')
      sup.textContent = nums.join(',')

      const valid = nums.some((n) => validIndexes.has(n))
      if (valid) {
        sup.onclick = (e) => {
          e.preventDefault()
          onCite(nums)
        }
      } else {
        sup.classList.add('is-disabled')
      }

      frag.appendChild(sup)
      last = m.index + m[0].length
    }

    if (last < text.length) {
      frag.appendChild(document.createTextNode(text.slice(last)))
    }
    textNode.parentNode?.replaceChild(frag, textNode)
  }
}
