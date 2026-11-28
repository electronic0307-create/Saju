/**
 * aiClient.js — LLM 어댑터 (선택)
 *
 * 기본 상태(API 키 없음)에서는 saju-text.js의 자체 엔진이 모든 문장을 만듭니다.
 * 아래처럼 키를 넣으면 같은 원국 데이터를 LLM에 넘겨 실시간으로 더 깊은 해설을 받아옵니다.
 *
 *   <script>
 *     window.SAJU_AI_CONFIG = { provider: 'openai', apiKey: 'sk-...', model: 'gpt-4o-mini' };
 *     // 또는 { provider: 'gemini', apiKey: 'AIza...', model: 'gemini-1.5-flash' }
 *   </script>
 *
 * 주의: 브라우저에 API 키를 넣는 방식은 데모용입니다. 실제 서비스에서는
 *       서버(또는 서버리스 함수)에서 키를 보관하고 이 파일의 call()만 서버 호출로 바꾸세요.
 *       원국 계산은 절대 LLM에 맡기지 않습니다. 계산된 사실만 넘기고 '해설'만 요청합니다.
 */

export function getConfig() {
  const c = window.SAJU_AI_CONFIG || {};
  return { provider: c.provider || null, apiKey: c.apiKey || null, model: c.model || null, endpoint: c.endpoint || null };
}

export function aiAvailable() {
  const c = getConfig();
  return !!(c.provider && (c.apiKey || c.endpoint));
}

function chartFacts(chart, report) {
  const p = chart.pillars.map(x => `${x.pos}주 ${x.gan}${x.zhi}(${x.ganKor}${x.zhiKor}, ${x.ganEl}/${x.zhiEl}, ${x.sipsung})`).join(' / ');
  return [
    `생년월일시: ${chart.meta.solar} ${chart.meta.timeKnown ? chart.meta.solarTime : '(시간 모름)'} ${chart.meta.genderKor} ${chart.meta.city}`,
    `원국: ${p}`,
    `일간: ${chart.dayGan}(${chart.dayGan === '甲' ? '갑목' : chart.dayGan}), 일주: ${chart.ilju}`,
    `오행 개수: 목${chart.ohaeng.count['목']} 화${chart.ohaeng.count['화']} 토${chart.ohaeng.count['토']} 금${chart.ohaeng.count['금']} 수${chart.ohaeng.count['수']}`,
    `십성 분포: ${Object.entries(chart.sipsungCount).map(([k, v]) => `${k}${v}`).join(' ')}`,
    `신살: ${chart.sinsal.map(s => s.name).join(', ') || '없음'}`,
    `현재 대운: ${chart.daeun.current.gz} (${chart.daeun.current.startAge}~${chart.daeun.current.endAge}세)`,
    `2026: ${chart.seun[0].gz} / 2027: ${chart.seun[1].gz}`
  ].join('\n');
}

const SYSTEM = `당신은 한국 사주명리 상담가입니다. 아래 '계산된 원국'은 이미 정확히 계산된 사실이므로 절대 바꾸거나 다시 계산하지 마세요.
원국을 근거로만 해석하고, 없는 사실을 만들어내지 마세요. 말투는 20~30대가 읽기 편한 해요체, 문장은 짧고 구체적으로.
미신적 단정(죽음·질병 확정·투자 수익 보장)은 하지 말고, 재미와 자기이해를 돕는 조언으로 마무리하세요.`;

function buildPrompt(kind, facts, report) {
  const map = {
    personality: '성격과 기질을 팩폭하되 따뜻하게, 5문장으로. 남들이 모르는 속마음 1문장 포함.',
    love: '연애 스타일과 인연의 시기·장소를 4문장으로.',
    money: '재물 그릇과 돈이 들어오는 방식을 4문장으로. 구체적 행동 1가지 포함.',
    work: '직업 적성과 조직 생활 팁을 4문장으로. 추천 직군 3개.',
    year2027: '2027 정미년의 흐름을 5문장으로. 상반기/하반기를 나눠서.'
  };
  return `${SYSTEM}\n\n[계산된 원국]\n${facts}\n\n[요청]\n${map[kind] || kind}`;
}

async function callOpenAI(prompt, cfg) {
  const res = await fetch(cfg.endpoint || 'https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model || 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.8,
      max_tokens: 700
    })
  });
  if (!res.ok) throw new Error('openai ' + res.status);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim();
}

async function callGemini(prompt, cfg) {
  const model = cfg.model || 'gemini-1.5-flash';
  const url = cfg.endpoint || `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cfg.apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.85, maxOutputTokens: 700 } })
  });
  if (!res.ok) throw new Error('gemini ' + res.status);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map(p => p.text).join('')?.trim();
}

/**
 * @returns {Promise<string|null>} 실패하거나 키가 없으면 null (호출부는 로컬 문장 유지)
 */
export async function aiExplain(kind, chart, report) {
  if (!aiAvailable()) return null;
  const cfg = getConfig();
  try {
    const prompt = buildPrompt(kind, chartFacts(chart, report), report);
    return cfg.provider === 'gemini' ? await callGemini(prompt, cfg) : await callOpenAI(prompt, cfg);
  } catch (e) {
    console.warn('[aiClient] fallback to local engine:', e.message);
    return null;
  }
}
