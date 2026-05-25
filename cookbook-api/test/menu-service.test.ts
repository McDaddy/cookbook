import assert = require('node:assert/strict')
import test = require('node:test')
import { buildTodayInfo, getSolarTerm } from '../src/date'
import { generateDailyMenu, getDailyMenu, sanitizeMenu } from '../src/menu-service'
import { writeDailyMenuSnapshot } from '../src/storage'
import type { AppConfig, Category, TodayInfo } from '../src/types'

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

test('generateDailyMenu fails when LLM config is missing', async () => {
  await assert.rejects(generateDailyMenu({
    now: new Date(2026, 4, 24),
    city: '杭州',
    config: buildConfig({
      arkApiKey: '',
      arkModel: ''
    })
  }), {
    code: 'configuration_error'
  })
})

test('generateDailyMenu returns LLM menu', async () => {
  const menu = await generateDailyMenu({
    now: new Date(2026, 4, 24),
    city: '杭州',
    generateMenu: async (todayInfo: TodayInfo) => buildValidMenu(todayInfo),
    config: buildConfig({
      arkApiKey: 'test-key',
      arkModel: 'test-model'
    })
  })

  assert.equal(menu.source, 'llm')
  assert.equal(menu.categories.length, 3)
})

test('getDailyMenu reads daily snapshot', async () => {
  const todayInfo = buildTodayInfo(new Date(2026, 4, 24), '杭州')
  const config = buildConfig({
    dataDir: `/private/tmp/cookbook-api-test-${Date.now()}`
  })
  writeDailyMenuSnapshot(config.dataDir, {
    ...buildValidMenu(todayInfo),
    generatedAt: '2026-05-24T00:00:00.000Z'
  })

  const menu = await getDailyMenu({
    now: new Date(2026, 4, 24),
    city: '杭州',
    config
  })

  assert.equal(menu.source, 'snapshot')
  assert.equal(menu.generatedAt, '2026-05-24T00:00:00.000Z')
  assert.equal(menu.categories.length, 3)
})

test('generateDailyMenu fails when LLM payload is incomplete', async () => {
  await assert.rejects(generateDailyMenu({
    now: new Date(2026, 4, 24),
    city: '杭州',
    generateMenu: async () => ({
      categories: [
        { key: 'meat', name: '主荤', items: [{ name: '一盘菜' }] }
      ]
    }),
    config: buildConfig({
      arkApiKey: 'test-key',
      arkModel: 'test-model'
    })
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

function buildConfig(overrides: Partial<AppConfig>): AppConfig {
  return {
    arkApiKey: 'test-key',
    arkModel: 'test-model',
    arkBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    arkTimeoutMs: 1000,
    seedreamModel: 'test-seedream-model',
    seedreamBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    seedreamSize: '1024x1024',
    seedreamTimeoutMs: 1000,
    dataDir: 'data',
    imageConcurrency: 2,
    publicBaseUrl: '',
    corsOrigin: '*',
    ...overrides
  }
}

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
