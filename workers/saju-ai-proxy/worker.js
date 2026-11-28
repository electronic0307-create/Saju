/**
 * 사주각 AI 대본 프록시 — Cloudflare Worker
 * ------------------------------------------------------------
 * 브라우저는 이 워커에만 요청하고, OpenAI/Gemini 키는 워커의 Secret에만 있습니다.
 * 5분 배포: README.md 참고.
 *
 * POST /            { facts, episode, [system] }  → { ok, text, model, ms }
 * GET  /health      → { ok, provider, model, cors }
 *
 * 환경변수(Secret)   OPENAI_API_KEY | GEMINI_API_KEY
 * 환경변수(Var)      PROVIDER=openai|gemini   MODEL=gpt-4o-mini|gemini-2.0-flash
 *                    ALLOWED_ORIGINS=https://electronic0307-create.github.io,http://localhost:5173
 *                    MAX_PER_DAY=200
 * 바인딩(선택)       RATE_KV  (KV namespace) — 일일 레이트리밋을 IP별로 저장
 */

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

const SYSTEM = `너는 한국 웹툰 「사주각(四柱閣)」의 전담 작가다.
배경: 비 그친 밤 00:17, 골목 끝 찻집 사주각. 검은 퓨전 한복에 금테 안경을 쓴 도사(300년을 산 인물, 말이 짧고 팩폭)와
검은 코트의 청년(손님), 검은 고양이 '팔자'가 있다. 손님은 차를 여섯 잔 마시며 자기 인생의 여섯 장을 마주한다.
계산된 사주 데이터를 절대 바꾸지 말고, 그 사람만의 구체적 사건과 대사로 대본을 다시 쓴다.

절대 규칙
1. 주어진 '컷 뼈대'의 컷 수·이미지·높이를 유지하고, 컷마다 index(i)를 붙인다.
2. 말풍선은 컷당 최대 2개. 대사는 한 문장 40자 이내.
3. who는 "나","도사","친구","상사","동료","후배","엄마","상대","아버지","선배" 중 하나.
   kind는 "say","think","shout","narr". think는 괄호로 감싼다.
4. 사주 근거(일간·일주·주도 십성·신강/신약·오행 과다/부족·신살·대운·세운)를 생활 언어로 녹인다.
5. 미신적 단정(죽음·질병 확정·투자 수익 보장) 금지. 재미·자기이해·오늘의 행동으로 끝낸다.
6. JSON만 출력한다. 코드블록·설명 금지.
스키마: {"title":"","sub":"","cuts":[{"i":1,"narr":"","aside":"","sfx":"","b":[["도사","say",""]]}]}`;

function corsHeaders(origin, env) {
  const list = String(env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim()).filter(Boolean);
  const allowAll = list.includes('*');
  const ok = allowAll || list.includes(origin);
  return {
    'Access-Control-Allow-Origin': allowAll ? '*' : (ok ? origin : list[0] || 'null'),
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}

function json(body, status, extra) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...(extra || {}) } });
}

/* IP별 일일 제한 — RATE_KV가 있으면 KV, 없으면 인스턴스 메모리(최선 노력) */
const mem = new Map();
async function checkRate(env, ip) {
  const max = Number(env.MAX_PER_DAY || 200);
  const day = new Date().toISOString().slice(0, 10);
  const key = `rl:${day}:${ip}`;
  if (env.RATE_KV) {
    const cur = Number((await env.RATE_KV.get(key)) || 0);
    if (cur >= max) return { ok: false, used: cur, max };
    await env.RATE_KV.put(key, String(cur + 1), { expirationTtl: 172800 });
    return { ok: true, used: cur + 1, max };
  }
  const cur = Number(mem.get(key) || 0);
  if (cur >= max) return { ok: false, used: cur, max };
  mem.set(key, cur + 1);
  if (mem.size > 5000) mem.clear();
  return { ok: true, used: cur + 1, max };
}

function parseJsonLoose(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const s = t.indexOf('{'); const e = t.lastIndexOf('}');
  if (s >= 0 && e > s) t = t.slice(s, e + 1);
  return JSON.parse(t);
}

async function callOpenAI(env, system, user) {
  const model = env.MODEL || 'gpt-4o-mini';
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      temperature: 0.95,
      max_tokens: 2200,
      response_format: { type: 'json_object' }
    })
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`openai ${r.status}: ${t.slice(0, 300)}`);
  }
  const d = await r.json();
  return { text: d.choices?.[0]?.message?.content || '', model };
}

async function callGemini(env, system, user) {
  const model = env.MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { temperature: 0.95, maxOutputTokens: 2200, responseMimeType: 'application/json' }
    })
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`gemini ${r.status}: ${t.slice(0, 300)}`);
  }
  const d = await r.json();
  const text = d.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  return { text, model };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin, env);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (request.method === 'GET' && (url.pathname === '/health' || url.pathname === '/')) {
      const provider = env.PROVIDER || (env.GEMINI_API_KEY && !env.OPENAI_API_KEY ? 'gemini' : 'openai');
      return json({
        ok: true,
        provider,
        model: env.MODEL || (provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'),
        cors: cors['Access-Control-Allow-Origin'],
        rateLimit: env.RATE_KV ? 'kv' : 'memory',
        maxPerDay: Number(env.MAX_PER_DAY || 200)
      }, 200, cors);
    }

    if (request.method !== 'POST') return json({ ok: false, error: 'method not allowed' }, 405, cors);

    /* CORS 허용 도메인 검사 (ALLOWED_ORIGINS에 없는 브라우저 요청 거절) */
    const list = String(env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim()).filter(Boolean);
    if (!list.includes('*') && origin && !list.includes(origin)) {
      return json({ ok: false, error: 'origin not allowed' }, 403, cors);
    }

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rl = await checkRate(env, ip);
    if (!rl.ok) return json({ ok: false, error: `일일 한도(${rl.max})를 넘었습니다. 내일 다시 시도하세요.` }, 429, cors);

    let body;
    try {
      const raw = await request.text();
      if (raw.length > 24000) return json({ ok: false, error: 'payload too large' }, 413, cors);
      body = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: 'invalid json' }, 400, cors);
    }

    const facts = String(body.facts || '').slice(0, 6000);
    const ep = body.episode || {};
    if (!facts || !Array.isArray(ep.cuts)) return json({ ok: false, error: 'facts/episode.cuts required' }, 400, cors);
    if (ep.cuts.length > 24) return json({ ok: false, error: 'too many cuts' }, 400, cors);

    const system = String(body.system || SYSTEM).slice(0, 4000);
    const user = `${facts}\n\n[이번 장]\n${ep.no || ''} · ${ep.title || ''} — ${ep.sub || ''}\n직전 장 마지막 대사: ${ep.prev || '(없음)'}\n\n[컷 뼈대 — 이 순서·컷 수 그대로 다시 써라]\n${JSON.stringify(ep.cuts)}\n\n위 뼈대의 모든 컷을, 이 사람의 사주에만 맞는 사건과 대사로 다시 써서 JSON으로만 답해라.`;

    const provider = env.PROVIDER || (env.GEMINI_API_KEY && !env.OPENAI_API_KEY ? 'gemini' : 'openai');
    const t0 = Date.now();
    try {
      const { text, model } = provider === 'gemini'
        ? (env.GEMINI_API_KEY ? await callGemini(env, system, user) : (() => { throw new Error('GEMINI_API_KEY missing'); })())
        : (env.OPENAI_API_KEY ? await callOpenAI(env, system, user) : (() => { throw new Error('OPENAI_API_KEY missing'); })());
      const parsed = parseJsonLoose(text);              // 스키마 강제: JSON이 안 되면 여기서 실패
      if (!parsed || !Array.isArray(parsed.cuts)) throw new Error('schema: cuts[] missing');
      return json({ ok: true, episode: parsed, text: JSON.stringify(parsed), model, ms: Date.now() - t0, used: rl.used }, 200, cors);
    } catch (e) {
      return json({ ok: false, error: String(e.message || e).slice(0, 400) }, 502, cors);
    }
  }
};
