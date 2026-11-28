/**
 * saju-storytoon.js — 「사주각(四柱閣)」 초장편 연속 웹툰 생성기 (v8)
 *
 * v7의 45컷 고정 뼈대를 85~89컷으로 늘리고, 사주에 따라 **사건·갈등·대사 자체**가
 * 갈라지도록 다시 짰습니다.
 *
 *  - 프롤로그 + 제1~6잔 + 에피소드마다 컷 수를 2배 이상 늘려 한 컷에 1~2문장만.
 *  - 차의 종류·찻잔의 환상·첫 사건·팩폭·개운 처방·엔딩이 일간(10)×일지(12)×일주(60)
 *    ×주도 십성(5군)×신강신약×조후(4계절)×대운·세운으로 갈립니다.
 *    (분기 재료는 saju-toon-v8-data.js)
 *  - 컷 스키마는 v7과 동일해서 기존 뷰어(app.js)가 그대로 렌더링합니다.
 *  - AI 대본(aiClient)도 같은 스키마로 돌려받아 이 뷰어에 그대로 꽂힙니다.
 */
import { STEMS, BRANCHES, ILJU } from './saju-data.js';
import { GAN_KOR, yearGanzhi, sipsungOf, seededRandom, hashStr } from './saju-engine.js';
import { SIPSUNG_FLOW } from './saju-text.js';
import { ILGAN_DEEP, BRANCH_DEEP, SPOUSE_EL, SIPSUNG_DEEP } from './saju-deep-data.js';
import {
  TEA_STEM, TEA_SEASON, TEA_GROUP, VISION, STEM_VOICE, BRANCH_SCENE,
  ILJU_SEED, DAEUN_EVENT, SEUN_EVENT, ROUTE, HEALTH_ROUTE, ENDING_ROUTE
} from './saju-toon-v8-data.js';

const SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
const GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
const PRODUCER = { 목: '수', 화: '목', 토: '화', 금: '토', 수: '금' };
const EL_NAME = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
const SEASON4 = { 寅: '봄', 卯: '봄', 辰: '봄', 巳: '여름', 午: '여름', 未: '여름', 申: '가을', 酉: '가을', 戌: '가을', 亥: '겨울', 子: '겨울', 丑: '겨울' };
const GROUP = {
  비견: '비견', 겁재: '비견', 식신: '식상', 상관: '식상',
  편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성'
};
const clamp = (v, a = 30, b = 96) => Math.max(a, Math.min(b, Math.round(v)));

/* 잔의 이름 — 이야기의 일곱 장 */
const CUPS = {
  prologue: { no: '첫 번째 밤', name: '문이 열리는 시간', taste: '아직 아무 맛도 없다' },
  ep1: { no: '제1잔', name: '쓴맛 — 두 개의 얼굴', taste: '쓴맛' },
  ep2: { no: '제2잔', name: '붉은맛 — 인연의 실', taste: '붉고 비릿한 맛' },
  ep3: { no: '제3잔', name: '단맛 — 황금의 지도', taste: '달고 위험한 맛' },
  ep4: { no: '제4잔', name: '화약 맛 — 전장과 무기', taste: '화약 냄새가 나는 맛' },
  ep5: { no: '제5잔', name: '약 맛 — 몸이 보내는 편지', taste: '쓰고 따뜻한 맛' },
  ep6: { no: '마지막 잔', name: '시간 맛 — 새벽이 오는 소리', taste: '아무 맛도 나지 않는다' }
};

const IMG = 'assets/img/toon/';

/* ============================================================
   메인
   ============================================================ */
export function buildStorytoon(chart, report, score, deep) {
  const rng = seededRandom(hashStr(`${chart.ilju}${chart.meta.solar}${chart.meta.solarTime}v8`));
  const meta = chart.meta;
  const stem = STEMS.find(s => s.han === chart.dayGan) || STEMS[0];
  const branch = BRANCHES.find(b => b.han === chart.dayZhi) || BRANCHES[0];
  const branchDeep = BRANCH_DEEP[chart.dayZhi] || BRANCH_DEEP['子'];
  const ilju = ILJU[chart.ilju] || { line: '', shadow: '', love: '' };
  const seed = ILJU_SEED[chart.ilju] || { s: ilju.line, d: ilju.shadow };
  const dayEl = stem.el;
  const v = STEM_VOICE[chart.dayGan] || STEM_VOICE['甲'];
  const sc = chart.sipsungCount;
  const cnt = chart.ohaeng.count;
  const sorted = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  const dominant = sorted[0] ? sorted[0][0] : '비견';
  const grp = GROUP[dominant] || '비견';
  const isStrong = (report.brief.strength || '').includes('신강');
  const cur = chart.daeun.current;
  const daeunGrp = GROUP[cur.sipsung] || '비견';
  const y27 = chart.seun.find(s => s.year === 2027) || chart.seun[1];
  const flow27 = SIPSUNG_FLOW[y27.sipsung] || SIPSUNG_FLOW['비견'];
  const name = meta.name || '';
  const genderM = meta.gender === 'M';
  const hour = meta.solarTime ? Number(meta.solarTime.slice(0, 2)) : 12;
  const jae = (sc['정재'] || 0) + (sc['편재'] || 0);
  const gwan = (sc['정관'] || 0) + (sc['편관'] || 0);
  const inSeong = (sc['정인'] || 0) + (sc['편인'] || 0);
  const sik = (sc['식신'] || 0) + (sc['상관'] || 0);
  const bi = (sc['비견'] || 0) + (sc['겁재'] || 0);
  const spouseCnt = genderM ? jae : gwan;
  const spouseEl = genderM ? GEUK[dayEl] : (Object.keys(GEUK).find(k => GEUK[k] === dayEl) || '목');
  const waitEl = dayEl;
  const season = SEASON4[chart.pillars[1].zhi] || '봄';
  const seasonInfo = TEA_SEASON[season];
  const teaBase = TEA_STEM[chart.dayGan] || TEA_STEM['甲'];
  const tea2 = TEA_GROUP[grp] || TEA_GROUP['비견'];
  const teaName = teaBase.name;
  const vision = VISION[grp] || VISION['비견'];
  const scene = BRANCH_SCENE[chart.dayZhi] || BRANCH_SCENE['子'];
  const ss = SIPSUNG_DEEP[dominant] || { team: '', stress: '', love: '', fix: '', cheat: '', poison: '' };
  const strengthPct = deep && deep.summary ? (deep.summary.metrics.find(m => m.k === '신강·신약')?.v || '') : '';
  const flowPct = Math.round(Number(String(strengthPct).replace(/[^0-9]/g, '')) || 0);
  const moneyScore = report.brief.moneyScore;
  const sinsalNames = [...new Set(chart.sinsal.map(s => s.name))];
  const loveStar = sinsalNames.filter(n => n === '도화' || n === '홍염');
  const noble = sinsalNames.filter(n => n === '천을귀인' || n === '천덕귀인' || n === '월덕귀인');
  const loveLabel = loveStar.length ? loveStar.join('·') : '무도화';
  const strengthLabel = isStrong ? '신강' : '신약';
  const timeKnown = meta.timeKnown !== false;
  const animal = branch.animal;
  const weakEl = deep.weakEl || chart.ohaeng.weakest || '토';
  const yongEl = deep.yongEl || (isStrong ? SAENG[dayEl] : PRODUCER[dayEl]);
  const daeunInfo = DAEUN_EVENT[cur.sipsung] || DAEUN_EVENT['비견'];
  const seunLine = SEUN_EVENT[y27.sipsung] || '';

  /* ---------- 결혼 타이밍 ---------- */
  const timingYears = [];
  for (let y = 2027; y <= 2036; y++) {
    const gz = yearGanzhi(y);
    const sp = sipsungOf(chart.dayGan, gz[0]);
    if (genderM ? sp === '정재' : sp === '정관') timingYears.push({ year: y, gz, sp });
  }

  /* ---------- 이직/이동 창 ---------- */
  const nowYr = new Date().getFullYear();
  const moveWindow = chart.daeun.list.filter(d => d.endYear >= nowYr && ['편관', '상관', '비견', '편재'].includes(d.sipsung)).slice(0, 2);

  /* ==========================================================
     공통 헬퍼
     ========================================================== */
  let cutNo = 0;
  const C = (o) => ({
    img: IMG + o.img + '.webp', imgPos: o.pos || o.imgPos || '50% 40%',
    H: o.H || 'tall', imgAlt: o.imgAlt || '',
    narr: o.narr ? [o.narr] : [], b: (o.b || []).slice(0, 2),
    aside: o.aside || '', sfx: o.sfx || null,
    card: o.card || null, choice: o.choice || null,
    share: o.share || '', gap: o.gap || '', dark: !!o.dark, badge: o.badge || ''
  });

  /* 카드·선택지 만들기 (v7 로직 유지, 문구는 v8 데이터로) */
  const rankOf = (obj, key) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(e => e[0]).indexOf(key);
  const verdictOf = (obj, key) => {
    const r = rankOf(obj, key);
    return r === 0 ? { tone: 'good', text: '본능적으로 정답을 아네?' }
      : r === 2 ? { tone: 'bad', text: '너 사주엔 그거 완전 독이야!' }
        : { tone: 'mid', text: '반은 약, 반은 독이야.' };
  };

  const loveScores = {
    rush: clamp(40 + (isStrong ? 20 : 0) + (['비견', '식상'].includes(grp) ? 18 : 0) + loveStar.length * 8 + (spouseCnt >= 2 ? 6 : 0)),
    cool: clamp(40 + (['인성', '관성'].includes(grp) ? 18 : 0) + (spouseCnt === 1 ? 10 : 0) + (isStrong ? 4 : 0)),
    watch: clamp(40 + (!isStrong ? 20 : 0) + (['관성', '인성', '재성'].includes(grp) ? 14 : 0) + (spouseCnt === 0 ? 8 : 0) + (loveStar.length ? 0 : 6))
  };
  const fitV = (k) => ((deep.money.fit.find(f => f.k === k) || { v: 50 }).v);
  const mScores = {
    safe: clamp(38 + (sc['정재'] || 0) * 14 + fitV('월급·계약형') * 0.26 + (sc['편재'] || 0) * 2),
    invest: clamp(36 + (sc['편재'] || 0) * 13 + fitV('투자·금융형') * 0.3 + (cnt['수'] || 0) * 4),
    biz: clamp(34 + sik * 10 + fitV('사업·영업형') * 0.3 + (sc['편인'] || 0) * 4)
  };
  const rankTxt = (obj, key, good, mid, bad) => rankOf(obj, key) === 0 ? good : rankOf(obj, key) === 2 ? bad : mid;

  const loveVerdict = {
    rush: rankTxt(loveScores, 'rush',
      `${strengthLabel}에 ${dominant} ${sc[dominant] || 0}개. 네 직진은 사람을 끌어당기는 힘이야. 다만 3일 안에 말해.`,
      `직진이 틀린 건 아니야. 네 사주는 '한 번 확인하고 들어가는' 쪽이 승률이 높아.`,
      `${strengthLabel}에 ${dominant} ${sc[dominant] || 0}개인 네가 직진하면, 상대는 부담이고 너는 상처야.`),
    cool: rankTxt(loveScores, 'cool',
      `쿨한 척이 아니라 여유가 정답인 사주야. 배우자성 ${spouseCnt}개는 확인하는 사이에 와.`,
      `쿨한 척 반, 표현 반. 네 사주는 표현을 아끼면 오해로 돌아와.`,
      `쿨한 척은 네 사주에서 포기로 보여. 상대는 식은 줄 알고, 너는 아무것도 안 한 채 끝나.`),
    watch: rankTxt(loveScores, 'watch',
      `눈치 보는 게 아니라 재는 거야. 네 사주는 한 번 확인하고 들어갈 때 오래 가.`,
      `눈치는 좋아. 근데 눈치로 시작해서 눈치로 끝나는 걸 조심해.`,
      `재기만 하다가 끝나. ${loveLabel}에 ${dominant} 기운까지 있는데, 네 인연은 결정에서 시작돼.`)
  };
  const loveMe = {
    rush: '먼저 말하면 지는 줄 알았는데… 그게 아니었네요.',
    cool: '쿨한 척하다 놓친 적, 한두 번이 아닙니다.',
    watch: '재다가 타이밍 놓치는 거… 저도 알아요.'
  };
  const loveAct = {
    rush: ['좋아하면 3일 안에 한 번은 말로 표현하기', `상대는 ${SPOUSE_EL[spouseEl].vibe} 쪽이 잘 맞아`, '답이 늦으면 재지 말고 한 번 더 물어보기'],
    cool: ['연락을 끊는 대신, 하루 한 번은 먼저 보내기', `배우자성 ${spouseCnt}개 — 인연은 확인에서 시작`, '서운하면 그날 안에 짧게 말하기'],
    watch: ['마음이 60%면 한 번 표현하고 반응 보기', '재는 기간을 2주로 정해두기', `결혼 타이밍: ${timingYears.slice(0, 3).map(t => t.year).join(' · ') || '대운 기준'}`]
  };
  const moneyVerdict = {
    safe: rankTxt(mScores, 'safe',
      `정재 ${sc['정재'] || 0}개. 네 돈은 한 번에가 아니라 매달 불어. 예적금 700 · ETF 200 · 비상금 100, 이 배분이 맞아.`,
      `예적금 반, 굴리는 돈 반. 지킬 돈과 굴릴 돈을 나눠야 실력이 나와.`,
      `편재 ${sc['편재'] || 0}개에 식상 ${sik}개야. 예적금만 파면 그릇이 안 커져.`),
    invest: rankTxt(mScores, 'invest',
      `편재 ${sc['편재'] || 0}개에 수 ${cnt['수'] || 0}개. 흐름 읽는 눈은 있어. 그래도 전부는 넣지 마.`,
      `승부는 되는데 손절이 문제야. -20%면 자동으로 나오는 규칙을 먼저 만들어.`,
      `정재 ${sc['정재'] || 0}개인 네가 승부하면, 지면 6개월이 날아가. 잃어도 되는 돈만 걸어.`),
    biz: rankTxt(mScores, 'biz',
      `식상 ${sik}개. 네 재주가 돈이 되는 구조야. 장비·교육·첫 고객에 쓰면 단위가 달라져.`,
      `사업은 되는데 혼자는 안 돼. 절반은 사람에게, 절반은 검증에 써.`,
      `관성 ${gwan}개에 인성 ${inSeong}개. 네 사주는 준비된 판에서만 이겨.`)
  };
  const moneyMe = {
    safe: '그럼 저는 그냥 예금만 넣으면 되는 거네요?',
    invest: '솔직히… 한번 크게 가보고 싶었어요.',
    biz: '제 사업… 아니, 제 아이디어 얘기입니다.'
  };
  const moneyAct = {
    safe: [`월급일 자동이체: 정재 ${sc['정재'] || 0}개는 자동화가 답`, '비상금 6개월치 먼저', '10만 원 이상 결제는 24시간 대기'],
    invest: ['총 투자금의 30% 이내', '손절 -20% 규칙을 미리 적어두기', `수입원 1순위: ${deep.money.fit[0].k} ${deep.money.fit[0].v}점`],
    biz: [`천직 1순위: ${deep.work.blocks[0].jobs[0].n}`, '부업으로 3개월 검증', '첫 100만 원은 장비보다 고객에게']
  };

  const q1 = {
    id: 'q1', kicker: '제1잔 · 잔 밑에 적힌 것', q: '자, 솔직히 말해봐. 지금 제일 급한 고민 하나만.',
    hint: '누르는 순간, 네 사주가 그 고민에 바로 답한다. (안 맞으면 내가 사주를 접지)',
    options: [
      {
        key: 'love', ico: '💘', label: '연애·인연',
        verdict: { tone: 'mid', text: '오호, 역시 그걸 골랐군!' },
        dosa: spouseCnt === 0 ? '배우자성이 0개야. 앉아서 기다리면 안 와. 네 사주는 만들어야 오는 쪽이야.'
          : loveStar.length ? `${loveStar.join('·')}이 있으니 사람 끄는 힘은 충분해. 문제는 네가 확인을 안 한다는 거지.`
            : `배우자성 ${spouseCnt}개. 인연은 오는데 네가 타이밍을 놓치는 거야.`,
        me: '아니 진짜 맞는데 그래서 어떡하라고요!',
        metrics: [
          { k: `배우자성 ${spouseCnt}개`, v: clamp(30 + spouseCnt * 22 + loveStar.length * 12) },
          { k: `인연의 힘 ${loveLabel}`, v: loveStar.length ? 82 : 46 },
          { k: '관계 주도권', v: isStrong ? 80 : 48 }
        ],
        acts: [
          `끌리는 결: ${spouseEl} 기운 — ${SPOUSE_EL[spouseEl].vibe}`,
          `결혼·장기 연애 문이 열리는 해: ${timingYears.slice(0, 3).map(t => `${t.year}(${t.gz})`).join(', ') || '대운 흐름 기준'}`,
          '좋아하는 마음이 생기면 3일 안에 한 번은 말로 표현하기'
        ]
      },
      {
        key: 'money', ico: '💰', label: '돈·재테크',
        verdict: { tone: 'mid', text: '오호, 역시 그걸 골랐군!' },
        dosa: jae === 0 ? '재성이 0개야. 돈을 쫓으면 도망가. 잘하는 일을 깊게 파면 그쪽에서 돈이 와.'
          : (sc['정재'] || 0) >= (sc['편재'] || 0) ? `정재 ${sc['정재'] || 0}개 중심. 네 돈은 매달 같은 금액이 제일 세게 불어.`
            : `편재 ${sc['편재'] || 0}개 중심. 크게 벌고 크게 쓰는 흐름이야. 손익 기록이 없으면 남는 게 없어.`,
        me: '그거… 저도 좀 느끼고 있었어요.',
        metrics: [
          { k: `재성 ${jae}개`, v: clamp(26 + jae * 22) },
          { k: `식상 ${sik}개`, v: clamp(30 + sik * 18) },
          { k: `재물 그릇 ${moneyScore}점`, v: moneyScore }
        ],
        acts: [
          `수입원 1순위: ${deep.money.fit[0].k} (${deep.money.fit[0].v}점)`,
          `돈 새는 구멍: ${[['비겁', bi], ['인성', inSeong], ['식상', sik]].sort((a, b) => b[1] - a[1])[0].join(' ')}개`,
          '통장 3개: 고정지출 / 생활비 / 손대지 않는 비상금'
        ]
      },
      {
        key: 'work', ico: '💼', label: '직장·승부',
        verdict: { tone: 'mid', text: '오호, 역시 그걸 골랐군!' },
        dosa: gwan >= 2 ? `관성 ${gwan}개. 조직에서 자리 잡는 힘이 있어. 다만 권한 없는 책임은 에너지를 제일 빨리 빼.`
          : gwan === 1 ? '관성 1개. 평가받는 자리에서 강하고, 자율이 큰 자리에선 힘이 반으로 줄어.'
            : '관성이 비어 있어. 직함보다 실력으로 인정받는 전문가 트랙이 네 길이야.',
        me: '회사에서 진짜 고민이 하나 있거든요…',
        metrics: [
          { k: `관성 ${gwan}개`, v: clamp(24 + gwan * 22) },
          { k: `인성 ${inSeong}개`, v: clamp(28 + inSeong * 18) },
          { k: `${dominant} ${sc[dominant] || 0}개`, v: clamp(52 + (sc[dominant] || 0) * 7) }
        ],
        acts: [
          `천직 1순위: ${deep.work.blocks[0].jobs[0].n}`,
          `이동·승부 창: ${moveWindow.map(d => `${d.startAge}~${d.endAge}세`).join(' · ') || '현재 대운'}`,
          '보고는 "결과 + 다음 계획" 순서로. 과정 설명은 평가에서 손해'
        ]
      }
    ],
    note: '같은 선택이라도 원국·십성·대운이 다르면 답이 달라져. 위 수치는 내 사주로 계산한 값이야.'
  };

  const q2 = {
    id: 'q2', kicker: '제2잔 · 잔을 내려놓고', q: '썸 타다 애매할 때, 넌 어느 쪽?',
    hint: '지금 마음이 아니라, 진짜 했던 행동을 골라봐. 사주가 더 정확히 맞힌다.',
    options: ['rush', 'cool', 'watch'].map((key, i) => ({
      key, ico: ['🔥', '🧊', '👀'][i],
      label: ['먼저 직진한다', '쿨한 척 기다린다', '눈치 보며 잰다'][i],
      verdict: verdictOf(loveScores, key),
      dosa: loveVerdict[key], me: loveMe[key], acts: loveAct[key]
    })),
    metrics: [{ k: '직진력', v: loveScores.rush }, { k: '여유(쿨)', v: loveScores.cool }, { k: '눈치', v: loveScores.watch }],
    note: `내 사주로 계산: ${strengthLabel} · 주도 십성 ${dominant} ${sc[dominant] || 0}개 · 배우자성 ${spouseCnt}개 · ${loveLabel}`
  };

  const q3 = {
    id: 'q3', kicker: '제3잔 · 잔을 내려놓고', q: '갑자기 여윳돈 1,000만 원이 생기면?',
    hint: '어디에 쓸지 눌러봐. 네 재물 그릇으로 바로 채점한다.',
    options: ['safe', 'invest', 'biz'].map((key, i) => ({
      key, ico: ['🏦', '📈', '🚀'][i],
      label: ['안전하게 예적금', '주식·코인 승부', '내 사업·자기계발'][i],
      verdict: verdictOf(mScores, key),
      dosa: moneyVerdict[key], me: moneyMe[key], acts: moneyAct[key]
    })),
    metrics: [{ k: '안정', v: mScores.safe }, { k: '승부', v: mScores.invest }, { k: '확장', v: mScores.biz }],
    note: `내 사주로 계산: 재성 ${jae}개(정재 ${sc['정재'] || 0}·편재 ${sc['편재'] || 0}) · 식상 ${sik}개 · 재물 그릇 ${moneyScore}점`
  };

  /* ==========================================================
     프롤로그 — 00:17, 문이 열리는 시간 (9컷)
     ========================================================== */
  const pillarTxt = chart.pillars.map(p => p.unknown ? '??' : p.gan + p.zhi).join(' ');
  const prologue = {
    id: 'ep0', label: '프롤로그', no: 'PROLOGUE', title: '00:17, 문이 열리는 시간',
    sub: '비가 그친 골목 · 예순 개의 잔 · 차값은 질문 하나', tone: dayEl, cup: CUPS.prologue,
    notes: [
      `원국 — ${chart.pillars.map(p => p.unknown ? '시주 ?' : `${p.pos} ${p.gan}${p.zhi}(${p.ganKor}${p.zhiKor})`).join(' · ')}`,
      `일간 ${chart.dayGan}(${GAN_KOR[chart.dayGan]}) — ${stem.image}`,
      `일주 ${chart.ilju} — ${seed.s}`,
      `오행 ${['목', '화', '토', '금', '수'].map(k => `${k}${cnt[k]}`).join(' · ')} · ${chart.ohaeng.strongest} 과다 · ${weakEl} 부족`,
      `오늘의 차 — ${teaName} (${tea2.name}) · ${season} 조후`
    ],
    cuts: [
      C({
        img: '40_shop_alley', pos: '50% 46%', H: 'tall', gap: 'open',
        imgAlt: '비 그친 밤, 골목 끝 사주각의 등불과 간판',
        narr: `${meta.solar.replace(/-/g, '.')} · ${meta.city} · ${season}밤`,
        b: [['도사', 'say', '어서 오게. 오늘의 마지막 손님은 자네야.', 'tr'], ['나', 'think', '(저 문… 어제는 없었는데.)', 'bl']],
        aside: '비가 그친 밤, 골목 끝에서만 불이 켜져 있었다.',
        sfx: ['후드득', 4, 42, -8, 16]
      }),
      C({
        img: '45_clock', H: 'tall',
        imgAlt: '00:17에서 멈춘 낡은 괘종시계',
        narr: '문을 열자, 시계가 00:17에서 멈춰 있었다.',
        b: [['나', 'say', '…여기 몇 시에 닫아요?', 'bl'], ['도사', 'say', '닫지 않아. 손님이 질문을 다 하면 닫히지.', 'tr']],
        sfx: ['째깍—', 12, 52, 4, 18]
      }),
      C({
        img: '41_shop_inside', pos: '50% 50%', H: 'tall',
        imgAlt: '촛불과 주전자, 잔이 놓인 사주각의 카운터',
        narr: `의자는 하나. 잔은 ${timeKnown ? '여덟' : '여섯'} 개.`,
        b: [['도사', 'say', '차값은 질문 하나. 돈은 안 받네.', 'tl'], ['나', 'say', '질문이요? 돈보다 비싼데요.', 'br']],
        aside: timeKnown ? '주전자가 낮게 끓고 있었다.' : '시주가 비어 있었다. 그 잔 하나에는 손을 대지 않았다.'
      }),
      C({
        img: '56_back_room', pos: '50% 42%', H: 'tall',
        imgAlt: '잔이 꽂힌 벽 앞에 선 도사',
        narr: '도사가 안쪽 방에서 잔 하나를 골라 왔다.',
        b: [['도사', 'say', `네 잔은 ${teaBase.name}. ${teaBase.note} 거야.`, 'tl'], ['나', 'say', '예순 개 중에… 어떻게 알아요?', 'br']],
        aside: '벽에 잔이 예순 개 꽂혀 있었다. 하나같이 이름이 없었다.',
        sfx: ['사르르', 78, 22, -6, 16]
      }),
      C({
        img: '42_tea_pour', pos: '50% 40%', H: 'tall', gap: 'breath',
        imgAlt: '찻잔에 차를 따르는 도사의 손과 김이 된 글자',
        narr: `${seasonInfo.water}로 우린 차가 잔에 닿았다.`,
        b: [['도사', 'say', `이 집 차는 사람마다 물이 달라. ${season} 사람은 ${seasonInfo.air}가 나지.`, 'tl']],
        aside: `${seasonInfo.line}`
      }),
      C({
        img: '43_tea_cup', pos: '50% 44%', H: 'tall',
        imgAlt: '김이 글자가 되어 떠오르는 찻잔',
        narr: '첫 모금. 김이 올라와 여덟 글자가 되었다.',
        b: [['나', 'say', `…${teaBase.after}.`, 'tl'], ['도사', 'say', `${stem.core} 같은 차야. 네 일간이 ${chart.dayGan}이니까.`, 'br']],
        share: `내 사주는 ${teaName}`
      }),
      C({
        img: '57_eye_closeup', H: 'tall', dark: true,
        imgAlt: '찻잔이 비친 주인공의 눈 클로즈업',
        narr: '찻잔 위에, 잔이 아닌 것이 떠올랐다.',
        b: [['도사', 'say', vision.line, 'tl'], ['나', 'say', '이게… 제 속이에요?', 'br']],
        share: `찻잔에 뜬 것 — ${vision.tag}`
      }),
      C({
        img: '47_two_cups', H: 'mid',
        imgAlt: '나란히 놓인 두 찻잔',
        narr: '도사가 잔을 하나 더 놓았다.',
        b: [['도사', 'say', '하나는 네 것, 하나는 아직 오지 않은 사람 것.', 'tl'], ['나', 'say', '누구요?', 'br']],
        aside: '“정해지면 알게 되지. 그때도 차값은 질문 하나야.”'
      }),
      C({
        img: '49_two_men_table', H: 'tall',
        imgAlt: '마주 앉은 도사와 주인공, 사이에 놓인 등불과 두 잔',
        narr: '도사가 손가락을 세웠다.',
        b: [['도사', 'say', '규칙은 셋. 한 번에 한 잔. 잔마다 네 인생의 한 장이 우러나. 그리고—', 'tr'], ['나', 'say', '그리고요?', 'bl']],
        aside: '새벽 종이 울리기 전에 다 마셔야 한다. 안 그러면 이 밤은 기억에서 지워진다.'
      }),
      C({
        img: '02_dosa_intro', H: 'tall',
        imgAlt: '금테 안경의 도사 클로즈업',
        narr: '도사가 안경을 고쳐 썼다.',
        b: [['도사', 'say', '차값은 질문 하나. 그런데 그 질문, 마지막에 바뀔 거야.', 'tl'], ['나', 'say', '바뀐다고요?', 'br']],
        card: { type: 'welcome', pillarTxt, stem, branch, animal, dayEl, count: cnt },
        share: '차값은 질문 하나. 그 질문은 마지막에 바뀐다'
      })
    ],
    end: { label: '프롤로그 끝', line: '차가 식기 전에, 첫 잔을 들어야 했다.', next: '제1잔 · 쓴맛 — 두 개의 얼굴' }
  };

  /* ==========================================================
     제1잔 — 쓴맛 · 두 개의 얼굴 (13컷)
     ========================================================== */
  const p = deep.personality.blocks;
  const ep1 = {
    id: 'ep1', label: '1잔 쓴맛', no: '제1잔', title: '쓴맛 — 두 개의 얼굴',
    sub: '겉인상 · 속마음 · 오늘의 사건 · 급소', tone: dayEl, cup: CUPS.ep1,
    notes: [
      `주도 십성 — ${dominant} ${sc[dominant] || 0}개 · ${strengthLabel} ${flowPct}%`,
      `겉말 — ${v.mask}`,
      `속마음 — ${v.inner.replace(/[()]/g, '')}`,
      `오늘의 사건 — ${seed.s}`,
      `무기 — ${ss.cheat || '한 우물'} / 독 — ${ss.poison || '과해지면 독'}`
    ],
    cuts: [
      C({
        img: '44_cat', pos: '50% 40%', H: 'mid',
        imgAlt: '카운터 위에서 찻잔을 지키는 검은 고양이',
        narr: '첫 잔이 내려왔다. 고양이가 먼저 냄새를 맡았다.',
        b: [['나', 'say', '이름이 뭐예요?', 'tr'], ['도사', 'say', '팔자. 여덟 번 살아서 팔자야.', 'bl']],
        sfx: ['야옹', 12, 46, 6, 18]
      }),
      C({
        img: '03_mask_mirror', pos: '50% 36%', H: 'tall',
        imgAlt: '거울 속 차분한 모습과 뒤에서 머리를 싸매는 반전 장면',
        narr: '한 모금 마시자, 거울이 보였다.',
        b: [['나', 'say', v.mask, 'bl'], ['나', 'think', v.inner, 'tr']],
        share: `${v.mask} — 그리고 집에 오면 ${v.inner.replace(/[()]/g, '')}`
      }),
      C({
        img: '50_mask_crowd', pos: '50% 34%', H: 'tall',
        imgAlt: '사람들 사이에서 혼자 서 있는 주인공',
        narr: `사람들이 기억하는 나는, ${scene.crowd} 사이의 나였다.`,
        b: [['친구', 'say', '처음엔 조용하더니, 친해지니까 완전 다르네?', 'tr'], ['도사', 'say', '칭찬인데, 손해야.', 'bl']],
        sfx: ['웅성…', 10, 12, -4, 18]
      }),
      C({
        img: '31_work_team', H: 'tall',
        imgAlt: '사무실에서 동료와 마주 앉은 장면',
        narr: '동료들이 보는 나는 또 달랐다.',
        b: [['동료', 'say', '너는 말은 세게 하는데, 뒤에서 다 챙겨 주잖아.', 'tl'], ['나', 'think', '(그걸 알아주는 사람이 하나 있었네.)', 'br']]
      }),
      C({
        img: '59_phone_night', H: 'tall', dark: true,
        imgAlt: '새벽에 휴대폰을 보는 주인공',
        narr: seed.s,
        b: [['나', 'think', '(이게 요즘 내 하루야.)', 'bl'], ['도사', 'say', '그 장면, 네 일주가 만든 거야.', 'tr']],
        aside: `${chart.ilju} 일주 — ${ilju.line}`
      }),
      ...routeCuts('personality'),
      C({
        img: '04_storm_crisis', pos: '50% 30%', H: 'tall', dark: true,
        imgAlt: '폭풍과 번개 속에서 흔들리는 주인공',
        narr: `급소 — ${strengthLabel} ${flowPct || '—'} · 눌리는 순간`,
        b: [['나', 'say', v.stress, 'tl'], ['도사', 'say', '지금 그 표정. 딱 거기야.', 'br']],
        sfx: ['쿠웅—', 62, 42, -4, 24],
        share: v.stress
      }),
      C({
        img: '13_dosa_smug', pos: '50% 34%', H: 'tall',
        imgAlt: '부채를 펴고 의미심장하게 웃는 도사',
        narr: '첫 잔이 바닥을 보였다. 밑에 글씨가 있었다.',
        b: [['도사', 'say', '잔 밑을 봐. 네가 지금 제일 궁금한 게 적혀 있어.', 'tr'], ['나', 'say', '이걸… 제가 골라요?', 'bl']],
        sfx: ['사각', 80, 62, -6, 18],
        choice: q1
      }),
      C({
        img: '15_prologue_pillars', H: 'mid',
        imgAlt: '원국 여덟 글자를 짚는 도사의 손',
        narr: '도사가 손끝으로 원국을 짚었다.',
        b: [['도사', 'say', `${dominant} ${sc[dominant] || 0}개. 이게 네 주 무대야. 넓으면 실수도 다 보여.`, 'tl'], ['나', 'say', '그럼 안 좋은 거네요.', 'br']],
        card: { type: 'diagnosis' }
      }),
      C({
        img: '16_prologue_crossroad', H: 'mid',
        imgAlt: '두 갈래 길에 선 주인공',
        narr: '도사가 두 번째 잔을 꺼내며 물었다.',
        b: [['도사', 'say', '두 번째 잔은 붉어. 각오해.', 'tl'], ['나', 'say', '…무슨 맛인데요.', 'br']],
        sfx: ['사르륵', 18, 30, -4, 16]
      })
    ],
    end: { label: '제1잔 끝', line: '쓴맛은 늘 첫 잔이다. 그래서 다들 여기서 한 번 멈춘다.', next: '제2잔 · 붉은맛 — 인연의 실' }
  };

  /* ==========================================================
     제2잔 — 붉은맛 · 인연의 실 (13컷)
     ========================================================== */
  const sp = deep.love.spouse;
  const ep2 = {
    id: 'ep2', label: '2잔 붉은맛', no: '제2잔', title: '붉은맛 — 인연의 실',
    sub: '연애 스타일 · 오늘의 인연 사건 · 운명의 짝 · 결혼 타이밍', tone: '화', cup: CUPS.ep2,
    notes: [
      `연애 온도 — ${v.love}`,
      `배우자성 ${spouseCnt}개 · ${loveLabel} · 결 ${spouseEl}`,
      `결혼 문 — ${timingYears.slice(0, 3).map(t => `${t.year}(${t.gz})`).join(' · ') || '대운 흐름 기준'}`,
      `인연의 사건 — ${seed.s}`
    ],
    cuts: [
      C({
        img: '42_tea_pour', pos: '50% 40%', H: 'tall',
        imgAlt: '두 번째 잔을 따르는 도사',
        narr: `두 번째 잔은 ${tea2.name}. ${tea2.note}.`,
        b: [['도사', 'say', `이 잔은 ${tea2.taste}.`, 'tl'], ['나', 'say', '…마시기 무섭네요.', 'br']]
      }),
      C({
        img: '48_master_story', pos: '50% 34%', H: 'tall',
        imgAlt: '낡은 붉은 실을 손에 쥔 도사의 클로즈업',
        narr: '도사가 주머니에서 실 한 가닥을 꺼냈다.',
        b: [['도사', 'say', '이 가게엔 실이 하나 있어. 내가 300년 전에 놓친 실이지.', 'tr'], ['나', 'say', '300년이요?', 'bl']],
        aside: '“…농담이야. 반은.”',
        share: '300년 전에 놓친 실 한 가닥'
      }),
      C({
        img: '05_love_destiny', pos: '50% 42%', H: 'tall',
        imgAlt: '노을 카페에서 마주 앉은 두 사람과 붉은 인연의 실',
        narr: `배우자성 ${spouseCnt}개 · ${loveLabel}`,
        b: [['나', 'say', v.love, 'tl'], ['도사', 'say', '이 사주의 연애는 속도보다 타이밍이야.', 'br']],
        sfx: ['두근…', 78, 12, 6, 20]
      }),
      C({
        img: '43_tea_cup', pos: '50% 44%', H: 'mid',
        imgAlt: '찻잔에 비친 두 사람',
        narr: '찻잔에 두 사람이 비쳤다. 한 명은 나였다.',
        b: [['나', 'say', '…한 명은 누구예요?', 'tl'], ['도사', 'say', '아직 이름이 없어. 네가 정하면 생겨.', 'br']],
        sfx: ['물결', 74, 24, -4, 16]
      }),
      ...routeCuts('love'),
      C({
        img: '47_two_cups', H: 'mid',
        imgAlt: '나란히 놓인 두 찻잔',
        narr: `끌리는 상대 — ${EL_NAME[spouseEl]}의 결`,
        b: [['도사', 'say', `${EL_NAME[spouseEl]}의 결을 가진 사람. 첫눈에 알아볼 거야.`, 'tl'], ['나', 'say', '어디서 알아봐요?', 'br']],
        aside: `“말투에서. 네가 편해지는 순간, 그 사람이야.” — ${scene.spouse}`,
        card: { type: 'spouse', spouse: sp, el: spouseEl }
      }),
      C({
        img: '24_love_bond', H: 'mid',
        imgAlt: '카페에서 마주 보고 웃는 두 사람',
        narr: '찰떡궁합 — 애쓰지 않아도 채워지는 사람',
        b: [['도사', 'say', '궁합은 점수가 아니라 역할이야.', 'tr'], ['친구', 'say', '요즘 웃는 일 많더라?', 'bl']],
        card: { type: 'chips', partnerStems: deep.partnerStems, spouseEl, loveStar, noble }
      }),
      C({
        img: '25_love_future', H: 'tall',
        imgAlt: '벚꽃길을 함께 걷는 두 사람의 뒷모습',
        narr: `결혼·장기연애 문 — ${timingYears.slice(0, 3).map(t => `${t.year}년`).join(' · ') || '대운 흐름'}`,
        b: [['도사', 'say', timingYears.length ? '문이 열리는 해야. 대신 네가 걸어 들어가야 열려.' : '뚜렷한 해는 없어. 이건 대운을 봐야 해.', 'tl'], ['나', 'say', '지금은 아니야… 를 세 번 반복하면 진짜 놓친다면서요.', 'br']],
        card: { type: 'timing', years: timingYears, genderM },
        choice: q2
      }),
      C({
        img: '22_love_silhouette', H: 'tall',
        imgAlt: '노을을 등진 실루엣과 붉은 실',
        narr: '실 끝이 다른 사람에게 닿아 있었다.',
        b: [['도사', 'say', '네 실은 이미 어딘가에 닿아 있어. 문제는 안 당기는 거지.', 'tl']],
        aside: `“${chart.ilju} 일주 — ${ilju.love}”`
      }),
      C({
        img: '06_love_tangle', pos: '50% 30%', H: 'tall',
        imgAlt: '엇갈린 두 사람에게 얽힌 붉은 실',
        narr: '실은 끊어지지 않는다. 다만 안 당기면 늘어져 있을 뿐.',
        b: [['도사', 'say', '다음 잔은 달아. 달아서 위험하지.', 'tl']],
        sfx: ['타래…', 72, 64, -6, 18]
      })
    ],
    end: { label: '제2잔 끝', line: '실은 끊어지지 않는다. 다만 네가 안 당기면 늘어져 있을 뿐.', next: '제3잔 · 단맛 — 황금의 지도' }
  };

  /* ==========================================================
     제3잔 — 단맛 · 황금의 지도 (13컷)
     ========================================================== */
  const leakTop = [['비겁', bi], ['인성', inSeong], ['식상', sik]].sort((a, b) => b[1] - a[1])[0];
  const ep3 = {
    id: 'ep3', label: '3잔 단맛', no: '제3잔', title: '단맛 — 황금의 지도',
    sub: '돈이 붙는 루트 · 새는 구멍 · 재물 그릇 · 피할 실수', tone: '토', cup: CUPS.ep3,
    notes: [
      `재성 ${jae}개(정재 ${sc['정재'] || 0}·편재 ${sc['편재'] || 0}) · 식상 ${sik}개`,
      `새는 구멍 — ${leakTop[0]} ${leakTop[1]}개`,
      `재물 그릇 — ${report.brief.moneyGrade} ${moneyScore}점`,
      `수입원 1순위 — ${deep.money.fit[0].k} ${deep.money.fit[0].v}점`
    ],
    cuts: [
      C({
        img: '42_tea_pour', pos: '50% 40%', H: 'tall',
        imgAlt: '세 번째 잔을 따르는 도사',
        narr: `세 번째 잔은 ${tea2.name}. 잔 밑에 동전 하나가 깔려 있었다.`,
        b: [['나', 'say', '이건 왜 깔아요?', 'tl'], ['도사', 'say', '달면 손이 먼저 가거든. 그걸 보라고.', 'br']]
      }),
      C({
        img: '07_money_flow', pos: '50% 34%', H: 'tall',
        imgAlt: '황금 동전과 상승 차트가 휘몰아치는 코믹 재물 장면',
        narr: `재성 ${jae}개 · 식상 ${sik}개`,
        b: [['나', 'say', v.money, 'tl'], ['도사', 'say', '이 잔은 달아. 달아서 위험하지.', 'br']],
        sfx: ['반짝', 76, 14, 6, 20]
      }),
      C({
        img: '27_money_vessel', H: 'tall',
        imgAlt: '항아리에서 자라나는 황금 나무',
        narr: `재물 그릇 — ${report.brief.moneyGrade} ${moneyScore}점`,
        b: [['도사', 'say', '그릇은 한 번에 안 커져. 매달 조금씩.', 'tl'], ['나', 'say', '지금 제 그릇은요?', 'br']],
        aside: `“${moneyScore}점. 나쁘지 않아. 대신 넘치게 부으면 다 흘러.”`
      }),
      ...routeCuts('money'),
      C({
        img: '29_money_analysis', H: 'tall',
        imgAlt: '차트를 분석하는 밤의 주인공',
        narr: `수입원 1순위 — ${deep.money.fit[0].k} ${deep.money.fit[0].v}점`,
        b: [['도사', 'say', '이기는 판이 따로 있어. 거기서 싸워.', 'tl'], ['친구', 'say', '그거로 돈 벌었다며?', 'br']],
        aside: '“반복돼야 실력이지. 한 번 번 건 운이야.”',
        card: { type: 'fit', fit: deep.money.fit }
      }),
      C({
        img: '58_ledger_closeup', H: 'mid',
        imgAlt: '영수증과 장부 위의 손',
        narr: `돈이 새는 구멍 — ${leakTop[0]} ${leakTop[1]}개`,
        b: [['도사', 'say', `여기서 반드시 새. ${leakTop[0]} ${leakTop[1]}개야. 알면 막을 수 있어.`, 'tl']],
        share: `돈이 새는 구멍은 ${leakTop[0]} ${leakTop[1]}개`
      }),
      C({
        img: '26_money_leak', H: 'tall',
        imgAlt: '영수증 산더미에 충격받는 주인공',
        narr: '도사가 영수증을 한 장씩 넘겼다.',
        b: [['나', 'say', '이게 다… 제가 쓴 거예요?', 'tl'], ['도사', 'say', '다 네가 좋아서 쓴 거야. 그게 제일 무서운 거지.', 'br']],
        sfx: ['크헉!', 10, 46, -7, 26]
      }),
      C({
        img: '28_money_trap', H: 'tall', dark: true,
        imgAlt: '황금 낚싯바늘 함정 앞에서 손을 잡히는 주인공',
        narr: '10만 원이 넘으면, 하루만.',
        b: [['도사', 'say', '하루만 기다려.', 'tl'], ['나', 'say', '하루요?!', 'br']],
        aside: '“그 하루를 못 참아서 네 돈이 새.”',
        share: '10만 원이 넘으면 하루만 기다려'
      }),
      C({
        img: '13_dosa_smug', pos: '50% 34%', H: 'tall',
        imgAlt: '의미심장하게 웃는 도사',
        narr: '세 번째 잔이 비었다. 잔 밑 질문이 바뀌어 있었다.',
        b: [['도사', 'say', '이번 질문은 돈이야. 솔직하게 골라.', 'tl']],
        choice: q3
      })
    ],
    end: { label: '제3잔 끝', line: '돈은 성격을 닮는다. 새는 구멍도, 붙는 방식도.', next: '제4잔 · 화약 맛 — 전장과 무기' }
  };

  /* ==========================================================
     제4잔 — 화약 맛 · 전장과 무기 (13컷)
     ========================================================== */
  const W = deep.work.blocks[0];
  const ep4 = {
    id: 'ep4', label: '4잔 화약', no: '제4잔', title: '화약 맛 — 전장과 무기',
    sub: '천직 TOP5 · 조직 포지션 · 오늘의 직장 사건 · 이직 승부수', tone: '금', cup: CUPS.ep4,
    notes: [
      `천직 1순위 — ${W.jobs[0].n} · ${W.jobs[0].w}`,
      `관성 ${gwan}개 · 인성 ${inSeong}개 · ${isStrong ? '신강' : '신약'}`,
      `이동·승부 창 — ${moveWindow.map(d => `${d.startAge}~${d.endAge}세`).join(' · ') || '현재 대운'}`,
      `현재 대운 — ${cur.gz} ${cur.sipsung}`
    ],
    cuts: [
      C({
        img: '42_tea_pour', pos: '50% 40%', H: 'tall',
        imgAlt: '네 번째 잔을 따르는 도사',
        narr: '네 번째 잔에서는 화약 냄새가 났다.',
        b: [['나', 'say', '이건… 마시는 거예요?', 'tl'], ['도사', 'say', '전장에 들고 가는 거야. 마시는 게 아니라.', 'br']],
        sfx: ['치익—', 16, 24, -6, 16]
      }),
      C({
        img: '08_work_stage', pos: '50% 28%', H: 'tall',
        imgAlt: '스포트라이트 아래 서 있는 커리어 주인공',
        narr: `천직 — ${stem.short}(${chart.dayGan})의 무대`,
        b: [['나', 'say', v.work, 'tl'], ['상사', 'say', '이번 건 네가 맡아볼래?', 'br']],
        card: { type: 'jobs', jobs: W.jobs }
      }),
      C({
        img: '31_work_team', H: 'tall',
        imgAlt: '선배와 함께 문서를 보는 사무실 장면',
        narr: `조직에서 쓰는 숫자 — 관성 ${gwan} · 인성 ${inSeong}`,
        b: [['후배', 'say', '선배, 이거 어떻게 해요?', 'tl'], ['나', 'say', '일단 내가 볼게.', 'br']],
        aside: '“그건 무기가 아니라 습관이야.”'
      }),
      ...routeCuts('work'),
      C({
        img: '30_work_pitch', H: 'tall',
        imgAlt: '회의실에서 발표하는 주인공',
        narr: '도사가 회의실 문을 가리켰다.',
        b: [['동료', 'say', '이번 발표, 네가 해.', 'tl'], ['나', 'say', '…해보죠.', 'br']],
        aside: '목소리는 떨렸는데, 손은 안 떨렸다. 휴대폰은 아까부터 3%에서 버티는 중이었다.'
      }),
      C({
        img: '55_rain_crossroad', H: 'tall',
        imgAlt: '비 오는 갈림길에 선 주인공',
        narr: `이동·승부 창 — ${moveWindow.map(d => `${d.startAge}~${d.endAge}세`).join(' · ') || '현재 대운'}`,
        b: [['나', 'say', '지금이 싫어서가 아니야.', 'tl'], ['친구', 'say', '또 이직?!', 'br']],
        aside: '“이번엔 준비하고 갈 거야.”',
        card: { type: 'career', moveWindow, gwan, inSeong, cur },
        sfx: ['덜컹—', 64, 12, -4, 22]
      }),
      C({
        img: '33_work_summit', H: 'mid',
        imgAlt: '탑 꼭대기에서 도시 야경을 내려다보는 주인공',
        narr: '한 칸씩. 계단식으로.',
        b: [['도사', 'say', '엘리베이터는 없어.', 'tl'], ['나', 'say', '…있으면 좋겠네요.', 'br']]
      }),
      C({
        img: '32_work_crossroad', H: 'tall',
        imgAlt: '두 갈래 표지판 사이에 선 주인공',
        narr: '갈림길에는 늘 표지판이 두 개뿐이다.',
        b: [['도사', 'say', '남을까, 나갈까. 둘 다 답이야. 안 정하는 것만 답이 아니야.', 'tl']],
        share: '남는 것도 나가는 것도 답이다. 안 정하는 것만 답이 아니다'
      }),
      C({
        img: '52_master_alone', pos: '50% 40%', H: 'tall', gap: 'beat',
        imgAlt: '빈 잔들이 놓인 선반 앞에 홀로 선 도사',
        narr: '도사가 잔을 닦다 말고 말했다.',
        b: [['도사', 'say', '나는 이 가게를 300년 지켰어. 도망친 거야. 내 사주가 무서워서.', 'tl'], ['나', 'say', '사주가… 무섭다고요?', 'br']],
        aside: '“네 사주도 무서울 때가 올 거야. 그때 문을 닫지 마. 그게 다야.”',
        card: { type: 'truth', cur, strengthLabel, dominant }
      })
    ],
    end: { label: '제4잔 끝', line: '전장을 고르는 순간, 절반은 이긴 거다.', next: '제5잔 · 약 맛 — 몸이 보내는 편지' }
  };

  /* ==========================================================
     제5잔 — 약 맛 · 몸이 보내는 편지 (11컷)
     ========================================================== */
  const HL = deep.health.blocks;
  const luck = deep.luck;
  const ep5 = {
    id: 'ep5', label: '5잔 약맛', no: '제5잔', title: '약 맛 — 몸이 보내는 편지',
    sub: `오행 경고등 · ${waitEl} 부족이 보내는 신호 · 개운 아이템 6종 · 루틴`, tone: '목', cup: CUPS.ep5,
    notes: [
      `오행 경고 — ${deep.strongEl} 과다 · ${weakEl} 부족`,
      `보강 오행 — ${luck.element}`,
      `몸의 신호 — ${scene.body}`,
      `개운 아이템 — ${luck.items.slice(0, 4).map(i => `${i.label} ${i.value}`).join(' · ')}`
    ],
    cuts: [
      C({
        img: '42_tea_pour', pos: '50% 40%', H: 'tall',
        imgAlt: '다섯 번째 잔을 따르는 도사',
        narr: `다섯 번째 잔은 약 냄새가 났다. ${deep.strongEl} 과다 · ${weakEl} 부족`,
        b: [['도사', 'say', '이 잔은 혀가 아니라 몸으로 마셔.', 'tl'], ['나', 'say', '…무슨 뜻이죠.', 'br']]
      }),
      C({
        img: '59_phone_night', H: 'tall', dark: true,
        imgAlt: '새벽에 휴대폰을 보는 주인공',
        narr: `몸이 먼저 아는 것 — ${scene.body}`,
        b: [['나', 'think', '(요즘 자꾸 피곤해. 나이 탓인가.)', 'tl'], ['도사', 'say', `아니. ${weakEl}이 비어서 그래.`, 'br']]
      }),
      C({
        img: '10_dosa_prescription', pos: '50% 34%', H: 'tall',
        imgAlt: '도사가 빛나는 부적과 행운 아이템을 꺼내놓는 장면',
        narr: `개운 아이템 6종 · ${luck.element} 보강`,
        b: [['도사', 'say', '이 여섯 개는 네 용신에서 나온 거야. 하나도 안 뺄 거야.', 'tl'], ['나', 'say', '진짜 효과 있어요?', 'br']],
        aside: '“없으면 차값 안 받지.” — 이번엔 진짜였다.',
        card: { type: 'luck', luck },
        sfx: ['반짝!', 68, 34, -6, 20]
      }),
      ...healthRouteCuts(),
      C({
        img: '36_health_routine', H: 'tall',
        imgAlt: '아침 햇살 속에서 물을 마시는 주인공',
        narr: '개운 루틴 — 매일 10분',
        b: [['나', 'say', '3주만 해보죠. 3주만.', 'tl'], ['도사', 'say', '잠 7시간, 물 1.5L, 아침 햇빛 10분. 그 셋이면 돌아와.', 'br']],
        card: { type: 'routine', routine: HL[3].routine }
      }),
      C({
        img: '44_cat', pos: '50% 36%', H: 'mid',
        imgAlt: '카운터 위에서 찻잔을 지키는 검은 고양이',
        narr: '팔자가 잔 옆에 앉아 꼬리로 손등을 쳤다.',
        b: [['나', 'say', '얘는 왜 자꾸 제 잔을 지켜요?', 'tl'], ['도사', 'say', '얘가 지키는 잔은 안 식어. 그게 얘 일이야.', 'br']],
        sfx: ['톡', 26, 40, -10, 20]
      }),
      C({
        img: '52_master_alone', pos: '50% 40%', H: 'mid',
        imgAlt: '선반 앞에 홀로 선 도사',
        narr: '도사가 자기 잔을 꺼냈다. 금이 간 잔이었다.',
        b: [['도사', 'say', '나도 이 잔 300년째 마셔. 금 간 자리가 내 사주야.', 'tl'], ['나', 'say', '…안 갈면요?', 'br']],
        aside: '“갈면 물이 새잖아. 새는 채로 마시는 거지.”'
      }),
      C({
        img: '45_clock', pos: '50% 46%', H: 'mid',
        imgAlt: '새벽 3시의 괘종시계',
        narr: '새벽 3시. 몸이 보내는 마지막 신호.',
        b: [['나', 'say', '벌써 3시예요?', 'tl'], ['도사', 'say', '네가 3시에 깨는 이유, 몸이 이미 알고 있어.', 'br']],
        sfx: ['째깍', 12, 76, -4, 18]
      })
    ],
    end: { label: '제5잔 끝', line: '운은 하늘에서 오지 않는다. 매일의 10분에서 온다.', next: '마지막 잔 · 시간 맛 — 새벽이 오는 소리' }
  };

  /* ==========================================================
     마지막 잔 — 시간 맛 · 새벽이 오는 소리 (15컷)
     ========================================================== */
  const curDeep = deep.daeun.find(d => d.now) || deep.daeun[0];
  const kw26 = report.free.seun2026.keywords;
  const kw27 = flow27.keywords;
  const ep6 = {
    id: 'ep6', label: '마지막 잔', no: '마지막 잔', title: '시간 맛 — 새벽이 오는 소리',
    sub: '10년 대운 · 2026 → 2027 · 그리고 그 질문', tone: '수', cup: CUPS.ep6,
    notes: [
      `현재 대운 — ${cur.gz}(${cur.ganKor}${cur.zhiKor}) ${cur.sipsung} · ${cur.startAge}~${cur.endAge}세`,
      `${daeunInfo.title} — ${curDeep.chance} / ${curDeep.risk}`,
      `2026 병오년 — ${kw26.join(' · ')}`,
      `2027 정미년 — ${kw27.join(' · ')} (${y27.sipsung}의 해)`
    ],
    cuts: [
      C({
        img: '42_tea_pour', pos: '50% 40%', H: 'tall',
        imgAlt: '마지막 잔을 따르는 도사',
        narr: '마지막 잔은 아무 맛도 나지 않았다.',
        b: [['도사', 'say', '이 잔은 맛이 없어. 그래서 네가 정해야 해.', 'tl'], ['나', 'say', '맛을 정해요?', 'br']],
        aside: '“2027년의 맛은 아직 아무도 안 정했어. 네가 정해.”'
      }),
      C({
        img: '45_clock', pos: '50% 46%', H: 'mid',
        imgAlt: '00:17에서 멈췄던 시계가 다시 움직이는 장면',
        narr: '새벽 4시. 멈춰 있던 시계가 다시 움직이기 시작했다.',
        b: [['나', 'say', '시계가… 움직여요.', 'tl'], ['도사', 'say', '네가 시간을 다 썼다는 뜻이야.', 'br']],
        sfx: ['째깍', 72, 10, 4, 22],
        share: '마지막 잔은 맛이 없다. 네가 직접 정해야 하니까'
      }),
      C({
        img: '46_dawn_door', pos: '50% 40%', H: 'tall',
        imgAlt: '새벽빛이 들어오는 사주각의 뒷문',
        narr: '뒷문이 열렸다. 새벽이 들어왔다.',
        b: [['도사', 'say', '이제 10년을 말할 차례야.', 'tl'], ['나', 'say', '…10년이요.', 'br']]
      }),
      ...(() => {
        const er = endingRouteCuts();
        if (er[0]) er[0].card = { type: 'timeline', list: chart.daeun.list.slice(0, 8), cur };
        if (er[2]) er[2].card = { type: 'keywords', keywords: kw26, label: '2026 병오년' };
        if (er[3]) er[3].card = { type: 'keywords', keywords: kw27, label: '2027 정미년' };
        return er;
      })(),
      C({
        img: '43_tea_cup', pos: '50% 44%', H: 'tall',
        imgAlt: '빈 찻잔',
        narr: '도사는 빈 잔을 씻지 않았다.',
        b: [['나', 'say', '잔 안 씻어요?', 'tl'], ['도사', 'say', '네가 다음에 올 때, 이 잔에 다시 부어야지.', 'br']],
        aside: `“${cur.gz} 대운이 끝나기 전에, 한 번 더 오너라.”`
      }),
      C({
        img: '48_master_story', pos: '50% 34%', H: 'tall',
        imgAlt: '붉은 실을 손에 쥔 도사',
        narr: '도사가 그 실을 다시 주머니에 넣었다.',
        b: [['도사', 'say', '이 실, 아직 있어. 네가 올 때까지 안 끊어.', 'tl'], ['나', 'say', '…안 끊긴다고요?', 'br']],
        aside: '“300년을 놓쳤으니까, 이번엔 안 놓치지.”'
      }),
      C({
        img: '02_dosa_intro', H: 'mid',
        imgAlt: '금테 안경의 도사',
        narr: '새벽 종이 한 번 울렸다.',
        b: [['도사', 'say', '차값은 그때도 질문 하나야.', 'tl'], ['나', 'say', '…알고 있어요. 다음엔 더 좋은 걸로.', 'br']],
        sfx: ['종—', 70, 66, -4, 20]
      }),
      C({
        img: '60_shop_closing', H: 'tall', gap: 'beat',
        imgAlt: '새벽에 문을 닫는 찻집과 도사',
        narr: '문이 닫히기 전, 도사가 손을 들었다.',
        b: [['도사', 'say', v.close, 'tl'], ['나', 'say', `…${name ? name + '이' : '저'} 다음에 또 올게요.`, 'br']],
        share: v.close
      }),
      C({
        img: '39_ending_walk', H: 'tall',
        imgAlt: '새벽 길을 걸어가는 주인공',
        narr: '골목을 나오자, 휴대폰이 켜졌다. 00:17.',
        b: [['나', 'think', '(안 자고 나왔는데… 왜 이렇게 개운하지.)', 'tr'], ['나', 'think', `(다음엔, ${kw27[0]}을 물어보자.)`, 'bl']],
        share: '문은 매일 밤 열린다. 다음엔 다른 질문을 가지고'
      }),
      C({
        img: '16_prologue_crossroad', H: 'mid',
        imgAlt: '골목 갈림길',
        narr: '골목을 나서는데, 반대편에서 누가 걸어왔다.',
        b: [['나', 'think', '(저 사람도 오늘의 마지막 손님일까.)', 'tl'], ['도사', 'say', '(멀리서) 문은 저쪽이야.', 'br']],
        share: '오늘의 마지막 손님은, 내일의 나일 수도 있다'
      }),
      C({
        img: '44_cat', pos: '50% 38%', H: 'mid',
        imgAlt: '문가에 앉은 검은 고양이',
        narr: '팔자가 문가에 앉아 나를 봤다.',
        b: [['나', 'say', '잘 있어, 팔자.', 'tl'], ['도사', 'say', '얘는 여덟 번째 삶이야. 아직 안 끝났어.', 'br']],
        sfx: ['야옹', 76, 40, 6, 16]
      }),
      C({
        img: '52_master_alone', pos: '50% 40%', H: 'tall', gap: 'beat',
        imgAlt: '빈 잔들이 놓인 선반 앞에 홀로 선 도사',
        narr: '문이 닫히고, 도사가 빈 잔을 하나 집었다.',
        b: [['도사', 'say', `다음 잔은… ${tea2.name}로 우려야겠군.`, 'tl']],
        aside: '“또 와.” — 그 말이 골목까지 따라왔다.'
      })
    ],
    end: { label: '마지막 잔 끝', line: '시간의 강은 멈추지 않는다. 다음 밤, 다른 질문과 함께.', next: '특별편 · 새벽 종이 열두 번 울릴 때' }
  };

  /* ==========================================================
     조립
     ========================================================== */
  const episodes = [prologue, ep1, ep2, ep3, ep4, ep5, ep6];
  for (const ep of episodes) {
    ep.cuts = ep.cuts.map((c, i) => {
      cutNo += 1;
      const no = String(cutNo).padStart(2, '0');
      return {
        id: `cut-${no}`, no,
        badge: c.badge || `${ep.no} · ${String(i + 1).padStart(2, '0')}`,
        caption: '', H: c.H, img: c.img, imgPos: c.imgPos, imgAlt: c.imgAlt,
        narr: c.narr, bubbles: c.b.map(([who, kind, text, pos]) => ({ who, kind, text, pos: pos || 'tl' })),
        aside: c.aside, sfx: c.sfx ? { text: c.sfx[0], x: c.sfx[1], y: c.sfx[2], rot: c.sfx[3], size: c.sfx[4] } : null,
        card: c.card, choice: c.choice, share: c.share, gap: c.gap, dark: c.dark
      };
    });
  }
  const cutCount = episodes.reduce((a, e) => a + e.cuts.length, 0);

  /* ---------- 분기 헬퍼 (episode 정의보다 아래에서 hoisting) ---------- */
  function routeCuts(kind) {
    const list = (ROUTE[kind] && ROUTE[kind][grp]) || (ROUTE[kind] && ROUTE[kind]['비견']) || [];
    return list.map(o => C(o));
  }
  function healthRouteCuts() {
    const key = Object.keys(HEALTH_ROUTE).includes(weakEl) ? weakEl : '토';
    return HEALTH_ROUTE[key].map(o => C(o));
  }
  function endingRouteCuts() {
    const key = Object.keys(ENDING_ROUTE).includes(daeunGrp) ? daeunGrp : '비견';
    return ENDING_ROUTE[key].map(o => C(o));
  }

  return {
    episodes,
    cutCount,
    choices: { q1, q2, q3 },
    cover: {
      title: '여덟 글자, 서른 해',
      kicker: '四柱閣 · 연속 웹툰',
      sub: `${chart.ilju} 일주 · ${stem.short} × ${animal}`,
      tagline: `${stem.short} 같은 ${animal} — ${dominant} 기운으로 사는 사람`,
      chars: `${cutCount}컷 · 7장 · 선택지 3개 · 약 ${Math.max(20, Math.round(cutCount * .42))}분`,
      img: IMG + '14_cover_hero.webp'
    },
    tagline: `${stem.short} 같은 ${animal} — ${dominant} 기운으로 사는 사람`,
    dominant, isStrong, yongEl, spouseEl, partnerAnimal: (BRANCHES.find(b => b.el === spouseEl) || BRANCHES[0]).animal,
    master: (ILGAN_DEEP[chart.dayGan] || {}).break || stem.blind,
    cat: '팔자',
    tea: { name: teaName, base: teaBase.name, second: tea2.name, season },
    routeKeys: { group: grp, daeun: daeunGrp, weakEl, ilju: chart.ilju },
    today: { dateNote: meta.solar, animal, dominant, dayEl, yongEl }
  };
}

/* ============================================================
   한 컷만 뽑아 쓰는 헬퍼 — 오늘의 문패 / 궁합 특별편에서 재사용
   ============================================================ */
export function toonCut(o) {
  return {
    id: o.id || 'cut-x', no: o.no || '00', badge: o.badge || '', H: o.H || 'tall',
    img: IMG + o.img + '.webp', imgPos: o.imgPos || '50% 40%',
    imgAlt: o.imgAlt || '', narr: (o.narr || []).filter(Boolean).slice(0, 1),
    bubbles: (o.bubbles || []).slice(0, 2), aside: o.aside || '',
    sfx: o.sfx || null, card: null, choice: null, share: o.share || '', gap: o.gap || '', dark: !!o.dark
  };
}
