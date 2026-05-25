import { createServer } from './src/server'
import { loadLocalEnvFile } from './src/env'

loadLocalEnvFile()

const port = Number(process.env.PORT || 8787)
const server = createServer()

server.listen(port, '0.0.0.0', () => {
  console.log(`cookbook api listening on ${port}`)
})
