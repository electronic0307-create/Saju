/**
 * saju-storytoon.js — 장편 스크롤 웹툰(스토리툰) 생성기
 *
 * 심층 리포트(saju-deep.js)의 해석을 버리지 않고, 7화(프롤로그+6화) 36컷의
 * 장면·내레이션·대사·속마음·효과음·인포카드로 다시 씁니다.
 * 같은 사주면 같은 이야기, 다른 사주면 다른 장면과 대사가 나옵니다(시드 고정).
 */
import { STEMS, BRANCHES, ILJU, SIPSUNG, OHAENG } from './saju-data.js';
import { GAN_KOR, ZHI_KOR, GAN_EL, yearGanzhi, sipsungOf, seededRandom, hashStr } from './saju-engine.js';
import { SIPSUNG_FLOW, DAEUN_FLOW, josa } from './saju-text.js';
import { ILGAN_DEEP, BRANCH_DEEP, LUCK_EL, SPOUSE_EL, SIPSUNG_DEEP } from './saju-deep-data.js';
import { buildArt } from './saju-toon-art.js';

const SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
const GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
const PRODUCER = { 목: '수', 화: '목', 토: '화', 금: '토', 수: '금' };
const EL_NAME = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
const STEMS_BY_EL = { 목: ['甲', '乙'], 화: ['丙', '丁'], 토: ['戊', '己'], 금: ['庚', '辛'], 수: ['壬', '癸'] };
const SEASON = { 寅: '봄', 卯: '봄', 辰: '환절기', 巳: '초여름', 午: '한여름', 未: '환절기', 申: '가을', 酉: '가을', 戌: '환절기', 亥: '늦가을', 子: '겨울', 丑: '겨울' };
const SIJIN = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
const HAP6 = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
const CHUNG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const pairIn = (l, a, b) => l.includes(a + b) || l.includes(b + a);
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

/* ============================================================
   대사 풀 — 일간(10)
   ============================================================ */
const STEM_SAY = {
  甲: {
    first: '일단… 해보자. 안 되면 그때 생각하지.',
    mask: '저는 그냥 제 길 갈게요.',
    inner: '(인정받고 싶어 죽겠는데, 말은 안 할 거야.)',
    stress: '“당신 없어도 된다”는 말… 그건 좀 아니잖아.',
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
  상관: '말은 한 번 더 골라서 하자.',
  편재: '기회가 보이면 작게라도 걸어봐.',
  정재: '통장부터 정리하고 시작하자.',
  편관: '루틴이 성적이다. 잠은 줄이지 마.',
  정관: '지원서, 보고서. 미루면 안 돼.',
  편인: '공부해서 무기 하나 만들자.',
  정인: '도와줄 사람에게 먼저 말 걸자.'
};

/* 십성 → 관계/일/돈 태도 한 줄 (주도 십성이 아닐 때 보조) */
const SIPSUNG_FLAVOR = {
  비견: '내 페이스가 중요해', 겁재: '지기 싫어서 더 달려', 식신: '편하게 오래 가는 쪽',
  상관: '재주로 말하는 쪽', 편재: '판을 키우는 쪽', 정재: '차곡차곡 쌓는 쪽',
  편관: '압박을 견디는 쪽', 정관: '규칙 안에서 인정받는 쪽', 편인: '혼자 깊이 파는 쪽', 정인: '배워서 무기로 만드는 쪽'
};

/* ============================================================
   빌더 — 찰진 대본 + 풀컬러 일러스트 + 선택지 분기
   ============================================================ */
const IMG = 'assets/img/toon/';
const clamp = (v, a = 30, b = 96) => Math.max(a, Math.min(b, Math.round(v)));

export function buildStorytoon(chart, report, score, deep) {
  const rng = seededRandom(hashStr(`${chart.ilju}${chart.meta.solar}${chart.meta.solarTime}storytoon`));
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
    const H = o.H || 'tall';
    const art = o.img ? '' : buildArt(o.scene, {
      uid: `k${no}`, el: o.el || dayEl, animal: o.animal || branch.animal,
      H: H === 'wide' ? 250 : H === 'mid' ? 340 : 460,
      expr: o.expr || 'neutral', gz: o.gz || '', partnerEl: o.partnerEl,
      partnerAnimal: o.partnerAnimal, seed: o.seed, tone: o.tone
    });
    return {
      id: `cut-${no}`, no, badge: o.badge || '', caption: o.caption || '',
      H, art, img: o.img ? IMG + o.img + '.webp' : '', imgPos: o.imgPos || '50% 36%',
      imgAlt: o.imgAlt || '', narr: (o.narr || []).filter(Boolean), bubbles: o.bubbles || [],
      overs: o.overs || [], sfx: o.sfx || null, card: o.card || null,
      tip: o.tip || '', foot: o.foot || '', over: o.over || null, choice: o.choice || null
    };
  };

  const D = (text) => ({ who: '도사', kind: 'say', text });
  const M = (text) => ({ who: '나', kind: 'say', text });
  const T = (text) => ({ who: '나', kind: 'think', text });
  const O = (who, text) => ({ who, kind: 'say', text });
  const CALL = (text) => ({ who: '도사', kind: 'shout', text });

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
    id: 'q2', kicker: '제2화 · 인터랙션',
    q: '썸 타다 애매할 때, 넌 어느 쪽?',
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
    id: 'q3', kicker: '제3화 · 인터랙션',
    q: '갑자기 여윳돈 1,000만 원이 생기면?',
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
    id: 'q1', kicker: '제1화 끝 · 선택',
    q: '자, 솔직히 말해봐. 지금 제일 급한 고민 하나만.',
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
     프롤로그 — 태어난 날의 기록
     ========================================================== */
  const prologue = {
    id: 'ep0', label: '프롤로그', no: 'PROLOGUE', title: '태어난 날의 기록',
    sub: `${meta.solar.replace(/-/g, '.')} ${meta.timeKnown ? meta.solarTime : '(시간 모름)'} · ${meta.city}`,
    tone: dayEl, cuts: [
      C({
        scene: 'birth', img: '01_prologue_birth', imgPos: '50% 44%', H: 'tall', expr: 'closed',
        badge: 'PROLOGUE · 01', caption: `${SEASON[chart.pillars[1].zhi]}의 ${meta.city}`,
        imgAlt: '별빛 아래 운명의 실이 이어지는 탄생 장면',
        sfx: { text: '찰칵', x: 14, y: 16, rot: -8, size: 20 },
        narr: [
          `${meta.solar.replace(/-/g, '.')} ${meta.timeKnown ? `${sijin}시` : '(시간은 모름)'}. ${SEASON[chart.pillars[1].zhi]}의 ${meta.city}.`,
          `그날 태어난 아이가 있었다. 이름은 ${name}.`
        ],
        overs: [D('이봐. 여덟 글자 좀 볼까?')],
        bubbles: [
          D('태어난 순간의 하늘을 여덟 글자로 옮기면, 그 사람의 서른 해가 거기 적혀 있다는 말이 있지.'),
          M('…서른 해요?'),
          D('사주. 네 개의 기둥, 여덟 개의 글자. 오늘 그걸 읽을 거야.')
        ],
        foot: `#${meta.solar.replace(/-/g, '')} · #${meta.city} · #${SEASON[chart.pillars[1].zhi]}`
      }),
      C({
        scene: 'pillars', H: 'wide', badge: 'PROLOGUE · 02',
        caption: `년 ${chart.pillars[0].gan}${chart.pillars[0].zhi} · 월 ${chart.pillars[1].gan}${chart.pillars[1].zhi} · 일 ${chart.pillars[2].gan}${chart.pillars[2].zhi}${meta.timeKnown ? ` · 시 ${chart.pillars[3].gan}${chart.pillars[3].zhi}` : ''}`,
        gz: chart.pillars.map(p => p.unknown ? '??' : p.gan + p.zhi),
        narr: [`하늘에 새겨진 글자는 이렇게 앉았다. ${chart.pillars.map(p => p.unknown ? '시주(시간 모름)' : `${p.pos}주 ${p.gan}${p.zhi}(${p.ganKor}${p.zhiKor})`).join(', ')}.`],
        bubbles: [
          D('자, 이게 네 원국이야. 기둥이 넷, 글자가 여덟. 그래서 사주팔자.'),
          M('글자가… 딱 여덟 개예요?'),
          D(`그래. 오행은 ${ohaengTxt} — ${josa(chart.ohaeng.strongest, '이가')} 넘치고 ${josa(chart.ohaeng.weakest, '이가')} 모자라. 이 여덟 글자가 네 인생 대본이야.`),
          O('친구', '야, 너 거기서 뭐 해? 사주 본다고?'),
          M('닥쳐. 지금 운명 상담 중이야.')
        ],
        foot: `#${chart.ilju} 일주 · #${chart.ohaeng.strongest} 과다 · #${chart.ohaeng.weakest} 부족`
      }),
      C({
        scene: 'cover', img: '02_dosa_intro', imgPos: '50% 30%', H: 'tall', expr: 'smug',
        badge: 'PROLOGUE · 03', caption: '사주 도사 · 부채 한 번에 인생 한 줄',
        imgAlt: '부채를 펴고 의미심장하게 웃는 현대 사주 도사',
        narr: ['도사가 부채를 탁 펼쳤다. 바람은 안 일었는데, 등골은 왜 서늘했을까.'],
        overs: [D('네 사주, 내가 다 봤다.')],
        bubbles: [
          D('미리 말해두지. 나는 맞는 말만 해. 기분 좋으라고 하는 말은 안 해.'),
          M('그럼 돈은 따로 안 받으시죠?'),
          D('…너 영악하네. 좋아, 그걸로 시작하지.')
        ],
        foot: '#사주도사 · #팩폭주의 · #각오하세요'
      }),
      C({
        scene: 'cover', H: 'tall', expr: 'determined', badge: 'PROLOGUE · 04',
        caption: `${chart.ilju} 일주 · ${stem.short} · ${branch.animal}`,
        sfx: { text: '웅—', x: 14, y: 28, rot: -6, size: 26 },
        narr: [
          `중심은 ${chart.dayGan}(${GAN_KOR[chart.dayGan]}) — ${stem.image}. ${ilju.line}`,
          `발밑에는 ${branch.animal}(${chart.dayZhi})의 자리. ${branch.traits}.`
        ],
        bubbles: [
          D(`${branch.animal}의 날에 ${josa(stem.short, '을를')} 받았어. 첫 장면부터 이 말이지.`),
          M('그… 좋은 말이죠?'),
          D('좋은 말 반, 조심하라는 말 반.'),
          T('(왜 반씩이야.)')
        ],
        foot: `#${stem.short} · #${branch.animal}의 날 · #${dayEl}`
      }),
      C({
        scene: 'window', H: 'wide', expr: 'closed', badge: 'PROLOGUE · 05',
        caption: '이야기를 읽는 방법',
        narr: ['각 장면의 네모 칸은 도사님의 해설, 꼬리 달린 말풍선은 인물의 대사, 점선 말풍선은 아무도 못 듣는 속마음.'],
        bubbles: [
          D('읽는 법은 간단해. 네모 칸은 내 해설, 말풍선은 대사, 점선은 속마음.'),
          M('그럼 제 속마음도 다 보이는 거네요.'),
          D('당연하지. 그게 재밌는 거야.'),
          D('그리고 중간중간 네가 직접 고르는 자리가 나와. 결말은 아직 안 정해졌어.')
        ],
        tip: '네가 주인공이야. 선택은 네가 하고, 해석은 내가 해준다. 공평하지?',
        foot: '#총 7화 · 선택지 3개 · 정주행'
      })
    ],
    end: { label: '프롤로그 끝', line: '이제, 두 개의 얼굴을 꺼낼 차례다.', next: '제1화 · 가면 뒤의 진짜 나' }
  };

  /* ==========================================================
     제1화 — 두 개의 얼굴
     ========================================================== */
  const p = deep.personality.blocks;
  const ep1 = {
    id: 'ep1', label: '1화 성격', no: '제1화', title: '가면 뒤의 진짜 나',
    sub: '겉인상 · 속마음 · 급소 · 무기와 독',
    tone: dayEl, cuts: [
      C({
        scene: 'mirror', img: '03_mask_mirror', imgPos: '50% 34%', H: 'tall', expr: 'smug',
        badge: '제1화 · 01', caption: `겉으로 보이는 인상 · ${chart.pillars[2].ganKor} 일간 · ${chart.pillars[2].zhiKor} 일지`,
        imgAlt: '거울 속 차분한 모습과 뒤에서 머리를 싸매는 반전 장면',
        sfx: { text: '스윽', x: 10, y: 20, rot: -8, size: 20 },
        narr: [p[0].paras[0]],
        bubbles: [
          M(mask.out),
          D('거울 앞에서만 그 얼굴이지?'),
          M('…네?'),
          D('문 닫으면 다르잖아. 사람들은 그거 모르고.'),
          T(say.inner)
        ],
        foot: `#${chart.dayGan}(${GAN_KOR[chart.dayGan]}) · #${branch.animal}`
      }),
      C({
        scene: 'crowd', H: 'mid', expr: 'neutral', badge: '제1화 · 02',
        caption: '사람들이 기억하는 나',
        narr: [p[0].paras[1]],
        bubbles: [
          O('친구', '너 처음 볼 땐 되게 조용해 보였는데, 친해지니까 완전 다르더라?'),
          M('…그거 칭찬이야?'),
          D('칭찬이지. 근데 그게 네 손해야.'),
          M('칭찬이라며요.')
        ],
        tip: p[0].tip,
        foot: `#첫인상 · #${branch.animal}의 날`
      }),
      C({
        scene: 'room', H: 'tall', expr: 'sad', badge: '제1화 · 03',
        caption: `진짜 속마음 · ${dominant} ${sc[dominant] || 0}개`,
        sfx: { text: '…', x: 80, y: 12, rot: 0, size: 34 },
        narr: [p[1].paras[1]],
        bubbles: [
          T(mask.in),
          D(`${dominant} ${sc[dominant] || 0}개. 이게 네 주 무대야.`),
          M('그게… 좋은 거예요?'),
          D('무대가 넓으면 관객도 많아. 대신 실수도 다 보여.'),
          M('그럼 안 좋은 거네요.'),
          D('아니. 그걸 어떻게 쓰느냐가 전부야.')
        ],
        tip: p[1].tip,
        foot: `#${dominant} ${sc[dominant] || 0}개 · #${strengthLabel}`
      }),
      C({
        scene: 'storm', img: '04_storm_crisis', imgPos: '50% 30%', H: 'tall', expr: 'shock',
        badge: '제1화 · 04', caption: `스트레스 급소 · ${strengthLabel} ${flowPct || ''}`,
        imgAlt: '폭풍과 번개 속에서 흔들리는 주인공',
        sfx: { text: '쿠웅—', x: 16, y: 10, rot: -4, size: 22 },
        narr: [p[2].paras[0]],
        overs: [D('바로 그 순간이 급소야.')],
        bubbles: [
          M(say.stress),
          D('지금 그 표정. 그게 네 급소야.'),
          M('어떻게 아셨어요;;'),
          D('네 사주에 그렇게 적혀 있는데.'),
          T('(아 진짜 맞는데…)')
        ],
        tip: p[2].tip,
        foot: `#급소 · #${dominant}`
      }),
      C({
        scene: 'weapon', H: 'tall', expr: 'determined', badge: '제1화 · 05',
        caption: `위기 돌파 패턴 · ${strengthTxt}`,
        sfx: { text: '번쩍!', x: 74, y: 22, rot: 6, size: 22 },
        narr: [p[3].paras[1]],
        bubbles: [
          D(`무너지면 넌 이렇게 일어나. ${(ILGAN_DEEP[chart.dayGan] || {}).break || stem.blind}`),
          M('…무섭게 왜 이렇게 정확해요.'),
          D('정확한 게 내 직업이야.'),
          M(say.rise)
        ],
        tip: p[3].tip,
        foot: `#돌파 · #${cur.sipsung} 대운`
      }),
      C({
        scene: 'split', H: 'tall', expr: 'smug', badge: '제1화 · 06',
        caption: '치트키와 독 — 같은 뿌리에서 나온 무기와 약점',
        narr: [p[4].paras[0], p[4].paras[1]],
        bubbles: [
          D('무기와 독은 같은 뿌리에서 나와. 네 무기는 네가 제일 잘하는 그거야.'),
          M('그게 왜 독이 돼요?'),
          D('과해지면 독이 돼. 사람은 자기 무기를 반만 못 써.'),
          M('그럼 반만 쓰면 되잖아요.'),
          D('그게 세상에서 제일 어려운 일이지.')
        ],
        tip: p[4].tip,
        card: { type: 'diagnosis' },
        foot: '#치트키 ↔ #독'
      })
    ],
    choice: q1,
    end: { label: '제1화 끝', line: '얼굴을 두 개 가진 사람은, 사랑할 때도 두 개의 얼굴을 쓴다.', next: '제2화 · 인연의 실타래' }
  };

  /* ==========================================================
     제2화 — 인연의 실타래
     ========================================================== */
  const L = deep.love.blocks;
  const sp = deep.love.spouse;
  const ep2 = {
    id: 'ep2', label: '2화 연애', no: '제2화', title: '인연의 실타래',
    sub: '연애 스타일 · 운명의 짝 · 무의식 패턴 · 결혼 타이밍',
    tone: '화', cuts: [
      C({
        scene: 'meet', img: '05_love_destiny', imgPos: '50% 42%', H: 'tall', expr: 'smile',
        partnerEl: spouseEl, partnerAnimal, badge: '제2화 · 01',
        caption: `연애 스타일 · 일지 ${chart.dayZhi} · 배우자성 ${spouseCnt}개`,
        imgAlt: '노을 카페에서 마주 앉은 두 사람과 붉은 인연의 실',
        sfx: { text: '두근…', x: 78, y: 10, rot: 6, size: 22 },
        narr: [L[0].paras[1]],
        overs: [T('두근…')],
        bubbles: [
          M(say.love),
          D('이 사주의 연애는 속도보다 타이밍이야.'),
          O('상대', '저번에 말한 거… 아직 생각 중이야?'),
          M('…아, 네.'),
          T('(이 타이밍에 왜 이 말이 생각나지.)')
        ],
        tip: L[0].tip,
        foot: `#${branch.animal}의 사랑 · #배우자성 ${spouseCnt}개`
      }),
      C({
        scene: 'silhouette', H: 'tall', partnerEl: spouseEl, partnerAnimal, badge: '제2화 · 02',
        caption: `끌리는 상대 · 배우자성 오행 ${spouseEl}`,
        narr: [L[1].paras[1]],
        bubbles: [
          D(`${EL_NAME[spouseEl]}의 결을 가진 사람. 첫눈에 알아볼 거야.`),
          M('그럼 그 사람이 어디 있나요?'),
          D('그건 내가 알려줄 수 없어. 대신 알아보는 법은 알려줄 수 있지.'),
          M('…그게 더 필요해요.')
        ],
        tip: L[1].tip,
        foot: `#${spouseEl} 기운 · #설렘`
      }),
      C({
        scene: 'profile', H: 'tall', partnerEl: spouseEl, partnerAnimal, badge: '제2화 · 03',
        caption: '운명의 짝 프로필',
        narr: [`배우자 자리는 ${spouseEl}의 결. 도사가 그려 본 그 사람의 윤곽은 이렇다 — 외형이 아니라 결을 봐야 한다.`],
        bubbles: [
          D('외형이 아니라 결을 봐. 결이 맞으면 오래가.'),
          T('(이 사람… 어디서 본 것 같은데.)'),
          M('혹시… 이름이 뭐예요?'),
          D('그건 네가 찾아. 내가 다 해주면 내가 연애하지.')
        ],
        card: { type: 'spouse', spouse: sp, el: spouseEl },
        foot: `#운명의짝 · #${spouseEl}`
      }),
      C({
        scene: 'thread', img: '06_love_tangle', imgPos: '50% 30%', H: 'tall', expr: 'sad',
        badge: '제2화 · 04', caption: `무의식 패턴 · ${dominant} ${sc[dominant] || 0}개`,
        imgAlt: '엇갈린 두 사람에게 얽힌 붉은 실',
        sfx: { text: '타래…', x: 70, y: 14, rot: -6, size: 18 },
        narr: [L[2].paras[1]],
        overs: [D('그게 네 반복 패턴이야.')],
        bubbles: [
          O('상대', '너는 왜 항상 괜찮대?'),
          M('…괜찮으니까.'),
          T('(전혀 안 괜찮은데.)'),
          D('괜찮은 척하고, 상대는 모르고, 너는 지쳐. 이게 네 반복 패턴이야.')
        ],
        tip: L[2].tip,
        foot: `#반복되는패턴 · #${dominant}`
      }),
      C({
        scene: 'bond', H: 'mid', expr: 'smile', partnerEl: SAENG[dayEl], badge: '제2화 · 05',
        caption: '찰떡궁합 — 어떤 사람과 잘 맞나',
        narr: [L[3].paras[0]],
        bubbles: [
          D('궁합은 점수보다 역할이야.'),
          O('친구', '야, 그 사람이랑 진짜 잘 맞는 것 같지 않아?'),
          M('그… 그런가.'),
          D(`특히 ${STEMS_BY_EL[PRODUCER[dayEl]].join('·')} 일간. 네가 애쓰지 않아도 기운이 채워지는 상대야.`)
        ],
        tip: L[3].tip,
        card: { type: 'chips', partnerStems: deep.partnerStems, spouseEl, loveStar, noble },
        foot: `#찰떡궁합 · #${deep.partnerStems.join(' ')}`
      }),
      C({
        scene: 'gate', H: 'tall', expr: 'wink', badge: '제2화 · 06',
        caption: '결혼·장기 연애 타이밍',
        sfx: { text: '찰칵', x: 80, y: 18, rot: 8, size: 20 },
        narr: [L[4].paras[0]],
        bubbles: [
          D(timingYears.length
            ? `${genderM ? '정재' : '정관'}가 들어오는 해가 ${timingYears.slice(0, 3).map(t => `${t.year}년`).join(', ')}이야. 문이 열리는 때지.`
            : '10년 안에 뚜렷한 해가 없어. 이건 대운을 봐야 해.'),
          M('지금은 아니야… 를 세 번 반복하면 진짜 놓친다며.'),
          D('그 말은 내가 했지. 네가 세 번 했으면 이젠 네 탓이야.')
        ],
        tip: L[4].tip,
        card: { type: 'timing', years: timingYears, genderM },
        foot: `#결혼타이밍 · #${timingYears.map(x => x.year).join('·') || '대운 기준'}`
      })
    ],
    end: { label: '제2화 끝', line: '인연은 실타래처럼 얽혀 있다가, 한 번에 풀린다.', next: '제3화 · 황금의 지도' }
  };
  /* 2화 중간 — 연애 스타일 테스트 */
  ep2.cuts[3].choice = q2;

  /* ==========================================================
     제3화 — 황금의 지도
     ========================================================== */
  const MONEY = deep.money.blocks;
  const ep3 = {
    id: 'ep3', label: '3화 재물', no: '제3화', title: '황금의 지도',
    sub: '돈이 붙는 루트 · 새는 구멍 · 재물 그릇 · 피할 실수',
    tone: '토', cuts: [
      C({
        scene: 'road', img: '07_money_flow', imgPos: '50% 34%', H: 'tall', expr: 'determined',
        badge: '제3화 · 01', caption: `돈이 붙는 루트 · 재성 ${jae}개 · 식상 ${sik}개`,
        imgAlt: '황금 동전과 상승 차트가 휘몰아치는 코믹 재물 장면',
        sfx: { text: '반짝', x: 76, y: 16, rot: 6, size: 20 },
        narr: [MONEY[0].paras[1]],
        bubbles: [
          M(say.money),
          D('돈은 쫓는 게 아니라, 길을 만들어 두면 찾아와.'),
          O('친구', '너 돈은 쫓지 않는다며. 근데 왜 매일 잔고 봐?'),
          M('…그거랑 이거랑 다르잖아.'),
          D('다르지 않아.')
        ],
        tip: MONEY[0].tip,
        foot: `#재성 ${jae} · #식상 ${sik}`
      }),
      C({
        scene: 'leak', H: 'tall', expr: 'shock', badge: '제3화 · 02',
        caption: `돈이 새는 구멍 · 비겁 ${bi} · 인성 ${inSeong} · 식상 ${sik}`,
        sfx: { text: '뚝…', x: 18, y: 22, rot: -8, size: 22 },
        narr: [MONEY[1].paras[1]],
        bubbles: [
          M('아… 또 샜네.'),
          D('여기서 반드시 새. 알면 막을 수 있어.'),
          T('(또 샜다…)'),
          D(`네 사주는 ${leakTop[0]} ${leakTop[1]}개. 그쪽으로 새는 거야.`)
        ],
        over: { text: '또 샜다…', kind: 'think', pos: 'tr' },
        tip: MONEY[1].tip,
        foot: `#새는구멍 · #고정지출`
      }),
      C({
        scene: 'vault', H: 'tall', expr: 'smile', badge: '제3화 · 03',
        caption: `재물 그릇 · ${report.brief.moneyGrade} ${moneyScore}점`,
        narr: [MONEY[2].paras[1]],
        bubbles: [
          D('그릇은 한 번에 커지지 않아. 매달 조금씩 넓혀.'),
          M('그럼 지금 제 그릇은 얼마나 되는데요?'),
          D(`${moneyScore}점. 나쁘지 않아. 대신 손잡이를 달아야 해.`),
          M('손잡이가 뭔데요.'),
          D('지킬 장치. 비상금, 보험, 부채 비율. 그게 손잡이야.')
        ],
        tip: MONEY[2].tip,
        foot: `#재물그릇 · #${report.brief.moneyGrade.replace(/\s/g, '')}`
      }),
      C({
        scene: 'trap', H: 'tall', expr: 'neutral', badge: '제3화 · 04',
        caption: '절대 피해야 할 금전 실수',
        narr: [MONEY[3].paras[0], MONEY[3].paras[1]],
        bubbles: [
          M('이건 진짜 조심해야겠다.'),
          D('10만 원이 넘으면 하루만 기다려.'),
          M('하루만요?'),
          D('그 하루를 못 참아서 네 돈이 새는 거야.')
        ],
        tip: MONEY[3].tip,
        foot: `#금전실수 · #${strengthLabel}`
      }),
      C({
        scene: 'coin', H: 'tall', expr: 'smug', badge: '제3화 · 05',
        caption: '수입원 적합도 — 나에게 맞는 돈 버는 방식',
        narr: [deep.money.lead, deep.money.callout.b],
        bubbles: [
          D('네가 이기는 판이 따로 있어. 그 판에서 싸워.'),
          O('친구', '너 저번에 그거로 돈 벌었다며?'),
          M('…한 번이고, 그거 다 썼어.'),
          D('한 번 번 건 실력이 아니야. 반복되는 게 실력이지.')
        ],
        card: { type: 'fit', fit: deep.money.fit },
        foot: `#수입원적합도 · #${deep.money.fit[0].k}`
      })
    ],
    end: { label: '제3화 끝', line: '돈은 성격을 닮는다. 새는 구멍도, 붙는 방식도.', next: '제4화 · 전장과 무기' }
  };
  /* 3화 중간 — 투자 성향 테스트 */
  ep3.cuts[2].choice = q3;

  /* ==========================================================
     제4화 — 전장과 무기
     ========================================================== */
  const W = deep.work.blocks;
  const ep4 = {
    id: 'ep4', label: '4화 직장', no: '제4화', title: '전장과 무기',
    sub: '천직 TOP5 · 조직 포지션 · 상사와 동료 · 이직 승부수',
    tone: '금', cuts: [
      C({
        scene: 'stage', img: '08_work_stage', imgPos: '50% 28%', H: 'tall', expr: 'smile',
        badge: '제4화 · 01', caption: `천직 — 어울리는 직무 TOP 5 · ${chart.pillars[2].ganKor} 일간`,
        imgAlt: '스포트라이트 아래 서 있는 커리어 주인공',
        sfx: { text: '짜잔!', x: 76, y: 14, rot: 6, size: 20 },
        narr: [W[0].paras[0]],
        overs: [{ who: '나', kind: 'say', text: '무대는 여기야.' }],
        bubbles: [
          M(say.work),
          D('직함보다 무엇을 다루는지가 중요해.'),
          O('상사', '이번 건 네가 맡아볼래?'),
          M('…제가요?'),
          T('(떨리는데, 하겠다고 말할 거야.)')
        ],
        card: { type: 'jobs', jobs: W[0].jobs },
        tip: W[0].tip,
        foot: `#천직TOP5 · #${W[0].jobs[0].n.replace(/[\s·]/g, '')}`
      }),
      C({
        scene: 'office', H: 'tall', expr: 'determined', badge: '제4화 · 02',
        caption: `조직 내 최적 포지션 · 관성 ${gwan} · 인성 ${inSeong}`,
        narr: [W[1].paras[1], W[1].paras[2]],
        bubbles: [
          D('조직도에 안 보여도, 네가 빠지면 연락이 끊기는 자리야.'),
          O('후배', '선배, 이거 어떻게 해요?'),
          M('일단 내가 볼게.'),
          T('(또 혼자 다 하려고 한다.)'),
          D('그거, 네 무기가 아니라 습관이야.')
        ],
        tip: W[1].tip,
        foot: `#포지션 · #${deep.work.callout.b.split(' ')[0]}`
      }),
      C({
        scene: 'boss', H: 'tall', expr: 'neutral', badge: '제4화 · 03',
        caption: '상사·후배와의 관계 법칙',
        narr: [W[2].paras[2]],
        bubbles: [
          T('(보고를 왜 이렇게 해달라는 거지…)'),
          O('상사', '그래서 다음은?'),
          M('…네, 정리해서 드릴게요.'),
          D('결과 + 다음 계획. 이 순서만 지켜. 과정 설명은 평가에서 손해야.')
        ],
        tip: W[2].tip,
        foot: '#상사법칙 · #후배법칙'
      }),
      C({
        scene: 'cross', H: 'tall', expr: 'determined', badge: '제4화 · 04',
        caption: '이직·독립이 유리한 타이밍',
        sfx: { text: '갈림길', x: 70, y: 12, rot: -4, size: 18 },
        narr: [W[3].paras[1]],
        bubbles: [
          M('지금이 싫어서가 아니라, 다음이 보여서 갈 거야.'),
          O('친구', '또 이직 생각해?'),
          M('이번엔 달라. 준비된 상태에서 움직일 거야.'),
          D('그 말, 지난번에도 들은 것 같은데.')
        ],
        tip: W[3].tip,
        foot: `#이직타이밍 · #${moveWindow.map(d => `${d.startAge}~${d.endAge}`).join('·') || '현재 대운'}`
      }),
      C({
        scene: 'stairs', H: 'mid', expr: 'determined', badge: '제4화 · 05',
        caption: '승부수 — 이 사주의 커리어 카드',
        narr: [deep.work.lead, deep.work.callout.b],
        bubbles: [
          D('한 칸씩 올라가. 이 사주는 계단식이 맞아.'),
          M('엘리베이터는 없나요.'),
          D('있지. 근데 네 사주엔 그거 고장 나 있어.')
        ],
        card: { type: 'career', moveWindow, gwan, inSeong, cur },
        foot: `#커리어카드 · #관성 ${gwan}`
      })
    ],
    end: { label: '제4화 끝', line: '전장을 고르는 순간, 절반은 이긴 거다.', next: '제5화 · 도사님의 비밀 처방' }
  };

  /* ==========================================================
     제5화 — 도사님의 비밀 처방
     ========================================================== */
  const HL = deep.health.blocks;
  const luck = deep.luck;
  const ep5 = {
    id: 'ep5', label: '5화 건강·개운', no: '제5화', title: '도사님의 비밀 처방',
    sub: '오행 건강 경고등 · 몸의 신호 · 개운 아이템 6종 · 루틴',
    tone: '목', cuts: [
      C({
        scene: 'health', img: '09_health_warning', imgPos: '50% 40%', H: 'tall', expr: 'sad', el: deep.strongEl,
        badge: '제5화 · 01', caption: `오행 건강 경고등 · ${deep.strongEl} 과다 · ${deep.weakEl} 부족`,
        imgAlt: '배터리 방전과 약병이 놓인 밤샘 책상',
        sfx: { text: '삐—', x: 74, y: 16, rot: 4, size: 20 },
        narr: [HL[0].paras[2]],
        overs: [D('몸이 먼저 항의하고 있어.')],
        bubbles: [
          D(deep.health.callout.b),
          M('요즘 잠이… 좀.'),
          O('엄마', '너 얼굴 왜 그래? 밥은 먹고 다니니?'),
          M('먹어요, 엄마.'),
          T('(어제는 못 먹었는데.)')
        ],
        tip: HL[0].tip,
        foot: `#${deep.strongEl}과다 · #${deep.weakEl}부족`
      }),
      C({
        scene: 'rainWindow', H: 'tall', expr: 'sad', badge: '제5화 · 02',
        caption: '지금 몸이 보내는 신호',
        narr: [HL[1].paras[1]],
        bubbles: [
          M('요즘 좀… 무리했나.'),
          D('몸은 거짓말 안 해. 신호가 먼저 와.'),
          M('그 신호를 제가 계속 무시했죠.'),
          D('그래서 지금 이 자리에 앉아 있는 거야.')
        ],
        tip: HL[1].tip,
        foot: `#몸의신호 · #${strengthLabel}`
      }),
      C({
        scene: 'rest', H: 'mid', expr: 'closed', badge: '제5화 · 03',
        caption: `오행 처방 — ${deep.strongEl} 덜어내기`,
        narr: [HL[2].paras[0]],
        bubbles: [
          D('건강의 8할은 덜어내기야.'),
          M('덜어내면 뭐가 남는데요?'),
          D('네가 남지.'),
          M('…오늘 제일 무서운 말이에요.')
        ],
        tip: HL[2].tip,
        foot: `#덜어내기 · #${deep.strongEl}`
      }),
      C({
        scene: 'talisman', img: '10_dosa_prescription', imgPos: '50% 34%', H: 'tall', expr: 'smile',
        badge: '제5화 · 04', caption: `${luck.element} 보강 — 개운 아이템 6종`,
        imgAlt: '도사가 빛나는 부적과 행운 아이템을 꺼내놓는 장면',
        sfx: { text: '반짝!', x: 14, y: 18, rot: -6, size: 20 },
        narr: [luck.lead],
        overs: [D('골라. 하나도 안 뺄 거야.')],
        bubbles: [
          D('이 여섯 개는 네 용신에서 나온 거야. 챙겨.'),
          M('이거… 진짜 효과 있어요?'),
          D('효과는 네가 만들어. 나는 방향만 줬어.'),
          M('돈은 안 받으신다며요.'),
          D('…그건 좀 받을걸 그랬네.')
        ],
        card: { type: 'luck', luck },
        foot: `#개운아이템 · #${luck.element}`
      }),
      C({
        scene: 'routine', H: 'tall', expr: 'smile', badge: '제5화 · 05',
        caption: `개운 루틴 — 매일 10분 · ${luck.items[2].value}`,
        narr: [HL[3].paras[0], HL[3].paras[1]],
        bubbles: [
          M('3주만 해보자. 3주만.'),
          D('루틴이 붙으면 인생이 계단식으로 올라가.'),
          M('또 계단이에요.'),
          D('네 사주는 계단이야. 엘리베이터는 없다니까.')
        ],
        tip: HL[3].tip,
        card: { type: 'routine', routine: HL[3].routine },
        foot: `#개운루틴 · #${luck.element}`
      })
    ],
    end: { label: '제5화 끝', line: '운은 하늘에서 오지 않는다. 매일의 10분에서 온다.', next: '제6화 · 시간의 강, 그리고 2027' }
  };

  /* ==========================================================
     제6화 — 시간의 강, 그리고 2027
     ========================================================== */
  const curDeep = deep.daeun.find(d => d.now) || deep.daeun[0];
  const ep6 = {
    id: 'ep6', label: '6화 대운·2027', no: '제6화', title: '시간의 강, 그리고 2027',
    sub: '10년 대운 · 지금 이 장 · 2026 → 2027 · 예고편',
    tone: '수', cuts: [
      C({
        scene: 'river', img: '11_daeun_gate', imgPos: '50% 46%', H: 'tall', expr: 'neutral', el: '수',
        badge: '제6화 · 01', caption: `대운 타임라인 · 대운수 ${chart.daeun.startAge}`,
        imgAlt: '거대한 시간의 문 앞에 선 뒷모습',
        narr: [
          `사주는 10년마다 큰 강줄기를 바꾼다. 그게 대운(大運)이다. 지금 ${josa(name, '은는')} ${cur.gz}(${cur.ganKor}${cur.zhiKor}) ${cur.sipsung} 대운, ${cur.startAge}~${cur.endAge}세를 지나는 중.`,
          report.free.daeunNow.body
        ],
        overs: [T('이 문, 지금 열려 있네.')],
        bubbles: [
          D(`${cur.gz} ${cur.sipsung} 대운. 10년짜리 강물이야.`),
          M(DAEUN_SAY[cur.sipsung] || '이 구간, 그냥 지나치지 말자.'),
          D('그 마음가짐, 이번 10년엔 맞아.')
        ],
        card: { type: 'timeline', list: chart.daeun.list.slice(0, 8), cur },
        foot: `#${cur.sipsung}대운 · #${cur.startAge}~${cur.endAge}세`
      }),
      C({
        scene: 'clock', H: 'tall', expr: 'determined', badge: '제6화 · 02',
        caption: `${curDeep.title}`,
        narr: [
          `이 10년의 기회 — ${curDeep.chance}`,
          `이 10년의 리스크 — ${curDeep.risk}`,
          `재물 — ${curDeep.money} 인연 — ${curDeep.love}`
        ],
        bubbles: [
          D(cur.startAge >= 30 ? '지금은 결과를 만들 때야.' : '지금은 기반을 만드는 장이야. 조급해하지 마.'),
          M('기반이요. 남들은 다 앞서가는 것 같은데.'),
          D('남들 강물이랑 네 강물을 비교하지 마. 물길이 달라.'),
          D(`도사님 조언 — ${curDeep.advice}`)
        ],
        foot: `#${curDeep.theme} · #재산지수 ${curDeep.wealth}`
      }),
      C({
        scene: 'moon', H: 'mid', expr: 'smile', badge: '제6화 · 03',
        caption: '2026 병오년 — 지나가는 해',
        narr: report.free.seun2026.body,
        bubbles: [
          T(`(올해, ${report.free.seun2026.keywords[0]}… 그 말이 계속 남네.)`),
          D(`2026년 키워드는 ${report.free.seun2026.keywords.join(', ')}. 지나가는 해지만, 지나가게 두면 안 되는 해야.`)
        ],
        card: { type: 'keywords', keywords: report.free.seun2026.keywords, label: '2026 병오년' },
        foot: `#2026병오 · #${report.free.seun2026.keywords.join('·')}`
      }),
      C({
        scene: 'film', img: '12_2027_preview', imgPos: '50% 32%', H: 'tall', expr: 'determined',
        el: y27.ganEl, gz: y27.gz, badge: '제6화 · 04', caption: `2027 정미년 · ${y27.sipsung}의 해`,
        imgAlt: '황금빛 새벽 하늘을 달리는 붉은 말',
        sfx: { text: '두근', x: 78, y: 20, rot: 6, size: 20 },
        narr: [...report.free.seun2027.body],
        overs: [CALL(`2027 — ${flow27.keywords.join(' · ')}`)],
        bubbles: [
          M(SEUN_SAY[y27.sipsung] || '내년, 미리 준비해두자.'),
          D('2027은 붉은 말의 해야. 말은 멈추지 않아. 네가 고삐를 잡아야 해.'),
          T('(고삐… 잡을 줄 알아야 하는데.)')
        ],
        card: { type: 'keywords', keywords: flow27.keywords, label: '2027 정미년' },
        foot: `#${flow27.keywords.join(' · #')}`
      }),
      C({
        scene: 'teaser', H: 'tall', expr: 'smug', el: y27.ganEl, badge: '제6화 · 예고',
        caption: '특별편 예고 — 2027 12개월 에피소드 & 평생 재산 그래프',
        narr: [
          '여기까지가 무료로 읽을 수 있는 본편이다. 하지만 진짜 궁금한 건 따로 있지. "그래서 내년 몇 월에 돈이 들어오는데?"',
          '특별편에서는 2027년 12개월을 달마다 한 편씩, 그리고 앞으로 50년 대운의 재산 그래프를 편다.'
        ],
        bubbles: [
          D('다음 화는 유료야. 미안. 대신 값어치는 할 거야.'),
          M('얼마인데요.'),
          D('1,900원. 커피 반 잔이야.'),
          M('…그럼 커피 안 마실게요.')
        ],
        foot: '#특별편 · #2027월별 · #재산그래프'
      })
    ],
    end: { label: '제6화 끝', line: '시간의 강은 멈추지 않는다. 다음 화에서, 2027년의 12개월을 만난다.', next: '특별편 · 2027 12개월 에피소드' }
  };

  const episodes = [prologue, ep1, ep2, ep3, ep4, ep5, ep6];
  const cutCount = episodes.reduce((a, e) => a + e.cuts.length, 0);

  return {
    episodes,
    cutCount,
    choices: { q1, q2, q3 },
    cover: {
      title: '여덟 글자, 서른 해',
      sub: `${chart.ilju} 일주 · ${stem.short} × ${branch.animal}`,
      tagline: `${stem.short} 같은 ${branch.animal} — ${dominant} 기운으로 사는 사람`,
      chars: `${cutCount}컷 · 7화 · 선택지 3개 · 약 ${Math.max(10, Math.round(cutCount * .5))}분`,
      img: IMG + '14_cover_hero.webp',
      scene: buildArt('cover', { uid: 'cover', el: dayEl, animal: branch.animal, H: 460 })
    },
    tagline: `${stem.short} 같은 ${branch.animal} — ${dominant} 기운으로 사는 사람`,
    dominant, isStrong, yongEl, spouseEl, partnerAnimal
  };
}
