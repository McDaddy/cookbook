import { API_BASE_URL, DEFAULT_CITY } from '../../config'

type Dish = {
  id: string
  name: string
  categoryKey: string
  categoryName: string
  summary: string
  reason: string
  ingredientsText: string
  cookTime: string
  difficulty: string
  imageUrl: string
  imagePrompt: string
  visualText: string
  visualClass: string
  selected: boolean
}

type Category = {
  key: string
  name: string
  description: string
  active: boolean
  items: Dish[]
}

type TodayInfo = {
  dateText: string
  city: string
  season: string
  solarTerm: string
  recommendationNote: string
}

type ApiDish = {
  id?: string
  name?: string
  summary?: string
  reason?: string
  ingredientsText?: string
  cookTime?: string
  difficulty?: string
  imageUrl?: string
  imagePrompt?: string
}

type ApiCategory = {
  key?: string
  name?: string
  description?: string
  items?: ApiDish[]
}

type DailyMenuResponse = {
  date?: string
  dateText?: string
  city?: string
  season?: string
  solarTerm?: string
  recommendationNote?: string
  categories?: ApiCategory[]
  error?: string
  message?: string
}

const initialTodayInfo = buildTodayInfo()

Component({
  data: {
    todayInfo: initialTodayInfo,
    categories: [] as Category[],
    activeCategory: null as Category | null,
    selectedDishes: [] as Dish[],
    selectedCount: 0,
    generatedImagePath: '',
    isLoading: false,
    errorMessage: '',
    lastUpdatedText: ''
  },

  lifetimes: {
    attached() {
      this.loadDailyMenu(false)
    }
  },

  methods: {
    loadDailyMenu(refresh: boolean) {
      if (!API_BASE_URL) {
        this.setData({ errorMessage: '请先配置后端接口地址' })
        return
      }

      this.setData({
        isLoading: true,
        errorMessage: '',
        generatedImagePath: ''
      })

      wx.request<DailyMenuResponse>({
        url: buildDailyMenuUrl(refresh),
        method: 'GET',
        timeout: 70000,
        success: (response) => {
          if (response.statusCode < 200 || response.statusCode >= 300) {
            const message = response.data && response.data.message
            this.handleLoadError(message || `后端请求失败：${response.statusCode}`)
            return
          }

          const data = response.data
          if (!data || data.error) {
            this.handleLoadError(data && data.message ? data.message : '后端没有返回可用菜谱')
            return
          }

          const nextCategories = buildCategoriesFromApi(data)
          if (nextCategories.length === 0) {
            this.handleLoadError('后端返回的菜谱为空')
            return
          }

          this.setData({
            todayInfo: buildTodayInfoFromApi(data),
            categories: nextCategories,
            activeCategory: nextCategories[0],
            selectedDishes: [],
            selectedCount: 0,
            generatedImagePath: '',
            lastUpdatedText: buildUpdatedText()
          })
        },
        fail: (error: any) => {
          const detail = error && error.errMsg ? `：${error.errMsg}` : ''

          this.handleLoadError(`无法连接后端服务${detail}`)
        },
        complete: () => {
          this.setData({ isLoading: false })
        }
      })
    },

    retryLoad() {
      this.loadDailyMenu(false)
    },

    refreshRecommendations() {
      this.loadDailyMenu(true)
    },

    switchCategory(event: any) {
      const categoryKey = event.currentTarget.dataset.key
      const nextCategories = this.data.categories.map((category: Category) => ({
        ...category,
        active: category.key === categoryKey
      }))
      const activeCategory = nextCategories.find((category: Category) => category.key === categoryKey) || nextCategories[0]

      this.setData({ categories: nextCategories, activeCategory })
    },

    toggleDish(event: any) {
      const dishId = event.currentTarget.dataset.id
      const nextCategories = this.data.categories.map((category: Category) => ({
        ...category,
        items: category.items.map((dish: Dish) => dish.id === dishId ? { ...dish, selected: !dish.selected } : dish)
      }))

      this.updateSelection(nextCategories)
    },

    removeDish(event: any) {
      const dishId = event.currentTarget.dataset.id
      const nextCategories = this.data.categories.map((category: Category) => ({
        ...category,
        items: category.items.map((dish: Dish) => dish.id === dishId ? { ...dish, selected: false } : dish)
      }))

      this.updateSelection(nextCategories)
    },

    clearMenu() {
      const nextCategories = this.data.categories.map((category: Category) => ({
        ...category,
        items: category.items.map((dish: Dish) => ({ ...dish, selected: false }))
      }))

      this.updateSelection(nextCategories)
    },

    generateMenuImage() {
      if (this.data.selectedDishes.length === 0) {
        wx.showToast({ title: '先选几道菜', icon: 'none' })
        return
      }

      this.drawPoster('menu')
    },

    generateRecommendationImage() {
      if (this.data.categories.length === 0) {
        wx.showToast({ title: '菜谱加载后再生成', icon: 'none' })
        return
      }

      this.drawPoster('recommendations')
    },

    handleLoadError(message: string) {
      this.setData({ errorMessage: message })
      wx.showToast({ title: message, icon: 'none' })
    },

    updateSelection(nextCategories: Category[]) {
      const activeCategory = nextCategories.find((category) => category.active) || nextCategories[0]
      const selectedDishes = nextCategories.reduce((result: Dish[], category) => {
        return result.concat(category.items.filter((dish) => dish.selected))
      }, [])

      this.setData({
        categories: nextCategories,
        activeCategory,
        selectedDishes,
        selectedCount: selectedDishes.length,
        generatedImagePath: ''
      })
    },

    drawPoster(type: 'menu' | 'recommendations') {
      const width = 750
      const height = type === 'menu' ? 1000 : 1600
      const ctx = wx.createCanvasContext('posterCanvas', this)
      const title = type === 'menu' ? '今天吃这些' : '今日杭州菜谱推荐'
      let y = 64

      ctx.setFillStyle('#f6f1ea')
      ctx.fillRect(0, 0, width, height)
      ctx.setFillStyle('#ffffff')
      ctx.fillRect(32, 32, width - 64, height - 64)

      ctx.setFillStyle('#d46b35')
      ctx.setFontSize(24)
      ctx.fillText(`${this.data.todayInfo.dateText} · ${this.data.todayInfo.city} · ${this.data.todayInfo.solarTerm}`, 64, y)
      y += 62

      ctx.setFillStyle('#1f2a2e')
      ctx.setFontSize(46)
      ctx.fillText(title, 64, y)
      y += 48

      ctx.setFillStyle('#5d686d')
      ctx.setFontSize(26)
      y = drawWrappedText(ctx, this.data.todayInfo.recommendationNote, 64, y, width - 128, 36, 2)
      y += 28

      if (type === 'menu') {
        y = drawDishGroup(ctx, '已选菜单', this.data.selectedDishes, y, width, 16)
      } else {
        this.data.categories.forEach((category: Category) => {
          y = drawDishGroup(ctx, category.name, category.items, y, width, 10)
        })
      }

      ctx.setFillStyle('#a58b6d')
      ctx.setFontSize(22)
      ctx.fillText('由家庭菜谱小程序生成', 64, height - 62)

      ctx.draw(false, () => {
        wx.canvasToTempFilePath({
          canvasId: 'posterCanvas',
          width,
          height,
          destWidth: width * 2,
          destHeight: height * 2,
          success: (res) => {
            this.setData({ generatedImagePath: res.tempFilePath })
            wx.previewImage({
              current: res.tempFilePath,
              urls: [res.tempFilePath]
            })
          },
          fail: () => {
            wx.showToast({ title: '生成图片失败', icon: 'none' })
          }
        }, this)
      })
    }
  },
})

function buildDailyMenuUrl(refresh: boolean): string {
  const baseUrl = API_BASE_URL.replace(/\/+$/, '')
  const refreshParam = refresh ? '&refresh=1' : ''

  return `${baseUrl}/api/daily-menu?city=${encodeURIComponent(DEFAULT_CITY)}${refreshParam}`
}

function buildCategoriesFromApi(response: DailyMenuResponse): Category[] {
  if (!Array.isArray(response.categories)) {
    return []
  }

  return response.categories.map((category, categoryIndex) => {
    const key = normalizeText(category.key, `category-${categoryIndex + 1}`)
    const name = normalizeText(category.name, key)
    const items = Array.isArray(category.items) ? category.items : []

    return {
      key,
      name,
      description: normalizeText(category.description, `${name}推荐`),
      active: categoryIndex === 0,
      items: items.map((dish, dishIndex) => ({
        id: normalizeText(dish.id, `${key}-${dishIndex + 1}`),
        name: normalizeText(dish.name, `推荐菜${dishIndex + 1}`),
        categoryKey: key,
        categoryName: name,
        summary: normalizeText(dish.summary, '家常推荐菜'),
        reason: normalizeText(dish.reason, '结合今天的季节和家庭口味推荐。'),
        ingredientsText: normalizeText(dish.ingredientsText, '按需采购'),
        cookTime: normalizeText(dish.cookTime, '约30分钟'),
        difficulty: normalizeText(dish.difficulty, '中等'),
        imageUrl: normalizeText(dish.imageUrl, ''),
        imagePrompt: normalizeText(dish.imagePrompt, buildImagePrompt(dish.name, name)),
        visualText: buildVisualText(dish.name),
        visualClass: buildVisualClass(key),
        selected: false
      }))
    }
  }).filter((category) => category.items.length > 0)
}

function buildTodayInfoFromApi(response: DailyMenuResponse): TodayInfo {
  return {
    dateText: normalizeText(response.dateText, formatDateText(response.date)),
    city: normalizeText(response.city, DEFAULT_CITY),
    season: normalizeText(response.season, initialTodayInfo.season),
    solarTerm: normalizeText(response.solarTerm, initialTodayInfo.solarTerm),
    recommendationNote: normalizeText(
      response.recommendationNote,
      '结合杭州家常口味、当前季节和日常采购便利性，今天优先推荐清爽、下饭、容易复刻的菜。'
    )
  }
}

function normalizeText(value: string | undefined, fallback: string): string {
  const text = value ? value.trim() : ''

  return text || fallback
}

function buildVisualText(name: string | undefined): string {
  const text = normalizeText(name, '菜品')

  return text.length > 3 ? text.slice(0, 3) : text
}

function buildVisualClass(categoryKey: string): string {
  if (categoryKey === 'meat') return 'dish-visual-meat'
  if (categoryKey === 'vegetable') return 'dish-visual-vegetable'
  if (categoryKey === 'soup') return 'dish-visual-soup'

  return 'dish-visual-default'
}

function buildImagePrompt(name: string | undefined, categoryName: string): string {
  const dishName = normalizeText(name, '家常菜')

  return `一张适合家庭菜谱小程序列表展示的${categoryName}菜品照片：${dishName}，自然光，干净餐桌，真实家常风格`
}

function buildTodayInfo(): TodayInfo {
  const now = new Date()
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const month = now.getMonth() + 1
  const date = now.getDate()

  return {
    dateText: `${month}月${date}日 ${weekdays[now.getDay()]}`,
    city: DEFAULT_CITY,
    season: getSeason(month),
    solarTerm: getSolarTerm(month, date),
    recommendationNote: '结合杭州家常口味、当前季节和日常采购便利性，今天优先推荐清爽、下饭、容易复刻的菜。'
  }
}

function formatDateText(dateValue: string | undefined): string {
  if (!dateValue) return initialTodayInfo.dateText

  const parts = dateValue.split('-')
  if (parts.length !== 3) return initialTodayInfo.dateText

  const month = Number(parts[1])
  const date = Number(parts[2])

  if (!Number.isFinite(month) || !Number.isFinite(date)) return initialTodayInfo.dateText

  return `${month}月${date}日`
}

function buildUpdatedText(): string {
  const now = new Date()
  const hour = String(now.getHours()).padStart(2, '0')
  const minute = String(now.getMinutes()).padStart(2, '0')

  return `${hour}:${minute} 更新`
}

function getSeason(month: number): string {
  if (month >= 3 && month <= 5) return '春末初夏'
  if (month >= 6 && month <= 8) return '夏季'
  if (month >= 9 && month <= 11) return '秋季'
  return '冬季'
}

function getSolarTerm(month: number, date: number): string {
  const terms = [
    ['小寒', '大寒'], ['立春', '雨水'], ['惊蛰', '春分'], ['清明', '谷雨'],
    ['立夏', '小满'], ['芒种', '夏至'], ['小暑', '大暑'], ['立秋', '处暑'],
    ['白露', '秋分'], ['寒露', '霜降'], ['立冬', '小雪'], ['大雪', '冬至']
  ]
  const termIndex = date < 21 ? 0 : 1

  return terms[month - 1][termIndex]
}

function drawDishGroup(
  ctx: WechatMiniprogram.CanvasContext,
  title: string,
  dishes: Dish[],
  startY: number,
  width: number,
  limit: number
): number {
  let y = startY

  ctx.setFillStyle('#fff7eb')
  ctx.fillRect(56, y, width - 112, 48)
  ctx.setFillStyle('#263238')
  ctx.setFontSize(28)
  ctx.fillText(title, 78, y + 32)
  y += 72

  dishes.slice(0, limit).forEach((dish, index) => {
    ctx.setFillStyle('#1f2a2e')
    ctx.setFontSize(25)
    ctx.fillText(`${index + 1}. ${dish.name}`, 78, y)
    ctx.setFillStyle('#6c787d')
    ctx.setFontSize(22)
    ctx.fillText(`${dish.cookTime} · ${dish.difficulty} · ${dish.ingredientsText}`, 98, y + 32)
    y += 70
  })

  return y + 12
}

function drawWrappedText(
  ctx: WechatMiniprogram.CanvasContext,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  let line = ''
  let y = startY
  let lines = 0

  for (let index = 0; index < text.length; index += 1) {
    const nextLine = line + text[index]
    const metrics = ctx.measureText(nextLine)

    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, y)
      y += lineHeight
      lines += 1
      line = text[index]
      if (lines >= maxLines - 1) break
    } else {
      line = nextLine
    }
  }

  if (line && lines < maxLines) {
    ctx.fillText(line, x, y)
    y += lineHeight
  }

  return y
}
