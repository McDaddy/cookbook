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

const rawCategories = [
  {
    key: 'meat',
    name: '主荤',
    description: '下饭、补充蛋白质，优先考虑家常做法。',
    dishes: [
      ['番茄牛腩', '酸甜开胃，适合初夏晚餐。', '番茄、牛腩、土豆', '60分钟', '中等'],
      ['可乐鸡翅', '接受度高，家里有孩子也容易喜欢。', '鸡翅、可乐、姜片', '35分钟', '简单'],
      ['青椒炒肉丝', '快手下饭，适合工作日。', '猪里脊、青椒、蒜', '20分钟', '简单'],
      ['红烧排骨', '香味足，适合周末多做一点。', '排骨、冰糖、八角', '50分钟', '中等'],
      ['香煎带鱼', '外酥里嫩，配粥配饭都合适。', '带鱼、姜、料酒', '30分钟', '中等'],
      ['葱油鸡腿', '清爽不腻，适合温热天气。', '鸡腿、葱、姜', '40分钟', '中等'],
      ['土豆炖牛肉', '饱腹感强，适合当主菜。', '牛肉、土豆、胡萝卜', '70分钟', '中等'],
      ['梅菜扣肉', '咸香浓郁，适合提前准备。', '五花肉、梅干菜', '90分钟', '偏难'],
      ['虾仁滑蛋', '口感柔和，做起来很快。', '虾仁、鸡蛋、葱', '15分钟', '简单'],
      ['糖醋里脊', '酸甜口味，适合作为改善餐。', '里脊肉、番茄酱、淀粉', '35分钟', '中等'],
      ['黑椒牛柳', '香气明显，适合配青菜。', '牛里脊、洋葱、黑椒', '25分钟', '中等']
    ]
  },
  {
    key: 'vegetable',
    name: '素菜',
    description: '清爽、应季、好采购，用来平衡一餐。',
    dishes: [
      ['蒜蓉空心菜', '杭州初夏常见，清爽快手。', '空心菜、蒜、盐', '10分钟', '简单'],
      ['清炒西兰花', '颜色好看，搭配肉菜很稳。', '西兰花、蒜、胡萝卜', '15分钟', '简单'],
      ['蚝油生菜', '轻油快炒，入口脆嫩。', '生菜、蚝油、蒜', '8分钟', '简单'],
      ['醋溜土豆丝', '酸香开胃，成本低。', '土豆、青椒、醋', '15分钟', '简单'],
      ['番茄炒花菜', '酸甜口，适合不想吃太重时。', '花菜、番茄、葱', '20分钟', '简单'],
      ['香菇青菜', '家常搭配，香气温和。', '青菜、香菇、蒜', '15分钟', '简单'],
      ['干煸四季豆', '口味更足，适合配米饭。', '四季豆、蒜末、干辣椒', '25分钟', '中等'],
      ['凉拌黄瓜', '适合热天，准备很快。', '黄瓜、蒜、香醋', '10分钟', '简单'],
      ['荷塘小炒', '颜色丰富，口感清脆。', '藕片、荷兰豆、木耳', '20分钟', '中等'],
      ['手撕包菜', '锅气足，适合家常晚餐。', '包菜、蒜、干辣椒', '12分钟', '简单'],
      ['葱油蚕豆', '应季感明显，适合春夏交界。', '蚕豆、葱、盐', '15分钟', '简单']
    ]
  },
  {
    key: 'soup',
    name: '汤品',
    description: '让菜单更完整，优先选清淡好喝的汤。',
    dishes: [
      ['紫菜蛋花汤', '十分钟能完成，适合日常。', '紫菜、鸡蛋、葱花', '10分钟', '简单'],
      ['番茄豆腐汤', '酸甜清爽，搭配肉菜很合适。', '番茄、豆腐、鸡蛋', '15分钟', '简单'],
      ['冬瓜排骨汤', '清淡不腻，适合初夏。', '冬瓜、排骨、姜', '60分钟', '中等'],
      ['丝瓜鸡蛋汤', '应季、鲜甜、很家常。', '丝瓜、鸡蛋、葱', '15分钟', '简单'],
      ['菌菇豆腐汤', '鲜味足，不需要复杂调味。', '蘑菇、豆腐、香菜', '20分钟', '简单'],
      ['玉米胡萝卜汤', '甜口温和，老人孩子都适合。', '玉米、胡萝卜、排骨', '70分钟', '中等'],
      ['裙带菜虾皮汤', '鲜味明显，做法轻便。', '裙带菜、虾皮、豆腐', '12分钟', '简单'],
      ['萝卜牛腩汤', '汤味浓一些，适合周末。', '白萝卜、牛腩、姜', '80分钟', '中等'],
      ['山药鸡汤', '温和滋补，适合家庭聚餐。', '山药、鸡块、枸杞', '70分钟', '中等'],
      ['酸辣汤', '开胃醒口，适合没胃口时。', '豆腐、木耳、鸡蛋', '20分钟', '中等'],
      ['青菜豆腐汤', '非常清淡，适合搭配重口主菜。', '青菜、豆腐、盐', '10分钟', '简单']
    ]
  }
]

const todayInfo = buildTodayInfo()
const categories = buildCategories()

Component({
  data: {
    todayInfo,
    categories,
    activeCategory: categories[0],
    selectedDishes: [] as Dish[],
    selectedCount: 0,
    generatedImagePath: ''
  },
  methods: {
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
      this.drawPoster('recommendations')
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

function buildCategories(): Category[] {
  return rawCategories.map((category, categoryIndex) => ({
    key: category.key,
    name: category.name,
    description: category.description,
    active: categoryIndex === 0,
    items: category.dishes.map((dish, dishIndex) => ({
      id: `${category.key}-${dishIndex + 1}`,
      name: dish[0],
      categoryKey: category.key,
      categoryName: category.name,
      summary: dish[1],
      reason: `${todayInfo.season}推荐：${dish[1]}`,
      ingredientsText: dish[2],
      cookTime: dish[3],
      difficulty: dish[4],
      selected: false
    }))
  }))
}

function buildTodayInfo(): TodayInfo {
  const now = new Date()
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const month = now.getMonth() + 1
  const date = now.getDate()

  return {
    dateText: `${month}月${date}日 ${weekdays[now.getDay()]}`,
    city: '杭州',
    season: getSeason(month),
    solarTerm: getSolarTerm(month, date),
    recommendationNote: '结合杭州家常口味、当前季节和日常采购便利性，今天优先推荐清爽、下饭、容易复刻的菜。'
  }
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
