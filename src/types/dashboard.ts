/** 系统看板 · Token 消耗统计 */

export interface TokenUsageSummary {
  /** 云端计费 token 总量（对账口径） */
  cloudTokens: number
  /** 全部 token 总量（含本地推理） */
  allTokens: number
  calls: number
  /** 估算记录条数（模型未返回 usage 的兜底值） */
  estimatedCalls: number
  /** 估算记录占比 0~1 */
  estimatedRatio: number
}

export interface TokenUsageBizRow {
  bizType: string
  calls: number
  totalTokens: number
  cloudTokens: number
  avgLatencyMs: number
}

export interface TokenUsageProviderRow {
  provider: string
  calls: number
  totalTokens: number
}

export interface TokenUsageDailyRow {
  statDate: string
  calls: number
  totalTokens: number
}

export interface TokenUsageStats {
  startDate: string
  endDate: string
  summary: TokenUsageSummary
  byBiz: TokenUsageBizRow[]
  byProvider: TokenUsageProviderRow[]
  daily: TokenUsageDailyRow[]
}
