# Cookbook API

This is the backend API for the family cookbook mini program. It is written in TypeScript, compiles to plain Node.js, and has no runtime third-party dependencies.

## Runtime

- Node.js 20+
- Build command: `npm run build`
- Start command: `node dist/index.js`
- Daily generation command: `npm run generate:daily`
- Local port: `PORT`, default `8787`

Volcengine documents that Native Node.js supports Web applications on Node.js 20, and that only `/tmp` is writable in the runtime. This project therefore keeps the first version runtime dependency-free and uses local daily snapshots. For deployment, replace the local `data/` storage with TOS, NAS, or a database when you need persistence across instances.

## Local Run

```bash
cd cookbook-api
cp .env.example .env
PORT=8787 npm run dev
```

Local startup automatically reads `.env` from the `cookbook-api` directory. Existing environment variables still take priority, which is useful in deployment.

Seedream image generation reuses `ARK_API_KEY` for authentication. The `SEEDREAM_*` variables only configure the image model, endpoint, size, and timeout.

Generate today's snapshot before reading the menu:

```bash
npm run generate:daily
```

Then test:

```bash
curl http://localhost:8787/api/health
curl 'http://localhost:8787/api/daily-menu?city=%E6%9D%AD%E5%B7%9E'
```

## API

### `GET /api/health`

Returns service health.

### `GET /api/daily-menu?city=杭州`

Returns today's pre-generated recipe snapshot. The API no longer calls the LLM during user requests. If the daily job has not completed, it returns `daily_menu_not_ready`.

Response shape:

```json
{
  "date": "2026-05-24",
  "city": "杭州",
  "season": "春末初夏",
  "solarTerm": "小满",
  "recommendationNote": "结合杭州家常口味...",
  "categories": [
    {
      "key": "meat",
      "name": "主荤",
      "description": "下饭、补充蛋白质，优先考虑家常做法。",
      "items": [
        {
          "id": "meat-001",
          "name": "番茄牛腩",
          "summary": "酸甜开胃，适合初夏晚餐。",
          "reason": "春末初夏推荐：酸甜开胃，适合初夏晚餐。",
          "ingredientsText": "番茄、牛腩、土豆",
          "cookTime": "60分钟",
          "difficulty": "中等",
          "imagePrompt": "自然光下的一盘番茄牛腩家常菜照片",
          "imageUrl": "http://localhost:8787/assets/images/..."
        }
      ]
    }
  ]
}
```

## veFaaS Deployment Notes

1. Create a Web application function in veFaaS.
2. Runtime: Native Node.js, Node.js 20.
3. Build the TypeScript output with `npm run build`.
4. Upload the code package with `dist/`, `package.json`, and runtime config files.
5. Start command: `node dist/index.js`.
6. Configure environment variables:
   - `ARK_API_KEY`
   - `ARK_MODEL`
   - `ARK_BASE_URL`
   - `ARK_TIMEOUT_MS`
   - `SEEDREAM_MODEL`
   - `SEEDREAM_BASE_URL`
   - `SEEDREAM_SIZE`
   - `SEEDREAM_TIMEOUT_MS`
   - `DATA_DIR`
   - `IMAGE_CONCURRENCY`
   - `PUBLIC_BASE_URL`
7. Configure a daily scheduled task to run `npm run generate:daily`.
8. Expose the function through API Gateway or the Web application access domain.
9. Add that HTTPS domain to the WeChat mini program request legal domains.

## LLM Behavior

`npm run generate:daily` requires `ARK_API_KEY`, `ARK_MODEL`, and `SEEDREAM_MODEL`. It calls Ark Chat Completions for menu text, calls Seedream for dish images, caches images by prompt/model/size, then writes a daily snapshot. If any model call fails, times out, or returns invalid output, the job fails instead of writing fake data.

Typical error response:

```json
{
  "error": "daily_menu_not_ready",
  "message": "今日菜单还没有生成完成"
}
```
