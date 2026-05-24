import type { AppConfig } from './types'

export function getConfig(): AppConfig {
  return {
    arkApiKey: process.env.ARK_API_KEY || '',
    arkModel: process.env.ARK_MODEL || '',
    arkBaseUrl: normalizeBaseUrl(process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3'),
    arkTimeoutMs: Number(process.env.ARK_TIMEOUT_MS || 60000),
    corsOrigin: process.env.CORS_ORIGIN || '*'
  }
}

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, '')
}
