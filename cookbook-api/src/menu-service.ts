import { buildTodayInfo } from './date'
import * as llm from './llm'
import { readDailyMenuSnapshot } from './storage'
import type { AppConfig, Category, DailyMenu, DailyMenuResponse, Dish, ServiceError, TodayInfo } from './types'

type DailyMenuOptions = {
  city?: string
  config?: AppConfig
  generateMenu?: (todayInfo: TodayInfo, config: AppConfig) => Promise<unknown>
  now?: Date
  refresh?: boolean
}

type UnknownRecord = Record<string, unknown>

export async function getDailyMenu(options: DailyMenuOptions = {}): Promise<DailyMenuResponse> {
  const config = options.config || emptyConfig()
  const now = options.now || new Date()
  const city = normalizeCity(options.city || '杭州')
  const todayInfo = buildTodayInfo(now, city)
  const snapshot = readDailyMenuSnapshot(config.dataDir, todayInfo.date, city)

  if (!snapshot) {
    throw createServiceError('daily_menu_not_ready', '今日菜单还没有生成完成', 404)
  }

  return {
    source: 'snapshot',
    ...snapshot,
    generatedAt: snapshot.generatedAt
  }
}

export async function generateDailyMenu(options: DailyMenuOptions = {}): Promise<DailyMenuResponse> {
  const config = options.config || emptyConfig()
  const now = options.now || new Date()
  const city = normalizeCity(options.city || '杭州')
  const todayInfo = buildTodayInfo(now, city)
  const generateMenu = options.generateMenu || llm.generateMenuWithArk
  const generated = await generateMenu(todayInfo, config)
  const menu = sanitizeMenu(generated, todayInfo)

  if (!menu) {
    throw createServiceError('invalid_model_output', '大模型返回的菜谱结构不符合要求')
  }

  return {
    source: 'llm',
    generatedAt: new Date().toISOString(),
    ...menu
  }
}

export function sanitizeMenu(input: unknown, todayInfo: TodayInfo): DailyMenu | null {
  if (!isRecord(input) || !Array.isArray(input.categories)) {
    return null
  }

  const categories = input.categories
    .filter((category): category is UnknownRecord => {
      return isRecord(category) && typeof category.key === 'string' && Array.isArray(category.items)
    })
    .map((category): Category => ({
      key: category.key as string,
      name: asText(category.name),
      description: asText(category.description),
      items: (category.items as unknown[])
        .filter((item): item is UnknownRecord => isRecord(item) && Boolean(item.name))
        .map((item, index): Dish => ({
          id: asText(item.id) || `${category.key}-${String(index + 1).padStart(3, '0')}`,
          name: asText(item.name),
          summary: asText(item.summary),
          reason: asText(item.reason) || `${todayInfo.season}推荐：${asText(item.summary)}`,
          ingredientsText: asText(item.ingredientsText),
          cookTime: asText(item.cookTime),
          difficulty: normalizeDifficulty(item.difficulty),
          imageUrl: asText(item.imageUrl) || undefined,
          imagePrompt: asText(item.imagePrompt) || undefined
        }))
    }))

  const requiredKeys = ['meat', 'vegetable', 'soup']
  const hasEnoughItems = requiredKeys.every((key) => {
    const category = categories.find((item) => item.key === key)
    return Boolean(category && category.items.length >= 10)
  })

  if (!hasEnoughItems) {
    return null
  }

  return {
    date: todayInfo.date,
    dateText: todayInfo.dateText,
    city: todayInfo.city,
    season: todayInfo.season,
    solarTerm: todayInfo.solarTerm,
    recommendationNote: asText(input.recommendationNote) || todayInfo.recommendationNote,
    categories
  }
}

export function clearMenuCache(): void {
  return
}

export function createServiceError(code: string, message: string, statusCode = 502): ServiceError {
  const error = new Error(message) as ServiceError
  error.code = code
  error.statusCode = statusCode
  return error
}

function emptyConfig(): AppConfig {
  return {
    arkApiKey: '',
    arkModel: '',
    arkBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    arkTimeoutMs: 20000,
    seedreamModel: '',
    seedreamBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    seedreamSize: '1024x1024',
    seedreamTimeoutMs: 90000,
    dataDir: 'data',
    imageConcurrency: 2,
    publicBaseUrl: '',
    corsOrigin: '*'
  }
}

function normalizeCity(value: string): string {
  return String(value || '杭州').trim().slice(0, 20) || '杭州'
}

function asText(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

function normalizeDifficulty(value: unknown): Dish['difficulty'] {
  const text = asText(value)
  if (text === '简单' || text === '中等' || text === '偏难') return text
  return '中等'
}

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}
