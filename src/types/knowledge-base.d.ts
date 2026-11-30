export interface KnowledgeBaseItem {
  id: number
  name: string
  description: string
  /** null 表示继承参数管理全局值 */
  chunkLength: number | null
  /** null 表示继承参数管理全局值 */
  overlapLength: number | null
  status: number
  createdAt: string
  updatedAt: string
  splitStrategy: string
}

export interface KnowledgeBaseCreateRequest {
  name: string
  description?: string
  chunkLength?: number | null
  overlapLength?: number | null
  inheritChunking?: boolean
  splitStrategy?: string
}

export interface KnowledgeBaseUpdateRequest {
  name?: string
  description?: string
  chunkLength?: number | null
  overlapLength?: number | null
  inheritChunking?: boolean
  splitStrategy?: string
}

export interface KnowledgeBaseListParams {
  page?: number
  pageSize?: number
  name?: string
  status?: number
}