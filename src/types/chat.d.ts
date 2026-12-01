/** 命中知识片段（引用来源） */
export interface SourceSegment {
  /** 引用编号，对应回答正文中的 [n]，从 1 开始 */
  index: number
  /** 片段正文快照（历史数据可能被截断，甚至缺失） */
  content?: string
  /** 来源文件名，可能为 null */
  source?: string
  /** 相关性分数（rerank/向量分），仅供调试，不建议展示给用户 */
  score: number
  /** 文档数据库 ID，用于打开原文；可能为 null */
  docId?: number | null
  /** 片段在文档内的序号（0 基）；可能为 null */
  chunkIndex?: number | null
  /** 文档分类；可能为 null */
  category?: string | null
  /** 原文预览地址（相对路径），如 /api/documents/123/content；docId 为 null 时也是 null */
  previewUrl?: string | null
}

export interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  /** 旧格式：仅文件名，用于历史数据降级展示 */
  sources?: string[]
  /** 结构化引用片段（含编号、正文快照、预览链接） */
  sourceSegments?: SourceSegment[]
  /** 第一次全量 sources 到达、回答仍在生成中 */
  sourcesPending?: boolean
  processingTimeMs?: number
  timestamp: Date
  streaming?: boolean
}

export interface ChatRequest {
  question: string
  sessionId: string
  kbId?: number
}

export interface ChatResponse {
  answer: string
  /** 旧格式：仅文件名列表 */
  sources: string[]
  /** 结构化引用片段（含编号、正文快照、预览链接），与流式 sources 事件数据一致 */
  sourceSegments?: SourceSegment[]
  processingTimeMs: number
}

export interface SearchResult {
  content: string
  score: number
  source: string
}

/** 历史记录：sources 为旧格式文件名，sourceSegments 为结构化引用 */
export interface HistoryMessage {
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
  sourceSegments?: SourceSegment[]
  createTime: string
}

export interface SessionInfo {
  sessionId: string
  preview: string
  lastActiveTime: string
  /** 该会话最近一次问答使用的知识库 ID；null 表示全部可见知识库 */
  kbId?: number | null
}

export interface SSEStartEvent {
  sessionId: string
  messageId: string
}

export interface SSEDoneEvent {
  sessionId: string
}

export interface SSEErrorEvent {
  error: string
}
