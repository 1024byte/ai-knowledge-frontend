import type { AxiosRequestConfig, AxiosProgressEvent } from 'axios'

export interface AxiosProgressConfig extends AxiosRequestConfig {
  onUploadProgress?: (progressEvent: AxiosProgressEvent) => void
}

export interface ApiResult<T = any> {
  code: number
  message: string
  data: T
}
