import type { TodayInfo } from './types'

export function buildTodayInfo(inputDate = new Date(), city = '杭州'): TodayInfo {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const month = inputDate.getMonth() + 1
  const date = inputDate.getDate()

  return {
    date: toDateKey(inputDate),
    dateText: `${month}月${date}日 ${weekdays[inputDate.getDay()]}`,
    city,
    season: getSeason(month),
    solarTerm: getSolarTerm(month, date),
    recommendationNote: `结合${city}家常口味、当前季节和日常采购便利性，今天优先推荐清爽、下饭、容易复刻的菜。`
  }
}

export function toDateKey(inputDate = new Date()): string {
  const year = inputDate.getFullYear()
  const month = String(inputDate.getMonth() + 1).padStart(2, '0')
  const date = String(inputDate.getDate()).padStart(2, '0')

  return `${year}-${month}-${date}`
}

export function getSeason(month: number): string {
  if (month >= 3 && month <= 5) return '春末初夏'
  if (month >= 6 && month <= 8) return '夏季'
  if (month >= 9 && month <= 11) return '秋季'
  return '冬季'
}

export function getSolarTerm(month: number, date: number): string {
  const terms = [
    ['小寒', '大寒'], ['立春', '雨水'], ['惊蛰', '春分'], ['清明', '谷雨'],
    ['立夏', '小满'], ['芒种', '夏至'], ['小暑', '大暑'], ['立秋', '处暑'],
    ['白露', '秋分'], ['寒露', '霜降'], ['立冬', '小雪'], ['大雪', '冬至']
  ]
  const termIndex = date < 21 ? 0 : 1

  return terms[month - 1][termIndex]
}
