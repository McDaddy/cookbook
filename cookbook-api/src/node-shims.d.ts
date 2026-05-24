declare const process: {
  env: Record<string, string | undefined>
  cwd(): string
  exit(code?: number): never
}

declare const Buffer: {
  byteLength(input: string): number
}

declare module 'node:http' {
  export type IncomingMessage = {
    method?: string
    url?: string
    headers: Record<string, string | string[] | undefined>
  }

  export type ServerResponse = {
    writeHead(statusCode: number, headers?: Record<string, string | number>): void
    end(data?: string): void
  }

  export type Server = {
    listen(port: number, hostname: string, callback?: () => void): void
  }

  export function createServer(
    listener: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>
  ): Server
}

declare module 'node:fs' {
  export function existsSync(path: string): boolean
  export function readFileSync(path: string, encoding: string): string
}

declare module 'node:path' {
  export function join(...paths: string[]): string
}

declare module 'node:assert/strict' {
  const assert: any
  export = assert
}

declare module 'node:test' {
  const test: any
  export = test
}
