/**
 * saju-engine.js — 만세력 계산 엔진 (클라이언트)
 * 검증된 lunar-javascript(v1.7.8, MIT)의 절기·음양력 계산을 사용하고,
 * 그 위에 십성·오행·신살·대운·세운·궁합 로직을 얹었습니다.
 *
 * 정확도 원칙
 *  - 년주/월주는 24절기 '절입 시각' 기준 (입춘~다음 입춘)
 *  - 일주는 60갑자 순환, 시주는 12시진(+야자시/조자시 선택)
 *  - 출생지 경도 보정(진태양시): (경도 - 표준자오선) × 4분, 균시차 선택
 */
import { UNSEONG_KR, NAYIN_KR, JIEQI_KR } from './saju-data.js';

const Solar = window.Solar;
const Lunar = window.Lunar;

export const CITIES = {
  seoul: { name: '서울', lon: 126.978, tz: 9 },
  busan: { name: '부산', lon: 129.075, tz: 9 },
  daegu: { name: '대구', lon: 128.601, tz: 9 },
  incheon: { name: '인천', lon: 126.705, tz: 9 },
  gwangju: { name: '광주', lon: 126.852, tz: 9 },
  daejeon: { name: '대전', lon: 127.385, tz: 9 },
  ulsan: { name: '울산', lon: 129.311, tz: 9 },
  sejong: { name: '세종', lon: 127.289, tz: 9 },
  suwon: { name: '수원', lon: 127.028, tz: 9 },
  cheonan: { name: '천안', lon: 127.152, tz: 9 },
  asan: { name: '아산', lon: 127.004, tz: 9 },
  cheongju: { name: '청주', lon: 127.49, tz: 9 },
  jeonju: { name: '전주', lon: 127.148, tz: 9 },
  pohang: { name: '포항', lon: 129.343, tz: 9 },
  changwon: { name: '창원', lon: 128.681, tz: 9 },
  jinju: { name: '진주', lon: 128.108, tz: 9 },
  gimhae: { name: '김해', lon: 128.889, tz: 9 },
  yeosu: { name: '여수', lon: 127.66, tz: 9 },
  mokpo: { name: '목포', lon: 126.392, tz: 9 },
  gangneung: { name: '강릉', lon: 128.876, tz: 9 },
  wonju: { name: '원주', lon: 127.92, tz: 9 },
  jeju: { name: '제주', lon: 126.532, tz: 9 },
  tokyo: { name: '도쿄', lon: 139.69, tz: 9 },
  osaka: { name: '오사카', lon: 135.5, tz: 9 },
  beijing: { name: '베이징', lon: 116.4, tz: 8 },
  shanghai: { name: '상하이', lon: 121.47, tz: 8 },
  hanoi: { name: '하노이', lon: 105.85, tz: 7 },
  bangkok: { name: '방콕', lon: 100.5, tz: 7 },
  singapore: { name: '싱가포르', lon: 103.82, tz: 8 },
  dubai: { name: '두바이', lon: 55.27, tz: 4 },
  sydney: { name: '시드니', lon: 151.21, tz: 10 },
  london: { name: '런던', lon: -0.13, tz: 0 },
  paris: { name: '파리', lon: 2.35, tz: 1 },
  newyork: { name: '뉴욕', lon: -74.0, tz: -5 },
  la: { name: 'LA', lon: -118.24, tz: -8 }
};

export const GAN_EL = { 甲: '목', 乙: '목', 丙: '화', 丁: '화', 戊: '토', 己: '토', 庚: '금', 辛: '금', 壬: '수', 癸: '수' };
export const ZHI_EL = { 子: '수', 丑: '토', 寅: '목', 卯: '목', 辰: '토', 巳: '화', 午: '화', 未: '토', 申: '금', 酉: '금', 戌: '토', 亥: '수' };
export const GAN_YY = { 甲: '양', 乙: '음', 丙: '양', 丁: '음', 戊: '양', 己: '음', 庚: '양', 辛: '음', 壬: '양', 癸: '음' };
export const GAN_KOR = { 甲: '갑', 乙: '을', 丙: '병', 丁: '정', 戊: '무', 己: '기', 庚: '경', 辛: '신', 壬: '임', 癸: '계' };
export const ZHI_KOR = { 子: '자', 丑: '축', 寅: '인', 卯: '묘', 辰: '진', 巳: '사', 午: '오', 未: '미', 申: '신', 酉: '유', 戌: '술', 亥: '해' };

const JANGGAN = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'], 辰: ['戊', '乙', '癸'],
  巳: ['丙', '戊', '庚'], 午: ['丁', '己'], 未: ['己', '丁', '乙'], 申: ['庚', '壬', '戊'],
  酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲']
};
const MAIN_QI = { 子: '癸', 丑: '己', 寅: '甲', 卯: '乙', 辰: '戊', 巳: '丙', 午: '丁', 未: '己', 申: '庚', 酉: '辛', 戌: '戊', 亥: '壬' };

const SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };  // 목생화
const GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };   // 목극토

/* ---------- 기본 유틸 ---------- */

export function sipsungOf(dayGan, target) {
  const de = GAN_EL[dayGan], te = GAN_EL[target];
  const sameYY = GAN_YY[dayGan] === GAN_YY[target];
  if (de === te) return sameYY ? '비견' : '겁재';
  if (SAENG[de] === te) return sameYY ? '식신' : '상관';
  if (GEUK[de] === te) return sameYY ? '편재' : '정재';
  if (GEUK[te] === de) return sameYY ? '편관' : '정관';
  return sameYY ? '편인' : '정인';
}

export function relationOf(a, b) { // 오행 관계: 생/극/비화
  if (a === b) return { type: '비화', label: '같은 기운' };
  if (SAENG[a] === b) return { type: '상생', label: `${a}→${b} 상생` };
  if (GEUK[a] === b) return { type: '상극', label: `${a}→${b} 상극` };
  if (SAENG[b] === a) return { type: '피생', label: `${b}→${a} 상생` };
  return { type: '피극', label: `${b}→${a} 상극` };
}

const GAN_HAP = { '甲己': '토', '乙庚': '금', '丙辛': '수', '丁壬': '목', '戊癸': '화' };
const ZHI_HAP6 = { '子丑': '토', '寅亥': '목', '卯戌': '화', '辰酉': '금', '巳申': '수', '午未': '토' };
const ZHI_CHUNG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const ZHI_HYEONG = ['寅巳', '巳申', '寅申', '丑戌', '戌未', '丑未', '子卯'];
const ZHI_PA = ['子酉', '丑辰', '寅亥', '卯午', '巳申', '未戌'];
const ZHI_HAE = ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'];

function pairKey(a, b) { return a + b; }
function inPairs(list, a, b) { return list.includes(pairKey(a, b)) || list.includes(pairKey(b, a)); }

/* ---------- 신살 ---------- */
const CHEONEUL = { 甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'], 乙: ['子', '申'], 己: ['子', '申'], 丙: ['亥', '酉'], 丁: ['亥', '酉'], 壬: ['卯', '巳'], 癸: ['卯', '巳'], 辛: ['午', '寅'] };
const MUNCHANG = { 甲: '巳', 乙: '午', 丙: '申', 戊: '申', 丁: '酉', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
const GEUMYEO = { 甲: '辰', 乙: '巳', 丙: '未', 戊: '未', 丁: '申', 己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅' };
const YANGIN = { 甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午', 己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑' };
const HONGYEOM = { 甲: '午', 乙: '午', 丙: '寅', 丁: '未', 戊: '辰', 己: '辰', 庚: '戌', 辛: '酉', 壬: '子', 癸: '申' };
const SAMHAP = { 寅: '화', 午: '화', 戌: '화', 申: '수', 子: '수', 辰: '수', 巳: '금', 酉: '금', 丑: '금', 亥: '목', 卯: '목', 未: '목' };
const DOHWA = { 화: '卯', 수: '酉', 금: '午', 목: '子' };
const YEOKMA = { 화: '申', 수: '寅', 금: '亥', 목: '巳' };
const HWAGAE = { 화: '戌', 수: '辰', 금: '丑', 목: '未' };
const JANGSEONG = { 화: '午', 수: '子', 금: '酉', 목: '卯' };
const BANAN = { 화: '未', 수: '丑', 금: '戌', 목: '辰' };

function findShensha(dayGan, yearZhi, dayZhi, zhis, gans) {
  const out = [];
  const add = (name, where, note) => out.push({ name, where, note });
  const posName = ['년', '월', '일', '시'];
  zhis.forEach((z, i) => {
    if ((CHEONEUL[dayGan] || []).includes(z)) add('천을귀인', posName[i], '');
    if (MUNCHANG[dayGan] === z) add('문창성', posName[i], '');
    if (GEUMYEO[dayGan] === z) add('금여', posName[i], '');
    if (YANGIN[dayGan] === z) add('양인', posName[i], '');
    if (HONGYEOM[dayGan] === z) add('홍염', posName[i], '');
    const g = SAMHAP[yearZhi];
    if (DOHWA[g] === z) add('도화', posName[i], '년지 기준');
    if (YEOKMA[g] === z) add('역마', posName[i], '년지 기준');
    if (HWAGAE[g] === z) add('화개', posName[i], '년지 기준');
    if (JANGSEONG[g] === z) add('장성', posName[i], '년지 기준');
    if (BANAN[g] === z) add('반안', posName[i], '년지 기준');
  });
  // 천덕/월덕 (월지 기준)
  const monthZhi = zhis[1];
  const CHEONDEOK = { 寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚' };
  const WOLDDEOK = { 寅: '丙', 午: '丙', 戌: '丙', 申: '壬', 子: '壬', 辰: '壬', 亥: '甲', 卯: '甲', 未: '甲', 巳: '庚', 酉: '庚', 丑: '庚' };
  const cd = CHEONDEOK[monthZhi];
  if (gans.includes(cd) || zhis.includes(cd)) add('천덕귀인', gans.includes(cd) ? posName[gans.indexOf(cd)] : posName[zhis.indexOf(cd)], '월지 기준');
  const wd = WOLDDEOK[monthZhi];
  if (gans.includes(wd) || zhis.includes(wd)) add('월덕귀인', gans.includes(wd) ? posName[gans.indexOf(wd)] : posName[zhis.indexOf(wd)], '월지 기준');
  // 일주 기준
  const ilju = dayGan + dayZhi;
  if (['庚辰', '庚戌', '壬辰', '戊戌'].includes(ilju)) add('괴강', '일', '일주 기준');
  if (['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑'].includes(ilju)) add('백호', '일', '일주 기준');
  // 중복 정리
  const seen = new Set();
  return out.filter(s => { const k = s.name + s.where; if (seen.has(k)) return false; seen.add(k); return true; });
}

/* ---------- 균시차 (Equation of Time, NOAA 근사) ---------- */
function equationOfTime(date) {
  const start = new Date(Date.UTC(date.getFullYear(), 0, 0));
  const diff = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start.getTime();
  const n = Math.floor(diff / 86400000);
  const B = (2 * Math.PI * (n - 81)) / 364;
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}

/* ---------- 세운/월운 간지 ---------- */
export function yearGanzhi(y) {
  const idx = ((y - 4) % 60 + 60) % 60;
  const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  return GAN[idx % 10] + ZHI[idx % 12];
}

/** 五虎遁: 연간 → 인월 천간 */
export function monthGanzhi(yearGan, monthZhiIdx /* 0=인 */) {
  const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const ZHI = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
  const startGanOf = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 };
  const g = GAN[(startGanOf[yearGan] + monthZhiIdx) % 10];
  return g + ZHI[monthZhiIdx];
}

/* ---------- 메인 ---------- */
export function computeChart(input) {
  const {
    year, month, day, hour = 12, minute = 0,
    calendar = 'solar', leap = false, gender = 'M',
    cityKey = 'seoul', trueSolar = true, useEot = false, sect = 2, timeKnown = true
  } = input;

  // 1) 음력 → 양력
  let baseSolar;
  let lunarInfo = null;
  if (calendar === 'lunar') {
    const lm = Lunar.fromYmd(year, leap ? -month : month, day);
    const sl = lm.getSolar();
    baseSolar = Solar.fromYmdHms(sl.getYear(), sl.getMonth(), sl.getDay(), hour, minute, 0);
    lunarInfo = lm;
  } else {
    baseSolar = Solar.fromYmdHms(year, month, day, hour, minute, 0);
  }

  // 2) 시간 보정 (경도 + 균시차)
  const city = CITIES[cityKey] || CITIES.seoul;
  const rawDate = new Date(baseSolar.getYear(), baseSolar.getMonth() - 1, baseSolar.getDay(), baseSolar.getHour(), baseSolar.getMinute(), 0);
  let offsetMin = 0;
  if (trueSolar) {
    offsetMin += (city.lon - 15 * city.tz) * 4;
    if (useEot) offsetMin += equationOfTime(rawDate);
  }
  const adjusted = new Date(rawDate.getTime() + Math.round(offsetMin) * 60000);

  const solar = Solar.fromDate(adjusted);
  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();
  ec.setSect(sect);

  const positions = ['년', '월', '일', '시'];
  const gans = [ec.getYearGan(), ec.getMonthGan(), ec.getDayGan(), ec.getTimeGan()];
  const zhis = [ec.getYearZhi(), ec.getMonthZhi(), ec.getDayZhi(), ec.getTimeZhi()];
  const dayGan = gans[2];
  const dayZhi = zhis[2];

  const pillars = positions.map((pos, i) => {
    const gi = i === 3 && !timeKnown;
    const gan = gans[i], zhi = zhis[i];
    return {
      pos, index: i, unknown: gi,
      gan, zhi, ganKor: GAN_KOR[gan], zhiKor: ZHI_KOR[zhi],
      ganEl: GAN_EL[gan], zhiEl: ZHI_EL[zhi],
      sipsung: i === 2 ? '일간' : sipsungOf(dayGan, gan),
      sipsungZhi: gi ? '' : sipsungOf(dayGan, MAIN_QI[zhi]),
      janggan: (JANGGAN[zhi] || []).map(x => ({ gan: x, kor: GAN_KOR[x], el: GAN_EL[x], sipsung: sipsungOf(dayGan, x) })),
      unsung: gi ? '' : (UNSEONG_KR[[ec.getYearDiShi(), ec.getMonthDiShi(), ec.getDayDiShi(), ec.getTimeDiShi()][i]] || [ec.getYearDiShi(), ec.getMonthDiShi(), ec.getDayDiShi(), ec.getTimeDiShi()][i]),
      nayin: gi ? '' : (NAYIN_KR[[ec.getYearNaYin(), ec.getMonthNaYin(), ec.getDayNaYin(), ec.getTimeNaYin()][i]] || [ec.getYearNaYin(), ec.getMonthNaYin(), ec.getDayNaYin(), ec.getTimeNaYin()][i]),
      xunKong: gi ? '' : [ec.getYearXunKong(), ec.getMonthXunKong(), ec.getDayXunKong(), ec.getTimeXunKong()][i]
    };
  });

  // 3) 오행/십성 집계 (시간 모름이면 3주)
  const used = timeKnown ? pillars : pillars.slice(0, 3);
  const elCount = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  used.forEach(p => { elCount[p.ganEl]++; elCount[p.zhiEl]++; });
  const totalEl = Object.values(elCount).reduce((a, b) => a + b, 0);
  const elPct = {};
  Object.keys(elCount).forEach(k => { elPct[k] = Math.round((elCount[k] / totalEl) * 1000) / 10; });

  const sipsungCount = {};
  used.forEach(p => {
    if (p.index !== 2) sipsungCount[p.sipsung] = (sipsungCount[p.sipsung] || 0) + 1;
    const z = sipsungOf(dayGan, MAIN_QI[p.zhi]);
    sipsungCount[z] = (sipsungCount[z] || 0) + 1;
  });

  const sinsal = findShensha(dayGan, zhis[0], zhis[2], timeKnown ? zhis : zhis.slice(0, 3), timeKnown ? gans : gans.slice(0, 3));
  const gongmang = [ec.getYearXunKong(), ec.getDayXunKong()].map(k => [...k].map(c => ZHI_KOR[c] || c).join(''));

  // 4) 대운
  const yun = ec.getYun(gender === 'M' ? 1 : 0, sect);
  const daYunRaw = yun.getDaYun(11);
  const birthYear = solar.getYear();
  const daeun = daYunRaw.slice(1).map((d, i) => {
    const gz = d.getGanZhi();
    return {
      gz, gan: gz[0], zhi: gz[1],
      ganKor: GAN_KOR[gz[0]], zhiKor: ZHI_KOR[gz[1]],
      startYear: d.getStartYear(), endYear: d.getEndYear(),
      startAge: d.getStartAge() - 1, endAge: d.getEndAge() - 1, // 만 나이(포스텔러 표기와 일치)
      sipsung: sipsungOf(dayGan, gz[0]),
      el: GAN_EL[gz[0]]
    };
  });

  const nowYear = new Date().getFullYear();
  const ageNow = nowYear - birthYear;
  const currentDaeun = daeun.find(d => nowYear >= d.startYear && nowYear <= d.endYear) || daeun[0];

  // 5) 세운 (2026 병오 / 2027 정미)
  const seunList = [2026, 2027, 2028].map(y => {
    const gz = yearGanzhi(y);
    return {
      year: y, gz, gan: gz[0], zhi: gz[1],
      sipsung: sipsungOf(dayGan, gz[0]),
      sipsungZhi: sipsungOf(dayGan, MAIN_QI[gz[1]]),
      ganEl: GAN_EL[gz[0]], zhiEl: ZHI_EL[gz[1]],
      relations: describeRelations(gans, timeKnown ? zhis : zhis.slice(0, 3), gz[0], gz[1]),
      age: y - birthYear
    };
  });

  // 6) 2027 월운 (달력 1~12월, 절기 기준 간지)
  const months2027 = [];
  for (let m = 1; m <= 12; m++) {
    // 각 달의 절기월 지지: 2월=인 … 12월=자, 1월=축(전년도 12월)
    let zhiIdx, yGan;
    if (m === 1) { zhiIdx = 11; yGan = yearGanzhi(2026)[0]; }
    else { zhiIdx = m - 2; yGan = yearGanzhi(2027)[0]; }
    const gz = monthGanzhi(yGan, zhiIdx);
    months2027.push({
      month: m, gz, gan: gz[0], zhi: gz[1],
      ganKor: GAN_KOR[gz[0]], zhiKor: ZHI_KOR[gz[1]],
      sipsung: sipsungOf(dayGan, gz[0]),
      sipsungZhi: sipsungOf(dayGan, MAIN_QI[gz[1]]),
      ganEl: GAN_EL[gz[0]], zhiEl: ZHI_EL[gz[1]],
      relations: describeRelations(gans, timeKnown ? zhis : zhis.slice(0, 3), gz[0], gz[1])
    });
  }

  const jieqi = {
    prev: { name: JIEQI_KR[lunar.getPrevJie().getName()] || lunar.getPrevJie().getName(), time: lunar.getPrevJie().getSolar().toYmdHms() },
    next: { name: JIEQI_KR[lunar.getNextJie().getName()] || lunar.getNextJie().getName(), time: lunar.getNextJie().getSolar().toYmdHms() }
  };

  return {
    input: { ...input, hour, minute },
    meta: {
      name: (input.name || '').trim(),
      gender, genderKor: gender === 'M' ? '남자' : '여자',
      calendar, leap, timeKnown, city: city.name, cityKey,
      trueSolar, useEot, sect,
      offsetMin: Math.round(offsetMin * 10) / 10,
      solar: `${baseSolar.getYear()}-${String(baseSolar.getMonth()).padStart(2, '0')}-${String(baseSolar.getDay()).padStart(2, '0')}`,
      solarTime: `${String(baseSolar.getHour()).padStart(2, '0')}:${String(baseSolar.getMinute()).padStart(2, '0')}`,
      lunar: `음력 ${lunar.getYear()}년 ${Math.abs(lunar.getMonth())}월 ${lunar.getDay()}일`,
      lunarLeap: lunar.getMonth() < 0,
      adjustedTime: `${String(adjusted.getHours()).padStart(2, '0')}:${String(adjusted.getMinutes()).padStart(2, '0')}`,
      birthYear
    },
    pillars,
    dayGan, dayZhi,
    ilju: dayGan + dayZhi,
    ohaeng: { count: elCount, pct: elPct, total: totalEl, strongest: strongestEl(elCount), weakest: weakestEl(elCount), missing: Object.keys(elCount).filter(k => elCount[k] === 0) },
    sipsungCount,
    sinsal,
    gongmang,
    daeun: { startAge: yun.getStartYear(), startSolar: yun.getStartSolar().toYmd(), list: daeun, current: currentDaeun, ageNow },
    seun: seunList,
    months2027,
    jieqi,
    etc: { taewon: ec.getTaiYuan(), minggong: ec.getMingGong(), shengong: ec.getShenGong(), xunKong: gongmang }
  };
}

function strongestEl(count) {
  return Object.keys(count).reduce((a, b) => (count[a] >= count[b] ? a : b));
}
function weakestEl(count) {
  return Object.keys(count).reduce((a, b) => (count[a] <= count[b] ? a : b));
}

/** 원국과 특정 간지의 관계(합/충/형/파/해) 서술 */
export function describeRelations(gans, zhis, gan, zhi) {
  const out = [];
  gans.forEach((g, i) => {
    if (i === 3 && !g) return;
    const k = g + gan, k2 = gan + g;
    if (GAN_HAP[k] || GAN_HAP[k2]) out.push({ type: '천간합', with: ['년', '월', '일', '시'][i], detail: `${GAN_KOR[g]}${GAN_KOR[gan]}합 → ${GAN_HAP[k] || GAN_HAP[k2]} 기운` });
  });
  zhis.forEach((z, i) => {
    if (!z) return;
    const pos = ['년', '월', '일', '시'][i];
    if (ZHI_HAP6[z + zhi] || ZHI_HAP6[zhi + z]) out.push({ type: '육합', with: pos, detail: `${ZHI_KOR[z]}${ZHI_KOR[zhi]} 육합` });
    if (inPairs(ZHI_CHUNG, z, zhi)) out.push({ type: '충', with: pos, detail: `${ZHI_KOR[z]}${ZHI_KOR[zhi]} 충` });
    if (inPairs(ZHI_HYEONG, z, zhi)) out.push({ type: '형', with: pos, detail: `${ZHI_KOR[z]}${ZHI_KOR[zhi]} 형` });
    if (inPairs(ZHI_PA, z, zhi)) out.push({ type: '파', with: pos, detail: `${ZHI_KOR[z]}${ZHI_KOR[zhi]} 파` });
    if (inPairs(ZHI_HAE, z, zhi)) out.push({ type: '해', with: pos, detail: `${ZHI_KOR[z]}${ZHI_KOR[zhi]} 해` });
  });
  return out;
}

/** 궁합 */
export function compatibility(a, b) {
  const aGan = a.dayGan, bGan = b.dayGan;
  const aEl = GAN_EL[aGan], bEl = GAN_EL[bGan];
  const rel = relationOf(aEl, bEl);
  let score = 62;
  const notes = [];

  // 일간 관계
  if (rel.type === '상생' || rel.type === '피생') { score += 16; notes.push(`일간이 ${rel.label} 관계라 서로를 자연스럽게 채워줘요.`); }
  else if (rel.type === '비화') { score += 6; notes.push('일간이 같은 오행이라 친구처럼 편하지만, 고집이 부딪히면 양보가 없어요.'); }
  else { score -= 4; notes.push(`일간이 ${rel.label} 관계라 끌리지만 부딪히는 지점이 분명해요.`); }

  // 일지 관계 (배우자궁)
  const z1 = a.dayZhi, z2 = b.dayZhi;
  if (ZHI_HAP6[z1 + z2] || ZHI_HAP6[z2 + z1]) { score += 14; notes.push(`일지가 ${ZHI_KOR[z1]}${ZHI_KOR[z2]} 육합으로 묶여 생활 리듬이 잘 맞아요.`); }
  else if (inPairs(ZHI_CHUNG, z1, z2)) { score -= 6; notes.push(`일지가 ${ZHI_KOR[z1]}${ZHI_KOR[z2]} 충이라 생활 방식에서 부딪히기 쉬워요.`); }
  else if (SAMHAP[z1] && SAMHAP[z1] === SAMHAP[z2]) { score += 8; notes.push('일지가 같은 삼합국이라 가치관의 방향이 비슷해요.'); }

  // 오행 보완
  const aMiss = a.ohaeng.missing, bMiss = b.ohaeng.missing;
  const fillA = Object.keys(a.ohaeng.count).filter(k => a.ohaeng.count[k] <= 1 && b.ohaeng.count[k] >= 2);
  const fillB = Object.keys(b.ohaeng.count).filter(k => b.ohaeng.count[k] <= 1 && a.ohaeng.count[k] >= 2);
  if (fillA.length || fillB.length) {
    score += 8;
    const fill = [...new Set([...fillA, ...fillB])].slice(0, 3);
    notes.push(`서로에게 부족한 기운을 채워주는 조합이에요 — ${fill.join('·')} 기운이 특히 그래요.`);
  }
  if (aMiss.length && bMiss.length && aMiss.some(x => bMiss.includes(x))) {
    score -= 3;
    notes.push(`두 사람 모두 ${aMiss.filter(x => bMiss.includes(x)).join('·')} 기운이 비어 있어, 같은 부분에서 같이 흔들릴 수 있어요.`);
  }

  score = Math.max(42, Math.min(96, Math.round(score + (hashStr(a.ilju + b.ilju) % 9) - 4)));
  return { score, grade: score >= 85 ? '천생연분' : score >= 75 ? '잘 맞는 인연' : score >= 65 ? '노력하면 좋은 사이' : '서로 다른 점을 이해해야 하는 사이', relation: rel, notes };
}

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

export function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
