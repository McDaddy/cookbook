import * as fs from 'node:fs'
import * as path from 'node:path'
import type { DailyMenu } from './types'

export type DailyMenuSnapshot = DailyMenu & {
  generatedAt: string
}

export type ImageAsset = {
  absolutePath: string
  publicPath: string
}

export function readDailyMenuSnapshot(dataDir: string, date: string, city: string): DailyMenuSnapshot | null {
  const filePath = getSnapshotPath(dataDir, date, city)

  if (!fs.existsSync(filePath)) return null

  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as DailyMenuSnapshot
}

export function writeDailyMenuSnapshot(dataDir: string, snapshot: DailyMenuSnapshot): void {
  const filePath = getSnapshotPath(dataDir, snapshot.date, snapshot.city)

  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, `${JSON.stringify(snapshot, null, 2)}\n`)
}

export function getImageAsset(dataDir: string, cacheKey: string, extension = '.png'): ImageAsset {
  const filename = `${cacheKey}${extension}`

  return {
    absolutePath: path.join(resolveDataDir(dataDir), 'images', filename),
    publicPath: `/assets/images/${filename}`
  }
}

export function readImageAsset(dataDir: string, assetPath: string): { data: Buffer, contentType: string } | null {
  if (!assetPath.startsWith('/assets/images/')) return null

  const filename = assetPath.slice('/assets/images/'.length)
  if (!filename || filename.includes('/') || filename.includes('..')) return null

  const absolutePath = path.join(resolveDataDir(dataDir), 'images', filename)
  if (!fs.existsSync(absolutePath)) return null

  return {
    data: fs.readFileSync(absolutePath),
    contentType: getImageContentType(path.extname(filename))
  }
}

function getSnapshotPath(dataDir: string, date: string, city: string): string {
  return path.join(resolveDataDir(dataDir), 'menus', `${date}-${safeSegment(city)}.json`)
}

function resolveDataDir(dataDir: string): string {
  return path.isAbsolute(dataDir) ? dataDir : path.join(process.cwd(), dataDir)
}

function safeSegment(value: string): string {
  return value.replace(/[^\w\u4e00-\u9fa5-]+/g, '-').replace(/-+/g, '-')
}

function getImageContentType(extension: string): string {
  if (extension === '.jpg' || extension === '.jpeg') return 'image/jpeg'
  if (extension === '.webp') return 'image/webp'

  return 'image/png'
}
