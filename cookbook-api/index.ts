import { createServer } from './src/server'
import * as fs from 'node:fs'
import * as path from 'node:path'

loadLocalEnvFile()

const port = Number(process.env.PORT || 8787)
const server = createServer()

server.listen(port, '0.0.0.0', () => {
  console.log(`cookbook api listening on ${port}`)
})

function loadLocalEnvFile(): void {
  const envPath = path.join(process.cwd(), '.env')

  if (!fs.existsSync(envPath)) return

  const content = fs.readFileSync(envPath, 'utf8')

  content.split(/\r?\n/).forEach((line) => {
    const text = line.trim()
    const separatorIndex = text.indexOf('=')

    if (!text || text.startsWith('#') || separatorIndex < 0) return

    const key = text.slice(0, separatorIndex).trim()
    const value = stripQuotes(text.slice(separatorIndex + 1).trim())

    if (key && process.env[key] === undefined) {
      process.env[key] = value
    }
  })
}

function stripQuotes(value: string): string {
  if (value.length < 2) return value

  const first = value[0]
  const last = value[value.length - 1]

  if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
    return value.slice(1, -1)
  }

  return value
}
