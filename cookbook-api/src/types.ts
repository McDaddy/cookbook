export type AppConfig = {
  arkApiKey: string
  arkModel: string
  arkBaseUrl: string
  arkTimeoutMs: number
  seedreamModel: string
  seedreamBaseUrl: string
  seedreamSize: string
  seedreamTimeoutMs: number
  dataDir: string
  imageConcurrency: number
  publicBaseUrl: string
  corsOrigin: string
}

export type TodayInfo = {
  date: string
  dateText: string
  city: string
  season: string
  solarTerm: string
  recommendationNote: string
}

export type Dish = {
  id: string
  name: string
  summary: string
  reason: string
  ingredientsText: string
  cookTime: string
  difficulty: '简单' | '中等' | '偏难'
  imageUrl?: string
  imagePrompt?: string
}

export type Category = {
  key: string
  name: string
  description: string
  items: Dish[]
}

export type DailyMenu = TodayInfo & {
  categories: Category[]
}

export type DailyMenuResponse = DailyMenu & {
  source: 'llm' | 'cache' | 'snapshot'
  generatedAt: string
}

export type ServiceError = Error & {
  code?: string
  statusCode?: number
}
