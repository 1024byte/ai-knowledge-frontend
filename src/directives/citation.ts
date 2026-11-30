import type { Directive, DirectiveBinding } from 'vue'
import { decorateCitations } from '@/utils/citations'

export interface CitationBinding {
  /** 本次消息引用列表里存在的编号 */
  indexes: number[]
  onCite: (indexes: number[]) => void
}

function apply(el: HTMLElement, binding: DirectiveBinding<CitationBinding>) {
  const indexes = binding.value?.indexes ?? []
  const onCite = binding.value?.onCite
  // 引用列表为空（旧数据 / sources 未到达）时不渲染角标，保持纯文本
  if (!onCite || !indexes.length) return

  // 流式期间 v-html 会重建 DOM，每次更新后重新装饰新出现的编号
  decorateCitations(el, onCite, new Set(indexes))

  // 第二次 sources 到达后编号集合可能变小，需要同步已有角标的可点状态
  el.querySelectorAll<HTMLElement>('.cite-badge').forEach((sup) => {
    const nums = (sup.dataset.cite || '')
      .split(',')
      .filter(Boolean)
      .map(Number)
    const valid = nums.some((n) => indexes.includes(n))
    sup.classList.toggle('is-disabled', !valid)
    sup.onclick = valid
      ? (e) => {
          e.preventDefault()
          onCite(nums)
        }
      : null
  })
}

/** v-citation：把回答正文中的 [n] 渲染为可点击角标 */
export const vCitation: Directive<HTMLElement, CitationBinding> = {
  mounted: apply,
  updated: apply
}
