/**
 * saju-daily.js — 「오늘의 문패」 매일 바뀌는 한 컷 + 한 줄 처방
 *
 * 원리
 *  - 오늘의 일진(년·월·일 간지)을 만세력으로 계산하고, 내 일간과의 십성 관계를 구한다.
 *  - 날짜 + 내 일주 + 오늘 간지를 시드로 컷·문장·찻잔 온도를 고른다. → 같은 날은 같은 결과,
 *    날이 바뀌면 반드시 달라진다. (서버 없이 브라우저에서만 계산)
 */
import { sipsungOf, hashStr, seededRandom, GAN_KOR, ZHI_KOR } from './saju-engine.js';

const EL_NAME = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
const SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
const PRODUCER = { 목: '수', 화: '목', 토: '화', 금: '토', 수: '금' };
const GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };

const TASTE = ['쓴맛', '붉은맛', '단맛', '화약 맛', '약 맛', '시간 맛', '빗물 맛', '이슬 맛'];

/* 오늘 그 십성이 오면 — 도사님 말투 */
const TODAY = {
  비견: [
    '오늘은 내 이름이 앞에 서는 날. 남이 시킨 일보다 내가 정한 일이 잘 풀려.',
    '오늘은 나와 같은 사람이 하나 온다. 경쟁이 아니라 거울이야.',
    '오늘은 혼자 결정해도 되는 날. 대신 결정한 뒤에 알려.'
  ],
  겁재: [
    '오늘은 판이 커진다. 남의 돈 얘기에 내 돈을 걸지 마.',
    '오늘은 지기 싫은 마음이 먼저 온다. 그 마음이 일을 벌이면 밤에 후회해.',
    '오늘은 누가 내 것을 가져갈 수 있다. 계좌보다 말조심.'
  ],
  식신: [
    '오늘은 잘하는 걸로 먹고사는 날. 새로 배우지 말고 익힌 걸 꺼내.',
    '오늘은 밥이 약이다. 같이 먹는 사람이 오늘의 복이야.',
    '오늘은 일이 술술 풀린다. 대신 벌린 일은 오늘 안에 끝내.'
  ],
  상관: [
    '오늘은 말이 칼이 되기 쉽다. 맞는 말도 한 번 더 골라서.',
    '오늘은 재주가 값을 받는 날. 겸손은 두 번째 문장부터.',
    '오늘은 윗사람과 부딪히기 쉽다. 오늘은 참는 게 이기는 거야.'
  ],
  편재: [
    '오늘은 돈이 움직인다. 들어오는 것보다 나가는 걸 먼저 봐.',
    '오늘은 기회가 스친다. 크게 말고 작게 한 번 걸어봐.',
    '오늘은 사람이 돈을 부른다. 약속 하나가 다음 달을 바꿔.'
  ],
  정재: [
    '오늘은 쌓이는 날. 새로 벌기보다 새는 걸 막으면 이긴다.',
    '오늘은 약속이 이자는 붙는 날. 시간은 꼭 지켜.',
    '오늘은 숫자가 맞는 날. 영수증 한 장이 마음을 편하게 해.'
  ],
  편관: [
    '오늘은 압박이 온다. 버티면 남는 게 있어. 이번만 버텨.',
    '오늘은 시험이 오는 날. 준비한 만큼만 나와.',
    '오늘은 몸이 먼저 긴장한다. 잠은 줄이지 마.'
  ],
  정관: [
    '오늘은 규칙이 나를 지켜주는 날. 편법이 제일 비싸.',
    '오늘은 윗사람의 말이 오래 남는다. 좋은 말만 골라 담아.',
    '오늘은 서류와 마감의 날. 미루면 두 배가 돼.'
  ],
  편인: [
    '오늘은 혼자 파고들기 좋은 날. 사람보다 책이 답이야.',
    '오늘은 생각이 많아진다. 세 시간 고민하면 한 줄로 적어.',
    '오늘은 남의 말이 크게 들린다. 다 듣지 말고 한 사람만.'
  ],
  정인: [
    '오늘은 도움을 받는 날. 혼자 하지 말고 먼저 물어봐.',
    '오늘은 배운 게 값을 하는 날. 아는 걸 한 번 써먹어.',
    '오늘은 어른 말이 약이 된다. 특히 엄마 말.'
  ]
};

/* 오늘의 한 컷 — 장면 + 짧은 팩폭 */
const CARDS = [
  { img: '43_tea_cup', title: '잔 위로 글자가 뜨는 밤', line: '오늘 네 여덟 글자는 어제와 같은 글자인데, 읽는 네가 달라.', pos: '50% 44%' },
  { img: '03_mask_mirror', title: '거울 앞의 두 얼굴', line: '오늘 두 얼굴 중 어느 쪽이 먼저 나올지, 네가 정해.', pos: '50% 36%' },
  { img: '05_love_destiny', title: '붉은 실이 걸린 카페', line: '오늘 먼저 말을 거는 쪽이 실을 당긴다.', pos: '50% 42%' },
  { img: '26_money_leak', title: '영수증 산더미', line: '오늘 지갑을 열기 전에 세 번 세어. 세 번째에 마음이 바뀐다.', pos: '50% 40%' },
  { img: '32_work_crossroad', title: '두 갈래 표지판', line: '오늘 고르는 게 아니라, 오늘은 표지판을 읽는 날.', pos: '50% 40%' },
  { img: '35_health_rest', title: '아침 강변길', line: '오늘 20분만 걸어. 머릿속 소음이 먼저 줄어든다.', pos: '50% 40%' },
  { img: '45_clock', title: '멈춘 시계', line: '오늘 늦는 건 괜찮은데, 안 한다는 말은 하지 마.', pos: '50% 46%' },
  { img: '44_cat', title: '팔자와 찻잔', line: '오늘 네 잔을 지키는 건 고양이뿐이야. 잔은 네가 챙겨.', pos: '50% 40%' },
  { img: '20_mask_awaken', title: '금빛 눈', line: '오늘 한 번은 판을 바꿔도 돼. 단, 설명할 준비를 해.', pos: '50% 40%' },
  { img: '11_daeun_gate', title: '시간의 문', line: '오늘 문은 안 열린다. 문이 열릴 때를 세는 날이야.', pos: '50% 46%' },
  { img: '49_two_men_table', title: '마주 앉은 밤', line: '오늘은 혼자 결론 내지 마. 한 사람 앞에서 말해보면 정리가 돼.', pos: '50% 44%' },
  { img: '46_dawn_door', title: '새벽이 들어온 문', line: '오늘 하루는 네가 문을 닫는 시간에 끝난다.', pos: '50% 40%' }
];

const LUCKY_PLACE = ['조용한 찻집', '오래된 서점', '강변이 보이는 창가', '사람 적은 카페', '집에서 가장 밝은 자리'];
const LUCKY_TIME = ['오전 7~9시', '오전 11시~오후 1시', '오후 3~5시', '해 질 무렵', '밤 9시 이후'];

function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function ganzhiOf(date) {
  try {
    const Solar = window.Solar;
    const lunar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate()).getLunar();
    const gz = (s) => ({ gan: s.length >= 2 ? s[0] : '', zhi: s.length >= 2 ? s[1] : s });
    return {
      year: lunar.getYearInGanZhi(),
      month: lunar.getMonthInGanZhi(),
      day: lunar.getDayInGanZhi()
    };
  } catch (e) {
    return { year: '', month: '', day: '' };
  }
}

export function buildDailyCut(chart, st, date = new Date()) {
  const key = todayKey(date);
  const gz = ganzhiOf(date);
  const dayGz = gz.day || '';
  const todayGan = dayGz[0] || '甲';
  const todayZhi = dayGz[1] || '子';
  const rel = sipsungOf(chart.dayGan, todayGan);
  const relTomorrow = sipsungOf(chart.dayGan, (() => {
    const d2 = new Date(date); d2.setDate(d2.getDate() + 1);
    const g = ganzhiOf(d2).day || '甲';
    return g[0] || '甲';
  })());

  /* 날짜가 바뀌면 반드시 달라지도록 — 요일/일자로 한 칸씩 돌려 고른다 */
  const dayNo = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const base = hashStr(`${chart.ilju}|${chart.dayGan}`) % 997;
  const rotate = (arr, n) => arr[Math.floor(dayNo + base + n) % arr.length];
  const lines = TODAY[rel] || TODAY['비견'];
  const line = lines[Math.floor(dayNo + base) % lines.length];
  const card = rotate(CARDS, 0);
  const taste = rotate(TASTE, 3);
  const luckyTime = rotate(LUCKY_TIME, 5);
  const luckyPlace = rotate(LUCKY_PLACE, 7);

  /* 오늘의 온도 — 오늘 십성과 내 주도 오행의 관계로 계산 */
  const dayEl = chart.pillars[2].ganEl;
  const todayEl = { 甲: '목', 乙: '목', 丙: '화', 丁: '화', 戊: '토', 己: '토', 庚: '금', 辛: '금', 壬: '수', 癸: '수' }[todayGan] || '목';
  let baseScore = 62;
  if (SAENG[todayEl] === dayEl) baseScore += 12;      // 오늘이 나를 키워줌
  else if (GEUK[todayEl] === dayEl) baseScore += 4;   // 오늘이 나를 눌러도 힘은 됨
  else if (SAENG[dayEl] === todayEl) baseScore -= 4;  // 내가 오늘을 먹여줌 (지침)
  else if (GEUK[dayEl] === todayEl) baseScore += 2;
  const heat = Math.max(38, Math.min(94, baseScore + ((dayNo * 7 + base) % 17) - 8));

  const el = st.today.yongEl;
  const colorHex = { 목: '#5FBF8B', 화: '#E8735F', 토: '#C9A06A', 금: '#C9CFDB', 수: '#6C8FE0' }[el];
  const colorName = { 목: '초록', 화: '붉은색', 토: '황토색', 금: '흰색·은색', 수: '남색·검정' }[el];

  /* 내일 예고 */
  const tomorrow = {
    rel: relTomorrow,
    line: (TODAY[relTomorrow] || TODAY['비견'])[0]
  };

  /* 오늘의 찻잔 이름 */
  const cupName = `${rel}의 날, ${taste}`;

  return {
    date: key,
    dateLabel: `${date.getMonth() + 1}월 ${date.getDate()}일 ${['일', '월', '화', '수', '목', '금', '토'][date.getDay()]}요일`,
    iljin: gz.day ? `${gz.day}일 · ${rel}의 날` : `${rel}의 날`,
    rel, drink: taste, heat,
    line, card, luckyTime, luckyPlace,
    color: { name: colorName, hex: colorHex, el },
    tomorrow,
    cupName,
    shareLine: `${key} · ${rel}의 날 — ${card.line}`
  };
}

export { todayKey };
