type Recipe = {
  id: number
  name: string
  time: string
  tag: string
  summary: string
  ingredients: string[]
  steps: string[]
}

const recipes: Recipe[] = [
  {
    id: 1,
    name: '番茄炒蛋',
    time: '15 分钟',
    tag: '家常',
    summary: '酸甜开胃，适合做第一道测试菜。',
    ingredients: ['番茄 2 个', '鸡蛋 3 个', '盐少许', '葱花少许'],
    steps: ['鸡蛋打散后炒熟盛出', '番茄炒软出汁', '倒回鸡蛋，加盐翻匀']
  },
  {
    id: 2,
    name: '清炒生菜',
    time: '8 分钟',
    tag: '快手',
    summary: '步骤很少，适合测试短内容展示。',
    ingredients: ['生菜 1 颗', '蒜 2 瓣', '生抽少许', '盐少许'],
    steps: ['蒜末爆香', '下生菜大火快炒', '加调味料后立刻出锅']
  },
  {
    id: 3,
    name: '紫菜蛋花汤',
    time: '10 分钟',
    tag: '汤',
    summary: '温热简单，适合测试列表切换。',
    ingredients: ['紫菜一小把', '鸡蛋 1 个', '清水 500ml', '盐少许'],
    steps: ['水烧开后放入紫菜', '淋入蛋液形成蛋花', '加盐调味']
  }
]

Component({
  data: {
    recipes,
    selectedRecipe: recipes[0]
  },
  methods: {
    selectRecipe(event: any) {
      const recipeId = Number(event.currentTarget.dataset.id)
      const selectedRecipe = recipes.find((recipe) => recipe.id === recipeId) || recipes[0]

      this.setData({ selectedRecipe })
    },
  },
})
