import { buildTodayInfo } from './date'
import * as llm from './llm'
import type { AppConfig, Category, DailyMenu, DailyMenuResponse, Dish, ServiceError, TodayInfo } from './types'

type DailyMenuOptions = {
  city?: string
  config?: AppConfig
  generateMenu?: (todayInfo: TodayInfo, config: AppConfig) => Promise<unknown>
  now?: Date
  refresh?: boolean
}

type UnknownRecord = Record<string, unknown>

const memoryCache = new Map<string, DailyMenu>()

export async function getDailyMenu(options: DailyMenuOptions = {}): Promise<DailyMenuResponse> {
  const config = options.config || emptyConfig()
  const now = options.now || new Date()
  const city = normalizeCity(options.city || '杭州')
  const todayInfo = buildTodayInfo(now, city)
  const cacheKey = `${todayInfo.date}:${city}`

  if (!options.refresh && memoryCache.has(cacheKey)) {
    return {
      source: 'cache',
      generatedAt: new Date().toISOString(),
      ...memoryCache.get(cacheKey)!
    }
  }

  const generateMenu = options.generateMenu || llm.generateMenuWithArk
  const generated = await generateMenu(todayInfo, config)
  const menu = sanitizeMenu(generated, todayInfo)

  if (!menu) {
    throw createServiceError('invalid_model_output', '大模型返回的菜谱结构不符合要求')
  }

  memoryCache.set(cacheKey, menu)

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
          difficulty: normalizeDifficulty(item.difficulty)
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
  memoryCache.clear()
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
