/**
 * aiClient.js — 사주각 AI 대본 파이프라인 (v8)
 *
 * 두 가지 일을 합니다.
 *  1) 해설 확장(aiExplain) — 기존 기능 그대로, 계산된 원국에 '해설'만 요청.
 *  2) **웹툰 컷 대본 생성**(generateToonScript) — 만세력이 계산한 정확한 사주 데이터를
 *     프롬프트 컨텍스트로 묶어, 장(프롤로그·제1~6잔)마다 컷 대본 JSON을 받아
 *     기존 만화 뷰어에 그대로 렌더링합니다.
 *
 * 연결은 **방문자에게 묻지 않습니다.** (v8.2)
 *  - `DEFAULT_SCRIPT_CONFIG.proxyUrl`(아래 `CLOUDFLARE_WORKER_URL`)이 채워져 있으면
 *    사주를 펼치는 순간 자동으로 AI 맞춤 대본을 짓습니다(진행 배너 + 1장 선공개).
 *  - 비어 있으면 0.1초 만에 로컬 초장편 대본(90컷)이 그대로 열립니다.
 *  - 방문자 화면에는 설정 버튼·모달이 없습니다. 모드 선택 UI도 없습니다.
 *
 * ⚠️ API 키는 코드에 절대 하드코딩하지 않습니다(프록시 워커 Secret에 보관).
 *    원국 계산은 절대 LLM에 맡기지 않습니다. 계산된 사실만 넘기고 '대본'만 요청합니다.
 */

const LS_KEY = 'sajugak_ai_v8';
const SESSION_KEY = 'sajugak_ai_script_v8';

/* ============================================================
   1. 설정 — 방문자에게는 보이지 않는 '코드 한 곳' 설정
   ============================================================ */

/* ★ 여기에 Cloudflare Worker 프록시 주소를 넣으면 끝입니다.
      예: 'https://saju-ai-proxy.my-account.workers.dev'
   비워 두면 로컬 90컷 대본으로 바로 열립니다(서버·키 없이). */
export const CLOUDFLARE_WORKER_URL = '';

export const DEFAULT_SCRIPT_CONFIG = {
  proxyUrl: CLOUDFLARE_WORKER_URL, // '' → 로컬 초장편
  provider: 'openai',              // 프록시가 대신 고르므로 보통 비워 둠
  model: '',
  apiKey: '',                      // 브라우저에 키를 넣지 않습니다
  auto: true                       // 설정돼 있으면 묻지 않고 자동 생성
};

export function getScriptConfig() {
  const base = {
    ...DEFAULT_SCRIPT_CONFIG,
    ...((typeof window !== 'undefined' && window.SAJU_AI_CONFIG) || {})
  };
  const proxyUrl = String(base.proxyUrl || '').trim();
  const apiKey = String(base.apiKey || '').trim();
  // 모드 선택은 UI가 아니라 '무엇이 준비돼 있는지'로 정해집니다.
  const mode = proxyUrl ? 'proxy' : (apiKey ? 'direct' : 'off');
  return {
    mode,                       // 'proxy' | 'direct' | 'off' (내부 판별용)
    proxyUrl,
    provider: base.provider || 'openai',
    apiKey,
    model: base.model || '',
    auto: base.auto !== false
  };
}

export function saveScriptConfig(patch) {
  const next = { ...getScriptConfig(), ...patch };
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      mode: next.mode, proxyUrl: next.proxyUrl, provider: next.provider,
      apiKey: next.apiKey, model: next.model, auto: next.auto
    }));
  } catch (e) { console.warn('[aiClient] 설정 저장 실패', e); }
  return next;
}

export function clearScriptConfig() {
  try { localStorage.removeItem(LS_KEY); sessionStorage.removeItem(SESSION_KEY); } catch {}
}

export function scriptReady(cfg = getScriptConfig()) {
  if (cfg.mode === 'proxy') return !!cfg.proxyUrl;
  if (cfg.mode === 'direct') return !!cfg.apiKey;
  return false;
}

export function scriptModeLabel(cfg = getScriptConfig()) {
  if (!scriptReady(cfg)) return '로컬 대본';
  return cfg.mode === 'proxy' ? 'AI 프록시 연결' : `AI 키 연결 (${cfg.provider})`;
}

/* 대본 캐시 — 같은 사주·같은 모델이면 다시 짓지 않는다 (sessionStorage) */
function cacheKey(chart, cfg) {
  return `${SESSION_KEY}_${chart.ilju}_${chart.meta.solar}_${chart.meta.solarTime}_${cfg.mode}_${cfg.model || cfg.provider}`;
}
export function loadCachedScript(chart, cfg = getScriptConfig()) {
  try {
    const raw = sessionStorage.getItem(cacheKey(chart, cfg));
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
export function saveCachedScript(chart, script, cfg = getScriptConfig()) {
  try { sessionStorage.setItem(cacheKey(chart, cfg), JSON.stringify(script)); } catch {}
}
export function clearCachedScript(chart, cfg = getScriptConfig()) {
  try { sessionStorage.removeItem(cacheKey(chart, cfg)); } catch {}
}

/* ============================================================
   2. 프롬프트용 사주 사실 — 계산은 이미 끝났다. 여기서는 '번역'만.
   ============================================================ */
export function buildFacts(chart, report, deep, toon) {
  const pillars = chart.pillars.map(p => p.unknown
    ? `${p.pos}주 (시주 모름)`
    : `${p.pos}주 ${p.gan}${p.zhi}(${p.ganKor}${p.zhiKor}) ${p.ganEl}/${p.zhiEl} 십성:${p.sipsung}`).join(' · ');
  const cnt = chart.ohaeng.count;
  const pct = chart.ohaeng.pct;
  const sc = Object.entries(chart.sipsungCount).map(([k, v]) => `${k}${v}`).join(' ');
  const sinsal = [...new Set(chart.sinsal.map(s => s.name))].join(', ') || '없음';
  const cur = chart.daeun.current;
  const seun = chart.seun.map(s => `${s.year} ${s.gz}(${s.sipsung})`).join(' / ');
  return [
    `[계산된 사주 — 절대 다시 계산하거나 바꾸지 말 것]`,
    `생년월일시: ${chart.meta.solar} ${chart.meta.timeKnown ? chart.meta.solarTime : '(시간 모름)'} · ${chart.meta.genderKor} · ${chart.meta.city}`,
    `원국 8자: ${pillars}`,
    `일주(60갑자): ${chart.ilju} · 일간 ${chart.dayGan}(${chart.pillars[2].ganKor}, ${chart.pillars[2].ganEl}) · 일지 ${chart.dayZhi}(${chart.pillars[2].zhiKor})`,
    `오행: 목${cnt['목']} 화${cnt['화']} 토${cnt['토']} 금${cnt['금']} 수${cnt['수']} (${pct['목']}/${pct['화']}/${pct['토']}/${pct['금']}/${pct['수']}%) · ${chart.ohaeng.strongest} 과다 · ${chart.ohaeng.weakest} 부족`,
    `십성 분포: ${sc}`,
    `주도 십성: ${toon ? toon.dominant : report.brief.dominant} · 신강/신약: ${report.brief.strength}`,
    `신살: ${sinsal}`,
    `용신 방향: ${deep ? deep.yongEl : '-'} 보강 · 부족 오행: ${deep ? deep.weakEl : chart.ohaeng.weakest}`,
    `조후(계절): ${toon ? toon.tea.season : '-'} · 차: ${toon ? toon.tea.name : '-'}`,
    `현재 대운: ${cur.gz} ${cur.sipsung} (${cur.startAge}~${cur.endAge}세, ${cur.startYear}~${cur.endYear})`,
    `세운: ${seun}`,
    `올해 차 — 재물 ${report.brief.moneyScore}점 / ${report.brief.moneyGrade}`
  ].join('\n');
}

/* AI가 고를 수 있는 장면 카탈로그 (실제 파일과 1:1) */
export const SCENES = [
  ['01_birth', '태어나는 순간'], ['02_dosa_intro', '도사 클로즈업'], ['03_mask_mirror', '거울 속 두 얼굴'],
  ['04_storm_crisis', '폭풍·위기'], ['05_love_destiny', '노을 카페의 인연'], ['06_love_tangle', '얽힌 붉은 실'],
  ['07_money_flow', '돈의 흐름'], ['08_work_stage', '무대 위 커리어'], ['09_health_warning', '몸의 경고'],
  ['10_dosa_prescription', '도사의 처방'], ['11_daeun_gate', '대운의 문'], ['12_2027_preview', '2027 새벽'],
  ['13_dosa_smug', '쓴웃음 짓는 도사'], ['15_prologue_pillars', '원국 여덟 글자'], ['16_prologue_crossroad', '갈림길'],
  ['17_prologue_reading', '책상의 책'], ['18_mask_crowd', '사람들 속'], ['19_mask_room', '혼자 있는 방'],
  ['20_mask_awaken', '각성'], ['21_mask_weapon_poison', '무기와 독'], ['22_love_silhouette', '실루엣'],
  ['23_love_profile', '창가의 사람'], ['24_love_bond', '마주 앉은 두 사람'], ['25_love_future', '벚꽃길'],
  ['26_money_leak', '새는 돈'], ['27_money_vessel', '재물 그릇'], ['28_money_trap', '돈의 함정'],
  ['29_money_analysis', '밤의 분석'], ['30_work_pitch', '회의실 발표'], ['31_work_team', '동료와 사무실'],
  ['32_work_crossroad', '두 갈래 표지판'], ['33_work_summit', '탑의 야경'], ['34_health_signal', '몸의 신호'],
  ['35_health_rest', '아침 산책'], ['36_health_routine', '아침 물 한 잔'], ['37_daeun_hourglass', '모래시계'],
  ['38_2026_close', '보름달의 밤'], ['39_ending_walk', '새벽 길'], ['40_shop_alley', '골목의 찻집'],
  ['41_shop_inside', '찻집 카운터'], ['42_tea_pour', '차 따르기'], ['43_tea_cup', '찻잔'], ['44_cat', '고양이 팔자'],
  ['45_clock', '00:17 시계'], ['46_dawn_door', '새벽 뒷문'], ['47_two_cups', '두 개의 찻잔'],
  ['48_master_story', '붉은 실을 쥔 도사'], ['49_two_men_table', '마주 앉은 두 사람'], ['50_mask_crowd', '군중 속의 나'],
  ['51_friend_counter', '친구와 카운터'], ['52_master_alone', '홀로 선 도사'],
  ['53_office_night', '야근 사무실'], ['54_meeting_tension', '회의실 긴장'], ['55_rain_crossroad', '비 오는 갈림길'],
  ['56_back_room', '잔의 방'], ['57_eye_closeup', '눈 클로즈업'], ['58_ledger_closeup', '장부와 영수증'],
  ['59_phone_night', '새벽의 휴대폰'], ['60_shop_closing', '문 닫는 찻집']
];

const SYSTEM = `너는 한국 웹툰 「사주각(四柱閣)」의 전담 작가다.
배경: 비 그친 밤 00:17, 골목 끝 찻집 사주각. 검은 퓨전 한복에 금테 안경을 쓴 도사(300년을 산 인물, 말이 짧고 팩폭)와
검은 코트의 청년(손님, 속마음이 많고 말끝을 흐린다), 검은 고양이 '팔자'가 있다.
손님은 차를 여섯 잔 마시며 자기 인생의 여섯 장을 마주한다.
너는 **계산된 사주 데이터를 절대 바꾸지 않고**, 그 사람만의 구체적 사건과 대사로 대본을 다시 쓴다.

절대 규칙
1. 주어진 '컷 뼈대'의 컷 수·이미지·높이를 유지한다. 컷마다 index(i)를 정확히 붙인다.
2. 말풍선은 컷당 최대 2개. 대사는 한 문장 40자 이내, 1~2문장. 설명하지 말고 말하게 한다.
3. 화자(who)는 "나", "도사", "친구", "상사", "동료", "후배", "엄마", "상대" 중 하나.
   종류(kind)는 "say"(말), "think"(속마음, 괄호로 감싼다), "shout"(외침, 12자 이내), "narr"(도사 내레이션).
4. 사주 근거를 대사에 자연스럽게 녹인다: 일간·일주·주도 십성·신강/신약·오행 과다/부족·신살·대운·세운.
   단, 명리 용어를 나열하지 말고 생활 언어로 바꾼다. (예: "편재 3개" → "판 벌이는 재주")
5. 그 사람이 실제로 겪었을 법한 **구체적 장면**(회의, 야근, 소개팅, 통장, 병원, 가족 통화)으로 쓴다.
   다른 사람에게도 그대로 쓸 수 있는 문장은 실패다.
6. 미신적 단정(죽음·질병 확정·투자 수익 보장) 금지. 재미와 자기이해, 그리고 오늘 할 수 있는 행동으로 끝낸다.
7. 반드시 JSON만 출력한다. 코드블록·설명·인사말 금지.

출력 스키마
{"title":"장 제목(20자 이내)","sub":"한 줄 부제(30자 이내)",
 "cuts":[{"i":1,"narr":"컷 위 내레이션 1문장(없으면 빈 문자열)","aside":"컷 아래 덧말 1줄(없으면 빈 문자열)",
          "sfx":"효과음(없으면 빈 문자열)","b":[["도사","say","대사"],["나","think","(속마음)"]]}]}
- cuts는 뼈대의 모든 컷을 빠짐없이, 같은 순서로.
- b는 최대 2개. 말이 없는 컷은 b를 빈 배열로.`;

function episodeBrief(localEp, prevTail) {
  const beats = localEp.cuts.map((c, i) => ({
    i: i + 1,
    img: c.img.split('/').pop().replace('.webp', ''),
    H: c.H,
    narr: c.narr[0] || '',
    b: c.bubbles.map(x => [x.who, x.kind, x.text])
  }));
  return {
    id: localEp.id, no: localEp.no, title: localEp.title, sub: localEp.sub,
    cuts: beats,
    prev: prevTail || ''
  };
}

function factBlock(chart, report, deep, toon) {
  return `${buildFacts(chart, report, deep, toon)}\n\n[사용 가능한 장면 키]\n${SCENES.map(([k, d]) => `${k}: ${d}`).join(' · ')}`;
}

/* ============================================================
   3. 호출
   ============================================================ */
function parseJsonLoose(text) {
  if (!text) throw new Error('empty response');
  let t = String(text).trim();
  t = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const s = t.indexOf('{'); const e = t.lastIndexOf('}');
  if (s >= 0 && e > s) t = t.slice(s, e + 1);
  return JSON.parse(t);
}

async function postProxy(cfg, payload) {
  const url = cfg.proxyUrl.replace(/\/$/, '');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    let msg = `proxy ${res.status}`;
    try { const j = await res.json(); if (j && j.error) msg += ` — ${j.error}`; } catch {}
    throw new Error(msg);
  }
  const data = await res.json();
  return { text: data.text || data.content || (data.episode ? JSON.stringify(data.episode) : ''), model: data.model || cfg.model || 'proxy' };
}

async function postOpenAI(cfg, system, user, maxTokens = 2200) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model || 'gpt-4o-mini',
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      temperature: 0.95,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' }
    })
  });
  if (!res.ok) {
    let msg = `openai ${res.status}`;
    try { const j = await res.json(); if (j.error && j.error.message) msg += ` — ${j.error.message}`; } catch {}
    throw new Error(msg);
  }
  const data = await res.json();
  return { text: data.choices?.[0]?.message?.content || '', model: cfg.model || 'gpt-4o-mini' };
}

async function postGemini(cfg, system, user, maxTokens = 2200) {
  const model = cfg.model || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { temperature: 0.95, maxOutputTokens: maxTokens, responseMimeType: 'application/json' }
    })
  });
  if (!res.ok) {
    let msg = `gemini ${res.status}`;
    try { const j = await res.json(); if (j.error && j.error.message) msg += ` — ${j.error.message}`; } catch {}
    throw new Error(msg);
  }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  return { text, model };
}

async function callModel(cfg, facts, brief) {
  const user = `${facts}\n\n[이번 장]\n${brief.no} · ${brief.title} — ${brief.sub}\n직전 장 마지막 대사: ${brief.prev || '(없음)'}\n\n[컷 뼈대 — 이 순서·컷 수 그대로 다시 써라]\n${JSON.stringify(brief.cuts)}\n\n위 뼈대의 모든 컷을, 이 사람의 사주에만 맞는 사건과 대사로 다시 써서 JSON으로만 답해라.`;
  if (cfg.mode === 'proxy') return postProxy(cfg, { facts, episode: brief, system: SYSTEM });
  if (cfg.provider === 'gemini') return postGemini(cfg, SYSTEM, user);
  return postOpenAI(cfg, SYSTEM, user);
}

/* ============================================================
   4. 검증·병합 — AI가 뭘 보내든 뷰어가 깨지지 않게
   ============================================================ */
const POS = ['tl', 'tr', 'bl', 'br', 'tc', 'bc'];
const WHO = ['나', '도사', '친구', '상사', '동료', '후배', '엄마', '상대', '아버지', '선배'];
const KIND = ['say', 'think', 'shout', 'narr'];
const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);

export function mergeEpisode(localEp, raw) {
  if (!raw || !Array.isArray(raw.cuts) || !raw.cuts.length) throw new Error('대본 형식이 올바르지 않습니다');
  const byIndex = new Map();
  raw.cuts.forEach((c, idx) => {
    const i = Number(c && (c.i ?? c.index ?? idx + 1));
    if (Number.isFinite(i)) byIndex.set(i, c);
  });
  const cuts = localEp.cuts.map((c, idx) => {
    const a = byIndex.get(idx + 1) || byIndex.get(idx) || null;
    if (!a) return c;
    const pair = (idx % 2 === 0) ? ['tl', 'br'] : ['tr', 'bl'];
    const bubbles = (Array.isArray(a.b) ? a.b : Array.isArray(a.bubbles) ? a.bubbles : [])
      .slice(0, 2)
      .map((x, k) => {
        const arr = Array.isArray(x) ? x : [x.who, x.kind, x.text];
        const who = WHO.includes(arr[0]) ? arr[0] : (WHO.includes(arr[2]) ? '나' : '도사');
        const kind = KIND.includes(arr[1]) ? arr[1] : 'say';
        let text = clip(arr[2], kind === 'shout' ? 16 : 64);
        if (kind === 'think' && text && !/^[(\uFF08]/.test(text)) text = `(${text})`;
        return { who, kind, text, pos: pair[k] || 'tl' };
      })
      .filter(b => b.text);
    return {
      ...c,
      narr: a.narr ? [clip(a.narr, 90)] : [],
      bubbles: bubbles.length ? bubbles : c.bubbles,
      aside: a.aside ? clip(a.aside, 90) : c.aside,
      sfx: (a.sfx && bubbles.length < 2)
        ? { text: clip(a.sfx, 8), x: bubbles[0] && bubbles[0].pos === 'tl' ? 72 : 12, y: 68, rot: (idx % 2 ? 6 : -6), size: 18 }
        : (bubbles.length >= 2 ? null : c.sfx),
      share: a.share ? clip(a.share, 60) : c.share
    };
  });
  return {
    ...localEp,
    title: clip(raw.title, 28) || localEp.title,
    sub: clip(raw.sub, 40) || localEp.sub,
    cuts
  };
}

/* ============================================================
   5. 메인 — 장 단위로 순차 생성, 첫 장이 오면 바로 선공개
   ============================================================ */
export async function generateToonScript({ chart, report, deep, toon, onStatus, onEpisode, shouldStop, cfg = getScriptConfig() }) {
  if (!scriptReady(cfg)) throw new Error('AI 연결이 설정되지 않았습니다');
  const cached = loadCachedScript(chart, cfg);
  if (cached && Array.isArray(cached.episodes) && cached.episodes.length) {
    onStatus && onStatus({ phase: 'cached', i: cached.episodes.length, total: toon.episodes.length });
    return { ...cached, cached: true };
  }
  const facts = factBlock(chart, report, deep, toon);
  const out = [];
  let prevTail = '';
  for (let i = 0; i < toon.episodes.length; i++) {
    // 중단(또는 그새 다른 사주를 펼침)이면 더 창을 낭비하지 않는다
    if (shouldStop && shouldStop()) {
      return { episodes: out, ai: true, model: (out[0] && out[0].ai ? out[0].ai.model : (cfg.model || cfg.provider)), partial: true, aborted: true };
    }
    const localEp = toon.episodes[i];
    onStatus && onStatus({ phase: 'writing', i, total: toon.episodes.length, label: localEp.no });
    const brief = episodeBrief(localEp, prevTail);
    let merged = null;
    let lastErr = null;
    for (let attempt = 0; attempt < 2 && !merged; attempt++) {
      try {
        const { text, model } = await callModel(cfg, facts, brief);
        const raw = parseJsonLoose(text);
        const ep = mergeEpisode(localEp, raw);
        merged = { ...ep, ai: { model, at: Date.now() } };
      } catch (e) {
        lastErr = e;
        console.warn(`[aiClient] ${localEp.id} 시도 ${attempt + 1} 실패:`, e.message);
      }
    }
    if (!merged) {
      if (i === 0) throw lastErr || new Error('첫 장 생성 실패');
      return { episodes: out, ai: true, model: cfg.model || cfg.provider, partial: true, failedAt: i, error: String(lastErr && lastErr.message) };
    }
    out.push(merged);
    const lastCut = merged.cuts[merged.cuts.length - 1];
    prevTail = (lastCut.bubbles[lastCut.bubbles.length - 1] || {}).text || lastCut.narr[0] || '';
    onEpisode && onEpisode(merged, i, toon.episodes.length, out);
  }
  if (shouldStop && shouldStop()) return { episodes: out, ai: true, model: (out[0] && out[0].ai ? out[0].ai.model : (cfg.model || cfg.provider)), partial: true, aborted: true };
  const result = { episodes: out, ai: true, model: out[0] && out[0].ai ? out[0].ai.model : (cfg.model || cfg.provider), at: Date.now() };
  saveCachedScript(chart, result, cfg);
  return result;
}

/** 연결 테스트 — 첫 장만 아주 짧게 생성해 본다 */
export async function testConnection(cfg = getScriptConfig()) {
  if (!scriptReady(cfg)) throw new Error('프록시 URL 또는 API 키를 먼저 입력하세요');
  const t0 = Date.now();
  const { text, model } = await callModel(cfg, '[계산된 사주 — 테스트] 일주: 甲子 · 일간 甲(목) · 주도 십성: 정인 2개', {
    no: '테스트', title: '연결 확인', sub: '한 컷만',
    cuts: [{ i: 1, img: '43_tea_cup', H: 'mid', narr: '찻잔이 놓였다.', b: [['도사', 'say', '테스트.']] }], prev: ''
  });
  const raw = parseJsonLoose(text);
  if (!raw || !Array.isArray(raw.cuts)) throw new Error('응답이 JSON 스키마와 다릅니다');
  return { ok: true, ms: Date.now() - t0, model };
}

/* ============================================================
   6. 기존 해설 확장 (선택) — v7 기능 유지
   ============================================================ */
export function getConfig() {
  const w = (typeof window !== 'undefined' && window.SAJU_AI_CONFIG) || {};
  return { provider: w.provider || null, apiKey: w.apiKey || null, model: w.model || null, endpoint: w.endpoint || null };
}
export function aiAvailable() {
  const c = getConfig();
  return !!(c.provider && (c.apiKey || c.endpoint));
}
function chartFacts(chart) {
  return buildFacts(chart, { brief: { dominant: '-', strength: '-', moneyScore: 0, moneyGrade: '-' } }, null, null);
}
function buildPrompt(kind, facts) {
  const map = {
    personality: '성격과 기질을 팩폭하되 따뜻하게, 5문장으로. 남들이 모르는 속마음 1문장 포함.',
    love: '연애 스타일과 인연의 시기·장소를 4문장으로.',
    money: '재물 그릇과 돈이 들어오는 방식을 4문장으로. 구체적 행동 1가지 포함.',
    work: '직업 적성과 조직 생활 팁을 4문장으로. 추천 직군 3개.',
    year2027: '2027 정미년의 흐름을 5문장으로. 상반기/하반기를 나눠서.'
  };
  return `${SYSTEM}\n\n[계산된 원국]\n${facts}\n\n[요청]\n${map[kind] || kind}\n(JSON이 아니라 평문으로 답해도 된다)`;
}
export async function aiExplain(kind, chart) {
  if (!aiAvailable()) return null;
  const cfg = getConfig();
  try {
    const prompt = buildPrompt(kind, chartFacts(chart));
    if (cfg.provider === 'gemini') {
      const model = cfg.model || 'gemini-2.0-flash';
      const r = await fetch(cfg.endpoint || `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cfg.apiKey}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.85, maxOutputTokens: 700 } })
      });
      if (!r.ok) throw new Error('gemini ' + r.status);
      const d = await r.json();
      return d.candidates?.[0]?.content?.parts?.map(p => p.text).join('')?.trim();
    }
    const r = await fetch(cfg.endpoint || 'https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({ model: cfg.model || 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], temperature: 0.8, max_tokens: 700 })
    });
    if (!r.ok) throw new Error('openai ' + r.status);
    const d = await r.json();
    return d.choices?.[0]?.message?.content?.trim();
  } catch (e) {
    console.warn('[aiClient] fallback to local engine:', e.message);
    return null;
  }
}
