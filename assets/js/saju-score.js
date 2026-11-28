/**
 * saju-score.js — 사주 점수 엔진
 * 종합 점수(100점) + 재물·연애·직장/학업·건강·귀인(대인) 5개 영역 점수.
 * 원국 오행 균형, 신강/신약, 용신(희신) 조화, 일지·월지 충형, 2027 정미년 합충을 반영합니다.
 * 같은 입력이면 항상 같은 점수가 나오도록 난수는 원국 시드로 고정했습니다.
 */
import { GAN_EL, seededRandom, hashStr } from './saju-engine.js';
import { dayStrength } from './saju-text.js';

const SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };   // 내가 생하는
const GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };    // 내가 극하는
const PRODUCER = { 목: '수', 화: '목', 토: '화', 금: '토', 수: '금' }; // 나를 생하는
const CLAMP = (v, a, b) => Math.max(a, Math.min(b, v));

const REL = {
  합: ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'],
  충: ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'],
  형: ['寅巳', '巳申', '寅申', '丑戌', '戌未', '丑未', '子卯'],
  파: ['子酉', '丑辰', '寅亥', '卯午', '巳申', '未戌'],
  해: ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌']
};
const hasPair = (kind, a, b) => REL[kind].includes(a + b) || REL[kind].includes(b + a);

/** 두 지지의 대표 관계 (합 > 충 > 형 > 파 > 해) */
export function pairRelation(a, b) {
  for (const kind of ['합', '충', '형', '파', '해']) if (hasPair(kind, a, b)) return { type: kind, pair: a + b };
  return null;
}

const POS = ['년', '월', '일', '시'];

/** 원국 안의 지지 관계를 전부 뽑는다 */
function natalRelations(chart) {
  const zs = chart.pillars.filter(p => !p.unknown).map(p => p.zhi);
  const out = [];
  for (let i = 0; i < zs.length; i++) {
    for (let j = i + 1; j < zs.length; j++) {
      const r = pairRelation(zs[i], zs[j]);
      if (r) out.push({ ...r, a: POS[i], b: POS[j] });
    }
  }
  return out;
}

/** 2027 정미년이 일지·월지와 맺는 관계 */
function seunRelation(chart, gz) {
  const out = [];
  ['일', '월'].forEach((pos) => {
    const z = pos === '일' ? chart.dayZhi : chart.pillars[1].zhi;
    const r = pairRelation(z, gz[1]);
    if (r) out.push({ ...r, pos });
  });
  return out;
}

/** 점수 계산에 쓰는 공통 재료 */
function context(chart) {
  const strength = dayStrength(chart);
  const sc = chart.sipsungCount;
  const cnt = chart.ohaeng.count;
  const total = chart.ohaeng.total;
  const ideal = total / 5;
  const dev = Object.values(cnt).reduce((a, v) => a + Math.abs(v - ideal), 0);
  const balance = CLAMP(100 - (dev / (total * 1.6)) * 100, 0, 100);

  const dayEl = GAN_EL[chart.dayGan];
  // 용신 방향: 신약하면 나를 생하는 인성·비겁, 신강하면 식상·재성으로 기운을 빼는 쪽
  const yongEls = strength.strong
    ? [SAENG[dayEl], GEUK[dayEl], PRODUCER[PRODUCER[dayEl]]]
    : [dayEl, PRODUCER[dayEl]];
  const yongGroups = strength.strong ? ['식상', '재성'] : ['인성', '비겁'];
  const groupSum = (keys) => keys.reduce((a, k) => a + (sc[k] || 0), 0);
  const GROUPS = {
    비겁: ['비견', '겁재'], 식상: ['식신', '상관'], 재성: ['정재', '편재'],
    관성: ['편관', '정관'], 인성: ['편인', '정인']
  };
  const yong = yongGroups.reduce((a, g) => a + groupSum(GROUPS[g]), 0);

  const natal = natalRelations(chart);
  const cntRel = (t) => natal.filter(r => r.type === t).length;

  const y27 = chart.seun.find(s => s.year === 2027) || chart.seun[1];
  const rel27 = seunRelation(chart, y27.gz);

  const rel27Type = rel27.some(r => r.type === '합') ? '합' : rel27.some(r => r.type === '충') ? '충' : null;

  return {
    strength, sc, cnt, total, balance, dayEl, yongEls, yong, natal,
    hap: cntRel('합'), chung: cntRel('충'), hyeong: cntRel('형'), pa: cntRel('파'), hae: cntRel('해'),
    y27, rel27, rel27Type,
    jae: groupSum(GROUPS.재성), sik: groupSum(GROUPS.식상), gwan: groupSum(GROUPS.관성), in: groupSum(GROUPS.인성), bi: groupSum(GROUPS.비겁),
    missing: chart.ohaeng.missing,
    strongest: chart.ohaeng.strongest, weakest: chart.ohaeng.weakest,
    sinsal: [...new Set(chart.sinsal.map(s => s.name))],
    gender: chart.meta.gender
  };
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

/* ---------------- 영역별 점수 ---------------- */

function moneyArea(chart, ctx, rng) {
  let s = 75;
  const c = ctx;
  if (c.jae === 0) s -= 9;
  else if (c.jae <= 2) s += 8;
  else if (c.jae === 3) s += 5;
  else s += 1;
  if (c.sik >= 2) s += 5;
  else if (c.sik === 1) s += 3;
  if (c.strength.strong && c.jae > 0) s += 4;
  if (!c.strength.strong && c.jae >= 3) s -= 7;
  if (['정재', '편재', '식신'].includes(c.y27.sipsung)) s += 6;
  if (['비견', '겁재'].includes(c.y27.sipsung)) s -= 4;
  if (c.rel27Type === '합') s += 3;
  if (c.rel27Type === '충') s -= 4;

  const band = s >= 82 ? 'hi' : s >= 70 ? 'mid' : 'lo';
  const comments = {
    hi: [
      `재성 ${c.jae}개에 식상 ${c.sik}개 — 벌어들이는 힘과 굴리는 힘이 같이 있어요. 2027년엔 기회가 보이면 작게라도 테스트해보세요.`,
      `돈이 붙는 구조예요(재성 ${c.jae}·식상 ${c.sik}). 다만 '한 번에 크게'보다 '여러 번 확실하게'가 이 사주의 승률이에요.`,
      `재물 그릇이 넉넉한 편이에요. 2027 ${c.y27.sipsung} 기운이 들어오니 미뤄둔 수입원 정리를 지금 해두면 좋아요.`
    ],
    mid: [
      `재성 ${c.jae}개로 돈의 감각은 있는데, 한쪽으로 쏠리면 새는 구멍이 생겨요. 통장을 쪼개두는 것만으로 점수가 올라갑니다.`,
      `버는 힘은 평균 이상이에요. 다만 2027 ${c.y27.sipsung} 기운에서는 지출이 같이 커지니 고정지출 점검이 필요해요.`,
      `큰돈보다 월급·적립처럼 정해진 돈이 잘 붙는 사주예요. 자동이체 하나만 늘려도 1년 뒤가 달라져요.`
    ],
    lo: [
      `재성이 ${c.jae}개 — 돈을 쫓기보다 잘하는 일에 몰입할 때 수입이 따라오는 구조예요. 시키는 일만 하면 돈이 안 붙어요.`,
      `지금은 재물보다 '실력 쌓기' 구간이에요. 2027년에 ${c.y27.sipsung} 기운이 들어오니 그때를 위해 재주를 준비해두세요.`,
      `모으는 힘은 있는데 그릇이 아직 좁아요. 큰 결제는 하루 미루는 습관만으로도 새는 돈이 확 줄어요.`
    ]
  };
  const tag = s >= 82 ? '큰 그릇' : s >= 70 ? '꾸준한 그릇' : '키워가는 그릇';
  return { key: 'money', label: '재물운', icon: '💰', score: CLAMP(Math.round(s), 40, 97), tag, comment: pick(rng, comments[band]) };
}

function loveArea(chart, ctx, rng) {
  let s = 73;
  const spouse = ctx.gender === 'M' ? ctx.jae : ctx.gwan;
  const flower = ctx.sinsal.filter(n => n === '도화' || n === '홍염').length;
  const geumyeo = ctx.sinsal.includes('금여');
  if (spouse === 0) s -= 7;
  else if (spouse <= 2) s += 7;
  else s += 2;
  s += flower * 5;
  if (geumyeo) s += 5;
  // 일지(배우자궁) 상태
  const dayRel = ctx.natal.filter(r => r.a === '일' || r.b === '일');
  if (dayRel.some(r => r.type === '합')) s += 6;
  if (dayRel.some(r => r.type === '충')) s -= 7;
  if (dayRel.some(r => r.type === '형')) s -= 3;
  if (ctx.rel27Type === '합') s += 4;
  if (ctx.rel27Type === '충') s -= 3;
  if (ctx.strength.strong) s -= 2;

  const band = s >= 80 ? 'hi' : s >= 68 ? 'mid' : 'lo';
  const comments = {
    hi: [
      `배우자성 ${spouse}개에 ${flower ? `도화·홍염 ${flower}개까지` : '일지가 안정적이라'} — 사람을 끄는 힘이 좋아요. 고르는 눈만 있으면 인연은 잘 들어옵니다.`,
      `일지에 합이 걸려 있어 함께 있는 시간이 편안한 사주예요. 2027년에도 관계가 부드럽게 흘러요.`,
      `한 번 마음을 주면 오래 가는 타입이에요. 올해·내년은 먼저 다가가는 쪽이 유리해요.`
    ],
    mid: [
      `배우자성 ${spouse}개 — 인연이 아예 없진 않은데 타이밍이 반씩 어긋나는 편이에요. 마음이 생기면 3일 안에 한 번은 표현하세요.`,
      `좋아하는 티를 잘 안 내서 상대가 모르는 경우가 많아요. 표현 한 스푼이 점수를 크게 올려요.`,
      `관계에서 맞춰주다 보면 정작 내가 원하는 말을 못 해요. 한 번은 솔직하게 말해보세요.`
    ],
    lo: [
      `배우자성이 ${spouse}개 — 인연이 늦게 오는 사주예요. 대신 한 번 오면 깊어요. 새로운 모임을 일부러라도 만들어야 빨라집니다.`,
      `지금은 사람보다 내 리듬을 정리할 때예요. 관계를 서두르면 오히려 오래 못 가요.`,
      `속마음을 늦게 꺼내서 오해를 사기 쉬운 구조예요. '괜찮아요'를 세 번 하면 한 번은 진짜 말을 꺼내보세요.`
    ]
  };
  const tag = s >= 80 ? '인연이 잘 붙음' : s >= 68 ? '타이밍이 관건' : '늦게 깊어짐';
  return { key: 'love', label: '연애운', icon: '💞', score: CLAMP(Math.round(s), 40, 97), tag, comment: pick(rng, comments[band]) };
}

function workArea(chart, ctx, rng) {
  let s = 76;
  const moonchang = ctx.sinsal.includes('문창성');
  const cheoneul = ctx.sinsal.some(n => n === '천을귀인' || n === '천덕귀인' || n === '월덕귀인');
  if (ctx.gwan >= 2) s += 8;
  else if (ctx.gwan === 1) s += 6;
  else s -= 6;
  if (ctx.in >= 1) s += 4;
  if (moonchang) s += 5;
  if (cheoneul) s += 3;
  if (ctx.sc['정관'] && !ctx.sc['편관']) s += 3;
  if (ctx.sc['상관'] >= 2) s -= 3;
  if (['정관', '편관', '정인', '편인'].includes(ctx.y27.sipsung)) s += 5;
  if (ctx.y27.sipsung === '상관') s -= 3;
  if (ctx.rel27Type === '충') s -= 3;

  const band = s >= 82 ? 'hi' : s >= 70 ? 'mid' : 'lo';
  const comments = {
    hi: [
      `관성 ${ctx.gwan}개${moonchang ? ' + 문창성' : ''} — 조직에서 자리 잡는 힘이 좋아요. 2027 ${ctx.y27.sipsung} 기운이 들어오니 승진·합격·평가를 노려볼 만해요.`,
      `실력으로 인정받는 구조예요. 윗사람에게 잘 보이려 애쓰기보다 맡은 일을 한 번 더 깊게 파면 그게 평판이 돼요.`,
      `평판이 쌓이는 사주예요. 마감과 약속을 지키는 것만으로 1년에 한 단계 올라갑니다.`
    ],
    mid: [
      `관성 ${ctx.gwan}개 — 평가받는 자리에선 강한데, 자율이 큰 자리에선 힘이 반감돼요. 어느 쪽이 편한지 먼저 정하는 게 좋아요.`,
      `일은 잘하는데 '보여주기'가 약해요. 한 달에 한 번 성과를 글로 정리해두면 점수가 확 올라가요.`,
      `2027년엔 ${ctx.y27.sipsung} 기운이 들어와요. 지금 하는 일을 바꾸기보다 한 우물을 더 깊게 파세요.`
    ],
    lo: [
      `관성이 ${ctx.gwan}개 — 정해진 틀 안에서 답답함을 느끼는 사주예요. 자율성이 큰 조직이나 내 일을 만드는 쪽이 맞아요.`,
      `지금은 직장운이 눌려 있는 구간이에요. 무리하게 자리를 옮기기보다 실력·자격을 쌓아두면 2027년에 빛을 봐요.`,
      `위에서 누르면 크게 반발하는 타입이에요. 실력으로 인정받는 자리를 고르는 게 오래 가는 길이에요.`
    ]
  };
  const tag = s >= 82 ? '자리 잡는 힘' : s >= 70 ? '실력으로 승부' : '자율이 답';
  return { key: 'work', label: '직장·학업운', icon: '📚', score: CLAMP(Math.round(s), 40, 97), tag, comment: pick(rng, comments[band]) };
}

function healthArea(chart, ctx, rng) {
  let s = 78;
  const c = ctx;
  s += (c.balance - 75) * 0.3;
  s -= c.missing.length * 4;
  if (c.cnt[c.strongest] >= 4) s -= 4;
  if (c.cnt[c.weakest] === 0) s -= 3;
  if (c.strength.ratio >= 75 || c.strength.ratio <= 28) s -= 4;
  if (c.chung >= 2) s -= 3;
  if (['비견', '겁재'].includes(c.y27.sipsung)) s -= 2;

  const weak = c.weakest;
  const band = s >= 80 ? 'hi' : s >= 66 ? 'mid' : 'lo';
  const comments = {
    hi: [
      `오행이 고르게 퍼져 있어요(균형 ${Math.round(c.balance)}점). 이 리듬만 유지하면 크게 무너질 일은 적어요.`,
      `기운이 한쪽으로 쏠리지 않아 회복이 빠른 사주예요. 다만 ${weak} 기운이 ${c.cnt[weak]}개로 적으니 그쪽만 신경 쓰세요.`,
      `체력의 바닥이 단단한 편이에요. 무리한 감량·야근만 피하면 컨디션이 잘 유지됩니다.`
    ],
    mid: [
      `${c.strongest} 기운 ${c.cnt[c.strongest]}개가 넘쳐요. 그 기운이 몸으로 올라오는 부위(간·심장·위·폐·신장)를 한 번씩 점검하세요.`,
      `균형은 나쁘지 않은데 ${weak} 기운이 약해요. ${weak === '목' ? '아침 산책' : weak === '화' ? '햇볕 15분' : weak === '토' ? '규칙적인 식사' : weak === '금' ? '호흡 운동' : '11시 전 취침'}이 제일 빠른 처방이에요.`,
      `큰 병보다 잔병이 잦은 편이에요. 수면 시간만 일정하게 잡아도 체감이 확 달라져요.`
    ],
    lo: [
      `${c.missing.length ? `${c.missing.join('·')} 기운이 아예 없고 ` : ''}${c.strongest} 기운이 넘쳐요. 몸이 먼저 신호를 보내면 참지 말고 검진부터 받으세요.`,
      `기운의 기복이 큰 사주예요. 컨디션 좋을 때 몰아서 일하는 습관이 탈이 됩니다. 하루 30분 루틴을 먼저 만드세요.`,
      `지금은 건강이 성적의 바닥이 되는 구간이에요. 잠을 줄여서 버티면 다음 분기에 그대로 청구서가 옵니다.`
    ]
  };
  const tag = s >= 80 ? '튼튼한 바닥' : s >= 66 ? '관리하면 OK' : '루틴이 먼저';
  return { key: 'health', label: '건강운', icon: '🌿', score: CLAMP(Math.round(s), 40, 97), tag, comment: pick(rng, comments[band]) };
}

function peopleArea(chart, ctx, rng) {
  let s = 74;
  const noble = ctx.sinsal.filter(n => n === '천을귀인' || n === '천덕귀인' || n === '월덕귀인').length;
  s += Math.min(noble, 2) * 7;
  if (ctx.bi === 0) s -= 3;
  else if (ctx.bi <= 3) s += 4;
  else s -= 5;
  if (ctx.sinsal.includes('화개') && ctx.bi <= 2) s -= 3;
  if (ctx.sinsal.includes('도화') || ctx.sinsal.includes('홍염')) s += 3;
  if (ctx.sinsal.includes('양인') || ctx.sinsal.includes('백호')) s -= 2;
  // 2027 천을귀인 지지
  const CHEONEUL = { 甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'], 乙: ['子', '申'], 己: ['子', '申'], 丙: ['亥', '酉'], 丁: ['亥', '酉'], 壬: ['卯', '巳'], 癸: ['卯', '巳'], 辛: ['午', '寅'] };
  const y27Noble = (CHEONEUL[chart.dayGan] || []).includes(ctx.y27.gz[1]);
  if (y27Noble) s += 6;
  if (ctx.chung >= 2) s -= 3;

  const band = s >= 82 ? 'hi' : s >= 70 ? 'mid' : 'lo';
  const comments = {
    hi: [
      `${noble ? `귀인성 ${noble}개` : '비겁의 균형'} — 어려울 때 손 내미는 사람이 실제로 나타나는 사주예요.${y27Noble ? ' 2027년엔 특히 그 사람이 큰 도움이 됩니다.' : ''}`,
      `사람을 통해 일이 풀리는 구조예요. 혼자 다 하려는 습관만 버리면 인복이 두 배로 커져요.`,
      `주변에 남는 사람이 많은 사주예요. 먼저 연락하는 쪽이 결국 이깁니다.`
    ],
    mid: [
      `인복은 평균 이상인데, 부탁을 잘 못 해서 손해를 보는 편이에요. 한 번은 '도와줘'를 말해보세요.`,
      `좋은 사람은 많은데 오래 못 가는 편이에요. 연락을 미루지 않는 것만으로 판이 달라져요.`,
      `비겁 ${ctx.bi}개 — 함께하면 커지지만 이해관계가 어긋나면 크게 다퉈요. 돈 거래만 문서로 남기세요.`
    ],
    lo: [
      `비겁 ${ctx.bi}개${ctx.sinsal.includes('화개') ? ' + 화개' : ''} — 혼자 있는 시간이 편한 사주예요. 그게 무기가 되지만, 연락을 끊으면 기회도 같이 끊깁니다.`,
      `사람에게 기대는 게 서툴러요. 도움을 받는 연습이 곧 인복이에요.`,
      `인연이 얇게 여러 번 오는 편이에요. 깊게 남기려면 먼저 내 속을 조금 보여줘야 해요.`
    ]
  };
  const tag = s >= 82 ? '귀인이 붙음' : s >= 70 ? '먼저 손 내밀기' : '혼자가 편함';
  return { key: 'people', label: '귀인·대인운', icon: '🍀', score: CLAMP(Math.round(s), 40, 97), tag, comment: pick(rng, comments[band]) };
}

const GRADES = [
  { min: 90, grade: '上上', name: '천생 명당', sub: '타고난 그릇이 큰, 흔치 않은 사주예요.' },
  { min: 84, grade: '上', name: '팔자 좋은 사주', sub: '한 번 기회가 오면 크게 가는 사주예요.' },
  { min: 78, grade: '中上', name: '해볼 만한 사주', sub: '물이 오면 배가 뜨는, 준비된 사람이 이기는 사주예요.' },
  { min: 71, grade: '中', name: '노력이 먹히는 사주', sub: '한 우물을 파면 확실히 돌아오는 구조예요.' },
  { min: 64, grade: '中下', name: '뒤에서 치고 올라오는 사주', sub: '초반보다 중반 이후가 더 좋아지는 사주예요.' },
  { min: 0, grade: '下', name: '한 방이 필요한 사주', sub: '정해진 길보다 내 길을 뚫을 때 터지는 사주예요.' }
];

/** 100점 만점 점수 → 상위 % (점수가 높을수록 상위가 작아짐) */
export function topPercent(score) {
  const p = 100 / (1 + Math.exp((score - 77.5) / 4.3));
  return CLAMP(Math.round(p), 2, 96);
}

/**
 * 사주 점수 계산
 * @returns {{total:number, grade:string, gradeName:string, sub:string, topPct:number, areas:Array, basis:Object}}
 */
export function scoreSaju(chart) {
  const ctx = context(chart);
  const rngBase = hashStr(`${chart.meta.solar}${chart.meta.solarTime}${chart.ilju}${chart.meta.gender}`);
  const areas = [
    moneyArea(chart, ctx, seededRandom(rngBase + 11)),
    loveArea(chart, ctx, seededRandom(rngBase + 23)),
    workArea(chart, ctx, seededRandom(rngBase + 37)),
    healthArea(chart, ctx, seededRandom(rngBase + 53)),
    peopleArea(chart, ctx, seededRandom(rngBase + 71))
  ];

  const weights = { money: 0.24, love: 0.18, work: 0.22, health: 0.18, people: 0.18 };
  let total = areas.reduce((a, x) => a + x.score * weights[x.key], 0);

  // 전체 조화 보정: 합이 많으면 +, 충형이 겹치면 -
  const harmony = ctx.hap * 1.6 - ctx.chung * 1.8 - ctx.hyeong * 1.0 - ctx.pa * 0.6 - ctx.hae * 0.4;
  total += CLAMP(harmony, -4, 4);
  total += ctx.missing.length ? -1.2 : 0.8;
  const jitter = seededRandom(rngBase + 97);
  total += (jitter() - 0.5) * 4.6;

  const finalTotal = CLAMP(Math.round(total), 61, 95);
  const g = GRADES.find(x => finalTotal >= x.min) || GRADES[GRADES.length - 1];

  return {
    total: finalTotal,
    grade: g.grade,
    gradeName: g.name,
    sub: g.sub,
    topPct: topPercent(finalTotal),
    areas,
    basis: {
      balance: Math.round(ctx.balance),
      strong: ctx.strength.strong,
      ratio: ctx.strength.ratio,
      yong: ctx.yong,
      hap: ctx.hap, chung: ctx.chung, hyeong: ctx.hyeong,
      seun2027: ctx.y27.gz,
      seunSipsung: ctx.y27.sipsung
    }
  };
}
