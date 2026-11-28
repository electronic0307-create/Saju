/**
 * saju-storytoon.js — 「사주각(四柱閣)」 장편 연속 웹툰 생성기 (v7)
 *
 * 바뀐 것
 *  - 항목별 요약 카드 나열 → **한 편의 연속극**. 밤 00:17, 골목 끝 찻집 '사주각'에
 *    들어간 주인공이 도사와 차를 여섯 잔 마시며 자기 인생의 여섯 장을 마주한다.
 *  - 잔마다 맛이 다르고(쓴맛·붉은맛·단맛·화약 맛·약 맛·시간 맛), 앞 컷의 대사가
 *    다음 컷의 팩폭으로 이어진다. 도사·주인공·고양이 '팔자'의 콜백 개그 포함.
 *  - 사주 정보(일간·일주·십성·오행·신살·대운·2027)는 전부 **대사와 장면 속**에 녹임.
 *  - 컷마다 말풍선 자리(pos)·강조 여부·공유용 한 줄(share)을 지정해 얼굴을 가리지 않는다.
 */
import { STEMS, BRANCHES, ILJU, SIPSUNG, OHAENG } from './saju-data.js';
import { GAN_KOR, ZHI_KOR, GAN_EL, yearGanzhi, sipsungOf, seededRandom, hashStr } from './saju-engine.js';
import { SIPSUNG_FLOW, DAEUN_FLOW, josa } from './saju-text.js';
import { ILGAN_DEEP, BRANCH_DEEP, LUCK_EL, SPOUSE_EL, SIPSUNG_DEEP } from './saju-deep-data.js';

const SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
const GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
const PRODUCER = { 목: '수', 화: '목', 토: '화', 금: '토', 수: '금' };
const EL_NAME = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
const EL_TASTE = { 목: '풀 냄새', 화: '그을린 냄새', 토: '젖은 흙 냄새', 금: '쇠 냄새', 수: '빗물 냄새' };
const SEASON = { 寅: '봄', 卯: '봄', 辰: '환절기', 巳: '초여름', 午: '한여름', 未: '환절기', 申: '가을', 酉: '가을', 戌: '환절기', 亥: '늦가을', 子: '겨울', 丑: '겨울' };
const SIJIN = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const clamp = (v, a = 30, b = 96) => Math.max(a, Math.min(b, Math.round(v)));

/* ============================================================
   목소리 — 일간(10)
   ============================================================ */
const STEM_SAY = {
  甲: {
    first: '일단… 해보자. 안 되면 그때 생각하지.',
    mask: '저는 그냥 제 길 갈게요.',
    inner: '(인정받고 싶어 죽겠는데, 말은 안 할 거야.)',
    stress: '"당신 없어도 된다"는 말… 그건 좀 아니잖아.',
    rise: '무너졌으면 다시 그리면 돼. 밤 새면 돼.',
    love: '좋아하면 바로 말해. 나는 숨기는 걸 못 해.',
    money: '내 이름 걸고 한번 해보자.',
    work: '방향은 내가 정한다. 방법은 맡길게.',
    health: '새벽 두 시에 눈이 안 감기는 날이 위험해.',
    daeun: '이제 내 이름으로 해볼 때가 왔어.',
    seun: '내 이름 걸고 한 번 가보자.',
    close: '꺾이지 마. 대신 휘는 법은 배우자.'
  },
  乙: {
    first: '어떻게든 되겠지. 나는 잘 자라니까.',
    mask: '저는 다 괜찮아요.',
    inner: '(괜찮지 않아. 근데 말하면 분위기 이상해질까 봐.)',
    stress: '나만 빼고 아는 거… 그게 제일 싫어.',
    rise: '혼자 못 버티면, 누구 손이라도 잡자.',
    love: '네가 편한 쪽으로 해. 나는 맞출 수 있어.',
    money: '작게 여러 번 버는 게 나한테 맞아.',
    work: '내가 중간에서 맞춰줄게. 그게 내 일이야.',
    health: '스트레스 받으면 목이 먼저 조여 와.',
    daeun: '이번엔 나를 먼저 챙겨도 되겠지.',
    seun: '사람들 챙기다 내 몫을 놓치지 말자.',
    close: '거절도 다정하게 하는 법을 배워.'
  },
  丙: {
    first: '여기요! 제가 여기 있어요.',
    mask: '아, 저는 원래 밝아요.',
    inner: '(박수 끊기면 집에서 혼자 오래 앉아 있어.)',
    stress: '무대에서 밀려나는 느낌… 그게 제일 무서워.',
    rise: '다 잃어도 다시 무대에 서면 돼.',
    love: '좋아하는 거 티 나? 숨길 생각이 없는데.',
    money: '기분 좋으면 쏘는 거지, 뭐.',
    work: '말만 하지 말고 한 번 보여주자.',
    health: '흥분이 안 가라앉아 새벽까지 폰 보는 거, 그거 독이야.',
    daeun: '무대가 작아졌다고 느끼면 나갈 때야.',
    seun: '올해는 내 이름이 더 크게 불리는 해.',
    close: '열기는 무기야. 그런데 식는 속도도 관리해야 해.'
  },
  丁: {
    first: '조용히… 지켜보고 있을게요.',
    mask: '저는 화날 일이 없어요.',
    inner: '(작은 화로가 계속 타고 있어. 아무도 모르지.)',
    stress: '내가 챙긴 걸 몰라줄 때… 그게 제일 서운해.',
    rise: '세상이 무너져도 한 사람, 한 가지에 매달리면 돼.',
    love: '알아서 해주겠지… 하면 안 되는데.',
    money: '한 우물 오래 파면 단가가 올라가.',
    work: '조용히 파고들어 남이 못 본 걸 찾을 거야.',
    health: '삭히면 몸이 먼저 반응해. 말해.',
    daeun: '이번 10년은 깊어지는 시기야.',
    seun: '한 사람에게 집중하면 결과가 나와.',
    close: '확인받고 싶으면 시험하지 말고 말해.'
  },
  戊: {
    first: '맡겨. 내가 지킬게.',
    mask: '저는 별생각 없어요.',
    inner: '(다 계산해 놨는데, 굳이 말 안 하는 거야.)',
    stress: '이미 끝난 일을 못 놓을 때 내가 무너져.',
    rise: '일단 버텨. 버티면 남는 게 있어.',
    love: '표현은 느린데, 한번 정하면 오래가.',
    money: '부동산처럼 무거운 자산이 나한테 맞아.',
    work: '내가 기둥이 될게. 대신 흔들지는 마.',
    health: '움직이지 않으면 몸이 굳어. 하루 20분은 걸어.',
    daeun: '지금은 쌓는 시기야. 조급해하지 마.',
    seun: '자리를 지키는 게 올해의 답이야.',
    close: '고집과 뚝심은 종이 한 장 차이야.'
  },
  己: {
    first: '하나씩, 하나씩 챙기면 돼.',
    mask: '그냥 안정적으로 살아요.',
    inner: '(통장 숫자 보고 안심하는 중이야.)',
    stress: '계획이 틀어지고 돈이 새는 게 보일 때.',
    rise: '작은 것부터 다시 정리하면 돼.',
    love: '챙기고 돌보는 게 내 사랑 방식이야.',
    money: '새는 돈을 막는 게 나의 능력이야.',
    work: '내가 없으면 실무가 안 돌아가. 그게 무기야.',
    health: '생각이 많아지면 소화가 먼저 더뎌져.',
    daeun: '이번엔 실속을 챙기는 10년이야.',
    seun: '통장부터 정리하고 시작하자.',
    close: '걱정이 앞서서 시작을 미루지 마.'
  },
  庚: {
    first: '틀린 건 그냥 못 넘어가.',
    mask: '네, 제가 하겠습니다.',
    inner: '(왜 나한테만 이러지…)',
    stress: '부당한 걸 참으라고 할 때.',
    rise: '잘못됐으면 베어내고 다시 하면 돼.',
    love: '의리로 오래 가. 대신 표현을 좀 해.',
    money: '승부는 짧게, 잃을 건 정해두고 해.',
    work: '결단이 필요한 자리는 나를 불러.',
    health: '화나면 잠들기 전까지 머리가 안 식어.',
    daeun: '이번엔 베어내는 10년이야.',
    seun: '루틴이 성적이다. 잠은 줄이지 마.',
    close: '맞는 말도 칼이 될 수 있어.'
  },
  辛: {
    first: '완벽하지 않으면 시작도 안 해.',
    mask: '아, 그거요? 별거 아니에요.',
    inner: '(내가 다 맞는데… 왜 저렇게 하지?)',
    stress: '내 기준에 안 맞는 걸 계속 봐야 할 때.',
    rise: '하나만 완벽하게 만들어. 그게 증명이야.',
    love: '취향이 맞아야 시작해. 아니면 조용히 멀어져.',
    money: '좋은 것에 써. 대신 작은 지출을 놓쳐.',
    work: '완성도로 말하는 자리에 서면 이겨.',
    health: '예민함이 피로로 돌아와. 잠을 지켜.',
    daeun: '이번엔 벼려지는 10년이야.',
    seun: '기준을 조금 낮추면 기회가 보여.',
    close: '자기한테 세운 칼을 조금 무디게 해.'
  },
  壬: {
    first: '흐름만 보면 답이 보여.',
    mask: '별생각 없어요. 그냥 흘러가는 대로.',
    inner: '(머릿속엔 이미 세 개의 판이 돌아가고 있어.)',
    stress: '흐름이 막히고 내 계획이 무시될 때.',
    rise: '큰물은 돌아서 간다. 방향만 바꾸면 돼.',
    love: '자유가 중요해. 붙잡으면 멀어져.',
    money: '큰 흐름을 읽어. 실행만 따라오면 돼.',
    work: '전략은 내가 짤게. 판을 크게 봐.',
    health: '생각이 많아 밤을 새우면 허리가 먼저 와.',
    daeun: '이번엔 넓어지는 10년이야.',
    seun: '도와줄 사람에게 먼저 말 걸자.',
    close: '계획만 세우고 실행을 미루지 마.'
  },
  癸: {
    first: '다들… 괜찮아?',
    mask: '저는 아무렇지도 않아요.',
    inner: '(사실 어제 그 말, 아직도 생각 중이야.)',
    stress: '오해받았다고 느낄 때, 조용히 오래 아파.',
    rise: '물은 낮은 곳으로 흐르면서 길을 만든다.',
    love: '상대 감정에 물들어. 그래서 이별이 오래 아파.',
    money: '작은 돈을 아껴 모으는 힘이 있어.',
    work: '섬세함이 필요한 자리에서 빛나.',
    health: '생각이 많아 잠이 얕아져. 물을 마셔.',
    daeun: '이번엔 채워지는 10년이야.',
    seun: '배운 것 하나를 이번 달에 써먹자.',
    close: '자책이 길어지면 기회도 같이 지나가.'
  }
};

/* 주도 십성 — 겉말/속마음/연애/돈/일 */
const MASK = {
  비견: { out: '저는 그냥 제 길 갈게요.', in: '(사실… 인정받고 싶어 죽겠어.)', love: '친구처럼 편한 사람이 좋아. 애정 표현은 쑥스러워.', money: '내 이름으로 한번 해볼 때가 왔어.', work: '혼자 해야 성과가 나와. 시키는 일은 답답해.' },
  겁재: { out: '축하해요, 진심으로.', in: '(왜 저 사람이지…?)', love: '네가 누구를 더 좋아하는지, 나는 알아.', money: '이번 판은 내가 가져간다.', work: '경쟁이 있으면 오히려 올라가.' },
  식신: { out: '괜찮아, 천천히 해.', in: '(내 계획은 이미 끝났어.)', love: '같이 밥 먹는 사람이 결국 오래 가더라.', money: '잘하는 걸로 먹고살면 되잖아.', work: '즐기면서 하는 일이 결국 남아.' },
  상관: { out: '아 그거요? 별거 아니에요.', in: '(내가 다 맞는데…)', love: '재미없는 사람이랑은 한 시간도 못 있어.', money: '내 재주에 값을 매겨야 해.', work: '말은 한 번 더 골라서 하자.' },
  편재: { out: '돈은 쫓지 않아요.', in: '(이번엔 진짜 크게 갈 수 있어)', love: '연애도 타이밍이야. 지금이야.', money: '기회가 왔어. 작게라도 걸어보자.', work: '기회가 보이면 작게라도 걸어봐.' },
  정재: { out: '그냥 안정적으로 살아요.', in: '(통장 숫자 보고 안심하는 중)', love: '약속은 지키는 사람이 좋아. 그게 다야.', money: '한 달에 얼마씩, 그게 답이야.', work: '자리부터 잡자. 돈은 따라와.' },
  편관: { out: '네, 제가 하겠습니다.', in: '(왜 나한테만…)', love: '나를 흔드는 사람보다, 나를 버텨주는 사람.', money: '버티면 남는다. 이번만 버티자.', work: '압박이 크면 오히려 집중돼.' },
  정관: { out: '규칙대로 하면 됩니다.', in: '(이건 좀 아닌데…)', love: '소개해줘. 진지한 거.', money: '자리부터 잡자. 돈은 따라와.', work: '규칙과 마감이 곧 무기야.' },
  편인: { out: '별생각 없어요.', in: '(아까 그 말, 세 시간째 분석 중)', love: '말 안 해도 알겠지, 하는 사람이 좋아.', money: '이 기술 하나면 돼. 하나만 제대로.', work: '공부해서 무기 하나 만들자.' },
  정인: { out: '다들 좋은 분들이에요.', in: '(사실 혼자 있고 싶음)', love: '다정한데, 나만 챙겨주는 사람.', money: '자격증이 돈이 되는 구조를 만들자.', work: '도움 좀 받자. 혼자 하지 말고.' }
};

const PARTNER_SAY = {
  목: '그 사람은 왜 항상 괜찮대?',
  화: '너 요즘 좀 식은 것 같아.',
  토: '말을 안 하면 나는 모르겠어.',
  금: '그건 좀 아니지 않아?',
  수: '연락이 없으면 나는 다 상상해.'
};

const DAEUN_SAY = {
  비견: '이제 내 이름으로 해볼 때가 왔어.',
  겁재: '판이 커졌다. 이번엔 진짜다.',
  식신: '좋아, 이 리듬이면 되겠다.',
  상관: '네가 뭘 안다고… 아, 내가 한다.',
  편재: '돈이 움직이는데? 한번 타볼까.',
  정재: '하나씩 쌓이니까 사람이 편해진다.',
  편관: '버텨야 해. 이번만 버티면 남는다.',
  정관: '지금 자리를 지키는 게 답이야.',
  편인: '세상 소리 좀 줄이고, 혼자 해볼게.',
  정인: '도움 좀 받자. 혼자 하지 말고.'
};

const SEUN_SAY = {
  비견: '내 이름 걸고 한 번 가보자.',
  겁재: '이번엔 지지 않아.',
  식신: '즐기면서 하는 일이 결국 남는다.',
  상관: '말은 한 번 더 골라서 해.',
  편재: '기회가 보이면 작게라도 걸어봐.',
  정재: '통장부터 정리하고 시작하자.',
  편관: '루틴이 성적이다. 잠은 줄이지 마.',
  정관: '지원서, 보고서. 미루면 안 돼.',
  편인: '공부해서 무기 하나 만들자.',
  정인: '도와줄 사람에게 먼저 말 걸자.'
};

/* 십성 → 관계/일/돈 태도 한 줄 */
const SIPSUNG_FLAVOR = {
  비견: '내 페이스가 중요해', 겁재: '지기 싫어서 더 달려', 식신: '편하게 오래 가는 쪽',
  상관: '재주로 말하는 쪽', 편재: '판을 키우는 쪽', 정재: '차곡차곡 쌓는 쪽', 편관: '압박을 견디는 쪽',
  정관: '규칙 안에서 인정받는 쪽', 편인: '혼자 깊이 파는 쪽', 정인: '배워서 무기로 만드는 쪽'
};

/* 잔의 이름 — 이야기의 여섯 장 */
const CUPS = {
  prologue: { no: '첫 번째 밤', name: '문이 열리는 시간', taste: '아직 아무 맛도 없다' },
  ep1: { no: '제1잔', name: '쓴맛 — 두 개의 얼굴', taste: '쓴맛' },
  ep2: { no: '제2잔', name: '붉은맛 — 인연의 실', taste: '붉고 비릿한 맛' },
  ep3: { no: '제3잔', name: '단맛 — 황금의 지도', taste: '달고 위험한 맛' },
  ep4: { no: '제4잔', name: '화약 맛 — 전장과 무기', taste: '화약 냄새가 나는 맛' },
  ep5: { no: '제5잔', name: '약 맛 — 몸이 보내는 편지', taste: '쓰고 따뜻한 맛' },
  ep6: { no: '마지막 잔', name: '시간 맛 — 새벽이 오는 소리', taste: '아무 맛도 나지 않는다' }
};

/* ============================================================
   빌더
   ============================================================ */
const IMG = 'assets/img/toon/';

export function buildStorytoon(chart, report, score, deep) {
  const rng = seededRandom(hashStr(`${chart.ilju}${chart.meta.solar}${chart.meta.solarTime}storytoon7`));
  const meta = chart.meta;
  const stem = STEMS.find(s => s.han === chart.dayGan) || STEMS[0];
  const branch = BRANCHES.find(b => b.han === chart.dayZhi) || BRANCHES[0];
  const branchDeep = BRANCH_DEEP[chart.dayZhi] || BRANCH_DEEP['子'];
  const ilju = ILJU[chart.ilju] || { line: '', shadow: '', love: '' };
  const dayEl = GAN_EL[chart.dayGan];
  const sc = chart.sipsungCount;
  const cnt = chart.ohaeng.count;
  const sorted = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  const dominant = sorted[0] ? sorted[0][0] : '비견';
  const second = sorted[1] ? sorted[1][0] : '식신';
  const isStrong = (report.brief.strength || '').includes('신강');
  const say = STEM_SAY[chart.dayGan] || STEM_SAY['甲'];
  const mask = MASK[dominant] || MASK['비견'];
  const cur = chart.daeun.current;
  const y27 = chart.seun.find(s => s.year === 2027) || chart.seun[1];
  const flow27 = SIPSUNG_FLOW[y27.sipsung] || SIPSUNG_FLOW['비견'];
  const name = meta.name || '나';
  const genderM = meta.gender === 'M';
  const hour = meta.solarTime ? Number(meta.solarTime.slice(0, 2)) : 12;
  const sijin = SIJIN[Math.floor(((hour + 1) % 24) / 2)];
  const jae = (sc['정재'] || 0) + (sc['편재'] || 0);
  const gwan = (sc['정관'] || 0) + (sc['편관'] || 0);
  const inSeong = (sc['정인'] || 0) + (sc['편인'] || 0);
  const sik = (sc['식신'] || 0) + (sc['상관'] || 0);
  const bi = (sc['비견'] || 0) + (sc['겁재'] || 0);
  const spouseCnt = genderM ? jae : gwan;
  const spouseEl = genderM ? GEUK[dayEl] : Object.keys(GEUK).find(k => GEUK[k] === dayEl) || '목';
  const partnerAnimal = (BRANCHES.find(b => b.el === spouseEl) || BRANCHES[0]).animal;
  const yongEl = isStrong ? SAENG[dayEl] : PRODUCER[dayEl];
  const sinsalNames = [...new Set(chart.sinsal.map(s => s.name))];
  const loveStar = sinsalNames.filter(n => n === '도화' || n === '홍염');
  const noble = sinsalNames.filter(n => n === '천을귀인' || n === '천덕귀인' || n === '월덕귀인');
  const ohaengTxt = ['목', '화', '토', '금', '수'].map(k => `${k}${cnt[k]}`).join(' · ');
  const strengthTxt = report.brief.strength || '';
  const ss = SIPSUNG_DEEP[dominant] || { team: '', stress: '', love: '', fix: '', cheat: '', poison: '' };
  const strengthPct = deep && deep.summary ? (deep.summary.metrics.find(m => m.k === '신강·신약')?.v || '') : '';
  const flowPct = Math.round(Number(String(strengthPct).replace(/[^0-9]/g, '')) || 0);
  const moneyScore = report.brief.moneyScore;
  const loveLabel = loveStar.length ? loveStar.join('·') : '무도화';
  const strengthLabel = isStrong ? '신강' : '신약';
  const timeKnown = meta.timeKnown !== false;
  const animal = branch.animal;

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

  let cutNo = 0;
  const C = (o) => {
    cutNo += 1;
    const no = String(cutNo).padStart(2, '0');
    return {
      id: `cut-${no}`, no, badge: o.badge || '', caption: o.caption || '',
      H: o.H || 'tall', img: IMG + o.img + '.webp', imgPos: o.imgPos || '50% 40%',
      imgAlt: o.imgAlt || o.caption || '', narr: (o.narr || []).filter(Boolean).slice(0, 1),
      bubbles: (o.bubbles || []).slice(0, 2), aside: o.aside || '',
      sfx: o.sfx || null, card: o.card || null, choice: o.choice || null,
      share: o.share || '', gap: o.gap || '', dark: !!o.dark
    };
  };

  /* 말풍선 — 컷 안쪽. 얼굴을 피해 모서리로만 붙인다 */
  const D = (text, pos = 'tl') => ({ who: '도사', kind: 'say', text, pos });
  const M = (text, pos = 'br') => ({ who: '나', kind: 'say', text, pos });
  const T = (text, pos = 'bc') => ({ who: '나', kind: 'think', text, pos });
  const O = (who, text, pos = 'tl') => ({ who, kind: 'say', text, pos });
  const CALL = (text, pos = 'tc') => ({ who: '도사', kind: 'shout', text, pos });
  const SH = (who, text, pos = 'tc') => ({ who, kind: 'shout', text, pos });
  const DOFF = (text, pos = 'tc') => ({ who: '도사', kind: 'narr', text, pos });

  /* ==========================================================
     인터랙티브 선택지 3종 — 사주 데이터로 답이 갈린다
     ========================================================== */
  const rankOf = (obj, key) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(e => e[0]).indexOf(key);
  const verdictOf = (obj, key) => {
    const r = rankOf(obj, key);
    return r === 0
      ? { tone: 'good', text: '본능적으로 정답을 아네?' }
      : r === 2
        ? { tone: 'bad', text: '너 사주엔 그거 완전 독이야!' }
        : { tone: 'mid', text: '반은 약, 반은 독이야.' };
  };

  const loveScores = {
    rush: clamp(40 + (isStrong ? 20 : 0) + (['비견', '겁재', '식신', '상관'].includes(dominant) ? 18 : 0) + loveStar.length * 8 + (spouseCnt >= 2 ? 6 : 0)),
    cool: clamp(40 + (['편인', '정인', '정관'].includes(dominant) ? 18 : 0) + (spouseCnt === 1 ? 10 : 0) + (isStrong ? 4 : 0)),
    watch: clamp(40 + (!isStrong ? 20 : 0) + (['정관', '정인', '편인', '정재'].includes(dominant) ? 14 : 0) + (spouseCnt === 0 ? 8 : 0) + (loveStar.length ? 0 : 6))
  };

  const fitV = (k) => (deep.money.fit.find(f => f.k === k) || { v: 50 }).v;
  const mScores = {
    safe: clamp(38 + (sc['정재'] || 0) * 14 + fitV('월급·계약형') * 0.26 + (sc['편재'] || 0) * 2),
    invest: clamp(36 + (sc['편재'] || 0) * 13 + fitV('투자·금융형') * 0.3 + (cnt['수'] || 0) * 4),
    biz: clamp(34 + sik * 10 + fitV('사업·영업형') * 0.3 + (sc['편인'] || 0) * 4)
  };

  const loveVerdict = {
    rush: rankOf(loveScores, 'rush') === 0
      ? `${strengthLabel}에 ${dominant} ${sc[dominant] || 0}개. 네 직진은 상대를 끌어당기는 힘이야. 다만 3일 안에 말해. 그 뒤엔 용기가 식어.`
      : rankOf(loveScores, 'rush') === 2
        ? `${strengthLabel}에 ${dominant} ${sc[dominant] || 0}개인 네가 직진하면, 상대는 부담이고 너는 상처야. 이 패턴이 벌써 몇 번째야?`
        : `직진이 아예 틀린 건 아니야. 다만 네 사주는 '한 번 확인하고 들어가는' 쪽이 승률이 높아. 세 번 밀기 전에 한 번 물어봐.`,
    cool: rankOf(loveScores, 'cool') === 0
      ? `쿨한 척이 아니라 '여유'가 정답인 사주야. 배우자성 ${spouseCnt}개는 기다리는 사이가 아니라 확인하는 사이에 와.`
      : rankOf(loveScores, 'cool') === 2
        ? `쿨한 척은 네 사주에서 '포기'로 보여. 상대는 식은 줄 알고, 너는 아무것도 안 한 채 끝나.`
        : `쿨한 척 반, 표현 반. 네 사주는 표현을 아끼면 오해로 돌아와. 한 번은 먼저 말해봐.`,
    watch: rankOf(loveScores, 'watch') === 0
      ? `눈치 보는 게 아니라 '재는' 거야. 네 사주는 한 번 확인하고 들어갈 때 오래 가. 대신 재는 기간을 정해둬.`
      : rankOf(loveScores, 'watch') === 2
        ? `재기만 하다가 끝나. ${loveLabel}에 ${dominant} 기운까지 있는데, 네 인연은 '결정'에서 시작돼.`
        : `눈치는 좋아. 근데 네 사주는 눈치로 시작해서 눈치로 끝나는 걸 제일 조심해야 해.`
  };
  const loveMe = {
    rush: '먼저 말하면 지는 줄 알았는데… 그게 아니었네요.',
    cool: '쿨한 척하다 놓친 적, 한두 번이 아닙니다.',
    watch: '재다가 타이밍 놓치는 거… 저도 알아요.'
  };
  const loveAct = {
    rush: ['좋아하면 3일 안에 한 번은 말로 표현하기', `상대는 ${SPOUSE_EL[spouseEl].vibe} 쪽이 잘 맞아`, '답이 늦으면 재지 말고 한 번 더 물어보기'],
    cool: ['연락을 일부러 끊는 대신, 하루 한 번은 먼저 보내기', `배우자성 ${spouseCnt}개 — 인연은 '확인'에서 시작`, '서운하면 그날 안에 짧게 말하기'],
    watch: ['마음이 60%면 한 번 표현하고 반응 보기', '재는 기간을 2주로 정해두기', `결혼 타이밍: ${timingYears.slice(0, 3).map(t => t.year).join(' · ') || '대운 기준'}`]
  };

  const moneyVerdict = {
    safe: rankOf(mScores, 'safe') === 0
      ? `정재 ${sc['정재'] || 0}개. 네 돈은 '한 번에'가 아니라 '매달' 불어. 1000만원이면 예적금 700 · ETF 200 · 비상금 100, 이 배분이 네 사주에 맞아.`
      : rankOf(mScores, 'safe') === 2
        ? `너 편재 ${sc['편재'] || 0}개에 식상 ${sik}개야. 예적금만 파면 그릇이 안 커져. 안전은 300만, 나머지는 굴려야 해.`
        : `예적금 반, 굴리는 돈 반. 네 사주는 '지킬 돈'과 '굴릴 돈'을 나눠야 실력이 나와.`,
    invest: rankOf(mScores, 'invest') === 0
      ? `편재 ${sc['편재'] || 0}개에 수 ${cnt['수'] || 0}개. 흐름 읽는 눈은 있어. 그래도 1000만원 전부는 넣지 마. 500 넣고 500은 현금이야.`
      : rankOf(mScores, 'invest') === 2
        ? `정재 ${sc['정재'] || 0}개인 네가 승부하면, 이기면 좋고 지면 6개월이 날아가. 네 사주엔 '잃어도 되는 돈'만 걸어.`
        : `승부는 되는데 손절이 문제야. 1000만원 중 300만까지만. -20%면 자동으로 나오는 규칙을 먼저 만들어.`,
    biz: rankOf(mScores, 'biz') === 0
      ? `식상 ${sik}개. 네 재주가 돈이 되는 구조야. 1000만원을 '장비·교육·첫 고객'에 쓰면 3년 뒤 버는 단위가 달라져.`
      : rankOf(mScores, 'biz') === 2
        ? `관성 ${gwan}개에 인성 ${inSeong}개. 네 사주는 '준비된 판'에서만 이겨. 지금 1000만원으로 뛰면 학원비가 돼.`
        : `사업은 되는데 '혼자'는 안 돼. 1000만원 중 절반은 사람에게 쓰고, 절반은 검증에 써.`
  };
  const moneyMe = {
    safe: '그럼 저는 그냥 예금만 넣으면 되는 거네요?',
    invest: '솔직히… 1000만원이면 한번 크게 가보고 싶었어요.',
    biz: '제 사업… 아니, 제 아이디어 얘기입니다.'
  };
  const moneyAct = {
    safe: [`월급일 자동이체: 정재 ${sc['정재'] || 0}개는 자동화가 답`, '비상금 6개월치 먼저', '10만원 이상 결제는 24시간 대기'],
    invest: ['총 투자금의 30% 이내', '손절 -20% 규칙을 미리 문자로 남기기', `수입원 1순위: ${deep.money.fit[0].k} ${deep.money.fit[0].v}점`],
    biz: [`천직 1순위: ${deep.work.blocks[0].jobs[0].n}`, '부업으로 3개월 검증', '첫 100만원은 장비보다 고객에게']
  };

  const q2 = {
    id: 'q2', kicker: '제2잔 · 잔을 내려놓고', q: '썸 타다 애매할 때, 넌 어느 쪽?',
    hint: '지금 마음이 아니라, 진짜 했던 행동을 골라봐. 사주가 더 정확히 맞힌다.',
    options: ['rush', 'cool', 'watch'].map((key, i) => ({
      key,
      ico: ['🔥', '🧊', '👀'][i],
      label: ['먼저 직진한다', '쿨한 척 기다린다', '눈치 보며 잰다'][i],
      verdict: verdictOf(loveScores, key),
      dosa: loveVerdict[key],
      me: loveMe[key],
      acts: loveAct[key]
    })),
    metrics: [
      { k: '직진력', v: loveScores.rush },
      { k: '여유(쿨)', v: loveScores.cool },
      { k: '눈치', v: loveScores.watch }
    ],
    note: `내 사주로 계산: ${strengthLabel} · 주도 십성 ${dominant} ${sc[dominant] || 0}개 · 배우자성 ${spouseCnt}개 · ${loveLabel}`
  };

  const q3 = {
    id: 'q3', kicker: '제3잔 · 잔을 내려놓고', q: '갑자기 여윳돈 1,000만 원이 생기면?',
    hint: '어디에 쓸지 눌러봐. 네 재물 그릇으로 바로 채점한다.',
    options: ['safe', 'invest', 'biz'].map((key, i) => ({
      key,
      ico: ['🏦', '📈', '🚀'][i],
      label: ['안전하게 예적금', '주식·코인 승부', '내 사업·자기계발'][i],
      verdict: verdictOf(mScores, key),
      dosa: moneyVerdict[key],
      me: moneyMe[key],
      acts: moneyAct[key]
    })),
    metrics: [
      { k: '안정', v: mScores.safe },
      { k: '승부', v: mScores.invest },
      { k: '확장', v: mScores.biz }
    ],
    note: `내 사주로 계산: 재성 ${jae}개(정재 ${sc['정재'] || 0}·편재 ${sc['편재'] || 0}) · 식상 ${sik}개 · 재물 그릇 ${moneyScore}점`
  };

  const leakTop = [['비겁', bi], ['인성', inSeong], ['식상', sik]].sort((a, b) => b[1] - a[1])[0];

  const q1 = {
    id: 'q1', kicker: '제1잔 · 잔 밑에 적힌 것', q: '자, 솔직히 말해봐. 지금 제일 급한 고민 하나만.',
    hint: '누르는 순간, 네 사주가 그 고민에 바로 답한다. (안 맞으면 내가 사주를 접지)',
    options: [
      {
        key: 'love', ico: '💘', label: '연애·인연',
        verdict: { tone: 'mid', text: '오호, 역시 그걸 골랐군!' },
        dosa: spouseCnt === 0
          ? `배우자성이 0개야. 앉아서 기다리면 안 와. 네 사주는 만들어야 오는 쪽이야.`
          : loveStar.length
            ? `${loveStar.join('·')}이 있으니까 사람 끄는 힘은 충분해. 문제는 네가 확인을 안 한다는 거지.`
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
        dosa: jae === 0
          ? `재성이 0개야. 돈을 쫓으면 도망가. 네가 잘하는 일을 깊게 파면 그쪽에서 돈이 와.`
          : (sc['정재'] || 0) >= (sc['편재'] || 0)
            ? `정재 ${sc['정재'] || 0}개 중심. 네 돈은 '매달 같은 금액'이 제일 세게 불어. 승부수는 네 판이 아니야.`
            : `편재 ${sc['편재'] || 0}개 중심. 크게 벌고 크게 쓰는 흐름이야. 손익 기록이 없으면 남는 게 없어.`,
        me: '그거… 저도 좀 느끼고 있었어요.',
        metrics: [
          { k: `재성 ${jae}개`, v: clamp(26 + jae * 22) },
          { k: `식상 ${sik}개`, v: clamp(30 + sik * 18) },
          { k: `재물 그릇 ${moneyScore}점`, v: moneyScore }
        ],
        acts: [
          `수입원 1순위: ${deep.money.fit[0].k} (${deep.money.fit[0].v}점)`,
          `돈 새는 구멍: ${leakTop[0]} ${leakTop[1]}개`,
          '통장 3개: 고정지출 / 생활비 / 손대지 않는 비상금'
        ]
      },
      {
        key: 'work', ico: '💼', label: '직장·승부',
        verdict: { tone: 'mid', text: '오호, 역시 그걸 골랐군!' },
        dosa: gwan >= 2
          ? `관성 ${gwan}개. 조직에서 자리 잡는 힘이 있어. 근데 권한 없는 책임은 네 에너지를 제일 빨리 빼.`
          : gwan === 1
            ? `관성 1개. 평가받는 자리에서 강하고, 자율이 큰 자리에선 힘이 반으로 줄어.`
            : `관성이 비어 있어. 직함보다 실력으로 인정받는 자리, 전문가 트랙이 네 길이야.`,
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

  /* ==========================================================
     프롤로그 — 00:17, 문이 열리는 시간
     ========================================================== */
  const pillarTxt = chart.pillars.map(p => p.unknown ? '??' : p.gan + p.zhi).join(' ');
  const prologue = {
    id: 'ep0', label: '프롤로그', no: 'PROLOGUE', title: '00:17, 문이 열리는 시간',
    sub: '비가 그친 골목 · 여덟 개의 잔 · 차값은 질문 하나',
    tone: dayEl, cup: CUPS.prologue,
    notes: [
      `원국 — ${chart.pillars.map(p => p.unknown ? '시주 ?' : `${p.pos} ${p.gan}${p.zhi}(${p.ganKor}${p.zhiKor})`).join(' · ')}`,
      `일간 ${chart.dayGan}(${GAN_KOR[chart.dayGan]}) — ${stem.image}`,
      `일지 ${chart.dayZhi}(${animal}) — ${branch.traits}`,
      `오행 ${['목', '화', '토', '금', '수'].map(k => `${k}${cnt[k]}`).join(' · ')} · ${chart.ohaeng.strongest} 과다 · ${chart.ohaeng.weakest} 부족`
    ],
    cuts: [
      C({
        img: '40_shop_alley', imgPos: '50% 46%', H: 'tall', gap: 'open',
        badge: 'PROLOGUE · 01', imgAlt: '비 그친 밤, 골목 끝 사주각의 등불과 간판',
        narr: [`${meta.solar.replace(/-/g, '.')} · ${meta.city} · ${SEASON[chart.pillars[1].zhi]}밤`],
        bubbles: [DOFF('어서 오게. 오늘의 마지막 손님은 자네야.', 'tr'), T('(저 문… 어제는 없었는데.)', 'bl')],
        aside: '비가 그친 밤, 골목 끝에서만 불이 켜져 있었다.',
        sfx: { text: '후드득', x: 4, y: 42, rot: -8, size: 16 }
      }),
      C({
        img: '45_clock', H: 'tall',
        badge: 'PROLOGUE · 02', imgAlt: '00:17에서 멈춘 낡은 괘종시계',
        narr: ['문을 열자, 시계가 00:17에서 멈춰 있었다.'],
        bubbles: [M('…여기 몇 시에 닫아요?', 'bl'), D('닫지 않아. 손님이 질문을 다 하면 닫히지.', 'tr')],
        sfx: { text: '째깍—', x: 12, y: 52, rot: 4, size: 18 }
      }),
      C({
        img: '41_shop_inside', imgPos: '50% 50%', H: 'tall',
        badge: 'PROLOGUE · 03', imgAlt: '촛불과 주전자, 잔이 놓인 사주각의 카운터',
        narr: [`의자는 하나. 잔은 ${timeKnown ? '여덟' : '여섯'} 개.`],
        bubbles: [D('차값은 질문 하나. 돈은 안 받네.', 'tl'), M('질문이요? 돈보다 비싼데요.', 'br')],
        aside: timeKnown ? '주전자가 낮게 끓고 있었다.' : '시주가 비어 있었다. 그 잔 하나에는 손을 대지 않았다.'
      }),
      C({
        img: '42_tea_pour', imgPos: '50% 40%', H: 'tall', gap: 'breath',
        badge: 'PROLOGUE · 04', imgAlt: '찻잔에 차를 따르는 도사의 손과 김이 된 글자',
        narr: [],
        bubbles: [D('자, 첫 잔.', 'tr')],
        sfx: { text: '스윽', x: 14, y: 18, rot: -10, size: 20 }
      }),
      C({
        img: '43_tea_cup', imgPos: '50% 44%', H: 'tall',
        badge: 'PROLOGUE · 05', imgAlt: '김이 글자가 되어 떠오르는 찻잔',
        narr: ['김이 올라와 여덟 글자가 되었다.'],
        bubbles: [D('네 사주야. 태어난 순간, 하늘이 적어둔 주소지.', 'tl'), M('이게… 제 사주예요?', 'br')],
        share: '태어난 순간, 하늘이 적어둔 주소지 — 여덟 글자'
      }),
      C({
        img: '49_two_men_table', H: 'tall',
        badge: 'PROLOGUE · 06', imgAlt: '마주 앉은 도사와 주인공, 사이에 놓인 등불과 두 잔',
        narr: ['도사가 손가락을 세웠다.'],
        bubbles: [D('규칙은 셋. 한 번에 한 잔. 잔마다 네 인생의 한 장이 우러나. 그리고—', 'tr'), M('그리고요?', 'bl')],
        aside: '새벽 종이 울리기 전에 다 마셔야 한다. 안 그러면 이 밤은 기억에서 지워진다.',
        card: { type: 'welcome', pillarTxt, stem, branch, animal, dayEl, count: cnt }
      })
    ],
    end: { label: '프롤로그 끝', line: '차가 식기 전에, 첫 잔을 들어야 했다.', next: '제1잔 · 쓴맛 — 두 개의 얼굴' }
  };

  /* ==========================================================
     제1잔 — 쓴맛 · 두 개의 얼굴
     ========================================================== */
  const p = deep.personality.blocks;
  const ep1 = {
    id: 'ep1', label: '1잔 쓴맛', no: '제1잔', title: '쓴맛 — 두 개의 얼굴',
    sub: '겉인상 · 속마음 · 급소 · 무기와 독', tone: dayEl, cup: CUPS.ep1,
    notes: [
      `주도 십성 — ${dominant} ${sc[dominant] || 0}개 · ${strengthLabel}`,
      `겉말 — ${mask.out}`,
      `속마음 — ${mask.in.replace(/[()]/g, '')}`,
      `돌파 방식 — ${(ILGAN_DEEP[chart.dayGan] || {}).break || stem.blind}`,
      `무기 — ${ss.cheat || '한 우물'} / 독 — ${ss.poison || '과해지면 독'}`
    ],
    cuts: [
      C({
        img: '44_cat', imgPos: '50% 40%', H: 'mid',
        badge: '제1잔 · 01', imgAlt: '카운터 위에서 찻잔을 지키는 검은 고양이',
        narr: ['첫 잔이 내려왔다. 고양이가 먼저 냄새를 맡았다.'],
        bubbles: [M('이름이 뭐예요?', 'tr'), D('팔자. 여덟 번 살아서 팔자야.', 'bl')],
        sfx: { text: '야옹', x: 12, y: 46, rot: 6, size: 18 }
      }),
      C({
        img: '03_mask_mirror', imgPos: '50% 36%', H: 'tall',
        badge: '제1잔 · 02', imgAlt: '거울 속 차분한 모습과 뒤에서 머리를 싸매는 반전 장면',
        narr: ['한 모금 마시자, 거울이 보였다.'],
        bubbles: [M(mask.out, 'bl'), T(mask.in, 'tr')],
        share: `${mask.out} — 그리고 집에 오면 ${mask.in.replace(/[()]/g, '')}`
      }),
      C({
        img: '50_mask_crowd', imgPos: '50% 34%', H: 'tall',
        badge: '제1잔 · 03', imgAlt: '사람들 사이에서 혼자 서 있는 주인공',
        narr: ['사람들이 기억하는 나는, 다른 사람이었다.'],
        bubbles: [O('친구', '처음엔 조용하더니, 친해지니까 완전 다르네?', 'tr'), D('칭찬인데, 손해야.', 'bl')],
        sfx: { text: '웅성…', x: 10, y: 12, rot: -4, size: 18 }
      }),
      C({
        img: '19_mask_room', imgPos: '50% 40%', H: 'tall',
        badge: '제1잔 · 04', imgAlt: '어두운 방에서 휴대폰을 보는 주인공',
        narr: [`진짜 속마음 — ${dominant} ${sc[dominant] || 0}개, ${SIPSUNG_FLAVOR[dominant] || '네 주 무대'}`],
        bubbles: [D(`${dominant} ${sc[dominant] || 0}개. 이게 네 주 무대야. 넓으면 실수도 다 보여.`, 'tl'), M('그럼 안 좋은 거네요.', 'br')],
        sfx: { text: '…', x: 82, y: 10, rot: 0, size: 34 }
      }),
      C({
        img: '04_storm_crisis', imgPos: '50% 30%', H: 'tall', dark: true,
        badge: '제1잔 · 05', imgAlt: '폭풍과 번개 속에서 흔들리는 주인공',
        narr: [`급소 — ${strengthLabel} 지수 ${flowPct || '—'} · 눌리는 순간`],
        bubbles: [M(say.stress, 'tl'), D('지금 그 표정. 딱 거기야.', 'br')],
        sfx: { text: '쿠웅—', x: 62, y: 42, rot: -4, size: 24 },
        share: say.stress
      }),
      C({
        img: '20_mask_awaken', H: 'tall',
        badge: '제1잔 · 06', imgAlt: '금빛으로 빛나는 눈, 각성하는 주인공',
        narr: ['무너지면, 넌 이렇게 일어난다.'],
        bubbles: [D('무너지면 넌 판을 옮겨. 그게 네 돌파야.', 'tl'), M(say.rise, 'br')],
        sfx: { text: '번쩍!', x: 70, y: 20, rot: 6, size: 24 }
      }),
      C({
        img: '21_mask_weapon_poison', H: 'tall',
        badge: '제1잔 · 07', imgAlt: '한쪽은 금빛, 한쪽은 독기로 갈라진 주인공',
        narr: ['무기와 독은 같은 뿌리에서 나온다.'],
        bubbles: [D('네 무기는, 네가 제일 잘하는 그거야.', 'bl'), M('그게 왜 독이 돼요?', 'tr')],
        aside: '“과해지면.” — 도사가 잔을 절반만 채웠다.',
        card: { type: 'diagnosis' }
      }),
      C({
        img: '13_dosa_smug', imgPos: '50% 34%', H: 'tall',
        badge: '제1잔 · 08', imgAlt: '부채를 펴고 의미심장하게 웃는 도사',
        narr: ['첫 잔이 바닥을 보였다. 밑에 글씨가 있었다.'],
        bubbles: [D('잔 밑을 봐. 네가 지금 제일 궁금한 게 적혀 있어.', 'tr'), M('이걸… 제가 골라요?', 'bl')],
        sfx: { text: '사각', x: 80, y: 62, rot: -6, size: 18 }
      })
    ],
    choice: q1,
    end: { label: '제1잔 끝', line: '쓴맛은 늘 첫 잔이다. 그래서 다들 여기서 한 번 멈춘다.', next: '제2잔 · 붉은맛 — 인연의 실' }
  };

  /* ==========================================================
     제2잔 — 붉은맛 · 인연의 실
     ========================================================== */
  const L = deep.love.blocks;
  const sp = deep.love.spouse;
  const ep2 = {
    id: 'ep2', label: '2잔 붉은맛', no: '제2잔', title: '붉은맛 — 인연의 실',
    sub: '연애 스타일 · 운명의 짝 · 반복 패턴 · 결혼 타이밍', tone: '화', cup: CUPS.ep2,
    notes: [
      `연애 온도 — ${say.love}`,
      `배우자성 ${spouseCnt}개 · ${loveLabel} · 결 ${spouseEl}`,
      `결혼 문 — ${timingYears.slice(0, 3).map(t => `${t.year}(${t.gz})`).join(' · ') || '대운 흐름 기준'}`,
      `반복 패턴 — ${mask.in.replace(/[()]/g, '')}`
    ],
    cuts: [
      C({
        img: '48_master_story', imgPos: '50% 34%', H: 'tall',
        badge: '제2잔 · 01', imgAlt: '낡은 붉은 실을 손에 쥔 도사의 클로즈업',
        narr: ['도사가 주머니에서 실 한 가닥을 꺼냈다.'],
        bubbles: [D('이 가게엔 실이 하나 있어. 내가 300년 전에 놓친 실이지.', 'tr'), M('300년이요?', 'bl')],
        aside: '“…농담이야. 반은.”',
        share: '300년 전에 놓친 실 한 가닥'
      }),
      C({
        img: '05_love_destiny', imgPos: '50% 42%', H: 'tall',
        badge: '제2잔 · 02', imgAlt: '노을 카페에서 마주 앉은 두 사람과 붉은 인연의 실',
        narr: [`두 번째 잔은 붉었다. 배우자성 ${spouseCnt}개 · ${loveLabel}`],
        bubbles: [M(say.love, 'tl'), D('이 사주의 연애는 속도보다 타이밍이야.', 'br')],
        sfx: { text: '두근…', x: 78, y: 12, rot: 6, size: 20 }
      }),
      C({
        img: '22_love_silhouette', H: 'tall',
        badge: '제2잔 · 03', imgAlt: '노을을 등진 여자의 실루엣과 붉은 실',
        narr: [`끌리는 상대 — ${EL_NAME[spouseEl]}의 결`],
        bubbles: [D(`${EL_NAME[spouseEl]}의 결을 가진 사람. 첫눈에 알아볼 거야.`, 'tl'), M('어디서 알아봐요?', 'br')],
        aside: '“말투에서. 네가 편해지는 순간, 그 사람이야.”'
      }),
      C({
        img: '23_love_profile', H: 'tall',
        badge: '제2잔 · 04', imgAlt: '창가에 앉은 여자의 따뜻한 클로즈업',
        narr: ['운명의 짝 — 외형이 아니라 결.'],
        bubbles: [D('결이 맞으면 오래가.', 'bl'), M('이름은요?', 'tr')],
        card: { type: 'spouse', spouse: sp, el: spouseEl }
      }),
      C({
        img: '06_love_tangle', imgPos: '50% 30%', H: 'tall',
        badge: '제2잔 · 05', imgAlt: '엇갈린 두 사람에게 얽힌 붉은 실',
        narr: ['여기서 실이 한 번 꼬였다.'],
        bubbles: [O('상대', '너는 왜 항상 괜찮대?', 'tl'), M('…괜찮으니까.', 'br')],
        aside: '잔을 든 손이 멈췄다. 전혀 괜찮지 않았다.',
        sfx: { text: '타래…', x: 70, y: 14, rot: -6, size: 18 }
      }),
      C({
        img: '24_love_bond', H: 'mid',
        badge: '제2잔 · 06', imgAlt: '카페에서 마주 보고 웃는 두 사람',
        narr: ['찰떡궁합 — 애쓰지 않아도 채워지는 사람'],
        bubbles: [D('궁합은 점수가 아니라 역할이야.', 'tr'), O('친구', '요즘 웃는 일 많더라?', 'bl')],
        card: { type: 'chips', partnerStems: deep.partnerStems, spouseEl, loveStar, noble }
      }),
      C({
        img: '25_love_future', H: 'tall',
        badge: '제2잔 · 07', imgAlt: '벚꽃길을 함께 걷는 두 사람의 뒷모습',
        narr: [`결혼·장기연애 문 — ${timingYears.slice(0, 3).map(t => `${t.year}년`).join(' · ') || '대운 흐름'}`],
        bubbles: [D(timingYears.length ? '문이 열리는 해야. 대신 네가 걸어 들어가야 열려.' : '뚜렷한 해는 없어. 이건 대운을 봐야 해.', 'tl'), M('지금은 아니야… 를 세 번 반복하면 진짜 놓친다면서요.', 'br')],
        card: { type: 'timing', years: timingYears, genderM }
      })
    ],
    end: { label: '제2잔 끝', line: '실은 끊어지지 않는다. 다만 네가 안 당기면 늘어져 있을 뿐.', next: '제3잔 · 단맛 — 황금의 지도' }
  };
  ep2.cuts[4].choice = q2;

  /* ==========================================================
     제3잔 — 단맛 · 황금의 지도
     ========================================================== */
  const MONEY = deep.money.blocks;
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
        img: '07_money_flow', imgPos: '50% 34%', H: 'tall',
        badge: '제3잔 · 01', imgAlt: '황금 동전과 상승 차트가 휘몰아치는 코믹 재물 장면',
        narr: [`세 번째 잔은 달았다. 재성 ${jae}개 · 식상 ${sik}개`],
        bubbles: [M(say.money, 'tl'), D('이 잔은 달아. 달아서 위험하지.', 'br')],
        sfx: { text: '반짝', x: 76, y: 14, rot: 6, size: 20 }
      }),
      C({
        img: '26_money_leak', H: 'tall',
        badge: '제3잔 · 02', imgAlt: '영수증 산더미에 충격받는 주인공',
        narr: [`돈이 새는 구멍 — ${leakTop[0]} ${leakTop[1]}개`],
        bubbles: [M('또 샜네…', 'tl'), D(`여기서 반드시 새. ${leakTop[0]} ${leakTop[1]}개야. 알면 막을 수 있어.`, 'br')],
        sfx: { text: '크헉!', x: 10, y: 46, rot: -7, size: 26 },
        share: `돈이 새는 구멍은 ${leakTop[0]} ${leakTop[1]}개`
      }),
      C({
        img: '27_money_vessel', H: 'tall',
        badge: '제3잔 · 03', imgAlt: '항아리에서 자라나는 황금 나무',
        narr: [`재물 그릇 — ${report.brief.moneyGrade} ${moneyScore}점`],
        bubbles: [D('그릇은 한 번에 안 커져. 매달 조금씩.', 'tl'), M('지금 제 그릇은요?', 'br')],
        aside: `“${moneyScore}점. 나쁘지 않아. 대신 넘치게 부으면 다 흘러.”`
      }),
      C({
        img: '28_money_trap', H: 'tall', dark: true,
        badge: '제3잔 · 04', imgAlt: '황금 낚싯바늘 함정 앞에서 손을 잡히는 주인공',
        narr: ['10만 원이 넘으면, 하루만.'],
        bubbles: [D('하루만 기다려.', 'tl'), SH('나', '하루요?!', 'br')],
        aside: '“그 하루를 못 참아서 네 돈이 새.”',
        share: '10만 원이 넘으면 하루만 기다려'
      }),
      C({
        img: '29_money_analysis', H: 'tall',
        badge: '제3잔 · 05', imgAlt: '차트를 분석하는 밤의 주인공',
        narr: [`수입원 1순위 — ${deep.money.fit[0].k} ${deep.money.fit[0].v}점`],
        bubbles: [D('네가 이기는 판이 따로 있어. 그 판에서 싸워.', 'tl'), O('친구', '그거로 돈 벌었다며?', 'br')],
        aside: '“반복돼야 실력이지. 한 번 번 건 운이야.”',
        card: { type: 'fit', fit: deep.money.fit }
      })
    ],
    choice: q3,
    end: { label: '제3잔 끝', line: '돈은 성격을 닮는다. 새는 구멍도, 붙는 방식도.', next: '제4잔 · 화약 맛 — 전장과 무기' }
  };

  /* ==========================================================
     제4잔 — 화약 맛 · 전장과 무기
     ========================================================== */
  const W = deep.work.blocks;
  const ep4 = {
    id: 'ep4', label: '4잔 화약', no: '제4잔', title: '화약 맛 — 전장과 무기',
    sub: '천직 TOP5 · 조직 포지션 · 상사와 동료 · 이직 승부수', tone: '금', cup: CUPS.ep4,
    notes: [
      `천직 1순위 — ${W[0].jobs[0].n} · ${W[0].jobs[0].w}`,
      `관성 ${gwan}개 · 인성 ${inSeong}개 · ${isStrong ? '신강' : '신약'}`,
      `이동·승부 창 — ${moveWindow.map(d => `${d.startAge}~${d.endAge}세`).join(' · ') || '현재 대운'}`,
      `현재 대운 — ${cur.gz} ${cur.sipsung}`
    ],
    cuts: [
      C({
        img: '08_work_stage', imgPos: '50% 28%', H: 'tall',
        badge: '제4잔 · 01', imgAlt: '스포트라이트 아래 서 있는 커리어 주인공',
        narr: [`네 번째 잔에서는 화약 냄새가 났다. 천직 — ${stem.short}(${chart.dayGan})의 무대`],
        bubbles: [M(say.work, 'tl'), O('상사', '이번 건 네가 맡아볼래?', 'br')],
        card: { type: 'jobs', jobs: W[0].jobs },
        sfx: { text: '짜잔!', x: 76, y: 14, rot: 6, size: 20 }
      }),
      C({
        img: '30_work_pitch', H: 'tall',
        badge: '제4잔 · 02', imgAlt: '회의실에서 발표하는 주인공',
        narr: [`조직에서 쓰는 숫자 — 관성 ${gwan} · 인성 ${inSeong}`],
        bubbles: [O('동료', '이번 발표, 네가 해.', 'tl'), M('…해보죠.', 'br')],
        aside: '목소리는 떨렸는데, 손은 안 떨렸다. 휴대폰은 아까부터 3%에서 버티는 중이었다.'
      }),
      C({
        img: '31_work_team', H: 'tall',
        badge: '제4잔 · 03', imgAlt: '선배와 함께 문서를 보는 사무실 장면',
        narr: ['조직에서 네 자리'],
        bubbles: [O('후배', '선배, 이거 어떻게 해요?', 'tl'), M('일단 내가 볼게.', 'br')],
        aside: '“그건 무기가 아니라 습관이야.”',
        share: '남의 일을 다 받아주는 건 무기가 아니라 습관'
      }),
      C({
        img: '32_work_crossroad', H: 'tall',
        badge: '제4잔 · 04', imgAlt: '두 갈래 표지판 사이에 선 주인공',
        narr: [`이동·승부 창 — ${moveWindow.map(d => `${d.startAge}~${d.endAge}세`).join(' · ') || '현재 대운'}`],
        bubbles: [M('지금이 싫어서가 아니야.', 'tl'), SH('친구', '또 이직?!', 'br')],
        aside: '“이번엔 준비하고 갈 거야.”',
        sfx: { text: '덜컹—', x: 64, y: 12, rot: -4, size: 22 }
      }),
      C({
        img: '33_work_summit', H: 'mid',
        badge: '제4잔 · 05', imgAlt: '탑 꼭대기에서 도시 야경을 내려다보는 주인공',
        narr: ['한 칸씩. 계단식으로.'],
        bubbles: [D('엘리베이터는 없어.', 'tl'), M('…있으면 좋겠네요.', 'br')],
        card: { type: 'career', moveWindow, gwan, inSeong, cur }
      }),
      C({
        img: '52_master_alone', imgPos: '50% 40%', H: 'tall', gap: 'beat',
        badge: '제4잔 · 06', imgAlt: '빈 잔들이 놓인 선반 앞에 홀로 선 도사',
        narr: ['도사가 잔을 닦다 말고 말했다.'],
        bubbles: [D('나는 이 가게를 300년 지켰어. 도망친 거야. 내 사주가 무서워서.', 'tl'), M('사주가… 무섭다고요?', 'br')],
        aside: '“네 사주도 무서울 때가 올 거야. 그때 문을 닫지 마. 그게 다야.”',
        card: { type: 'truth', cur, strengthLabel, dominant }
      })
    ],
    end: { label: '제4잔 끝', line: '전장을 고르는 순간, 절반은 이긴 거다.', next: '제5잔 · 약 맛 — 몸이 보내는 편지' }
  };

  /* ==========================================================
     제5잔 — 약 맛 · 몸이 보내는 편지
     ========================================================== */
  const HL = deep.health.blocks;
  const luck = deep.luck;
  const ep5 = {
    id: 'ep5', label: '5잔 약맛', no: '제5잔', title: '약 맛 — 몸이 보내는 편지',
    sub: '오행 건강 경고등 · 몸의 신호 · 개운 아이템 6종 · 루틴', tone: '목', cup: CUPS.ep5,
    notes: [
      `오행 경고 — ${deep.strongEl} 과다 · ${deep.weakEl} 부족`,
      `보강 오행 — ${luck.element}`,
      `개운 아이템 — ${luck.items.slice(0, 4).map(i => `${i.label} ${i.value}`).join(' · ')}`,
      `개운 루틴 — 잠 7시간 · 물 1.5L · 아침 햇빛 10분`
    ],
    cuts: [
      C({
        img: '09_health_warning', imgPos: '50% 40%', H: 'tall',
        badge: '제5잔 · 01', imgAlt: '배터리 방전과 약병이 놓인 밤샘 책상',
        narr: [`다섯 번째 잔은 약 냄새가 났다. ${deep.strongEl} 과다 · ${deep.weakEl} 부족`],
        bubbles: [D('몸이 먼저 항의하고 있어.', 'tl'), O('엄마', '너 얼굴 왜 그래? 밥은 먹고 다니니?', 'br')],
        sfx: { text: '삐—', x: 74, y: 14, rot: 4, size: 22 }
      }),
      C({
        img: '34_health_signal', H: 'tall',
        badge: '제5잔 · 02', imgAlt: '비 내리는 창가에 기댄 주인공',
        narr: ['몸이 보내는 신호'],
        bubbles: [M('요즘 좀… 무리했나 봐요.', 'tl'), D('몸은 거짓말 안 해. 신호가 먼저 와.', 'br')]
      }),
      C({
        img: '35_health_rest', H: 'mid',
        badge: '제5잔 · 03', imgAlt: '아침 강변길을 걷는 주인공',
        narr: ['건강의 8할은 덜어내기'],
        bubbles: [D('하루 20분, 걸어.', 'tl'), M('그게 다예요?', 'br')],
        aside: '“네 사주는 더 넣어서 되는 사람이 아니야. 빼야 돌아와.”'
      }),
      C({
        img: '10_dosa_prescription', imgPos: '50% 34%', H: 'tall',
        badge: '제5잔 · 04', imgAlt: '도사가 빛나는 부적과 행운 아이템을 꺼내놓는 장면',
        narr: [`개운 아이템 6종 · ${luck.element} 보강`],
        bubbles: [D('이 여섯 개는 네 용신에서 나온 거야. 하나도 안 뺄 거야.', 'tl'), M('진짜 효과 있어요?', 'br')],
        aside: '“없으면 차값 안 받지.” — 이번엔 진짜였다.',
        card: { type: 'luck', luck },
        sfx: { text: '반짝!', x: 68, y: 34, rot: -6, size: 20 }
      }),
      C({
        img: '36_health_routine', H: 'tall',
        badge: '제5잔 · 05', imgAlt: '아침 햇살 속에서 물을 마시는 주인공',
        narr: ['개운 루틴 — 매일 10분'],
        bubbles: [M('3주만 해보죠. 3주만.', 'tl'), D('잠 7시간, 물 1.5L, 아침 햇빛 10분. 그 셋이면 돌아와.', 'br')],
        card: { type: 'routine', routine: HL[3].routine }
      }),
      C({
        img: '44_cat', imgPos: '50% 36%', H: 'mid',
        badge: '제5잔 · 06', imgAlt: '카운터 위에서 찻잔을 지키는 검은 고양이',
        narr: ['팔자가 잔 옆에 앉아 꼬리로 손등을 쳤다.'],
        bubbles: [M('얘는 왜 자꾸 제 잔을 지켜요?', 'tl'), D('얘가 지키는 잔은 안 식어. 그게 얘 일이야.', 'br')],
        sfx: { text: '톡', x: 26, y: 40, rot: -10, size: 20 }
      })
    ],
    end: { label: '제5잔 끝', line: '운은 하늘에서 오지 않는다. 매일의 10분에서 온다.', next: '마지막 잔 · 시간 맛 — 새벽이 오는 소리' }
  };

  /* ==========================================================
     마지막 잔 — 시간 맛 · 새벽이 오는 소리
     ========================================================== */
  const curDeep = deep.daeun.find(d => d.now) || deep.daeun[0];
  const kw26 = report.free.seun2026.keywords;
  const kw27 = flow27.keywords;
  const ep6 = {
    id: 'ep6', label: '마지막 잔', no: '마지막 잔', title: '시간 맛 — 새벽이 오는 소리',
    sub: '10년 대운 · 2026 → 2027 · 그리고 그 질문', tone: '수', cup: CUPS.ep6,
    notes: [
      `현재 대운 — ${cur.gz}(${cur.ganKor}${cur.zhiKor}) ${cur.sipsung} · ${cur.startAge}~${cur.endAge}세`,
      `${curDeep.title} — 기회 ${curDeep.chance} / 리스크 ${curDeep.risk}`,
      `2026 병오년 — ${kw26.join(' · ')}`,
      `2027 정미년 — ${kw27.join(' · ')} (${y27.sipsung}의 해)`
    ],
    cuts: [
      C({
        img: '45_clock', imgPos: '50% 46%', H: 'mid',
        badge: '마지막 잔 · 01', imgAlt: '00:17에서 멈췄던 시계가 다시 움직이는 장면',
        narr: ['새벽 4시. 멈춰 있던 시계가 다시 움직이기 시작했다.'],
        bubbles: [D('이제 마지막 잔이야. 이 잔은 맛이 없어.', 'tl'), M('맛이 없는데요?', 'bl')],
        aside: '“맛이 없어서 네가 직접 정해야 하거든.”',
        sfx: { text: '째깍', x: 72, y: 10, rot: 4, size: 22 },
        share: '마지막 잔은 맛이 없다. 네가 직접 정해야 하니까'
      }),
      C({
        img: '11_daeun_gate', imgPos: '50% 46%', H: 'tall',
        badge: '마지막 잔 · 02', imgAlt: '거대한 시간의 문 앞에 선 뒷모습',
        narr: [`${cur.gz} ${cur.sipsung} 대운 · ${cur.startAge}~${cur.endAge}세`],
        bubbles: [D('사주는 10년마다 강줄기를 바꿔. 그게 대운이야.', 'tl'), M(DAEUN_SAY[cur.sipsung] || '이 구간, 그냥 지나치지 말자.', 'br')],
        card: { type: 'timeline', list: chart.daeun.list.slice(0, 8), cur }
      }),
      C({
        img: '37_daeun_hourglass', H: 'tall',
        badge: '마지막 잔 · 03', imgAlt: '거대한 모래시계 앞에 선 주인공',
        narr: [`지금 이 장 — ${curDeep.theme}`],
        bubbles: [D(cur.startAge >= 30 ? '지금은 결과를 만들 때야.' : '지금은 기반을 만드는 장이야. 조급해하지 마.', 'tl'), M('남들은 다 앞서가는 것 같은데.', 'br')],
        aside: '“물길이 달라. 남의 강에서 네 배를 띄우지 마.”'
      }),
      C({
        img: '38_2026_close', H: 'mid',
        badge: '마지막 잔 · 04', imgAlt: '보름달 아래에서 짐을 싸는 주인공',
        narr: [`2026 병오년 — ${kw26.join(' · ')}`],
        bubbles: [T(`(올해, ${kw26[0]}… 그 말이 계속 남네.)`, 'tl'), D('지나가게 두면 안 되는 해야.', 'br')],
        card: { type: 'keywords', keywords: kw26, label: '2026 병오년' }
      }),
      C({
        img: '12_2027_preview', imgPos: '50% 32%', H: 'tall', dark: true,
        badge: '마지막 잔 · 05', imgAlt: '황금빛 새벽 하늘을 달리는 붉은 말',
        narr: [`2027 정미년 — ${kw27.join(' · ')}`],
        bubbles: [D('말은 멈추지 않아. 고삐는 네가 잡아야 해.', 'tl'), M(`…${SEUN_SAY[y27.sipsung] || '잡을 줄 알아야죠.'}`, 'br')],
        card: { type: 'keywords', keywords: kw27, label: '2027 정미년' },
        sfx: { text: '두근', x: 78, y: 18, rot: 6, size: 20 },
        share: `2027년은 ${kw27.join(' · ')}의 해`
      }),
      C({
        img: '46_dawn_door', imgPos: '50% 40%', H: 'tall', gap: 'beat',
        badge: '마지막 잔 · 06', imgAlt: '새벽빛이 들어오는 사주각의 뒷문과 도사',
        narr: ['뒷문이 열렸다. 새벽이 들어왔다.'],
        bubbles: [D('네 질문, 아직 안 바꿨어?', 'tl'), M('…바꿨어요. 제일 알고 싶은 건, 지금 이 밤을 어떻게 보내야 하냐는 거예요.', 'br')],
        aside: '도사가 처음으로 크게 웃었다. “300년 만에 좋은 질문이네.”',
        share: '가장 좋은 질문은 “지금 이 밤을 어떻게 보낼까”'
      }),
      C({
        img: '39_ending_walk', H: 'tall',
        badge: '마지막 잔 · 07', imgAlt: '새벽 길을 걸어가는 주인공',
        narr: ['골목을 나오자, 휴대폰이 켜졌다. 00:17.'],
        bubbles: [DOFF('문은 매일 밤 열려. 다음엔 다른 질문을 가지고 와.', 'tl'), M('(안 자고 나왔는데… 왜 이렇게 개운하지.)', 'br')],
        aside: '“차값은 그때도 질문 하나야.” — 뒤에서 종이 한 번 울렸다.',
        sfx: { text: '종—', x: 74, y: 12, rot: -6, size: 26 },
        share: '문은 매일 밤 열린다. 다음엔 다른 질문을 가지고'
      })
    ],
    end: { label: '마지막 잔 끝', line: '시간의 강은 멈추지 않는다. 다음 밤, 다른 질문과 함께.', next: '특별편 · 새벽 종이 열두 번 울릴 때' }
  };

  const episodes = [prologue, ep1, ep2, ep3, ep4, ep5, ep6];
  const cutCount = episodes.reduce((a, e) => a + e.cuts.length, 0);

  return {
    episodes,
    cutCount,
    choices: { q1, q2, q3 },
    cover: {
      title: '여덟 글자, 서른 해',
      kicker: '四柱閣 · 연속 웹툰',
      sub: `${chart.ilju} 일주 · ${stem.short} × ${animal}`,
      tagline: `${stem.short} 같은 ${animal} — ${dominant} 기운으로 사는 사람`,
      chars: `${cutCount}컷 · 7장 · 선택지 3개 · 약 ${Math.max(12, Math.round(cutCount * .42))}분`,
      img: IMG + '14_cover_hero.webp'
    },
    tagline: `${stem.short} 같은 ${animal} — ${dominant} 기운으로 사는 사람`,
    dominant, isStrong, yongEl, spouseEl, partnerAnimal,
    master: { line: (ILGAN_DEEP[chart.dayGan] || {}).break || stem.blind },
    cat: '팔자',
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
