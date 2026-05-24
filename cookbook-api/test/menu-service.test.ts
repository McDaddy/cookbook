import assert = require('node:assert/strict')
import test = require('node:test')
import { buildTodayInfo, getSolarTerm } from '../src/date'
import { clearMenuCache, getDailyMenu, sanitizeMenu } from '../src/menu-service'
import type { Category, TodayInfo } from '../src/types'

test('buildTodayInfo formats fixed date for Hangzhou', () => {
  const info = buildTodayInfo(new Date(2026, 4, 24), '杭州')

  assert.equal(info.date, '2026-05-24')
  assert.equal(info.dateText, '5月24日 周日')
  assert.equal(info.solarTerm, '小满')
  assert.equal(info.city, '杭州')
})

test('getSolarTerm uses simple month/date bucket', () => {
  assert.equal(getSolarTerm(5, 1), '立夏')
  assert.equal(getSolarTerm(5, 24), '小满')
})

test('getDailyMenu fails when LLM config is missing', async () => {
  clearMenuCache()

  await assert.rejects(getDailyMenu({
    now: new Date(2026, 4, 24),
    city: '杭州',
    config: {
      arkApiKey: '',
      arkModel: '',
      arkBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
      arkTimeoutMs: 1000,
      corsOrigin: '*'
    }
  }), {
    code: 'configuration_error'
  })
})

test('getDailyMenu returns LLM menu and then warm cache', async () => {
  clearMenuCache()
  const menu = await getDailyMenu({
    now: new Date(2026, 4, 24),
    city: '杭州',
    generateMenu: async (todayInfo: TodayInfo) => buildValidMenu(todayInfo),
    config: {
      arkApiKey: 'test-key',
      arkModel: 'test-model',
      arkBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
      arkTimeoutMs: 1000,
      corsOrigin: '*'
    }
  })

  assert.equal(menu.source, 'llm')
  assert.equal(menu.categories.length, 3)

  const second = await getDailyMenu({
    now: new Date(2026, 4, 24),
    city: '杭州',
    config: {
      arkApiKey: 'test-key',
      arkModel: 'test-model',
      arkBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
      arkTimeoutMs: 1000,
      corsOrigin: '*'
    }
  })

  assert.equal(second.source, 'cache')
})

test('getDailyMenu fails when LLM payload is incomplete', async () => {
  clearMenuCache()

  await assert.rejects(getDailyMenu({
    now: new Date(2026, 4, 24),
    city: '杭州',
    generateMenu: async () => ({
      categories: [
        { key: 'meat', name: '主荤', items: [{ name: '一盘菜' }] }
      ]
    }),
    config: {
      arkApiKey: 'test-key',
      arkModel: 'test-model',
      arkBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
      arkTimeoutMs: 1000,
      corsOrigin: '*'
    }
  }), {
    code: 'invalid_model_output'
  })
})

test('sanitizeMenu rejects incomplete LLM payload', () => {
  const info = buildTodayInfo(new Date(2026, 4, 24), '杭州')
  const result = sanitizeMenu({
    categories: [
      { key: 'meat', name: '主荤', items: [{ name: '一盘菜' }] }
    ]
  }, info)

  assert.equal(result, null)
})

function buildValidMenu(todayInfo: TodayInfo): TodayInfo & { categories: Category[] } {
  return {
    ...todayInfo,
    categories: [
      buildCategory('meat', '主荤'),
      buildCategory('vegetable', '素菜'),
      buildCategory('soup', '汤品')
    ]
  }
}

function buildCategory(key: string, name: string): Category {
  return {
    key,
    name,
    description: `${name}推荐`,
    items: Array.from({ length: 10 }, (_, index) => ({
      id: `${key}-${String(index + 1).padStart(3, '0')}`,
      name: `${name}${index + 1}`,
      summary: '家常测试菜',
      reason: '测试原因',
      ingredientsText: '测试食材',
      cookTime: '20分钟',
      difficulty: '简单'
    }))
  }
}
