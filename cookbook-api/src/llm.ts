import type { AppConfig, ServiceError, TodayInfo } from './types'

type ArkChoice = {
  message?: {
    content?: string
  }
}

type ArkChatResponse = {
  choices?: ArkChoice[]
}

export async function generateMenuWithArk(todayInfo: TodayInfo, config: AppConfig): Promise<unknown> {
  if (!config.arkApiKey || !config.arkModel) {
    throw createLlmError('configuration_error', 'ARK_API_KEY 和 ARK_MODEL 必须配置', 500)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), config.arkTimeoutMs)

  try {
    const response = await fetch(`${config.arkBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${config.arkApiKey}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model: config.arkModel,
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: '你是一个家庭菜谱推荐助手。你必须只输出一个合法 JSON 对象，不要输出 Markdown、解释文字或代码块。'
          },
          {
            role: 'user',
            content: buildPrompt(todayInfo)
          }
        ]
      }),
      signal: controller.signal
    })

    if (!response.ok) {
      const body = await response.text()
      throw createLlmError('ark_request_failed', `Ark request failed: ${response.status} ${body.slice(0, 200)}`)
    }

    const payload = await response.json() as ArkChatResponse
    const content = payload.choices?.[0]?.message?.content

    if (!content) {
      throw createLlmError('ark_empty_response', 'Ark response missing message content')
    }

    try {
      return JSON.parse(content)
    } catch (error) {
      throw createLlmError('ark_invalid_json', `Ark response is not valid JSON: ${(error as Error).message}`)
    }
  } finally {
    clearTimeout(timeout)
  }
}

export function createLlmError(code: string, message: string, statusCode = 502): ServiceError {
  const error = new Error(message) as ServiceError
  error.code = code
  error.statusCode = statusCode
  return error
}

function buildPrompt(todayInfo: TodayInfo): string {
  return [
    `请为一个家庭小程序生成当天菜谱推荐。`,
    `日期：${todayInfo.date}`,
    `城市：${todayInfo.city}`,
    `季节：${todayInfo.season}`,
    `节气：${todayInfo.solarTerm}`,
    '',
    '要求：',
    '- 分类只包含 meat/主荤、vegetable/素菜、soup/汤品。',
    '- 每个分类至少 10 道菜。',
    '- 菜品适合家庭晚餐，家常、易采购、不要过度餐厅化。',
    '- 避免重复菜名。',
    '- cookTime 使用类似 “20分钟” 的中文短文本。',
    '- difficulty 只能是 “简单”、“中等”、“偏难”。',
    '- imagePrompt 用一句中文描述适合图片生成模型的家常菜照片画面，不要超过 40 个字。',
    '',
    '严格输出下面 JSON 结构：',
    JSON.stringify({
      date: todayInfo.date,
      city: todayInfo.city,
      season: todayInfo.season,
      solarTerm: todayInfo.solarTerm,
      recommendationNote: todayInfo.recommendationNote,
      categories: [
        {
          key: 'meat',
          name: '主荤',
          description: '下饭、补充蛋白质，优先考虑家常做法。',
          items: [
            {
              id: 'meat-001',
              name: '番茄牛腩',
              summary: '酸甜开胃，适合家庭晚餐。',
              reason: '结合季节和杭州家常口味推荐。',
              ingredientsText: '番茄、牛腩、土豆',
              cookTime: '60分钟',
              difficulty: '中等',
              imagePrompt: '自然光下的一盘番茄牛腩家常菜照片'
            }
          ]
        }
      ]
    })
  ].join('\n')
}
