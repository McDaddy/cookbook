import { createHash } from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { createServiceError } from './menu-service'
import { getImageAsset } from './storage'
import type { AppConfig, Category, DailyMenu, Dish } from './types'

type ImageGenerationResponse = {
  data?: Array<{
    url?: string
    b64_json?: string
  }>
  images?: Array<string | { url?: string, b64_json?: string }>
}

type ImageResult = {
  contentType: string
  data: Buffer
}

export async function attachDishImages(menu: DailyMenu, config: AppConfig): Promise<DailyMenu> {
  const categories = menu.categories.map((category) => ({
    ...category,
    items: category.items.map((dish) => ({ ...dish }))
  }))
  const tasks = categories.flatMap((category) => {
    return category.items.map((dish) => () => attachDishImage(category, dish, menu, config))
  })
  const concurrency = Math.max(1, Math.min(config.imageConcurrency || 1, 5))

  await runLimited(tasks, concurrency)

  return {
    ...menu,
    categories
  }
}

export function buildDishImagePrompt(dish: Dish, category: Category, menu: DailyMenu): string {
  if (dish.imagePrompt) return dish.imagePrompt

  return [
    `真实家常菜照片，${dish.name}`,
    `分类：${category.name}`,
    `主要食材：${dish.ingredientsText}`,
    `适合${menu.city}${menu.season}家庭晚餐`,
    '自然光，干净餐桌，俯拍或45度角，画面里不要文字，不要水印'
  ].join('，')
}

async function attachDishImage(category: Category, dish: Dish, menu: DailyMenu, config: AppConfig): Promise<void> {
  const prompt = buildDishImagePrompt(dish, category, menu)
  const cacheKey = buildImageCacheKey(dish.name, category.key, config.seedreamModel, config.seedreamSize)
  const asset = getImageAsset(config.dataDir, cacheKey, '.png')

  dish.imagePrompt = prompt

  if (dish.imageUrl) return

  if (fs.existsSync(asset.absolutePath)) {
    dish.imageUrl = asset.publicPath
    return
  }

  const image = await generateDishImage(prompt, config)

  fs.mkdirSync(path.dirname(asset.absolutePath), { recursive: true })
  fs.writeFileSync(asset.absolutePath, image.data)
  dish.imageUrl = asset.publicPath
}

async function generateDishImage(prompt: string, config: AppConfig): Promise<ImageResult> {
  if (!config.arkApiKey || !config.seedreamModel) {
    throw createServiceError('image_configuration_error', 'ARK_API_KEY 和 SEEDREAM_MODEL 必须配置', 500)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), config.seedreamTimeoutMs)

  try {
    const response = await fetch(`${config.seedreamBaseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${config.arkApiKey}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model: config.seedreamModel,
        prompt,
        size: config.seedreamSize,
        response_format: 'url',
        watermark: false
      }),
      signal: controller.signal
    })

    if (!response.ok) {
      const body = await response.text()
      throw createServiceError('image_request_failed', `Seedream request failed: ${response.status} ${body.slice(0, 200)}`)
    }

    const payload = await response.json() as ImageGenerationResponse
    const imageUrl = extractImageUrl(payload)
    const base64 = extractBase64(payload)

    if (base64) {
      return {
        contentType: 'image/png',
        data: Buffer.from(base64, 'base64')
      }
    }

    if (!imageUrl) {
      throw createServiceError('image_empty_response', 'Seedream response missing image URL')
    }

    return downloadImage(imageUrl, config.seedreamTimeoutMs)
  } finally {
    clearTimeout(timeout)
  }
}

async function downloadImage(imageUrl: string, timeoutMs: number): Promise<ImageResult> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(imageUrl, { signal: controller.signal })

    if (!response.ok) {
      throw createServiceError('image_download_failed', `Image download failed: ${response.status}`)
    }

    return {
      contentType: response.headers.get('content-type') || 'image/png',
      data: Buffer.from(await response.arrayBuffer())
    }
  } finally {
    clearTimeout(timeout)
  }
}

function extractImageUrl(payload: ImageGenerationResponse): string {
  const firstData = payload.data && payload.data[0]
  if (firstData && firstData.url) return firstData.url

  const firstImage = payload.images && payload.images[0]
  if (typeof firstImage === 'string') return firstImage
  if (firstImage && firstImage.url) return firstImage.url

  return ''
}

function extractBase64(payload: ImageGenerationResponse): string {
  const firstData = payload.data && payload.data[0]
  if (firstData && firstData.b64_json) return firstData.b64_json

  const firstImage = payload.images && payload.images[0]
  if (firstImage && typeof firstImage !== 'string' && firstImage.b64_json) return firstImage.b64_json

  return ''
}

function buildImageCacheKey(name: string, categoryKey: string, model: string, size: string): string {
  return createHash('sha256')
    .update(`${model}\n${size}\n${categoryKey}\n${name}`)
    .digest('hex')
    .slice(0, 24)
}

async function runLimited(tasks: Array<() => Promise<void>>, concurrency: number): Promise<void> {
  let nextIndex = 0

  async function worker(): Promise<void> {
    while (nextIndex < tasks.length) {
      const task = tasks[nextIndex]
      nextIndex += 1
      await task()
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker()))
}
