/**
 * Prompt 模板管理相关类型
 * 后端：PromptController（/api/prompts）
 *
 * 设计思路：与 param 体系对齐 —— DRAFT/APPLIED 状态机 + 版本化 + 操作历史。
 * 简化版方案 B：仅 GLOBAL 作用域（与当前 ParamService 保持一致），
 * 砍掉 deployment 表 / env / label / A/B 灰度，聚焦核心价值。
 */

/** 状态：DRAFT 可被 APPLY 的草稿 / APPLIED 当前生产 */
export type PromptVersionState = 'DRAFT' | 'APPLIED'

/** 操作类型 */
export type PromptHistoryAction = 'CREATE_VERSION' | 'APPLY' | 'ROLLBACK'

/** Prompt 模板总览项（GET /api/prompts） */
export interface PromptItemVO {
  templateId: number
  promptKey: string
  name: string
  category: string
  description: string
  variables: string | null
  sortOrder: number
  /** 当前生产生效版本号；无 APPLIED 时为 null（此时运行时走 Java 硬编码兜底） */
  appliedVersionNo: number | null
  /** 生产版本内容预览（截断，列表卡片用） */
  appliedContentPreview: string | null
  /** 是否有未应用的 DRAFT 版本 */
  hasDraft: boolean
  /** 最新 DRAFT 版本号（「应用」按钮定位用） */
  latestDraftVersionNo: number | null
  appliedAt: string | null
}

/** Prompt 版本详情项（GET /api/prompts/versions?key=xxx） */
export interface PromptVersionVO {
  versionId: number
  versionNo: number
  /** 完整 Prompt 内容（TEXT，多行） */
  content: string
  changeSummary: string | null
  state: PromptVersionState
  isDefault: boolean
  createdByName: string | null
  createdAt: string
}

/** 保存新版本请求体 */
export interface PromptSaveRequest {
  templateKey: string
  content: string
  changeSummary?: string
}

/** 应用 / 回退请求体 */
export interface PromptSingleKeyRequest {
  templateKey: string
}

/** 操作历史（GET /api/prompts/history?key=xxx） */
export interface PromptHistory {
  id: number
  templateKey: string
  fromVersion: number | null
  toVersion: number | null
  action: PromptHistoryAction
  summary: string | null
  operatorId: number
  operatorName: string | null
  operateTime: string
}
