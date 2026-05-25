import { getConfig } from '../config'
import { buildTodayInfo } from '../date'
import { loadLocalEnvFile } from '../env'
import { attachDishImages } from '../image-service'
import { sanitizeMenu } from '../menu-service'
import { generateMenuWithArk } from '../llm'
import { writeDailyMenuSnapshot } from '../storage'

async function main(): Promise<void> {
  loadLocalEnvFile()

  const config = getConfig()
  const city = process.env.MENU_CITY || '杭州'
  const todayInfo = buildTodayInfo(new Date(), city)
  const generated = await generateMenuWithArk(todayInfo, config)
  const menu = sanitizeMenu(generated, todayInfo)

  if (!menu) {
    throw new Error('大模型返回的菜谱结构不符合要求')
  }

  const menuWithImages = await attachDishImages(menu, config)

  writeDailyMenuSnapshot(config.dataDir, {
    ...menuWithImages,
    generatedAt: new Date().toISOString()
  })

  const imageCount = menuWithImages.categories.reduce((total, category) => {
    return total + category.items.filter((dish) => Boolean(dish.imageUrl)).length
  }, 0)

  console.log(JSON.stringify({
    ok: true,
    date: menuWithImages.date,
    city: menuWithImages.city,
    categoryCount: menuWithImages.categories.length,
    imageCount
  }, null, 2))
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : error)
  process.exit(1)
})
