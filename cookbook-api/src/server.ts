import * as http from 'node:http'
import { getConfig } from './config'
import { getDailyMenu } from './menu-service'
import { readImageAsset } from './storage'
import type { AppConfig, DailyMenuResponse, Dish, ServiceError } from './types'

type JsonBody = Record<string, unknown>

export function createServer(config: AppConfig = getConfig()): http.Server {
  return http.createServer(async (req, res) => {
    try {
      await routeRequest(req, res, config)
    } catch (error) {
      const serviceError = error as ServiceError
      console.error(serviceError)
      sendJson(res, serviceError.statusCode || 500, {
        error: serviceError.code || 'internal_error',
        message: serviceError.message || '服务暂时不可用'
      }, config)
    }
  })
}

async function routeRequest(req: http.IncomingMessage, res: http.ServerResponse, config: AppConfig): Promise<void> {
  const url = new URL(req.url || '/', 'http://localhost')

  if (req.method === 'OPTIONS') {
    sendNoContent(res, config)
    return
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'cookbook-api',
      time: new Date().toISOString()
    }, config)
    return
  }

  if (req.method === 'GET' && url.pathname === '/api/daily-menu') {
    const menu = await getDailyMenu({
      city: url.searchParams.get('city') || '杭州',
      refresh: url.searchParams.get('refresh') === '1',
      config
    })

    sendJson(res, 200, withPublicImageUrls(menu, getPublicBaseUrl(req, config)) as unknown as JsonBody, config)
    return
  }

  if (req.method === 'GET' && url.pathname.startsWith('/assets/images/')) {
    const asset = readImageAsset(config.dataDir, url.pathname)

    if (!asset) {
      sendJson(res, 404, {
        error: 'not_found',
        message: '图片不存在'
      }, config)
      return
    }

    res.writeHead(200, {
      ...corsHeaders(config),
      'content-type': asset.contentType,
      'content-length': asset.data.length,
      'cache-control': 'public, max-age=31536000, immutable'
    })
    res.end(asset.data)
    return
  }

  sendJson(res, 404, {
    error: 'not_found',
    message: '接口不存在'
  }, config)
}

function withPublicImageUrls(menu: DailyMenuResponse, publicBaseUrl: string): DailyMenuResponse {
  return {
    ...menu,
    categories: menu.categories.map((category) => ({
      ...category,
      items: category.items.map((dish) => withPublicDishImageUrl(dish, publicBaseUrl))
    }))
  }
}

function withPublicDishImageUrl(dish: Dish, publicBaseUrl: string): Dish {
  if (!dish.imageUrl || !dish.imageUrl.startsWith('/')) return dish

  return {
    ...dish,
    imageUrl: `${publicBaseUrl}${dish.imageUrl}`
  }
}

function getPublicBaseUrl(req: http.IncomingMessage, config: AppConfig): string {
  if (config.publicBaseUrl) return config.publicBaseUrl

  const host = Array.isArray(req.headers.host) ? req.headers.host[0] : req.headers.host

  return host ? `http://${host}` : ''
}

function sendJson(res: http.ServerResponse, statusCode: number, body: JsonBody, config: AppConfig): void {
  const data = JSON.stringify(body)
  res.writeHead(statusCode, {
    ...corsHeaders(config),
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(data)
  })
  res.end(data)
}

function sendNoContent(res: http.ServerResponse, config: AppConfig): void {
  res.writeHead(204, corsHeaders(config))
  res.end()
}

function corsHeaders(config: AppConfig): Record<string, string> {
  return {
    'access-control-allow-origin': config.corsOrigin,
    'access-control-allow-methods': 'GET,OPTIONS',
    'access-control-allow-headers': 'content-type'
  }
}
