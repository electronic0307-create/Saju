# 사주각 AI 대본 프록시 (Cloudflare Worker)

브라우저에 API 키를 노출하지 않고, **사주각 웹앱의 AI 맞춤 웹툰 대본**을 생성하는 무료 프록시입니다.
Cloudflare Workers 무료 플랜(하루 10만 요청)으로 충분합니다.

```
브라우저(사주각)  ──POST {facts, episode}──▶  Worker  ──▶  OpenAI / Gemini
      ▲                                          │
      └────────── { ok, episode(JSON) } ◀────────┘      ← 키는 Worker Secret에만
```

---

## 1. 5분 배포

```bash
# 1) Cloudflare 계정 로그인 (브라우저 창이 열립니다)
npx wrangler login

# 2) 이 폴더로 이동
cd saju-web/workers/saju-ai-proxy

# 3) 키 넣기 (둘 중 하나만)
npx wrangler secret put OPENAI_API_KEY     # sk-...
npx wrangler secret put GEMINI_API_KEY     # AIza...

# 4) 배포
npx wrangler deploy
#   → https://saju-ai-proxy.<계정>.workers.dev
```

배포 후 상태 확인:

```bash
curl https://saju-ai-proxy.<계정>.workers.dev/health
# {"ok":true,"provider":"openai","model":"gpt-4o-mini","cors":"...","rateLimit":"memory","maxPerDay":200}
```

## 2. 사이트에 연결 (방문자에게는 아무것도 묻지 않음)

1. `assets/js/aiClient.js`를 열고 상단의 `CLOUDFLARE_WORKER_URL`에 Worker URL을 넣습니다.
   ```js
   export const CLOUDFLARE_WORKER_URL = 'https://saju-ai-proxy.<계정>.workers.dev';
   ```
2. 끝입니다. 이제 방문자가 생년월일만 넣고 사주를 펼치면 **자동으로** 이 사주로 대본을 짓습니다(1장 선공개 → 나머지 잔 순서대로). 상수가 비어 있으면 로컬 90컷으로 바로 열립니다.
3. 화면에는 설정 버튼·모달이 없습니다. 중간에 실패한 장은 로컬 대본으로 자동 폴백합니다.

> 사이트 코드에는 아무 키도 들어가지 않습니다(키는 워커 Secret).
> 확인용으로 한 번만 바꿔 보고 싶다면 페이지에 `window.SAJU_AI_CONFIG = { proxyUrl: '…' }`를 넣어 덮어쓸 수 있습니다.

## 3. 설정 항목

| 위치 | 이름 | 설명 |
|---|---|---|
| `wrangler.toml` `[vars]` | `PROVIDER` | `openai` 또는 `gemini` |
| | `MODEL` | `gpt-4o-mini`, `gpt-4o`, `gemini-2.0-flash` 등 |
| | `ALLOWED_ORIGINS` | 허용할 사이트 주소(쉼표 구분). `*`는 전체 허용(비권장) |
| | `MAX_PER_DAY` | IP당 하루 요청 수(기본 200) |
| Secret | `OPENAI_API_KEY` | `wrangler secret put`으로만 저장 |
| Secret | `GEMINI_API_KEY` | 위와 동일 |
| KV(선택) | `RATE_KV` | 일일 제한을 인스턴스 메모리 대신 KV에 저장(재시작에도 유지) |

### CORS
`ALLOWED_ORIGINS`에 없는 Origin에서 온 브라우저 요청은 **403**으로 거절합니다.
GitHub Pages라면 `https://<아이디>.github.io`를 넣으세요(경로는 Origin에 포함되지 않습니다).

### 레이트리밋
- 기본: 워커 인스턴스 메모리(최선 노력). 무료 플랜에서도 대략 동작하지만 인스턴스가 바뀌면 초기화됩니다.
- 정확히 막으려면 KV를 붙이세요:
  ```bash
  npx wrangler kv namespace create RATE_KV
  # 출력된 id를 wrangler.toml의 [[kv_namespaces]]에 넣고 주석 해제
  npx wrangler deploy
  ```

### JSON 스키마 강제
- OpenAI: `response_format: { type: "json_object" }`
- Gemini: `responseMimeType: "application/json"`
- 워커가 한 번 더 `JSON.parse` + `cuts[]` 존재를 확인하고, 실패하면 **502**와 오류 메시지를 돌려줍니다.
  브라우저(`aiClient.js`)는 실패한 장을 로컬 대본으로 대체하므로 화면이 깨지지 않습니다.

## 4. 요청/응답

**요청**
```json
{
  "facts": "[계산된 사주] 원국 8자 · 오행 · 십성 · 신살 · 용신 · 대운 · 세운 ...",
  "episode": {
    "no": "제2잔", "title": "붉은맛 — 인연의 실", "sub": "연애 스타일 · 결혼 타이밍",
    "prev": "…직전 장 마지막 대사",
    "cuts": [{ "i": 1, "img": "48_master_story", "H": "tall", "narr": "…", "b": [["도사","say","…"]] }]
  }
}
```

**응답**
```json
{ "ok": true, "model": "gpt-4o-mini", "ms": 3120,
  "episode": { "title": "…", "sub": "…", "cuts": [{ "i": 1, "narr": "…", "aside": "…", "sfx": "…", "b": [["도사","say","…"]] }] } }
```

## 5. 비용·한도 메모

- 대본 1편 = 7회 호출(프롤로그 + 6잔), 회당 출력 약 700~1,200토큰.
- `gpt-4o-mini` 기준 **1편 약 $0.004~0.01**, `gemini-2.0-flash`는 무료 티어 범위에서 대부분 처리됩니다.
- 남용을 막으려면 `MAX_PER_DAY`를 낮추고(예: 20), `ALLOWED_ORIGINS`를 자기 사이트로 고정하세요.

## 6. 문제 해결

| 증상 | 원인 / 해결 |
|---|---|
| `연결 테스트` 실패 + CORS 메시지 | `ALLOWED_ORIGINS`에 사이트 Origin 추가 후 재배포 |
| 401/403 (제공자 오류) | Secret 키 오타·권한 확인. `wrangler secret list` |
| 429 | `MAX_PER_DAY` 초과. KV 사용 시 다음 날 자동 해제 |
| `schema: cuts[] missing` | 모델이 JSON을 어김. `MODEL`을 `gpt-4o-mini`/`gemini-2.0-flash`로 |
| 응답이 30초 넘게 없음 | 장 단위 호출이므로 정상. 브라우저는 1장부터 순차 표시 |

라이선스: 이 프로젝트와 동일(MIT). 사주 풀이는 오락·자기이해 목적입니다.
