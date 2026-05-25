import type { AppConfig } from './types'

export function getConfig(): AppConfig {
  return {
    arkApiKey: process.env.ARK_API_KEY || '',
    arkModel: process.env.ARK_MODEL || '',
    arkBaseUrl: normalizeBaseUrl(process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3'),
    arkTimeoutMs: Number(process.env.ARK_TIMEOUT_MS || 60000),
    seedreamModel: process.env.SEEDREAM_MODEL || '',
    seedreamBaseUrl: normalizeBaseUrl(process.env.SEEDREAM_BASE_URL || process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3'),
    seedreamSize: process.env.SEEDREAM_SIZE || '1024x1024',
    seedreamTimeoutMs: Number(process.env.SEEDREAM_TIMEOUT_MS || 90000),
    dataDir: process.env.DATA_DIR || 'data',
    imageConcurrency: Number(process.env.IMAGE_CONCURRENCY || 2),
    publicBaseUrl: normalizeBaseUrl(process.env.PUBLIC_BASE_URL || ''),
    corsOrigin: process.env.CORS_ORIGIN || '*'
  }
}

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, '')
}
