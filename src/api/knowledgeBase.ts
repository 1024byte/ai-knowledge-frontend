import apiClient from './index'
import type {
  KnowledgeBaseItem,
  KnowledgeBaseCreateRequest,
  KnowledgeBaseUpdateRequest,
  KnowledgeBaseListParams,
  KnowledgeBaseOption,
  ChunkPreviewRequest,
  ChunkPreviewResult
} from '@/types/knowledge-base'

const BASE = '/knowledge-bases'

export const knowledgeBaseApi = {
  getList: (params?: KnowledgeBaseListParams) => {
    return apiClient.get<KnowledgeBaseItem[]>(BASE, { params })
  },

  /** 问答范围下拉：仅当前用户可见且已启用的知识库 */
  getSelectable: () => {
    return apiClient.get<KnowledgeBaseOption[]>(`${BASE}/visible`)
  },

  getDetail: (id: number) => {
    return apiClient.get<KnowledgeBaseItem>(`${BASE}/${id}`)
  },

  create: (data: KnowledgeBaseCreateRequest) => {
    return apiClient.post<KnowledgeBaseItem>(BASE, data)
  },

  update: (id: number, data: KnowledgeBaseUpdateRequest) => {
    return apiClient.put<KnowledgeBaseItem>(`${BASE}/${id}`, data)
  },

  delete: (id: number) => {
    return apiClient.delete<null>(`${BASE}/${id}`)
  },

  updateStatus: (id: number, status: number) => {
    return apiClient.patch<null>(`${BASE}/${id}/status`, { status })
  },

  /** 切片预览：用示例文本试切，返回实际生效参数与切块结果 */
  previewChunks: (data: ChunkPreviewRequest) => {
    return apiClient.post<ChunkPreviewResult>(`${BASE}/chunk-preview`, data)
  }
}