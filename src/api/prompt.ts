import apiClient from './index'
import type {
  PromptItemVO,
  PromptSaveRequest,
  PromptSingleKeyRequest,
  PromptVersionVO,
  PromptHistory
} from '@/types/prompt'

const BASE = '/prompts'

export const promptApi = {
  /** 模板总览（前端首页/列表用） */
  getList: (): Promise<PromptItemVO[]> => {
    return apiClient.get(BASE)
  },

  /** 某模板的版本历史 */
  getVersions: (key: string): Promise<PromptVersionVO[]> => {
    return apiClient.get(`${BASE}/versions`, { params: { key } })
  },

  /** 保存新版本（自动 version_no +1，state=DRAFT） */
  save: (data: PromptSaveRequest): Promise<PromptVersionVO> => {
    return apiClient.post(`${BASE}/save`, data)
  },

  /** 最新 DRAFT → APPLIED（需 ADMIN） */
  apply: (data: PromptSingleKeyRequest): Promise<null> => {
    return apiClient.post(`${BASE}/apply`, data)
  },

  /** 回退到 is_default 版本（需 ADMIN） */
  rollback: (data: PromptSingleKeyRequest): Promise<null> => {
    return apiClient.post(`${BASE}/rollback`, data)
  },

  /** 操作审计日志 */
  history: (params?: { key?: string }): Promise<PromptHistory[]> => {
    return apiClient.get(`${BASE}/history`, { params })
  }
}
