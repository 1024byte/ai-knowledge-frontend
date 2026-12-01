import apiClient from './index'
import type { TokenUsageStats } from '@/types/dashboard'

const BASE = '/stats'

export const dashboardApi = {
  /** Token 消耗统计（最近 days 天，含今天） */
  getTokenUsage: (days: number): Promise<TokenUsageStats> =>
    apiClient.get(`${BASE}/token-usage`, { params: { days } })
}
