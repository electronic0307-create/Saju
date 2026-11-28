/**
 * saju-deep.js — 심층 리포트 생성기
 * 원국(일간·일지·십성·오행·신살·대운·세운)을 saju-deep-data.js 의 해석 데이터와 조합해
 * 사람마다 다른 장문 리포트를 만듭니다. 같은 입력이면 항상 같은 결과(시드 고정).
 */
import { GAN_EL, GAN_KOR, ZHI_KOR, yearGanzhi, sipsungOf, seededRandom, hashStr } from './saju-engine.js';
import { dayStrength, josa } from './saju-text.js';
import {
  ILGAN_DEEP, BRANCH_DEEP, SIPSUNG_DEEP, MONTH_DEEP, DAEUN_DEEP,
  LUCK_EL, SPOUSE_EL, MATCH_DEEP
} from './saju-deep-data.js';

const SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
const GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
const PRODUCER = { 목: '수', 화: '목', 토: '화', 금: '토', 수: '금' };
const EL_KOR = { 목: '木(목)', 화: '火(화)', 토: '土(토)', 금: '金(금)', 수: '水(수)' };
const EL_NAME = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
const GROUP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
const STEMS_BY_EL = { 목: ['甲', '乙'], 화: ['丙', '丁'], 토: ['戊', '己'], 금: ['庚', '辛'], 수: ['壬', '癸'] };
const POS = ['년', '월', '일', '시'];

const YEAR_ADVICE = {
  비견: '내 이름으로 시작하는 일이 힘을 받습니다. 보증·대여만 피하세요.',
  겁재: '경쟁과 지출이 같이 늘어납니다. 문서와 비상금이 답입니다.',
  식신: '하던 일이 편하게 결과로 나옵니다. 몸 관리가 관건입니다.',
  상관: '재주와 말이 돋보입니다. 윗사람과의 말다툼만 피하세요.',
  편재: '새 수입원과 기회가 보입니다. 손익 기록이 없으면 새는 해입니다.',
  정재: '계약·급여·저축처럼 정해진 돈이 붙습니다. 지키는 해입니다.',
  편관: '책임과 압박이 커집니다. 우선순위를 하나로 줄이세요.',
  정관: '승진·합격·평판이 붙습니다. 규칙과 마감이 곧 무기입니다.',
  편인: '공부와 정리에 힘이 실립니다. 혼자만 있으면 기회가 지나갑니다.',
  정인: '배움과 도움이 붙습니다. 배운 것을 하나 실행하세요.'
};

const YEAR_SHORT = {
  비견: '내 이름으로 시작하는 해', 겁재: '경쟁과 지출이 같이 오는 해', 식신: '여유가 성과가 되는 해',
  상관: '재주와 말이 터지는 해', 편재: '돈과 기회가 크게 움직이는 해', 정재: '차곡차곡 쌓이는 해',
  편관: '압박과 승부의 해', 정관: '자리와 평판이 잡히는 해', 편인: '혼자 깊어지는 해', 정인: '배움과 도움의 해'
};

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

/* ---------------- 원국 보조 계산 ---------------- */
const HAP6 = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
const CHUNG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const HYEONG = ['寅巳', '巳申', '寅申', '丑戌', '戌未', '丑未', '子卯'];
const pairIn = (list, a, b) => list.includes(a + b) || list.includes(b + a);

function natalRelations(chart) {
  const out = { 합: [], 충: [], 형: [], 파: [], 해: [] };
  const zs = chart.pillars.filter(p => !p.unknown);
  for (let i = 0; i < zs.length; i++) {
    for (let j = i + 1; j < zs.length; j++) {
      const a = zs[i].zhi, b = zs[j].zhi;
      const tag = `${zs[i].pos}${ZHI_KOR[a]}·${zs[j].pos}${ZHI_KOR[b]}`;
      if (pairIn(HAP6, a, b)) out.합.push(tag);
      if (pairIn(CHUNG, a, b)) out.충.push(tag);
      if (pairIn(HYEONG, a, b)) out.형.push(tag);
    }
  }
  return out;
}

function relationLine(relations) {
  if (!relations || !relations.length) return '';
  const hap = [], chung = [], hyeong = [];
  const seen = new Set();
  relations.forEach(r => {
    const key = r.type + r.detail;
    if (seen.has(key)) return;
    seen.add(key);
    const label = r.detail.split(' → ')[0];
    if (r.type === '육합' || r.type === '천간합') hap.push(label);
    else if (r.type === '충') chung.push(label);
    else if (r.type === '형') hyeong.push(label);
  });
  const parts = [];
  if (hap.length) parts.push(`${josa(hap.join('·'), '이가')} 걸려 인연이 부드럽게 풀립니다`);
  if (chung.length) parts.push(`${josa(chung.join('·'), '이가')} 걸려 이동·변동이 생깁니다`);
  if (hyeong.length) parts.push(`${josa(hyeong.join('·'), '이가')} 걸려 신경 쓸 일이 생깁니다`);
  return parts.slice(0, 2).join('. ') + (parts.length ? '.' : '');
}

export function buildDeep(chart, report, score) {
  const rng = seededRandom(hashStr(`${chart.ilju}${chart.meta.solar}${chart.meta.solarTime}deep2`));
  const stem = ILGAN_DEEP[chart.dayGan];
  const stemHan = chart.pillars[2].gan;
  const branch = BRANCH_DEEP[chart.dayZhi];
  const branchMeta = chart.pillars[2];
  const strength = dayStrength(chart);
  const sc = chart.sipsungCount;
  const cnt = chart.ohaeng.count;
  const total = chart.ohaeng.total;
  const dayEl = GAN_EL[chart.dayGan];
  const strongEl = chart.ohaeng.strongest;
  const weakEl = chart.ohaeng.weakest;
  const missing = chart.ohaeng.missing;
  const sorted = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  const dominant = sorted[0] ? sorted[0][0] : '비견';
  const second = sorted[1] ? sorted[1][0] : '식신';
  const ss = SIPSUNG_DEEP[dominant] || SIPSUNG_DEEP['비견'];
  const rel = natalRelations(chart);
  const jae = (sc['정재'] || 0) + (sc['편재'] || 0);
  const sik = (sc['식신'] || 0) + (sc['상관'] || 0);
  const gwan = (sc['정관'] || 0) + (sc['편관'] || 0);
  const inSeong = (sc['정인'] || 0) + (sc['편인'] || 0);
  const bi = (sc['비견'] || 0) + (sc['겁재'] || 0);
  const name = chart.meta.name || '';
  const call = name ? `${name}님` : '당신';
  const genderM = chart.meta.gender === 'M';
  const spouseStarCnt = genderM ? jae : gwan;
  const spouseEl = genderM ? GEUK[dayEl] : Object.keys(GEUK).find(k => GEUK[k] === dayEl);
  const yongEl = strength.strong ? SAENG[dayEl] : PRODUCER[dayEl];
  const sinsalNames = [...new Set(chart.sinsal.map(s => s.name))];
  const loveStar = sinsalNames.filter(n => n === '도화' || n === '홍염');
  const noble = sinsalNames.filter(n => n === '천을귀인' || n === '천덕귀인' || n === '월덕귀인');
  const y27 = chart.seun.find(s => s.year === 2027) || chart.seun[1];
  const cur = chart.daeun.current;
  const flow = Math.round(strength.ratio);
  const absentGroup = [
    { g: '재성', ks: ['정재', '편재'] }, { g: '관성', ks: ['정관', '편관'] }, { g: '식상', ks: ['식신', '상관'] },
    { g: '인성', ks: ['정인', '편인'] }, { g: '비겁', ks: ['비견', '겁재'] }
  ].find(x => x.ks.every(k => !sc[k]));

  /* ---------- 1. 요약 ---------- */
  const keywords = [...new Set([
    chart.pillars[2].ganKor + '일간',
    dominant,
    strongEl + ' 과다',
    weakEl + ' 부족',
    ...(loveStar.length ? loveStar : []),
    ...(noble.length ? [noble[0]] : []),
    cur.sipsung + ' 대운'
  ])].slice(0, 6);

  const summary = {
    lines: [
      `${call}의 중심은 ${chart.dayGan}(${GAN_KOR[chart.dayGan]}) 일간, ${EL_NAME[dayEl]}의 기운입니다. 일지 ${chart.dayZhi}(${ZHI_KOR[chart.dayZhi]})가 성격의 바탕을 깔아서, 첫인상은 이렇게 남습니다. ${stem.outer}`,
      `기운은 ${strength.strong ? '강한 편' : '여린 편'}(${flow}%)이고 ${dominant} 기운이 ${sc[dominant] || 0}개로 가장 많습니다. ${EL_KOR[strongEl]}가 ${cnt[strongEl]}개로 넘치고 ${EL_KOR[weakEl]}는 ${cnt[weakEl]}개뿐이라, 인생의 숙제는 늘 ${josa(weakEl, '을를')} 채우는 쪽에 있습니다.`,
      `2027 정미년에는 ${y27.sipsung} 기운이 들어옵니다. ${YEAR_SHORT[y27.sipsung] || '흐름이 바뀌는 해'} — 지금 대운(${cur.gz} ${cur.sipsung})과 겹치는 지점에서 2027년의 결론이 납니다.`
    ],
    keywords,
    metrics: [
      { k: '일간', v: `${chart.dayGan}(${GAN_KOR[chart.dayGan]}) · ${dayEl}` },
      { k: '일주', v: `${chart.ilju}` },
      { k: '신강·신약', v: `${strength.strong ? '신강' : '신약'} ${flow}%` },
      { k: '주도 십성', v: `${dominant} ${sc[dominant] || 0}개` },
      { k: '용신 방향', v: `${yongEl} 보강` },
      { k: '현재 대운', v: `${cur.gz} ${cur.sipsung} (${cur.startAge}~${cur.endAge}세)` }
    ]
  };

  /* ---------- 2. 타고난 기질 & 팩폭 ---------- */
  const absentText = absentGroup
    ? {
      재성: '재성이 비어 있어 돈을 쫓기보다 잘하는 일에 몰입할 때 수입이 따라오는 구조입니다. 시키는 일만 하면 돈이 안 붙어요.',
      관성: '관성이 비어 있어 정해진 틀보다 내 방식이 편합니다. 다만 평가받는 자리에서는 규칙이 오히려 무기가 됩니다.',
      식상: '식상이 비어 있어 표현이 아껴집니다. 말·글·콘텐츠로 꺼내는 연습이 곧 재물이 됩니다.',
      인성: '인성이 비어 있어 혼자 익히기보다 사람에게 배우는 게 빠릅니다. 스승과 자료를 적극 쓰세요.',
      비겁: '비겁이 비어 있어 내 힘으로 밀기보다 사람에게 기대는 편입니다. 혼자 결정하는 연습이 필요합니다.'
    }[absentGroup.g]
    : '';

  const personality = {
    lead: `${chart.ilju} 일주 · ${dominant} ${sc[dominant] || 0}개 · ${strength.strong ? '신강' : '신약'} ${flow}%. 이 세 가지만 겹쳐도 "왜 이 사람이 이런 선택을 하는지"가 거의 설명됩니다.`,
    callout: {
      t: '한 문장으로',
      b: `${stem.cheat.split('.')[0]}, 그런데 ${stem.poison.split('.')[0]}. 이 두 개가 같은 뿌리에서 나왔다는 게 이 사주의 핵심입니다.`
    },
    blocks: [
      {
        t: '① 겉으로 보이는 인상 — 사람들이 처음 느끼는 것',
        sub: `${chart.dayGan}(${GAN_KOR[chart.dayGan]}) 일간 · ${chart.dayZhi}(${ZHI_KOR[chart.dayZhi]}) 일지`,
        paras: [
          stem.outer,
          `${branch.charm} 그래서 처음 만난 사람은 ${josa(call, '을를')} "${pick(rng, ['말은 없는데 어딘가 중심이 잡힌 사람', '부드러운데 선이 분명한 사람', '재미있는데 어딘가 계산이 빠른 사람', '조용한데 존재감이 있는 사람'])}" 같은 사람으로 기억합니다.`,
          `사주로 보면 이 인상은 ${EL_KOR[dayEl]} 일간에 ${EL_KOR[branchMeta.zhiEl]} 일지가 깔린 조합에서 나옵니다. 일지에 깔린 ${EL_KOR[branchMeta.zhiEl]}가 ${branchMeta.zhiEl === dayEl ? '같은 기운으로 두 번 겹쳐 성질이 그대로 증폭되고' : '한 겹을 감싸주어'} 있어서, 속과 겉의 온도차가 이렇게 생깁니다.`
        ],
        tip: `첫인상은 이미 무기입니다. 다만 ${branchMeta.zhiEl === dayEl ? '겉과 속이 같아 보여서 실망이 큰 편이니, 약한 모습을 조금은 보여주세요' : '겉과 속의 온도차를 사람들이 오해할 수 있으니, 마음을 말로 한 번 더 확인시켜 주세요'}.`
      },
      {
        t: '② 진짜 속마음 — 아무도 모르는 것',
        sub: `${dominant} ${sc[dominant] || 0}개 · ${strength.strong ? '신강' : '신약'} ${flow}%`,
        paras: [
          stem.inner,
          `${dominant} 기운이 ${sc[dominant] || 0}개로 가장 많다는 건, 이 기운이 삶의 주된 무대라는 뜻입니다. ${SIPSUNG_DEEP[dominant] ? SIPSUNG_DEEP[dominant].team : ''} ${second} 기운이 ${sc[second] || 0}개로 뒤를 받치고 있어서, 결정적인 순간에는 ${second} 쪽 판단이 마지막에 이깁니다.`,
          strength.strong
            ? `기운이 강한 편(${flow}%)이라 남이 흔들려도 버팁니다. 그런데 그 단단함이 "내가 알아서 할게"로 이어져서, 도움을 청해야 할 순간에도 혼자 다 짊어집니다.`
            : `기운이 여린 편(${flow}%)이라 주변 기운에 영향을 잘 받습니다. 좋은 사람 옆에 있으면 크게 자라고, 나쁜 환경에서는 빨리 지칩니다. 사람을 고르는 게 이 사주 최고의 전략입니다.`
        ],
        tip: `속마음을 다 말할 필요는 없습니다. 다만 한 사람에게는 "지금 나는 이렇다"를 말해두세요. 그 한 사람이 이 사주의 안전장치입니다.`
      },
      {
        t: '③ 스트레스 — 멘탈이 무너지는 정확한 순간',
        sub: `${dominant}의 급소 · ${rel.충.length ? `원국 충 ${rel.충.length}개` : '원국은 비교적 안정'}`,
        paras: [
          stem.stress,
          ss.stress,
          rel.충.length
            ? `원국에 ${rel.충.join(', ')} 충이 있습니다. 충은 나쁜 것만은 아니지만, 생활에서는 "예고 없이 바뀌는 일"로 나타납니다. 일정이 갑자기 바뀌거나, 사람이 갑자기 연락을 끊는 상황에서 이 사주가 가장 크게 흔들립니다.`
            : `원국에 큰 충이 겹치지 않아서 판이 갑자기 뒤집히는 일은 드뭅니다. 대신 ${dominant} 기운이 과해질 때 스트레스가 안에서 곪는 편입니다.`
        ],
        tip: `무너질 것 같으면 ${yongEl} 기운을 쓰세요. ${josa(LUCK_EL[yongEl].habit, '이가')} 이 사주에게 가장 빠른 응급처치입니다.`
      },
      {
        t: '④ 위기 돌파 패턴 — 이 사람이 다시 일어나는 방식',
        sub: `${strength.strong ? '신강의 버티는 힘' : '신약의 기대는 힘'} · 대운 ${cur.gz}`,
        paras: [
          stem.break,
          strength.strong
            ? `신강한 사주는 위기에서 안으로 곪기보다 밖으로 밀어붙입니다. 문제는 그 방식이 통할 때는 크게 이기지만, 상대가 더 강하면 회복이 오래 걸린다는 것. 지금 ${cur.sipsung} 대운에서는 "버티는 용기"보다 "판을 바꾸는 용기"가 더 값어치 있습니다.`
            : `신약한 사주는 위기에서 사람과 환경을 바꾸는 쪽으로 회복합니다. 혼자 버티는 게 미덕이라고 생각하면 오히려 오래 아픕니다. 지금 ${cur.sipsung} 대운에서는 누구에게 기댈지 고르는 것이 돌파의 핵심입니다.`,
          `사주에서 위기 돌파의 열쇠는 ${dominant} 기운입니다. ${ss.fix}`
        ],
        tip: `위기가 오면 3일은 결정하지 마세요. 이 사주는 급할수록 본능이 ${strength.strong ? '밀어붙이는 쪽' : '숨는 쪽'}으로 나와서, 그 결정이 대개 후회로 남습니다.`
      },
      {
        t: '⑤ 치트키와 독 — 같은 뿌리에서 나온 무기와 약점',
        sub: `${stem.cheat.split('.')[0]} ↔ ${stem.poison.split('.')[0]}`,
        paras: [
          `치트키: ${stem.cheat} ${ss.cheat || ''}`.trim(),
          `독: ${stem.poison} ${ss.poison || ''}`.trim(),
          `그리고 ${dominant} 기운이 ${sc[dominant] || 0}개. 이 기운이 적당할 때는 가장 강한 무기지만, 넘치면 ${SIPSUNG_DEEP[dominant] ? SIPSUNG_DEEP[dominant].stress.split('.')[0] : '같은 방식이 관계를 망칩니다'}.${absentText ? ' ' + absentText : ''}`
        ],
        tip: `무기는 그대로 쓰고, 독은 한 가지만 고쳐보세요. ${pick(rng, [stem.loveFix.split('.')[0], ss.fix.split('.')[0], '결정을 하루 미루는 습관'])} — 하나만 바꿔도 1년 뒤 사람들이 보는 당신이 달라집니다.`
      }
    ]
  };

  /* ---------- 3. 연애·결혼 ---------- */
  const timing = (() => {
    const out = [];
    for (let y = 2027; y <= 2036; y++) {
      const gz = yearGanzhi(y);
      const sp = sipsungOf(chart.dayGan, gz[0]);
      if (genderM ? sp === '정재' : sp === '정관') out.push({ year: y, gz, sp });
    }
    return out.slice(0, 3);
  })();
  const daeunLove = chart.daeun.list.filter(d => ['정재', '정관', '편관', '정인'].includes(d.sipsung)).slice(0, 2);
  const spouse = {
    look: `${branch.spouseLook} ${SPOUSE_EL[spouseEl].look}이 겹칩니다.`,
    job: `${branch.spouseJob}. 여기에 ${SPOUSE_EL[spouseEl].vibe}가 더해집니다.`,
    from: jae >= 2
      ? '인연이 여러 번 오는 사주입니다. 첫 인연보다 두 번째 인연이 더 깊어지는 패턴이에요.'
      : jae === 1
        ? '인연이 한 번에 깊게 오는 사주입니다. 서두르면 놓치고, 천천히 확인하면 오래 갑니다.'
        : '재성이 비어 있어 인연이 일상 밖에서 들어옵니다. 새로운 모임을 의식적으로 만들어야 빨라집니다.'
  };
  const partnerStems = [
    ...STEMS_BY_EL[SAENG[dayEl]],
    ...STEMS_BY_EL[PRODUCER[dayEl]]
  ];
  const love = {
    lead: '연애는 이 사주가 가장 솔직해지는 영역입니다. 일지(배우자궁)와 배우자성, 두 축만 보면 왜 같은 장면이 반복되는지가 드러납니다.',
    callout: {
      t: '연애의 핵심 한 줄',
      b: `${josa(spouseEl === '목' ? '나무' : spouseEl === '화' ? '불' : spouseEl === '토' ? '흙' : spouseEl === '금' ? '쇠' : '물', '이가')} 많은 사람이 아니라, ${SPOUSE_EL[spouseEl].vibe}를 가진 사람. 이 사주는 그 사람에게 오래 갑니다.`
    },
    blocks: [
      {
        t: '① 연애 스타일 — 좋아하면 어떻게 되는가',
        sub: `일지 ${chart.dayZhi} · 배우자성 ${spouseStarCnt}개`,
        paras: [
          stem.love,
          branch.rhythm,
          `배우자성(${genderM ? '재성' : '관성'})이 ${spouseStarCnt}개입니다. ${spouseStarCnt >= 2 ? '인연이 여러 번 오고, 그중 한 번은 결정적으로 깊습니다.' : spouseStarCnt === 1 ? '인연이 한 번에 깊게 오는 대신, 타이밍을 놓치면 오래 기다려야 합니다.' : '인연이 늦게 오는 편입니다. 먼저 다가가는 쪽이 유리합니다.'} ${loveStar.length ? `${loveStar.join('·')}이 있어 사람을 끄는 힘은 충분합니다.` : '도화는 없지만 한번 마음을 주면 오래 가는 타입입니다.'}`
        ],
        tip: `좋아하는 마음이 생기면 3일 안에 한 번은 표현하세요. 이 사주의 인연은 대부분 "말하지 않아서" 지나갑니다.`
      },
      {
        t: '② 끌리는 상대 — 왜 그 사람에게 약한가',
        sub: `배우자성 오행 ${EL_KOR[spouseEl]} · 일지 ${ZHI_KOR[chart.dayZhi]}`,
        paras: [
          stem.attract,
          `사주로 보면 ${call}의 배우자 자리는 ${EL_KOR[spouseEl]}의 결을 가진 사람입니다. ${josa(SPOUSE_EL[spouseEl].look, '이가')} 첫눈에 들어오고, ${SPOUSE_EL[spouseEl].vibe}에 마음이 갑니다.`,
          `주의할 점은, 끌리는 사람과 오래 가는 사람이 다를 수 있다는 것. ${strength.strong ? '신강한 사주는 나를 눌러주는 사람에게 끌리지만, 실제로는 나를 인정해주는 사람과 오래 갑니다.' : '신약한 사주는 나를 이끌어주는 사람에게 끌리지만, 실제로는 나를 기다려주는 사람과 오래 갑니다.'}`
        ],
        tip: `"설레는 사람"과 "편한 사람"을 따로 적어보세요. 이 사주의 정답은 대개 두 번째 쪽에 있습니다.`
      },
      {
        t: '③ 무의식 패턴 — 관계가 반복해서 망가지는 이유',
        sub: `${dominant} ${sc[dominant] || 0}개 · ${rel.형.length ? `원국 형 ${rel.형.length}개` : '형 없음'}`,
        paras: [
          stem.loveFix,
          `여기에 ${dominant} 기운이 ${sc[dominant] || 0}개. 이 기운의 연애 방식이 그대로 겹칩니다 — ${ss.love}`,
          rel.형.length
            ? `원국에 ${rel.형.join(', ')} 형이 있어서 가까운 사이에서 말이 꼬이는 일이 생깁니다. 특히 ${genderM ? '연인' : '연인'}과의 약속 시간, 돈 문제에서 작은 오해가 커지기 쉽습니다.`
            : `원국에 형이 겹치지 않아 관계가 크게 틀어지는 일은 드뭅니다. 대신 서운함을 쌓아두는 습관이 더 위험합니다.`
        ],
        tip: `싸움이 길어지면 그날은 결론을 내지 마세요. ${pick(rng, ['다음 날 아침에 다시 말하면 절반은 풀립니다.', '한 시간 자고 나서 말하면 대화가 완전히 달라집니다.', '"힘들었겠다" 한마디가 결론보다 먼저입니다.'])}`
      },
      {
        t: '④ 찰떡궁합 — 어떤 사람과 잘 맞나',
        sub: `일간 ${chart.dayGan} · 상생 방향 ${EL_NAME[dayEl]} → ${EL_NAME[SAENG[dayEl]]}`,
        paras: [
          `이 사주와 기운이 잘 통하는 일간은 ${partnerStems.join('·')}입니다. ${EL_NAME[dayEl]} 일간에게 ${josa(EL_NAME[SAENG[dayEl]], '과와')} ${josa(EL_NAME[PRODUCER[dayEl]], '은는')} 각각 "내가 키워주는 쪽"과 "나를 키워주는 쪽"이라, 함께 있으면 서로의 빈 곳이 채워집니다.`,
          `특히 ${STEMS_BY_EL[PRODUCER[dayEl]].join('·')} 일간은 이 사주에게 가장 편한 상대입니다. 내가 애쓰지 않아도 기운이 채워지니까요. 반대로 ${STEMS_BY_EL[GEUK[dayEl]].join('·')} 일간은 끌리지만 부딪히는 지점이 분명해서, 서로의 역할을 정해두지 않으면 오래가기 어렵습니다.`,
          `지지로는 ${branch.spouseLook.split('.')[0]} 분위기의 사람이 생활 리듬이 잘 맞습니다.`
        ],
        tip: `궁합은 점수보다 "역할"입니다. 누가 무엇을 결정하고 누가 무엇을 참는지 정해두면, 상극 조합도 오래 갑니다.`
      },
      {
        t: '⑤ 결혼·장기 연애 타이밍',
        sub: timing.length ? `${timing.map(t => t.year).join(' · ')}년` : '대운 흐름 기준',
        paras: [
          timing.length
            ? `${genderM ? '정재' : '정관'}가 들어오는 해가 ${timing.map(t => `${t.year}년(${t.gz})`).join(', ')}입니다. 이 시기는 인연이 진지해지는 때예요. 반드시 그해에 결혼한다는 뜻은 아니지만, 관계를 다음 단계로 올리기 좋은 문이 열립니다.`
            : `향후 10년 안에 ${genderM ? '정재' : '정관'}가 뚜렷하게 들어오는 해가 없습니다. 이 경우 대운의 흐름을 보세요 — 결혼은 세운보다 대운에서 결정되는 경우가 많습니다.`,
          daeunLove.length
            ? `대운으로는 ${daeunLove.map(d => `${d.startAge}~${d.endAge}세 ${d.gz} ${d.sipsung} 대운`).join(', ')}이 인연과 가정에 힘이 실리는 구간입니다. ${daeunLove[0].sipsung === '정관' || daeunLove[0].sipsung === '정재' ? '이 시기에 만난 사람은 오래 갈 확률이 높습니다.' : '이 시기에는 감정보다 조건과 생활이 맞는 사람을 보세요.'}`
            : '대운에서도 인연성이 두드러지지 않아, 스스로 관계를 만들어가는 쪽이 빠릅니다.',
          `2027 정미년은 ${relationLine(y27.relations) || '일지와 특별한 합충이 없어'} 관계의 큰 변화보다는 현재 관계의 온도를 확인하는 해입니다.`
        ],
        tip: `결혼을 서두를 필요는 없지만, 인연이 보이면 "지금은 아니야"를 세 번 반복하지 마세요. 이 사주의 인연은 세 번째에 조용히 사라집니다.`
      }
    ],
    spouse
  };

  /* ---------- 4. 재물·투자 ---------- */
  const moneyLeak2 = bi >= 2
    ? '비겁이 강해서 사람과 돈이 얽히는 지출(모임·보증·대여)이 새는 구멍입니다.'
    : inSeong >= 2
      ? '인성이 강해서 배움·자격·정보에 쓰는 돈이 새는 구멍입니다. 좋은 투자이지만 성과를 확인하지 않으면 소비가 됩니다.'
      : sik >= 2
        ? '식상이 강해서 취미·식비·콘텐츠 구독처럼 즐거움에 쓰는 돈이 새는 구멍입니다.'
        : '지출이 한 곳에 몰리지 않고 조금씩 새는 타입입니다. 고정지출 점검이 가장 효과적입니다.';

  const CL = (v, a, b) => Math.max(a, Math.min(b, v));
  const moneyFit = [
    { k: '월급·계약형', d: '정해진 수입을 꾸준히 쌓는 방식', v: CL(48 + (sc['정재'] || 0) * 13 + gwan * 4 - (sc['편재'] || 0) * 3, 25, 95) },
    { k: '사업·영업형', d: '내 판을 키워 크게 버는 방식', v: CL(44 + (sc['편재'] || 0) * 13 + sik * 5 + bi * 2, 25, 95) },
    { k: '투자·금융형', d: '흐름을 읽고 자산을 굴리는 방식', v: CL(38 + (sc['편재'] || 0) * 9 + inSeong * 4 + (cnt['수'] || 0) * 4, 25, 95) },
    { k: '부동산·실물형', d: '눈에 보이는 자산을 오래 모으는 방식', v: CL(34 + (sc['정재'] || 0) * 8 + (cnt['토'] || 0) * 7 + (sc['편인'] || 0) * 3, 25, 95) }
  ].sort((a, b) => b.v - a.v);

  const money = {
    lead: `재성 ${jae}개 · 식상 ${sik}개. ${jae >= 2 ? '버는 힘과 굴리는 힘이 같이 있는 사주입니다.' : jae === 1 ? '버는 힘은 있는데 굴리는 구조를 만들어야 남는 사주입니다.' : '돈을 쫓기보다 잘하는 일에 몰입할 때 돈이 따라오는 사주입니다.'}`,
    callout: { t: '돈의 구조 한 줄', b: `${stem.moneyIn.split('.')[0]}. 반대로 ${stem.moneyLeak.split('.')[0]}. 이 두 개를 같이 관리하는 게 이 사주 재테크의 전부입니다.` },
    blocks: [
      {
        t: '① 돈이 붙는 방식 — 어디서 돈이 나오는가',
        sub: `재성 ${jae}개 (정재 ${sc['정재'] || 0} · 편재 ${sc['편재'] || 0}) · 식상 ${sik}개`,
        paras: [
          stem.moneyIn,
          `${(sc['정재'] || 0) >= (sc['편재'] || 0) ? '정재가 중심이라 월급·적립·계약처럼 정해진 돈이 잘 붙습니다. 꾸준함이 이 사주의 승률입니다.' : '편재가 중심이라 크게 벌고 크게 쓰는 흐름입니다. 손익을 기록하지 않으면 남는 게 없어요.'} ${sik >= 1 ? `식상이 ${sik}개 있어 내 재주로 돈을 만드는 힘도 좋습니다. 기술·콘텐츠·영업처럼 내 손에서 나온 결과물이 수입이 됩니다.` : '식상이 약해 재주를 돈으로 바꾸는 데 시간이 걸립니다. 대신 한 우물을 오래 파면 그게 무기가 됩니다.'}`,
          `${strength.strong ? '신강한 사주라 재성을 감당할 힘이 있습니다. 기회가 오면 키울 수 있지만, 지킬 장치(비상금·보험)를 먼저 만드세요.' : '신약한 사주라 재성이 많아지면 오히려 돈에 끌려다닙니다. 수입이 늘면 먼저 체력을 회복하세요.'}`
        ],
        tip: `${yongEl} 기운이 이 사주의 재물 열쇠입니다. ${LUCK_EL[yongEl].place}에서 사람을 만나면 돈 이야기가 자연스럽게 붙습니다.`
      },
      {
        t: '② 돈이 새는 구멍 — 여기서 반드시 샌다',
        sub: `비겁 ${bi} · 인성 ${inSeong} · 식상 ${sik}`,
        paras: [
          stem.moneyLeak,
          moneyLeak2,
          `연 단위로 보면 큰 지출은 대개 ${['명절·연말', '이사·차량', '사람 경조사'][Math.floor(rng() * 3)]} 쪽에서 발생합니다. 이 시기의 지출을 미리 예산으로 묶어두면 새는 돈의 절반이 막힙니다.`
        ],
        tip: `통장을 셋으로 나누세요 — 고정지출 / 생활비 / 손대지 않는 비상금. 이 사주는 구조만 만들면 새는 돈이 눈에 보입니다.`
      },
      {
        t: '③ 재물 그릇을 키우는 전략',
        sub: `${report.brief.moneyGrade} · ${report.brief.moneyScore}점`,
        paras: [
          stem.moneyGrow,
          report.brief.moneyScore >= 75
            ? '재물 그릇이 넉넉한 편입니다. 기회가 오면 크게 키울 수 있지만, 그 전에 지킬 장치를 만드는 게 순서입니다. 비상금 6개월치, 보험, 부채 비율 — 이 세 개가 준비되면 그릇이 실제로 커집니다.'
            : report.brief.moneyScore >= 60
              ? '한 번에 크게 보기보다 매달 같은 금액을 자동이체로 쌓는 방식이 승률이 높습니다. 3년만 유지하면 그릇의 크기가 달라집니다.'
              : '작은 돈을 모으는 감각은 좋습니다. 다만 큰 결단을 미루면 기회도 같이 미뤄집니다. 1년에 한 번은 과감한 결정을 하세요.',
          `지금 ${cur.sipsung} 대운에서는 ${['수입원을 늘리는 것보다 하나를 깊게 파는 것', '버는 것보다 지키는 것', '사람을 통해 기회를 얻는 것'][Math.floor(rng() * 3)]}이 우선입니다.`
        ],
        tip: `올해 목표를 "얼마 벌기"가 아니라 "얼마 남기기"로 바꿔보세요. 이 사주는 남기는 구조를 만들 때 그릇이 커집니다.`
      },
      {
        t: '④ 절대 피해야 할 금전 실수',
        sub: `재성 ${jae} · ${strength.strong ? '신강' : '신약'}`,
        paras: [
          stem.mistake,
          jae === 0
            ? '특히 "잘하는 일이 돈이 된다"는 확신만 믿고 준비 없이 뛰어드는 것을 조심하세요. 재성이 없는 사주는 시장 검증을 반드시 거쳐야 합니다.'
            : '특히 지인 보증과 레버리지는 이 사주 재물의 두 가지 급소입니다. 둘 중 하나만 피해도 10년이 달라집니다.',
          `2027년 ${y27.sipsung} 기운에서는 ${['큰 지출보다 현금흐름 관리', '투자보다 수입 구조 정리', '새 투자보다 기존 자산 점검'][Math.floor(rng() * 3)]}이 맞습니다.`
        ],
        tip: `10만 원이 넘는 충동 결제는 장바구니에 24시간 두세요. 이 사주의 손실은 대부분 그 하루를 참지 못해서 생깁니다.`
      }
    ],
    fit: moneyFit
  };

  /* ---------- 5. 직장·커리어 ---------- */
  const nowYr = new Date().getFullYear();
  const moveWindow = chart.daeun.list.filter(d => d.endYear >= nowYr && ['편관', '상관', '비견', '편재'].includes(d.sipsung)).slice(0, 2);
  const work = {
    lead: `관성 ${gwan}개 · 인성 ${inSeong}개 · ${dominant} ${sc[dominant] || 0}개. ${gwan >= 2 ? '조직에서 자리를 잡는 힘이 좋은 사주입니다.' : gwan === 1 ? '평가받는 자리에서 강하고, 자율이 큰 자리에서는 힘이 반감되는 사주입니다.' : '정해진 틀보다 내 방식이 편한 사주입니다.'}`,
    callout: { t: '커리어 한 줄', b: `${stem.role} 일하는 방식은 이렇습니다 — ${SIPSUNG_DEEP[dominant] ? SIPSUNG_DEEP[dominant].team : '한 우물을 파는 쪽이 맞습니다.'}` },
    blocks: [
      {
        t: '① 천직 — 어울리는 직무 TOP 5',
        sub: `${stemHan} 일간 · ${dominant} 중심`,
        paras: [
          `${stem.industry} 쪽에서 가장 오래 갑니다. 직무 이름보다 중요한 건 "무엇을 다루는가"인데, 이 사주는 ${EL_NAME[dayEl]}의 성질을 쓰는 일에서 힘을 덜 들이고 오래 갈 수 있습니다.`
        ],
        jobs: stem.jobs,
        tip: `위 5개 중 지금 하는 일과 가장 가까운 것 하나를 골라, 그 안에서 ${dominant} 기운을 쓰는 업무를 하나 더 맡아보세요.`
      },
      {
        t: '② 조직 내 최적 포지션',
        sub: `관성 ${gwan} · 인성 ${inSeong}`,
        paras: [
          `${stem.role}`,
          `${ss.team}`,
          `${gwan >= 2 ? '관성이 받쳐주니 직함과 책임을 갖는 자리가 어울립니다. 다만 권한 없는 책임은 가장 빨리 지치게 합니다.' : '관성이 약해 직함보다 실력으로 인정받는 자리가 편합니다. "전문가 트랙"이 있는 조직을 고르세요.'}`
        ],
        tip: `이 사주의 이름표를 한 문장으로 만들어 두세요. "저는 OO을 OO하게 만드는 사람입니다." 이 문장이 평가의 기준이 됩니다.`
      },
      {
        t: '③ 상사·후배와의 관계 법칙',
        sub: `${stem.boss.split('.')[0]}`,
        paras: [
          stem.boss,
          stem.junior,
          `원국에 ${rel.충.length ? `${rel.충.join(', ')} 충이 있어 상하 관계에서 말이 꼬이기 쉽습니다` : '큰 충이 없어 상하 관계는 대체로 무난합니다'}. ${dominant === '상관' || dominant === '편관' ? '특히 윗사람에게 맞서는 순간이 오면, 그 자리에서 이기지 말고 문서로 남기세요.' : '서운한 일은 그 자리에서 짧게 말하는 편이 오래 갑니다.'}`
        ],
        tip: `상사에게는 "결과 + 다음 계획"을 한 번에 보고하세요. 이 사주는 과정을 설명하지 않아서 평가에서 손해를 봅니다.`
      },
      {
        t: '④ 이직·독립이 유리한 타이밍',
        sub: moveWindow.length ? moveWindow.map(d => `${d.startAge}~${d.endAge}세`).join(' · ') : '현재 대운 기준',
        paras: [
          stem.move,
          moveWindow.length
            ? `대운으로 보면 ${moveWindow.map(d => `${d.startAge}~${d.endAge}세 ${d.gz} ${d.sipsung} 대운`).join(', ')}에 움직임이 생깁니다. ${moveWindow[0].sipsung === '편관' || moveWindow[0].sipsung === '상관' ? '이 구간은 조직과 부딪히기 쉬워 이직·독립 결정이 실제로 나옵니다. 준비된 상태에서 움직이면 크게 성장합니다.' : '이 구간은 내 이름으로 무언가를 시작하기 좋은 때입니다.'}`
            : '향후 대운에서 큰 이동 신호가 약합니다. 지금 자리에서 전문성을 쌓는 쪽이 유리합니다.',
          `이직은 "지금이 싫어서"가 아니라 "다음이 보여서" 하세요. 이 사주는 감정적 이직 후에 회복이 오래 걸립니다.`
        ],
        tip: `독립을 생각한다면 부업으로 먼저 3개월 테스트하세요. 이 사주는 준비된 독립에서만 이깁니다.`
      }
    ]
  };

  /* ---------- 6. 건강 & 개운 ---------- */
  const luck = LUCK_EL[yongEl];
  const weakLuck = LUCK_EL[weakEl];
  const health = {
    lead: `오행 ${['목', '화', '토', '금', '수'].map(k => `${k}${cnt[k]}`).join(' · ')} (총 ${total}자). ${EL_KOR[strongEl]}가 넘치고 ${EL_KOR[weakEl]}가 모자란 구조라, 몸도 그쪽으로 먼저 신호를 보냅니다.`,
    callout: { t: '건강의 핵심', b: `${strongEl} 과다가 ${['간·눈', '심장·수면', '위·소화', '폐·피부', '신장·허리'][['목', '화', '토', '금', '수'].indexOf(strongEl)]}에 부담을 주고, ${weakEl} 부족이 만성 피로로 옵니다. 둘은 같은 뿌리에서 나옵니다.` },
    blocks: [
      {
        t: '① 타고난 취약 부위',
        sub: `${strongEl} ${cnt[strongEl]}개 · ${weakEl} ${cnt[weakEl]}개${missing.length ? ` · ${missing.join('·')} 없음` : ''}`,
        paras: [
          stem.health,
          `일지 쪽에서는 이렇게 말합니다 — ${branch.health}`,
          `${EL_KOR[strongEl]}가 ${cnt[strongEl]}개로 가장 많아 ${['간·담', '심장·혈압', '위·비장', '폐·기관지', '신장·방광'][['목', '화', '토', '금', '수'].indexOf(strongEl)]} 쪽에 부담이 갑니다. ${weakEl} 부족은 ${['결단·눈', '열정·수면', '중심·소화', '마무리·피부', '지혜·허리'][['목', '화', '토', '금', '수'].indexOf(weakEl)]} 쪽으로 나타납니다.`
        ],
        tip: `${josa(weakLuck.food, '을를')} 식탁에 자주 올리세요. 이 사주는 영양제보다 식사로 채우는 쪽이 잘 맞습니다.`
      },
      {
        t: '② 지금 몸이 보내는 신호',
        sub: `${rel.충.length ? `원국 충 ${rel.충.length}개` : '충 없음'} · ${strength.strong ? '신강' : '신약'} ${flow}%`,
        paras: [
          rel.충.length >= 2
            ? `원국에 충이 ${rel.충.length}개 겹쳐 있습니다. 충은 몸에서 "갑자기"로 나타나서, 잠을 줄인 다음 날이나 무리한 일정 뒤에 컨디션이 급격히 떨어집니다.`
            : `원국 충이 많지 않아 급성으로 무너지는 일은 적습니다. 대신 ${dominant} 기운이 과해질 때 만성 피로가 쌓입니다.`,
          `${strength.strong ? '신강' : '신약'} ${flow}%는 체력의 바닥이 ${strength.strong ? '단단한 대신 회복이 느리다' : '얇은 대신 회복이 빠르다'}는 뜻입니다. ${strength.strong ? '무리한 운동보다 수면을 먼저 지키세요.' : '짧게 자주 쉬는 쪽이 오래 갑니다.'}`,
          `2027년 ${y27.sipsung} 기운이 들어오는 해는 ${['체력 관리가 곧 성적이 되는 해', '잔병이 잦아질 수 있는 해', '루틴을 만들면 크게 좋아지는 해'][Math.floor(rng() * 3)]}입니다.`
        ],
        tip: `잠은 7시간, 물은 1.5L, 아침 햇빛 10분. 이 세 개만 3주 지켜보세요. 이 사주의 컨디션은 대개 여기서 회복됩니다.`
      },
      {
        t: '③ 오행 처방 — 과한 기운 덜어내기',
        sub: `${strongEl} ${cnt[strongEl]}개 → 덜어내기`,
        paras: [
          `${strongEl} 기운이 넘치면 ${['생각과 추진이 앞서 조급해집니다. 새벽 술과 늦은 밤 화면이 간을 갑니다.', '열이 위로 뜨고 잠이 얕아집니다. 저녁 카페인과 늦은 운동을 줄이세요.', '생각이 많아지고 소화가 더뎌집니다. 야식과 과한 단 음식이 독입니다.', '결벽과 예민함이 올라가고 피부가 건조해집니다. 지나친 정리에 힘을 빼세요.', '생각이 많고 두려움이 커집니다. 밤새 생각하는 습관을 줄이세요.'][['목', '화', '토', '금', '수'].indexOf(strongEl)]}`,
          `${josa(LUCK_EL[strongEl].avoid, '을를')} 피하세요. 이 사주 건강의 8할은 "덜어내기"입니다.`
        ],
        tip: `일주일에 하루는 ${strongEl} 기운을 쓰지 않는 날로 정하세요. 술·야근·화면을 모두 줄이는 날입니다.`
      },
      {
        t: '④ 개운 루틴 — 매일 10분',
        sub: `${yongEl} 보강 · ${luck.time}`,
        routine: [
          { t: '아침', d: `${luck.habit} — 이 사주의 하루를 여는 스위치입니다.` },
          { t: '낮', d: `${josa(luck.food, '을를')} 한 끼에 넣고, 15분은 밖에서 걷습니다.` },
          { t: '저녁', d: `${luck.avoid}를 피하고, 잠들기 30분 전에는 화면을 끄세요.` }
        ],
        paras: [
          `기운이 부족한 ${josa(weakEl, '은는')} ${weakLuck.habit}로 채웁니다.`,
          `용신 방향은 ${yongEl}입니다. ${luck.dir} 방향의 ${luck.place}에 자주 가면 기운이 회복됩니다.`
        ],
        tip: `3주만 해보세요. 이 사주는 루틴이 몸에 붙는 순간 컨디션이 계단식으로 올라갑니다.`
      }
    ]
  };

  const luckCards = {
    element: yongEl,
    title: `${yongEl} 기운으로 채우는 나만의 개운법`,
    lead: `이 사주는 ${josa(weakEl, '이가')} ${cnt[weakEl]}개로 가장 적고, ${josa(strongEl, '이가')} ${cnt[strongEl]}개로 넘칩니다. 그래서 개운의 방향은 "${josa(strongEl, '을를')} 덜어내고 ${josa(yongEl, '을를')} 채우는 것"입니다.`,
    items: [
      { icon: '🎨', label: '행운의 색', value: luck.color, note: `${luck.hex} 계열 소품이 좋습니다`, hex: luck.hex },
      { icon: '🔢', label: '행운의 숫자', value: luck.num, note: '비밀번호·좌석·금액에 활용' },
      { icon: '🧭', label: '행운의 방위', value: luck.dir, note: `${luck.time}에 특히 좋습니다` },
      { icon: '📍', label: '추천 장소', value: luck.place, note: '주 1회 이상' },
      { icon: '🌿', label: '추천 취미', value: luck.hobby, note: '기운을 채우는 활동' },
      { icon: '🚫', label: '피할 습관', value: luck.avoid, note: '이 사주 최대의 소모' }
    ]
  };

  /* ---------- 7. 향후 5년 연운 ---------- */
  const years = [];
  for (let y = 2027; y <= 2031; y++) {
    const gz = yearGanzhi(y);
    const sp = sipsungOf(chart.dayGan, gz[0]);
    const spZhi = sipsungOf(chart.dayGan, gz[1]);
    let s = 64;
    if (['정재', '편재', '식신', '정관'].includes(sp)) s += 8;
    if (['편관', '상관'].includes(sp)) s -= strength.strong ? 2 : 6;
    if (sp === dominant) s += 4;
    if (pairIn(HAP6, chart.dayZhi, gz[1])) s += 5;
    if (pairIn(CHUNG, chart.dayZhi, gz[1])) s -= 7;
    s += (seededRandom(hashStr(gz + chart.ilju + y))() * 6 - 3);
    s = Math.max(48, Math.min(94, Math.round(s)));
    years.push({
      year: y, gz, sipsung: sp, sipsungZhi: spZhi, score: s,
      theme: YEAR_SHORT[sp] || '흐름이 바뀌는 해',
      line: `${gz}년 · ${sp} 기운. ${YEAR_ADVICE[sp]}${pairIn(HAP6, chart.dayZhi, gz[1]) ? ` 일지와 ${ZHI_KOR[chart.dayZhi]}·${ZHI_KOR[gz[1]]} 육합이라 사람 인연이 부드럽습니다.` : pairIn(CHUNG, chart.dayZhi, gz[1]) ? ` 일지와 ${ZHI_KOR[chart.dayZhi]}·${ZHI_KOR[gz[1]]} 충이라 이동·변동이 생기기 쉽습니다.` : ''}`
    });
  }

  /* ---------- 8. 2027 월별 심층 ---------- */
  const baseMonths = report.paid.months;
  const months = baseMonths.map((m, i) => {
    const d = MONTH_DEEP[m.sipsung] || MONTH_DEEP['비견'];
    const raw = chart.months2027[i];
    const line = relationLine(raw.relations);
    const sc0 = m.score;
    return {
      month: m.month, gz: m.gz, sipsung: m.sipsung, score: sc0,
      keyword: m.keyword, title: m.title,
      total: `${d.summary} ${line}`.trim(),
      money: d.money,
      work: d.work,
      love: d.love,
      tip: d.tip,
      warn: d.warn,
      band: sc0 >= 78 ? '최고의 달' : sc0 >= 70 ? '좋은 달' : sc0 >= 62 ? '무난한 달' : '조심할 달'
    };
  });

  /* ---------- 9. 대운 심층 + 재산 그래프 ---------- */
  const daeun = chart.daeun.list.slice(0, 6).map((d, i) => {
    const deep = DAEUN_DEEP[d.sipsung] || DAEUN_DEEP['비견'];
    let w = 50;
    if (['정재', '편재'].includes(d.sipsung)) w += 18;
    if (['식신', '정관'].includes(d.sipsung)) w += 12;
    if (['비견', '편재'].includes(d.sipsung)) w += 4;
    if (['겁재', '편관'].includes(d.sipsung)) w -= 8;
    if (['편인', '상관'].includes(d.sipsung)) w -= 4;
    if (d.gan === chart.dayGan) w += 3;
    w += Math.round((seededRandom(hashStr(d.gz + chart.ilju + 'w'))() * 14) - 7);
    w = Math.max(22, Math.min(96, w));
    return {
      ...d, ...deep, wealth: w,
      title: `${d.gz} 대운 · ${d.startAge}~${d.endAge}세 (${d.startYear}~${d.endYear})`,
      now: d.startYear === cur.startYear
    };
  });
  const peak = daeun.reduce((a, b) => (a.wealth >= b.wealth ? a : b));

  return {
    summary, personality, love, money, work, health, luck: luckCards,
    years, months, daeun,
    wealthPeak: { age: `${peak.startAge}~${peak.endAge}세`, year: `${peak.startYear}년`, label: peak.theme },
    partnerStems,
    spouseEl,
    yongEl,
    weakEl,
    strongEl
  };
}
