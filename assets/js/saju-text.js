/**
 * saju-text.js — 사주 풀이 문장 생성 엔진
 * 원국(천간·지지·십성·오행·12운성·신살)을 조합해 사람마다 다른 문장을 만듭니다.
 * 같은 생년월일시면 항상 같은 결과(시드 고정), 다른 사람이면 확실히 다른 문장이 나옵니다.
 */
import { STEMS, BRANCHES, ILJU, SIPSUNG, OHAENG, UNSEONG, SINSAL } from './saju-data.js';
import { GAN_KOR, ZHI_KOR, GAN_EL, ZHI_EL, sipsungOf, seededRandom, hashStr, relationOf } from './saju-engine.js';

const stemOf = g => STEMS.find(s => s.kor === GAN_KOR[g]);
const branchOf = z => BRANCHES.find(b => b.han === z);

/* ---------- 십성별 세운/월운 문장 풀 ---------- */
export const SIPSUNG_FLOW = {
  비견: {
    keywords: ['내 힘', '독립', '경쟁'],
    year: [
      '내 힘으로 밀어붙이는 해예요. 동료·친구와 함께하는 일이 늘고, 내 이름으로 무언가를 시작하기 좋아요. 다만 돈이 새는 구멍도 같이 생기니 보증과 대여는 피하세요.',
      '주도권이 생기는 해예요. 남에게 맡기던 일을 직접 쥐게 되고, 그만큼 실력이 남아요. 사람과의 거리 조절만 잘하면 크게 성장하는 한 해예요.'
    ],
    month: [
      '내 페이스로 밀어붙이기 좋은 달이에요. 미뤄둔 일을 내 이름으로 시작하면 힘이 붙어요.',
      '동료·친구와 손잡을 일이 생겨요. 다만 돈 거래는 문서로 남기세요.'
    ],
    todo: ['내 이름 걸고 시작하기', '운동으로 체력 채우기'],
    avoid: ['보증·큰돈 대여', '남과 비교하며 조급해지기']
  },
  겁재: {
    keywords: ['경쟁', '승부', '지출'],
    year: [
      '경쟁이 붙는 해예요. 라이벌이 생기거나 같은 자리를 두고 다툴 수 있어요. 승부욕이 올라오는 만큼 지출도 같이 올라가니 통장을 하나 더 파두세요.',
      '판이 커지는 해예요. 누군가와 힘을 합치면 빠르게 커지지만, 이해관계가 어긋나면 크게 다퉈요. 처음에 역할과 몫을 명확히 하세요.'
    ],
    month: [
      '경쟁이 붙는 달이에요. 실력을 보여줄 기회이니 준비된 사람이 가져가요.',
      '지출이 튀는 달이에요. 큰 결제는 하루 미뤄보세요.'
    ],
    todo: ['실력으로 증명하기', '지출 장부 쓰기'],
    avoid: ['동업·공동투자 서두르기', '감정적인 승부']
  },
  식신: {
    keywords: ['여유', '표현', '건강'],
    year: [
      '먹고 즐기고 표현하는 해예요. 하던 일이 편안하게 풀리고 결과물이 자연스럽게 나와요. 살이 찌기 쉬운 해이니 운동을 같이 시작하세요.',
      '재능이 편하게 나오는 해예요. 억지로 밀지 않아도 일이 굴러가고, 사람들이 당신의 결과물을 찾아와요. 이 여유를 콘텐츠나 기록으로 남기면 자산이 돼요.'
    ],
    month: [
      '편안하게 결과가 나오는 달이에요. 즐기면서 하는 일이 성과로 이어져요.',
      '몸이 달콤해지는 달이에요. 맛있는 것도 좋지만 저녁 산책을 꼭 넣으세요.'
    ],
    todo: ['결과물 기록으로 남기기', '식사·수면 리듬 잡기'],
    avoid: ['나태해져 마감 미루기', '야식과 과음']
  },
  상관: {
    keywords: ['재치', '표현', '돌파'],
    year: [
      '재주가 터지는 해예요. 말과 아이디어가 강해져 콘텐츠·발표·영업에서 빛나요. 다만 윗사람과 부딪히기 쉬우니 말을 한 번 더 고르세요.',
      '울림이 큰 해예요. 하고 싶은 말을 하게 되고, 그 말이 사람을 모아요. 표현은 무기지만 날은 칼이 되니 상대를 이기려 들지 마세요.'
    ],
    month: [
      '말과 아이디어가 빛나는 달이에요. 발표·제안·콘텐츠에 밀어붙이세요.',
      '하고 싶은 말이 많아지는 달이에요. 한 번 더 다듬으면 사람을 얻어요.'
    ],
    todo: ['발표·제안서 밀어붙이기', '아이디어 바로 적기'],
    avoid: ['상사에게 직설적으로 맞서기', '말로 사람 이기기']
  },
  편재: {
    keywords: ['기회', '활동', '큰돈'],
    year: [
      '돈의 흐름이 커지는 해예요. 새로운 수입원·부업·투자 기회가 보여요. 크게 들어오고 크게 나가니 손익을 기록하고, 지인에게 돈을 빌려주는 일은 피하세요.',
      '판을 키우는 해예요. 사람도 돈도 넓어지고, 밖으로 나갈수록 기회가 붙어요. 다만 들뜬 승부는 한 번에 잃을 수 있으니 비중을 정해두세요.'
    ],
    month: [
      '돈이 움직이는 달이에요. 기회가 보이면 작게라도 테스트해보세요.',
      '사람을 만나야 돈이 붙는 달이에요. 약속을 미루지 마세요.'
    ],
    todo: ['수입원 하나 늘리기', '지출·수익 기록'],
    avoid: ['도박성 큰 승부', '지인 돈 거래']
  },
  정재: {
    keywords: ['안정', '저축', '계약'],
    year: [
      '차곡차곡 쌓이는 해예요. 월급·계약·저축처럼 안정적인 돈이 붙어요. 큰 승부보다 꾸준함이 답이고, 이 해에 시작한 저축은 오래 갑니다.',
      '현실이 단단해지는 해예요. 성실함이 인정받고, 계약·급여·정산이 깔끔하게 정리돼요. 대신 모으는 재미에 빠져 쓸 곳을 아끼면 인연이 멀어져요.'
    ],
    month: [
      '돈이 정리되는 달이에요. 구독·고정지출을 점검하기 좋아요.',
      '계약·정산이 잘 풀리는 달이에요. 문서를 꼼꼼히 챙기세요.'
    ],
    todo: ['저축·적립식 시작', '고정지출 점검'],
    avoid: ['수익률만 보고 급하게 옮기기', '인색해지기']
  },
  편관: {
    keywords: ['압박', '승부', '책임'],
    year: [
      '압박과 승부의 해예요. 책임이 커지고 강한 상대를 만나요. 버티면 실력이 남고, 버티지 못하면 소모가 커요. 체력 관리가 곧 성적이에요.',
      '강한 자극이 들어오는 해예요. 시험이든 프로젝트든 한 판을 제대로 치러야 해요. 잠을 줄여서 버티지 말고 루틴으로 버티세요.'
    ],
    month: [
      '압박이 세지는 달이에요. 일의 우선순위를 하나로 줄이세요.',
      '실력을 시험받는 달이에요. 준비한 만큼만 남습니다.'
    ],
    todo: ['체력 루틴 지키기', '할 일 하나로 좁히기'],
    avoid: ['감정적으로 대응하기', '무리한 일정']
  },
  정관: {
    keywords: ['자리', '신뢰', '도약'],
    year: [
      '자리가 잡히는 해예요. 승진·합격·계약처럼 공식적인 일이 잘 풀려요. 규칙을 지키는 게 가장 큰 무기이고, 실력보다 태도가 평가받아요.',
      '인정받는 해예요. 조직에서든 시장에서든 당신의 이름이 공식적으로 올라가요. 지금 하는 일을 바꾸지 말고 한 번 더 깊게 파세요.'
    ],
    month: [
      '공식적인 일이 잘 풀리는 달이에요. 지원·신청·보고를 미루지 마세요.',
      '평판이 쌓이는 달이에요. 약속과 마감을 정확히 지키면 그게 자산이 돼요.'
    ],
    todo: ['지원·보고서 제출', '마감·약속 지키기'],
    avoid: ['규칙을 가볍게 넘기기', '윗사람과의 약속 어기기']
  },
  편인: {
    keywords: ['몰입', '공부', '관찰'],
    year: [
      '혼자 깊어지는 해예요. 공부·연구·자격증에 집중하기 좋아요. 생각이 많아져 사람을 피하게 되니, 약속은 억지로라도 지키면 인복이 유지돼요.',
      '직관이 날카로워지는 해예요. 남들이 못 보는 걸 보게 되고, 그 관찰이 돈이 돼요. 다만 혼자만의 세계에 오래 머물면 기회가 지나갑니다.'
    ],
    month: [
      '혼자 몰입하기 좋은 달이에요. 공부·정리에 시간을 크게 쓰세요.',
      '직관이 잘 맞는 달이에요. 다만 확신만 믿고 사람을 자르지는 마세요.'
    ],
    todo: ['공부·자격증 진도', '혼자 정리하는 시간'],
    avoid: ['연락 미루고 잠적하기', '확신에 찬 단정']
  },
  정인: {
    keywords: ['배움', '보호', '합격'],
    year: [
      '배움과 보호의 해예요. 스승·후원·합격운이 붙어요. 다만 편해지려는 마음이 커져 실행이 느려질 수 있으니, 배운 것을 바로 한 번 써보세요.',
      '사람이 나를 도와주는 해예요. 혼자 하려던 일을 도움받아 풀면 훨씬 빨라져요. 대신 받기만 하면 다음 해에 빚처럼 돌아옵니다.'
    ],
    month: [
      '배움이 붙는 달이에요. 자격증·강의·책을 시작하기 좋아요.',
      '도움을 받기 좋은 달이에요. 부탁을 미루지 마세요.'
    ],
    todo: ['배운 것 하나 실행', '도움 요청하기'],
    avoid: ['준비만 하다 시작 못 하기', '받기만 하기']
  }
};

export const DAEUN_FLOW = {
  비견: ['내 힘으로 판을 짜는 10년이에요. 동업보다 독립이 맞고, 내 이름으로 남는 일을 만들기 좋아요. 사람과 돈을 동시에 챙기려다 둘 다 놓칠 수 있으니 순서를 정하세요.',
    '주도권이 내게 오는 10년이에요. 남 밑에서 배우던 것을 직접 해볼 기회가 생겨요. 초반 3년에 기반을 잡으면 뒤가 편해요.'],
  겁재: ['경쟁이 많은 10년이에요. 라이벌이 생기고 이해관계가 엉키기 쉬워요. 계약서와 지분을 처음부터 명확히 하는 습관이 이 10년을 지켜줘요.',
    '사람과 돈이 함께 움직이는 10년이에요. 크게 벌 수도 크게 잃을 수도 있어, 비상금을 항상 따로 두세요.'],
  식신: ['편안하게 결과가 쌓이는 10년이에요. 하던 일이 익숙해지고 후배·고객이 따라붙어요. 살이 찌는 시기이니 몸을 함께 관리하세요.',
    '먹고 즐기고 만드는 10년이에요. 이 시기에 만든 콘텐츠·기술이 평생 자산이 돼요.'],
  상관: ['재주가 크게 드러나는 10년이에요. 말·글·재능으로 이름을 얻기 좋아요. 다만 윗사람과의 마찰이 잦아, 회사를 옮기거나 독립하는 결정이 올 수 있어요.',
    '표현이 강해지는 10년이에요. 창작·강의·영업에서 성과가 나지만, 말이 사람을 베지 않게 조심하세요.'],
  편재: ['돈의 판이 커지는 10년이에요. 부업·투자·사업 등 여러 수입원이 생겨요. 크게 벌고 크게 쓰는 흐름이라, 남는 돈을 묶어두는 장치가 필요해요.',
    '활동 반경이 넓어지는 10년이에요. 이동·해외·영업에서 기회가 커요. 다만 몸이 두 개가 아니니 하나를 고르세요.'],
  정재: ['차곡차곡 쌓이는 10년이에요. 결혼·집·저축처럼 안정적인 것이 붙어요. 큰 승부보다 꾸준함이 이 시기의 정답이에요.',
    '현실이 단단해지는 10년이에요. 월급과 자산이 같이 늘어요. 지출을 아끼는 재미에 빠지면 인연이 멀어져요.'],
  편관: ['압박이 큰 10년이에요. 책임이 커지고 강한 상대를 만나요. 버티면 실력이 남지만, 버티지 못하면 건강이 먼저 무너져요.',
    '한 판을 제대로 치러야 하는 10년이에요. 시험·승진·경쟁에서 실력이 증명돼요. 잠을 줄이지 말고 루틴으로 버티세요.'],
  정관: ['자리가 잡히는 10년이에요. 승진·합격·계약 같은 공식적인 일이 잘 풀려요. 규칙을 지키는 사람이 이 시기에 가장 멀리 가요.',
    '평판이 쌓이는 10년이에요. 실력보다 태도가 평가받아요. 지금 하는 일을 바꾸지 말고 깊게 파세요.'],
  편인: ['혼자 깊어지는 10년이에요. 공부·연구·기술에 몰입하기 좋아요. 사람을 피하는 습관이 생기면 기회가 줄어드니, 최소한의 관계는 유지하세요.',
    '직관이 날카로워지는 10년이에요. 남이 못 보는 걸 보고 돈으로 바꿔요. 확신이 강해질수록 한 번 더 확인하세요.'],
  정인: ['배움과 보호를 받는 10년이에요. 스승·후원·자격이 붙어요. 편안함에 머물면 실행이 늦어지니, 배운 것을 바로 써보세요.',
    '사람이 나를 도와주는 10년이에요. 혼자 하려던 일을 도움받아 풀면 훨씬 빨라져요.']
};

const MONTH_TITLE = {
  비견: '내 페이스로 가는 달', 겁재: '경쟁이 붙는 달', 식신: '여유가 성과가 되는 달', 상관: '재주가 터지는 달',
  편재: '돈이 움직이는 달', 정재: '차곡차곡 쌓이는 달', 편관: '압박을 이기는 달', 정관: '자리가 잡히는 달',
  편인: '혼자 깊어지는 달', 정인: '배움이 붙는 달'
};

const JOBS = {
  비견: ['1인 사업·프리랜서', '전문 컨설팅', '현장 전문직', '스포츠·강사'],
  겁재: ['영업·입찰', '사업개발(BD)', '중개·유통', '이벤트·프로모션'],
  식신: ['외식·푸드', '콘텐츠 제작', '교육·복지', '의료·요양'],
  상관: ['방송·크리에이터', '마케팅·광고', '강의·컨설팅', '디자인·기획'],
  편재: ['영업·영업관리', '사업·투자', '유통·무역', '해외영업'],
  정재: ['재무·회계', '은행·보험', '총무·구매', '공공·행정'],
  편관: ['군인·경찰·소방', '의료(응급·외과)', '법조·감사', '안전·품질'],
  정관: ['대기업·공기업', '인사·관리', '공무원', '제조·생산관리'],
  편인: ['연구·개발', 'IT·데이터', '의료 진단', '역술·상담'],
  정인: ['교육·교수', '행정·공공', '출판·도서', '의료·간호']
};

const SIPSUNG_KEYWORD = {
  비견: ['주관', '독립', '추진'], 겁재: ['승부', '결단', '돌파'], 식신: ['여유', '표현', '낭만'],
  상관: ['재치', '재능', '표현'], 편재: ['활동', '기회', '수완'], 정재: ['성실', '안정', '실속'],
  편관: ['책임', '추진', '승부'], 정관: ['신뢰', '원칙', '안정'], 편인: ['직관', '몰입', '통찰'], 정인: ['배움', '포용', '보호']
};

const SEASON_LINE = { 寅: '봄 문턱', 卯: '봄 한복판', 辰: '늦봄', 巳: '초여름', 午: '한여름', 未: '늦여름', 申: '가을 초입', 酉: '가을 한복판', 戌: '늦가을', 亥: '겨울 문턱', 子: '겨울 한복판', 丑: '늦겨울' };

const MATCH_EL = { 목: '물·흙이 많은 사람', 화: '나무·불이 많은 사람', 토: '불·금이 많은 사람', 금: '흙·물이 많은 사람', 수: '금·나무가 많은 사람' };

/* ---------- 유틸 ---------- */
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function pickN(rng, arr, n) {
  const copy = [...arr], out = [];
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]);
  return out;
}
function j(...parts) { return parts.filter(Boolean).join(' '); }

/** 받침에 맞춰 서술격 조사: copula('강물') → '이에요', copula('나무') → '예요' */
export function copula(word) {
  const w = String(word);
  const code = w.charCodeAt(w.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return '예요';
  return (code - 0xac00) % 28 !== 0 ? '이에요' : '예요';
}

/** 받침에 맞춰 조사 붙이기: josa('목','이가') → '목이' */
export function josa(word, type) {
  const w = String(word);
  const code = w.charCodeAt(w.length - 1);
  if (code < 0xac00 || code > 0xd7a3) {
    return w + ({ '이가': '가', '은는': '는', '을를': '를', '과와': '와', '으로': '로' }[type] || '');
  }
  const jong = (code - 0xac00) % 28;
  const has = jong !== 0;
  const map = {
    '이가': has ? '이' : '가',
    '은는': has ? '은' : '는',
    '을를': has ? '을' : '를',
    '과와': has ? '과' : '와',
    '으로': has && jong !== 8 ? '으로' : '로'
  };
  return w + (map[type] || '');
}

/** 일간 강약: 월지 가중치 포함 */
export function dayStrength(chart) {
  const dayEl = GAN_EL[chart.dayGan];
  const producer = { 목: '수', 화: '목', 토: '화', 금: '토', 수: '금' };
  const support = [dayEl, producer[dayEl]];
  let s = 0, o = 0;
  chart.pillars.forEach((p, i) => {
    if (p.unknown) return;
    const w = i === 1 ? 2 : 1;
    [p.ganEl, p.zhiEl].forEach(el => { if (el === dayEl || el === support[1]) s += w; else o += w; });
  });
  const monthEl = chart.pillars[1].zhiEl;
  if (monthEl === dayEl) s += 2; else if (monthEl === support[1]) s += 1; else o += 2;
  return { strong: s >= o, s, o, ratio: Math.round((s / (s + o)) * 100) };
}

/** 재물 그릇 점수 */
function moneyScore(chart, strength) {
  const c = chart.sipsungCount;
  let sc = 40;
  sc += (c['정재'] || 0) * 10 + (c['편재'] || 0) * 9;
  sc += (c['식신'] || 0) * 7 + (c['상관'] || 0) * 5;
  sc += (c['비견'] || 0) * 3 + (c['겁재'] || 0) * 2;
  sc += (c['정관'] || 0) * 4;
  if (!c['정재'] && !c['편재']) sc -= 12;
  if (strength && !strength.strong && ((c['정재'] || 0) + (c['편재'] || 0)) >= 3) sc -= 12;
  if (strength && !strength.strong && sc > 84) sc = 84;
  return Math.max(20, Math.min(95, sc));
}

/** 오행 관계 문장 */
function relationSentence(chart, gzZhi) {
  const dz = chart.dayZhi;
  const pairs = { '子丑': '육합', '寅亥': '육합', '卯戌': '육합', '辰酉': '육합', '巳申': '육합', '午未': '육합' };
  const chung = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
  const key = dz + gzZhi, key2 = gzZhi + dz;
  if (pairs[key]) return { type: '합', text: `일지와 ${ZHI_KOR[gzZhi]}·${ZHI_KOR[dz]} 육합이 걸려 사람 인연과 일이 부드럽게 풀려요.` };
  if (chung.includes(key) || chung.includes(key2)) return { type: '충', text: `일지와 ${ZHI_KOR[dz]}·${ZHI_KOR[gzZhi]} 충이 걸려 이동·변동·다툼이 생기기 쉬워요.` };
  return null;
}

/* ---------- 메인 ---------- */
export function buildReport(chart) {
  const rng = seededRandom(hashStr(`${chart.meta.solar}${chart.meta.solarTime}${chart.meta.gender}${chart.ilju}${chart.meta.cityKey}`));
  const stem = stemOf(chart.dayGan);
  const branch = branchOf(chart.dayZhi);
  const ilju = ILJU[chart.ilju] || { line: '', shadow: '', love: '' };
  const strength = dayStrength(chart);
  const sc = chart.sipsungCount;
  const sorted = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  const dominant = sorted[0] ? sorted[0][0] : '비견';
  const second = sorted[1] ? sorted[1][0] : '식신';
  const absent = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'].filter(k => !sc[k]);
  const ABSENT_GROUPS = [
    { names: '재성(정재·편재)', keys: ['정재', '편재'], text: '돈을 쫓기보다 하던 일에 몰입하는 편이에요. 수입 구조를 의식적으로 설계해야 해요.' },
    { names: '관성(정관·편관)', keys: ['정관', '편관'], text: '조직의 규칙보다 내 방식이 편해요. 다만 평가받는 자리에서는 규칙이 무기가 돼요.' },
    { names: '식상(식신·상관)', keys: ['식신', '상관'], text: '표현이 아껴져 있어요. 말·글·콘텐츠로 꺼내는 연습이 곧 재물이 돼요.' },
    { names: '인성(정인·편인)', keys: ['정인', '편인'], text: '혼자 익히기보다 사람에게 배우는 게 빨라요. 스승과 자료를 적극 쓰세요.' },
    { names: '비겁(비견·겁재)', keys: ['비견', '겁재'], text: '내 힘으로 밀기보다 사람에게 기대는 편이에요. 혼자 결정하는 연습이 필요해요.' }
  ];
  const absentGroup = ABSENT_GROUPS.find(g => g.keys.every(k => !sc[k]));
  const name = chart.meta.name || '당신';
  const strongEl = chart.ohaeng.strongest;
  const weakEl = chart.ohaeng.weakest;
  const elCount = chart.ohaeng.count;
  const noEl = chart.ohaeng.missing;

  const tags = pickN(rng, [...new Set([...stem.key, ...(SIPSUNG_KEYWORD[dominant] || [])])], 4);

  /* 1. 한 줄 캐릭터 */
  const headlineTitle = pick(rng, [
    `${stem.short} 같은 ${branch.animal}`,
    `${branch.animal} × ${stem.short}`,
    `${branch.animal}의 얼굴, ${stem.short}의 심장`
  ]);

  const oneLine = j(ilju.line, pick(rng, [
    `한마디로 '${tags[0]} · ${tags[1]}' 타입이에요.`,
    `요즘 말로 하면 '${josa(tags[0], '은는')} 있는데 ${josa(tags[1], '은는')} 아껴 쓰는' 타입이에요.`,
    `처음 보면 ${tags[0]}, 알수록 ${josa(tags[1], '이가')} 보이는 사람이에요.`
  ]));

  /* 2. 성격 팩폭 */
  const personality = [];
  personality.push({
    h: '도사님의 썰 — 이 사주를 한 장면으로',
    body: [
      pick(rng, [
        `자, 커피 한 잔 놓고 얘기해볼까요. ${name} 사주는 겉으로 보이는 것보다 안이 훨씬 재밌는 사주예요.`,
        `이 사주, 처음엔 조용해 보이는데 한 겹 벗기면 이야기가 나와요. 하나씩 풀어볼게요.`,
        `미리 말하면 ${name} 사주는 '${headlineTitle}' — 이 한마디로 요약돼요. 나머지는 그 이유를 설명하는 과정이고요.`
      ]),
      `${SEASON_LINE[chart.pillars[1].zhi]}에 태어나 ${chart.dayGan}(${GAN_KOR[chart.dayGan]})의 중심을 받았어요. ${stem.strength}`
    ]
  });
  personality.push({
    h: '타고난 기질',
    body: [
      `${name}${chart.meta.name ? '님' : ''}의 중심은 ${chart.dayGan}(${GAN_KOR[chart.dayGan]}) 일간, ${stem.image}${copula(stem.image)}. ${stem.strength}`,
      `일지가 ${branch.animal}(${chart.dayZhi}) 자리라서 ${branch.traits}. 겉으로는 ${pick(rng, ['부드러워 보여도', '조용해 보여도', '편해 보여도', '차분해 보여도'])} 속에 자기 기준이 확실해요.`
    ]
  });
  personality.push({
    h: '팩폭 — 남들은 모르는 진짜 속마음',
    body: [
      `${stem.blind} ${ilju.shadow}`,
      strength.strong
        ? pick(rng, [
            `기운이 강한 편(${strength.ratio}%)이라 밀어붙이는 힘은 좋지만, 남의 도움을 '지는 것'처럼 느껴요. 혼자 다 하면 몸이 먼저 망가져요.`,
            `중심이 단단한 편(${strength.ratio}%)이에요. 그래서 남이 흔들려도 버티지만, 그 단단함이 고집으로 보일 때가 있어요.`,
            `쉽게 안 휘는 사주(${strength.ratio}%)예요. 대신 휘어야 할 순간까지 버티다 타이밍을 놓칠 수 있어요.`
          ])
        : pick(rng, [
            `기운이 약한 편(${strength.ratio}%)이라 눈치를 많이 봐요. 참는 게 미덕이 아니라, 한 번씩 '싫어요'를 말해야 관계가 오래가요.`,
            `주변 기운에 영향받기 쉬운 편(${strength.ratio}%)이에요. 좋은 사람 옆에 있으면 크게 자라고, 나쁜 환경에서는 빨리 지쳐요.`,
            `안으로 움츠러드는 편(${strength.ratio}%)이에요. 준비가 끝나도 시작을 미루니, 작게라도 먼저 걸어보세요.`
          ]),
      `${dominant} 기운이 ${sc[dominant]}개로 가장 많아서 ${SIPSUNG[dominant].when}. ${absentGroup ? `${absentGroup.names} 기운이 비어 있어 ${absentGroup.text}` : '십성이 고르게 흩어져 있어 한쪽으로 치우치지 않아요.'}`
    ]
  });
  personality.push({
    h: '이렇게 쓰면 무기, 이렇게 쓰면 독',
    body: [
      `무기: ${pick(rng, [stem.strength, `${dominant} 기운을 쓸 때가 가장 강해요. ${SIPSUNG[dominant].when}.`])}`,
      `독: ${SIPSUNG[dominant].over || stem.blind}. ${chart.ohaeng.count[strongEl] >= 3 ? `${strongEl} 기운이 ${chart.ohaeng.count[strongEl]}개로 넘쳐서 ${OHAENG[strongEl].over}` : ''}`
    ]
  });

  /* 3. 연애 */
  const dohwa = chart.sinsal.filter(s => s.name === '도화' || s.name === '홍염');
  const gwan = (sc['정관'] || 0) + (sc['편관'] || 0);
  const jae = (sc['정재'] || 0) + (sc['편재'] || 0);
  const loveBody = [
    pick(rng, ['연애 얘기부터 할까요. 이건 사주에서 제일 솔직한 부분이에요.', '연애는 사주가 다 말해줘요. 숨겨봐야 티가 나죠.', '좋아하는 사람 앞에서 어떤 사람인지, 사주에 다 적혀 있어요.']),
    `${branch.animal}(${chart.dayZhi}) 일지의 연애 스타일 — ${branch.love}. ${ilju.love}.`,
    dohwa.length
      ? `${dohwa.map(d => d.name + '살').join('·')}이 있어 사람을 끄는 힘이 좋아요. 인기가 많은 만큼 '누가 진짜인지' 고르는 눈이 필요해요.`
      : `도화는 없지만 ${pick(rng, ['한 번 마음을 주면 오래 가는', '표현은 서툴어도 속은 깊은', '좋아할수록 티가 나는'])} 타입이에요.`,
    chart.meta.gender === 'M'
      ? (jae ? `재성이 ${jae}개라 인연을 만나는 자리가 돈과 일하는 현장이에요. 일하다 인연이 생기는 패턴이에요.` : '재성이 비어 있어 인연이 일상 밖에서 들어와요. 새로운 모임을 의식적으로 만들어야 해요.')
      : (gwan ? `관성이 ${gwan}개라 연애보다 '될 사람'을 기다리는 편이에요. 기준을 조금 낮추면 인연이 빨라져요.` : '관성이 비어 있어 인연이 늦게 오는 편이에요. 먼저 다가가는 쪽이 유리해요.'),
    strength.strong
      ? '관계에서 주도권을 쥐고 싶어 해요. 그게 매력이지만 상대가 숨 쉴 틈을 줘야 오래가요.'
      : '상대에게 맞추다 보면 정작 내가 원하는 걸 말하지 못해요. 한 번은 솔직하게 말해보세요.'
  ];

  /* 4. 재물 */
  const mScore = moneyScore(chart, strength);
  const moneyGrade = mScore >= 75 ? '큰 그릇' : mScore >= 60 ? '꾸준한 그릇' : '모으는 그릇';
  const moneyBody = [
    pick(rng, ['돈 얘기, 솔직하게 갑니다.', '재물은 사주에서 제일 현실적인 부분이에요. 희망 섞지 않고 말할게요.', '돈은 그릇만큼 들어와요. 이 사주의 그릇부터 보죠.']),
    jae
      ? `재성이 ${jae}개 있어요. ${(sc['정재'] || 0) >= (sc['편재'] || 0) ? '정재가 중심이라 꾸준히 쌓는 방식이 맞아요. 월급·적립·계약처럼 정해진 돈이 잘 붙어요.' : '편재가 중심이라 크게 벌고 크게 쓰는 방식이 맞아요. 다만 손익 기록이 없으면 남는 게 없어요.'}`
      : '재성이 비어 있는 사주예요. 돈을 쫓기보다 잘하는 일에 몰입할 때 돈이 따라오는 구조예요. 시키는 일만 하면 돈이 안 붙어요.',
    (sc['식신'] || 0) + (sc['상관'] || 0)
      ? '식상이 있어 내 재주로 돈을 만드는 힘이 좋아요. 기술·콘텐츠·영업처럼 내 손에서 나온 결과물이 수입이 돼요.'
      : '식상이 약해 재주를 돈으로 바꾸는 데 시간이 걸려요. 대신 한 우물을 오래 파면 그게 무기가 돼요.',
    `재물 그릇은 '${moneyGrade}'형(${mScore}점)이에요. ${mScore >= 75 ? '기회가 오면 크게 키울 수 있지만, 지킬 장치(비상금·보험)를 먼저 만드세요.' : mScore >= 60 ? '한 번에 크게 보기보다 매달 같은 금액을 자동이체로 쌓는 방식이 승률이 높아요.' : '작은 돈을 모으는 감각은 좋아요. 다만 큰 결단을 미루면 기회도 같이 미뤄져요.'}`
  ];

  /* 5. 직장 */
  const workBody = [
    pick(rng, ['일 얘기로 넘어가면 — 이 사주는 어디서 힘을 쓰느냐가 반이에요.', "직장운은 '어디에 두느냐'보다 '어떻게 쓰느냐'가 커요.", '회사에서 어떤 사람으로 보이는지, 사주가 꽤 정확하게 말해줍니다.']),
    (sc['정관'] || 0) + (sc['편관'] || 0)
      ? `관성이 ${(sc['정관'] || 0) + (sc['편관'] || 0)}개예요. 조직에서 평가받고 자리를 잡는 힘이 있어요. ${strength.strong ? '다만 위에서 누르면 크게 반발하니, 실력으로 인정받는 자리를 고르세요.' : '압박이 오면 몸이 먼저 지치니, 무리한 목표보다 루틴을 지키세요.'}`
      : '관성이 비어 있어 정해진 틀 안에서 답답함을 느껴요. 자율성이 큰 조직이나 내 일을 만드는 쪽이 맞아요.',
    `강점은 ${dominant} 기운 — ${SIPSUNG[dominant].when}. 그래서 ${SIPSUNG[dominant].work}.`,
    `어울리는 자리는 아래와 같아요. ${stem.work}`
  ];

  /* 6. 건강 */
  const healthBody = [
    pick(rng, ['몸 얘기는 짧게, 대신 확실하게 할게요.', "건강은 사주에서 유일하게 '미리' 알 수 있는 부분이에요.", '아픈 데는 이유가 있어요. 오행이 어디로 쏠렸는지 보면 보여요.']),
    `오행에서 ${josa(strongEl, '이가')} ${elCount[strongEl]}개로 가장 많고, ${josa(weakEl, '은는')} ${elCount[weakEl]}개로 가장 적어요.`,
    OHAENG[strongEl].over,
    (noEl.length ? `특히 ${noEl.join('·')} 기운이 아예 없어요. ` : '') + `부족한 ${weakEl} 기운은 이렇게 채워보세요 — ${OHAENG[weakEl].fix}.`,
    `약한 곳: ${OHAENG[weakEl].body}. 증상이 반복되면 사주 탓으로 넘기지 말고 검진을 받으세요.`
  ];

  /* 7. 세운 */
  const y26 = chart.seun.find(s => s.year === 2026) || chart.seun[0];
  const y27 = chart.seun.find(s => s.year === 2027) || chart.seun[1];
  const flow26 = SIPSUNG_FLOW[y26.sipsung];
  const flow27 = SIPSUNG_FLOW[y27.sipsung];
  const rel26 = relationSentence(chart, y26.zhi);
  const rel27 = relationSentence(chart, y27.zhi);

  const seunBody = (y, flow, rel) => [
    `${y.year}년은 ${y.gz}(${GAN_KOR[y.gan]}${ZHI_KOR[y.zhi]})년, 일간 기준 ${y.sipsung}의 기운이 들어와요.`,
    pick(rng, flow.year),
    rel ? rel.text : `일지와 특별한 충·합은 없어서 흐름은 무난하게 이어져요. ${y.sipsungZhi} 기운이 생활 속에서 은근히 작용해요.`,
    `키워드: ${flow.keywords.join(' · ')}`
  ];

  /* 8. 대운 */
  const cur = chart.daeun.current;
  const curFlow = SIPSUNG_FLOW[cur.sipsung] || SIPSUNG_FLOW['비견'];

  /* ---------- 유료 파트 ---------- */
  const months = chart.months2027.map(m => {
    const flow = SIPSUNG_FLOW[m.sipsung];
    const rel = relationSentence(chart, m.zhi);
    let score = 62;
    if (['정재', '편재', '식신', '정관'].includes(m.sipsung)) score += 8;
    if (['편관', '상관'].includes(m.sipsung)) score -= strength.strong ? 0 : 7;
    if (m.sipsung === dominant) score += 4;
    if (rel && rel.type === '합') score += 7;
    if (rel && rel.type === '충') score -= 9;
    score += Math.floor(rng() * 7) - 3;
    score = Math.max(48, Math.min(96, score));
    return {
      month: m.month, gz: m.gz, ganKor: m.ganKor, zhiKor: m.zhiKor,
      sipsung: m.sipsung, score,
      keyword: pick(rng, flow.keywords),
      title: MONTH_TITLE[m.sipsung],
      body: [
        `${m.month}월은 ${m.gz}월, ${m.sipsung} 기운이 들어오는 달이에요.`,
        pick(rng, flow.month),
        rel ? rel.text : ''
      ].filter(Boolean).join(' '),
      todo: flow.todo, avoid: flow.avoid
    };
  });

  const moneyMonths = months.filter(m => ['편재', '정재', '식신'].includes(m.sipsung)).sort((a, b) => b.score - a.score).slice(0, 3).sort((a, b) => a.month - b.month);
  const CHEONEUL = { 甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'], 乙: ['子', '申'], 己: ['子', '申'], 丙: ['亥', '酉'], 丁: ['亥', '酉'], 壬: ['卯', '巳'], 癸: ['卯', '巳'], 辛: ['午', '寅'] };
  const helperMonths = months
    .filter(m => (CHEONEUL[chart.dayGan] || []).includes(m.gz[1]) || ['정인', '정관'].includes(m.sipsung))
    .slice(0, 2);
  const cautionMonths = months.filter(m => m.score <= 58 || (relationSentence(chart, m.gz[1]) || {}).type === '충').slice(0, 3);

  const daeunDetail = chart.daeun.list.slice(0, 5).map((d, i) => {
    const flow = SIPSUNG_FLOW[d.sipsung] || SIPSUNG_FLOW['비견'];
    return {
      ...d,
      title: `${d.gz} 대운 · ${d.startAge}~${d.endAge}세`,
      body: `${d.startYear}~${d.endYear}년, ${d.sipsung} 대운이에요. ${pick(rng, DAEUN_FLOW[d.sipsung] || [flow.year[0]])}`,
      keyword: flow.keywords[0]
    };
  });

  const lifetime = {
    money: `재물 그릇은 '${moneyGrade}'형이에요. ${moneyMonths.length ? `2027년에는 ${moneyMonths.map(m => m.month + '월').join('·')}에 돈이 움직여요.` : '2027년은 큰돈보다 기반을 다지는 해예요.'} ${mScore >= 60 ? '평생 흐름에서는 30대 중반 이후 재물이 안정되는 구조예요.' : '평생 흐름에서는 30대 초반의 선택이 재물의 크기를 가르는 구조예요.'}`,
    love: `${chart.meta.gender === 'M' ? '재성' : '관성'}이 ${chart.meta.gender === 'M' ? jae : gwan}개. ${(chart.meta.gender === 'M' ? jae : gwan) >= 2 ? '인연이 여러 번 오는 사주라, 첫 인연보다 두 번째 인연이 더 깊어요.' : '인연이 한 번에 깊게 오는 사주라, 서두르면 놓쳐요.'}`,
    work: `${dominant} 기운을 쓰는 일이 평생 직업운의 축이에요. ${JOBS[dominant][0]}에서 시작해 ${JOBS[dominant][1]}로 확장하는 흐름이 좋아요.`
  };

  return {
    seed: hashStr(chart.ilju + chart.meta.solar),
    name,
    iljuName: `${GAN_KOR[chart.ilju[0]]}${ZHI_KOR[chart.ilju[1]]}(${chart.ilju}) 일주`,
    headline: { title: headlineTitle, oneLine, tags },
    brief: {
      strength: strength.strong ? '신강(기운이 강함)' : '신약(기운이 여림)',
      strengthRatio: strength.ratio,
      dominant, second, absent,
      moneyGrade, moneyScore: mScore
    },
    free: {
      personality,
      love: { title: '연애', body: loveBody, match: MATCH_EL[weakEl] || '기운이 다른 사람' },
      money: { title: '재물', body: moneyBody, grade: moneyGrade },
      work: { title: '직장·커리어', body: workBody, jobs: JOBS[dominant] },
      health: { title: '건강', body: healthBody },
      seun2026: { title: '2026 병오년', body: seunBody(y26, flow26, rel26), keywords: flow26.keywords },
      seun2027: { title: '2027 정미년', body: seunBody(y27, flow27, rel27), keywords: flow27.keywords },
      daeunNow: {
        title: `지금 대운 ${cur.gz} (${cur.startAge}~${cur.endAge}세)`,
        body: `${cur.sipsung} 대운을 지나는 중이에요. ${pick(rng, curFlow.year)}`
      }
    },
    paid: {
      months,
      moneyMonths: moneyMonths.map(m => ({ month: m.month, text: `${m.month}월(${m.gz}) — ${m.title}. ${m.body}` })),
      helperMonths: helperMonths.map(m => ({ month: m.month, text: `${m.month}월 — 귀인·도움의 달. ${m.body}` })),
      cautionMonths: cautionMonths.map(m => ({ month: m.month, text: `${m.month}월(${m.gz}) — ${m.title}. ${m.body}` })),
      daeunList: daeunDetail,
      lifetime
    }
  };
}

/** 궁합 풀이 문장 */
export function buildCompatibility(aChart, bChart, scoreData) {
  const a = buildReport(aChart), b = buildReport(bChart);
  const aStem = stemOf(aChart.dayGan), bStem = stemOf(bChart.dayGan);
  const aBranch = branchOf(aChart.dayZhi), bBranch = branchOf(bChart.dayZhi);
  const rng = seededRandom(hashStr(aChart.ilju + bChart.ilju + 'hap'));
  return {
    score: scoreData.score,
    grade: scoreData.grade,
    headline: `${aStem.core} × ${bStem.core}, ${scoreData.score}점`,
    lines: [
      `${aChart.ilju} 일주와 ${bChart.ilju} 일주가 만났어요. ${scoreData.notes[0] || ''}`,
      `생활 리듬은 ${josa(aBranch.animal, '과와')} ${bBranch.animal}의 궁합. ${scoreData.notes[1] || aBranch.love + ' / ' + bBranch.love}`,
      scoreData.notes[2] || `${pick(rng, ['한 사람이 맞추고 한 사람이 끌고 가는', '둘 다 물러서다 타이밍을 놓치는', '한 명이 먼저 손 내밀면 풀리는'])} 관계예요.`
    ],
    fights: `${aStem.blind.split('.')[0]} / ${bStem.blind.split('.')[0]} — 이 두 지점이 부딪히면 크게 싸워요.`,
    advice: pick(rng, [
      '싸움이 길어지면 그날은 결론을 내지 마세요. 다음 날 아침에 다시 말하면 절반은 풀려요.',
      '상대가 화낼 때 논리로 이기려 하지 마세요. 먼저 "힘들었겠다" 한마디가 열쇠예요.',
      '각자 혼자 있는 시간을 하루 30분씩 보장하세요. 그게 이 관계의 안전장치예요.'
    ])
  };
}
