# Cookbook API

This is the backend API for the family cookbook mini program. It is written in TypeScript, compiles to plain Node.js, and has no runtime third-party dependencies.

## Runtime

- Node.js 20+
- Build command: `npm run build`
- Start command: `node dist/index.js`
- Local port: `PORT`, default `8787`

Volcengine documents that Native Node.js supports Web applications on Node.js 20, and that only `/tmp` is writable in the runtime. This project therefore keeps the first version runtime dependency-free and uses in-memory daily caching. For persistent cache, add TOS, NAS, or a database later.

## Local Run

```bash
cd cookbook-api
cp .env.example .env
PORT=8787 npm run dev
```

Local startup automatically reads `.env` from the `cookbook-api` directory. Existing environment variables still take priority, which is useful in deployment.

Then test:

```bash
curl http://localhost:8787/api/health
curl 'http://localhost:8787/api/daily-menu?city=%E6%9D%AD%E5%B7%9E'
```

## API

### `GET /api/health`

Returns service health.

### `GET /api/daily-menu?city=杭州&refresh=1`

Returns today's recipe recommendation. `refresh=1` bypasses the warm-instance memory cache.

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
          "difficulty": "中等"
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
7. Expose the function through API Gateway or the Web application access domain.
8. Add that HTTPS domain to the WeChat mini program request legal domains.

## LLM Behavior

`/api/daily-menu` requires `ARK_API_KEY` and `ARK_MODEL`. The API calls Ark Chat Completions and asks for strict JSON. If the model call fails, times out, or returns invalid JSON / invalid structure, the API returns an error instead of fake menu data.

Typical error response:

```json
{
  "error": "invalid_model_output",
  "message": "大模型返回的菜谱结构不符合要求"
}
```
