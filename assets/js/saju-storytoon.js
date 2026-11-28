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
import { ILGAN_DEEP, BRANCH_DEEP, LUCK_EL, SPOUSE_EL } from './saju-deep-data.js';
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
   빌더
   ============================================================ */
export function buildStorytoon(chart, report, score, deep) {
  const rng = seededRandom(hashStr(`${chart.ilju}${chart.meta.solar}${chart.meta.solarTime}storytoon`));
  const meta = chart.meta;
  const stem = STEMS.find(s => s.han === chart.dayGan) || STEMS[0];
  const branch = BRANCHES.find(b => b.han === chart.dayZhi) || BRANCHES[0];
  const branchDeep = BRANCH_DEEP[chart.dayZhi] || BRANCH_DEEP['子'];
  const ilju = ILJU[chart.ilju] || { line: '', shadow: '', love: '' };
  const dayEl = GAN_EL[chart.dayGan];
  const t = { el: dayEl, animal: branch.animal };
  const sc = chart.sipsungCount;
  const sorted = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  const dominant = sorted[0] ? sorted[0][0] : '비견';
  const second = sorted[1] ? sorted[1][0] : '식신';
  const isStrong = (report.brief.strength || '').includes('신강');
  const say = STEM_SAY[chart.dayGan] || STEM_SAY['甲'];
  const mask = MASK[dominant] || MASK['비견'];
  const cur = chart.daeun.current;
  const y26 = chart.seun.find(s => s.year === 2026) || chart.seun[0];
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
  const ohaengTxt = ['목', '화', '토', '금', '수'].map(k => `${k}${chart.ohaeng.count[k]}`).join(' · ');
  const strengthTxt = report.brief.strength || '';
  const strengthPct = deep && deep.summary ? (deep.summary.metrics.find(m => m.k === '신강·신약')?.v || '') : '';
  const flowPct = Math.round(
    (() => { try { return Number(String(strengthPct).replace(/[^0-9]/g, '')) || 0; } catch { return 0; } })()
  );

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
    const uid = `k${no}`;
    const art = buildArt(o.scene, {
      uid, el: o.el || dayEl, animal: o.animal || branch.animal,
      H: H === 'wide' ? 250 : H === 'mid' ? 340 : 460,
      expr: o.expr || 'neutral', gz: o.gz || '', partnerEl: o.partnerEl,
      partnerAnimal: o.partnerAnimal, seed: o.seed, tone: o.tone
    });
    return {
      id: `cut-${no}`, no, badge: o.badge || '', caption: o.caption || '',
      H, art, narr: (o.narr || []).filter(Boolean), bubbles: o.bubbles || [],
      sfx: o.sfx || null, card: o.card || null, tip: o.tip || '', foot: o.foot || '',
      over: o.over || null
    };
  };

  const DOSA = (text) => ({ who: '도사', kind: 'say', text });
  const ME = (text) => ({ who: '나', kind: 'say', text });
  const THINK = (text) => ({ who: '나', kind: 'think', text });
  const CALL = (text) => ({ who: '도사', kind: 'shout', text });

  /* ==========================================================
     프롤로그 — 태어난 날의 기록
     ========================================================== */
  const prologue = {
    id: 'ep0', label: '프롤로그', no: 'PROLOGUE', title: '태어난 날의 기록',
    sub: `${meta.solar.replace(/-/g, '.')} ${meta.timeKnown ? meta.solarTime : '(시간 모름)'} · ${meta.city}`,
    tone: dayEl, cuts: [
      C({
        scene: 'birth', H: 'tall', expr: 'closed', badge: 'PROLOGUE · 01',
        caption: `${SEASON[chart.pillars[1].zhi]}의 ${meta.city}`,
        sfx: { text: '찰칵', x: 16, y: 18, rot: -8, size: 20 },
        narr: [
          `${meta.solar.replace(/-/g, '.')} ${meta.timeKnown ? `${sijin}시` : '(시간을 모름)'}. ${SEASON[chart.pillars[1].zhi]}의 ${meta.city}, 그날 태어난 아이가 있었다.`,
          `이름은 ${name}. 태어난 순간의 하늘을 여덟 글자로 옮기면, 그 사람의 서른 해가 적힌다는 말이 있다. 사주(四柱) — 네 개의 기둥, 여덟 개의 글자.`
        ],
        bubbles: [DOSA('기록을 시작하지. 네 여덟 글자를 읽어줄 테니, 편하게 따라와.')],
        over: { text: '여기서부터 시작이다.', kind: 'think', pos: 'tr' },
        foot: `#${meta.solar.replace(/-/g, '')} · #${meta.city} · #${SEASON[chart.pillars[1].zhi]}`
      }),
      C({
        scene: 'pillars', H: 'wide', badge: 'PROLOGUE · 02',
        caption: `년 ${chart.pillars[0].gan}${chart.pillars[0].zhi} · 월 ${chart.pillars[1].gan}${chart.pillars[1].zhi} · 일 ${chart.pillars[2].gan}${chart.pillars[2].zhi}${meta.timeKnown ? ` · 시 ${chart.pillars[3].gan}${chart.pillars[3].zhi}` : ''}`,
        gz: chart.pillars.map(p => p.unknown ? '??' : p.gan + p.zhi),
        narr: [
          `하늘에 새겨진 글자는 이렇게 앉았다. ${chart.pillars.map(p => p.unknown ? '시주(시간 모름)' : `${p.pos}주 ${p.gan}${p.zhi}(${p.ganKor}${p.zhiKor})`).join(', ')}.`,
          `오행은 ${ohaengTxt} — ${josa(chart.ohaeng.strongest, '이가')} 넘치고 ${josa(chart.ohaeng.weakest, '이가')} 모자란 구조. 이 여덟 글자가 앞으로 펼쳐질 이야기의 대본이다.`
        ],
        bubbles: [DOSA(`${chart.pillars[2].gan}(${GAN_KOR[chart.pillars[2].gan]}) 일간. 이 글자가 네 이야기의 주인공이야.`)],
        foot: `#${chart.ilju} 일주 · #${chart.ohaeng.strongest} 과다 · #${chart.ohaeng.weakest} 부족`
      }),
      C({
        scene: 'cover', H: 'tall', expr: 'determined', badge: 'PROLOGUE · 03',
        caption: `${chart.ilju} 일주 · ${stem.short} · ${branch.animal}`,
        sfx: { text: '웅—', x: 14, y: 30, rot: -6, size: 26 },
        narr: [
          `중심은 ${chart.dayGan}(${GAN_KOR[chart.dayGan]}) — ${stem.image}. ${ilju.line}`,
          `발밑에는 ${branch.animal}(${chart.dayZhi})의 자리. ${branch.traits}. ${branchDeep.charm}`
        ],
        bubbles: [ME(say.first), DOSA(`${branch.animal}의 날에 ${josa(stem.short, '을를')} 받았어. 첫 장면부터 이 말이지.`)],
        foot: `#${stem.short} · #${branch.animal}의 날 · #${dayEl}`
      }),
      C({
        scene: 'window', H: 'wide', expr: 'closed', badge: 'PROLOGUE · 04',
        caption: '이야기를 읽는 방법',
        narr: [
          `앞으로 일곱 장면이 이어진다. 겉과 속, 인연, 돈, 일, 몸과 개운법, 그리고 2027년.`,
          `각 장면의 네모 칸은 도사님의 해설이고, 꼬리 달린 말풍선은 인물의 대사다. 점선 말풍선은 아무도 못 듣는 속마음.`
        ],
        bubbles: [DOSA('네가 주인공이야. 결말은 아직 정해지지 않았어.')],
        foot: `#총 7화 · 36컷 · 정주행`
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
    sub: `겉인상 · 속마음 · 급소 · 무기와 독`,
    tone: dayEl, cuts: [
      C({
        scene: 'mirror', H: 'tall', expr: 'smug', badge: '제1화 · 01',
        caption: `겉으로 보이는 인상 · ${chart.pillars[2].ganKor} 일간 · ${chart.pillars[2].zhiKor} 일지`,
        sfx: { text: '스윽', x: 12, y: 22, rot: -8, size: 20 },
        narr: [p[0].paras[0], p[0].paras[1]],
        bubbles: [ME(mask.out), THINK(say.inner)],
        foot: `#${chart.dayGan}(${GAN_KOR[chart.dayGan]}) · #${branch.animal}`
      }),
      C({
        scene: 'crowd', H: 'mid', expr: 'neutral', badge: '제1화 · 02',
        caption: '사람들이 기억하는 나',
        narr: [p[0].paras[2]],
        bubbles: [DOSA('사람들은 첫 장면만 보고 너를 기억해. 그 장면을 네가 골라.'), THINK(`(그렇게 보이는 거야? 조금 웃긴데.)`)],
        tip: p[0].tip,
        foot: `#첫인상 · #${branch.animal}의 날`
      }),
      C({
        scene: 'room', H: 'tall', expr: 'sad', badge: '제1화 · 03',
        caption: `진짜 속마음 · ${dominant} ${sc[dominant] || 0}개`,
        sfx: { text: '…', x: 80, y: 14, rot: 0, size: 34 },
        narr: [p[1].paras[0], p[1].paras[1], p[1].paras[2]],
        bubbles: [THINK(mask.in), DOSA('그 표정, 나는 다 보여.')],
        tip: p[1].tip,
        foot: `#${dominant} ${sc[dominant] || 0}개 · #${isStrong ? '신강' : '신약'}`
      }),
      C({
        scene: 'storm', H: 'tall', expr: 'shock', badge: '제1화 · 04',
        caption: `스트레스 급소 · ${isStrong ? '신강' : '신약'} ${flowPct || ''}`,
        sfx: { text: '쿠웅—', x: 16, y: 12, rot: -4, size: 22 },
        narr: [p[2].paras[0], p[2].paras[1], p[2].paras[2]],
        bubbles: [ME(say.stress), DOSA('바로 그 순간이 급소야.')],
        tip: p[2].tip,
        foot: `#급소 · #${dominant}`
      }),
      C({
        scene: 'weapon', H: 'tall', expr: 'determined', badge: '제1화 · 05',
        caption: `위기 돌파 패턴 · ${strengthTxt}`,
        sfx: { text: '번쩍!', x: 74, y: 24, rot: 6, size: 22 },
        narr: [p[3].paras[0], p[3].paras[1], p[3].paras[2]],
        bubbles: [ME(say.rise), DOSA('이 사람은 그렇게 다시 일어나.')],
        tip: p[3].tip,
        foot: `#돌파 · #${cur.sipsung} 대운`
      }),
      C({
        scene: 'split', H: 'tall', expr: 'smug', badge: '제1화 · 06',
        caption: '치트키와 독 — 같은 뿌리에서 나온 무기와 약점',
        narr: [p[4].paras[0], p[4].paras[1], p[4].paras[2]],
        bubbles: [DOSA('무기와 독은 같은 뿌리야. 뿌리를 알면 둘 다 다룰 수 있어.')],
        tip: p[4].tip,
        card: { type: 'diagnosis' },
        foot: `#치트키 ↔ #독`
      })
    ],
    end: { label: '제1화 끝', line: '얼굴을 두 개 가진 사람은, 사랑할 때도 두 개의 얼굴을 쓴다.', next: '제2화 · 인연의 실타래' }
  };

  /* ==========================================================
     제2화 — 인연의 실타래
     ========================================================== */
  const L = deep.love.blocks;
  const sp = deep.love.spouse;
  const ep2 = {
    id: 'ep2', label: '2화 연애', no: '제2화', title: '인연의 실타래',
    sub: `연애 스타일 · 운명의 짝 · 무의식 패턴 · 결혼 타이밍`,
    tone: '화', cuts: [
      C({
        scene: 'meet', H: 'tall', expr: 'smile', partnerEl: spouseEl, partnerAnimal, badge: '제2화 · 01',
        caption: `연애 스타일 · 일지 ${chart.dayZhi} · 배우자성 ${spouseCnt}개`,
        sfx: { text: '두근…', x: 78, y: 12, rot: 6, size: 22 },
        narr: [L[0].paras[0], L[0].paras[1], L[0].paras[2]],
        bubbles: [ME(say.love), DOSA('이 사주의 연애는 속도보다 타이밍이야.')],
        over: { text: '두근…', kind: 'think', pos: 'tl' },
        tip: L[0].tip,
        foot: `#${branch.animal}의 사랑 · #배우자성 ${spouseCnt}개`
      }),
      C({
        scene: 'silhouette', H: 'tall', partnerEl: spouseEl, partnerAnimal, badge: '제2화 · 02',
        caption: `끌리는 상대 · 배우자성 오행 ${spouseEl}`,
        narr: [L[1].paras[0], L[1].paras[1], L[1].paras[2]],
        bubbles: [DOSA(`${EL_NAME[spouseEl]}의 결을 가진 사람. 첫눈에 알아볼 거야.`)],
        tip: L[1].tip,
        foot: `#${spouseEl} 기운 · #설렘`
      }),
      C({
        scene: 'profile', H: 'tall', partnerEl: spouseEl, partnerAnimal, badge: '제2화 · 03',
        caption: '운명의 짝 프로필',
        narr: [`배우자 자리는 ${spouseEl}의 결. 도사가 그려 본 그 사람의 윤곽은 이렇다 — 외형이 아니라 결을 봐야 한다.`],
        bubbles: [THINK('(이 사람… 어디서 본 것 같은데.)'), DOSA('외형이 아니라 결을 봐. 결이 맞으면 오래가.')],
        card: { type: 'spouse', spouse: sp, el: spouseEl },
        foot: `#운명의짝 · #${spouseEl}`
      }),
      C({
        scene: 'thread', H: 'tall', expr: 'sad', badge: '제2화 · 04',
        caption: `무의식 패턴 · ${dominant} ${sc[dominant] || 0}개`,
        sfx: { text: '타래…', x: 70, y: 16, rot: -6, size: 18 },
        narr: [L[2].paras[0], L[2].paras[1], L[2].paras[2]],
        bubbles: [ME(mask.out), THINK(mask.in)],
        tip: L[2].tip,
        foot: `#반복되는패턴 · #${dominant}`
      }),
      C({
        scene: 'bond', H: 'mid', expr: 'smile', partnerEl: SAENG[dayEl], badge: '제2화 · 05',
        caption: '찰떡궁합 — 어떤 사람과 잘 맞나',
        narr: [L[3].paras[0], L[3].paras[1], L[3].paras[2]],
        bubbles: [DOSA('궁합은 점수보다 역할이야.')],
        tip: L[3].tip,
        card: { type: 'chips', partnerStems: deep.partnerStems, spouseEl, loveStar, noble },
        foot: `#찰떡궁합 · #${deep.partnerStems.join(' ')}`
      }),
      C({
        scene: 'gate', H: 'tall', expr: 'wink', badge: '제2화 · 06',
        caption: '결혼·장기 연애 타이밍',
        sfx: { text: '찰칵', x: 80, y: 20, rot: 8, size: 20 },
        narr: [L[4].paras[0], L[4].paras[1], L[4].paras[2]],
        bubbles: [ME('지금은 아니야… 를 세 번 반복하면 진짜 놓친다며.')],
        tip: L[4].tip,
        card: { type: 'timing', years: timingYears, genderM },
        foot: `#결혼타이밍 · #${timingYears.map(x => x.year).join('·') || '대운 기준'}`
      })
    ],
    end: { label: '제2화 끝', line: '인연은 실타래처럼 얽혀 있다가, 한 번에 풀린다.', next: '제3화 · 황금의 지도' }
  };

  /* ==========================================================
     제3화 — 황금의 지도
     ========================================================== */
  const M = deep.money.blocks;
  const ep3 = {
    id: 'ep3', label: '3화 재물', no: '제3화', title: '황금의 지도',
    sub: `돈이 붙는 루트 · 새는 구멍 · 재물 그릇 · 피할 실수`,
    tone: '토', cuts: [
      C({
        scene: 'road', H: 'tall', expr: 'determined', badge: '제3화 · 01',
        caption: `돈이 붙는 루트 · 재성 ${jae}개 · 식상 ${sik}개`,
        sfx: { text: '반짝', x: 76, y: 18, rot: 6, size: 20 },
        narr: [M[0].paras[0], M[0].paras[1], M[0].paras[2]],
        bubbles: [ME(say.money), DOSA('돈은 쫓는 게 아니라, 길을 만들어 두면 찾아와.')],
        tip: M[0].tip,
        foot: `#재성 ${jae} · #식상 ${sik}`
      }),
      C({
        scene: 'leak', H: 'tall', expr: 'shock', badge: '제3화 · 02',
        caption: `돈이 새는 구멍 · 비겁 ${bi} · 인성 ${inSeong} · 식상 ${sik}`,
        sfx: { text: '뚝…', x: 20, y: 24, rot: -8, size: 22 },
        narr: [M[1].paras[0], M[1].paras[1], M[1].paras[2]],
        bubbles: [ME('아… 또 샜네.'), DOSA('여기서 반드시 새. 알면 막을 수 있어.')],
        over: { text: '또 샜다…', kind: 'think', pos: 'tr' },
        tip: M[1].tip,
        foot: `#새는구멍 · #고정지출`
      }),
      C({
        scene: 'vault', H: 'tall', expr: 'smile', badge: '제3화 · 03',
        caption: `재물 그릇 · ${report.brief.moneyGrade} ${report.brief.moneyScore}점`,
        narr: [M[2].paras[0], M[2].paras[1], M[2].paras[2]],
        bubbles: [DOSA('그릇은 한 번에 커지지 않아. 매달 조금씩 넓혀.')],
        tip: M[2].tip,
        foot: `#재물그릇 · #${report.brief.moneyGrade.replace(/\s/g, '')}`
      }),
      C({
        scene: 'trap', H: 'tall', expr: 'neutral', badge: '제3화 · 04',
        caption: '절대 피해야 할 금전 실수',
        narr: [M[3].paras[0], M[3].paras[1], M[3].paras[2]],
        bubbles: [ME('이건 진짜 조심해야겠다.'), DOSA('10만 원이 넘으면 하루만 기다려.')],
        tip: M[3].tip,
        foot: `#금전실수 · #${isStrong ? '신강' : '신약'}`
      }),
      C({
        scene: 'coin', H: 'tall', expr: 'smug', badge: '제3화 · 05',
        caption: '수입원 적합도 — 나에게 맞는 돈 버는 방식',
        narr: [deep.money.lead, deep.money.callout.b],
        bubbles: [DOSA('네가 이기는 판이 따로 있어. 그 판에서 싸워.')],
        card: { type: 'fit', fit: deep.money.fit },
        foot: `#수입원적합도 · #${deep.money.fit[0].k}`
      })
    ],
    end: { label: '제3화 끝', line: '돈은 성격을 닮는다. 새는 구멍도, 붙는 방식도.', next: '제4화 · 전장과 무기' }
  };

  /* ==========================================================
     제4화 — 전장과 무기
     ========================================================== */
  const W = deep.work.blocks;
  const ep4 = {
    id: 'ep4', label: '4화 직장', no: '제4화', title: '전장과 무기',
    sub: `천직 TOP5 · 조직 포지션 · 상사와 동료 · 이직 승부수`,
    tone: '금', cuts: [
      C({
        scene: 'stage', H: 'tall', expr: 'smile', badge: '제4화 · 01',
        caption: `천직 — 어울리는 직무 TOP 5 · ${chart.pillars[2].ganKor} 일간`,
        sfx: { text: '짜잔!', x: 76, y: 16, rot: 6, size: 20 },
        narr: [W[0].paras[0]],
        bubbles: [ME(say.work), DOSA('직함보다 무엇을 다루는지가 중요해.')],
        over: { text: '무대는 여기야.', kind: 'say', pos: 'tl' },
        card: { type: 'jobs', jobs: W[0].jobs },
        tip: W[0].tip,
        foot: `#천직TOP5 · #${W[0].jobs[0].n.replace(/[\s·]/g, '')}`
      }),
      C({
        scene: 'office', H: 'tall', expr: 'determined', badge: '제4화 · 02',
        caption: `조직 내 최적 포지션 · 관성 ${gwan} · 인성 ${inSeong}`,
        narr: [W[1].paras[0], W[1].paras[1], W[1].paras[2]],
        bubbles: [DOSA('조직도에 안 보여도, 네가 빠지면 연락이 끊기는 자리야.')],
        tip: W[1].tip,
        foot: `#포지션 · #${deep.work.callout.b.split(' ')[0]}`
      }),
      C({
        scene: 'boss', H: 'tall', expr: 'neutral', badge: '제4화 · 03',
        caption: '상사·후배와의 관계 법칙',
        narr: [W[2].paras[0], W[2].paras[1], W[2].paras[2]],
        bubbles: [THINK('(보고를 왜 이렇게 해달라는 거지…)'), DOSA('결과 + 다음 계획. 이 순서만 지켜.')],
        tip: W[2].tip,
        foot: `#상사법칙 · #후배법칙`
      }),
      C({
        scene: 'cross', H: 'tall', expr: 'determined', badge: '제4화 · 04',
        caption: '이직·독립이 유리한 타이밍',
        sfx: { text: '갈림길', x: 70, y: 14, rot: -4, size: 18 },
        narr: [W[3].paras[0], W[3].paras[1], W[3].paras[2]],
        bubbles: [ME('지금이 싫어서가 아니라, 다음이 보여서 갈 거야.')],
        tip: W[3].tip,
        foot: `#이직타이밍 · #${moveWindow.map(d => `${d.startAge}~${d.endAge}`).join('·') || '현재 대운'}`
      }),
      C({
        scene: 'stairs', H: 'mid', expr: 'determined', badge: '제4화 · 05',
        caption: '승부수 — 이 사주의 커리어 카드',
        narr: [deep.work.lead, deep.work.callout.b],
        bubbles: [DOSA('한 칸씩 올라가. 이 사주는 계단식이 맞아.')],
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
    sub: `오행 건강 경고등 · 몸의 신호 · 개운 아이템 6종 · 루틴`,
    tone: '목', cuts: [
      C({
        scene: 'health', H: 'tall', expr: 'sad', el: deep.strongEl, badge: '제5화 · 01',
        caption: `오행 건강 경고등 · ${deep.strongEl} 과다 · ${deep.weakEl} 부족`,
        sfx: { text: '삐—', x: 74, y: 18, rot: 4, size: 20 },
        narr: [HL[0].paras[0], HL[0].paras[1], HL[0].paras[2]],
        bubbles: [DOSA(deep.health.callout.b)],
        tip: HL[0].tip,
        foot: `#${deep.strongEl}과다 · #${deep.weakEl}부족`
      }),
      C({
        scene: 'rainWindow', H: 'tall', expr: 'sad', badge: '제5화 · 02',
        caption: '지금 몸이 보내는 신호',
        narr: [HL[1].paras[0], HL[1].paras[1], HL[1].paras[2]],
        bubbles: [ME('요즘 좀… 무리했나.'), DOSA('몸은 거짓말 안 해. 신호가 먼저 와.')],
        tip: HL[1].tip,
        foot: `#몸의신호 · #${isStrong ? '신강' : '신약'}`
      }),
      C({
        scene: 'rest', H: 'mid', expr: 'closed', badge: '제5화 · 03',
        caption: `오행 처방 — ${deep.strongEl} 덜어내기`,
        narr: [HL[2].paras[0], HL[2].paras[1]],
        bubbles: [DOSA('건강의 8할은 덜어내기야.')],
        tip: HL[2].tip,
        foot: `#덜어내기 · #${deep.strongEl}`
      }),
      C({
        scene: 'talisman', H: 'tall', expr: 'smile', badge: '제5화 · 04',
        caption: `${luck.element} 보강 — 개운 아이템 6종`,
        sfx: { text: '반짝!', x: 16, y: 20, rot: -6, size: 20 },
        narr: [luck.lead],
        bubbles: [DOSA('이 여섯 개는 네 용신에서 나온 거야. 챙겨.')],
        card: { type: 'luck', luck },
        foot: `#개운아이템 · #${luck.element}`
      }),
      C({
        scene: 'routine', H: 'tall', expr: 'smile', badge: '제5화 · 05',
        caption: `개운 루틴 — 매일 10분 · ${luck.items[2].value}`,
        narr: [HL[3].paras[0], HL[3].paras[1]],
        bubbles: [ME('3주만 해보자. 3주만.'), DOSA('루틴이 붙으면 인생이 계단식으로 올라가.')],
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
    sub: `10년 대운 · 지금 이 장 · 2026 → 2027 · 예고편`,
    tone: '수', cuts: [
      C({
        scene: 'river', H: 'tall', expr: 'neutral', el: '수', badge: '제6화 · 01',
        caption: `대운 타임라인 · 대운수 ${chart.daeun.startAge}`,
        marks: chart.daeun.list.slice(0, 5).map(d => `${d.startAge}`),
        narr: [
          `사주는 10년마다 큰 강줄기를 바꾼다. 그게 대운(大運)이다. 지금 ${josa(name, '은는')} ${cur.gz}(${cur.ganKor}${cur.zhiKor}) ${cur.sipsung} 대운, ${cur.startAge}~${cur.endAge}세를 지나는 중.`,
          report.free.daeunNow.body
        ],
        bubbles: [DAEUN_SAY[cur.sipsung] ? ME(DAEUN_SAY[cur.sipsung]) : ME('이 구간, 그냥 지나치지 말자.')],
        card: { type: 'timeline', list: chart.daeun.list.slice(0, 8), cur },
        foot: `#${cur.sipsung}대운 · #${cur.startAge}~${cur.endAge}세`
      }),
      C({
        scene: 'clock', H: 'tall', expr: 'determined', badge: '제6화 · 02',
        caption: `${curDeep.title}`,
        narr: [
          `이 10년의 기회 — ${curDeep.chance}`,
          `이 10년의 리스크 — ${curDeep.risk}`,
          `재물 — ${curDeep.money} 인연 — ${curDeep.love}`,
          `도사님 조언 — ${curDeep.advice}`
        ],
        bubbles: [DOSA(cur.startAge >= 30 ? '지금은 결과를 만들 때야.' : '지금은 기반을 만드는 장이야. 조급해하지 마.')],
        foot: `#${curDeep.theme} · #재산지수 ${curDeep.wealth}`
      }),
      C({
        scene: 'moon', H: 'mid', expr: 'smile', badge: '제6화 · 03',
        caption: '2026 병오년 — 지나가는 해',
        narr: report.free.seun2026.body,
        bubbles: [THINK(`(올해, ${report.free.seun2026.keywords[0]}… 그 말이 계속 남네.)`)],
        card: { type: 'keywords', keywords: report.free.seun2026.keywords, label: '2026 병오년' },
        foot: `#2026병오 · #${report.free.seun2026.keywords.join('·')}`
      }),
      C({
        scene: 'film', H: 'tall', expr: 'determined', el: y27.ganEl, gz: y27.gz, badge: '제6화 · 04',
        caption: `2027 정미년 · ${y27.sipsung}의 해`,
        sfx: { text: '두근', x: 78, y: 22, rot: 6, size: 20 },
        narr: [
          `2027년은 ${y27.gz}(${GAN_KOR[y27.gan]}${ZHI_KOR[y27.zhi]})년. 일간 기준 ${y27.sipsung} 기운이 들어온다.`,
          ...report.free.seun2027.body,
          `${flow27.keywords.join(' · ')} — 이 세 단어가 2027년의 지도다.`
        ],
        bubbles: [CALL(`2027 — ${flow27.keywords.join(' · ')}`), ME(SEUN_SAY[y27.sipsung] || '내년, 미리 준비해두자.')],
        card: { type: 'keywords', keywords: flow27.keywords, label: '2027 정미년' },
        foot: `#${flow27.keywords.join(' · #')}`
      }),
      C({
        scene: 'teaser', H: 'tall', expr: 'smug', el: y27.ganEl, badge: '제6화 · 예고',
        caption: '특별편 예고 — 2027 12개월 에피소드 & 평생 재산 그래프',
        narr: [
          `여기까지가 무료로 읽을 수 있는 본편이다. 하지만 진짜 궁금한 건 따로 있지. "그래서 내년 몇 월에 돈이 들어오는데?"`,
          `특별편에서는 2027년 12개월을 달마다 한 편씩, 그리고 앞으로 50년 대운의 재산 그래프를 편다.`
        ],
        bubbles: [DOSA('다음 화는 유료야. 미안. 대신 값어치는 할 거야.')],
        foot: `#특별편 · #2027월별 · #재산그래프`
      })
    ],
    end: { label: '제6화 끝', line: '시간의 강은 멈추지 않는다. 다음 화에서, 2027년의 12개월을 만난다.', next: '특별편 · 2027 12개월 에피소드' }
  };

  const episodes = [prologue, ep1, ep2, ep3, ep4, ep5, ep6];
  const cutCount = episodes.reduce((a, e) => a + e.cuts.length, 0);

  return {
    episodes,
    cutCount,
    cover: {
      title: '여덟 글자, 서른 해',
      sub: `${chart.ilju} 일주 · ${stem.short} × ${branch.animal}`,
      tagline: `${stem.short} 같은 ${branch.animal} — ${dominant} 기운으로 사는 사람`,
      chars: `${cutCount}컷 · 7화 · 약 ${Math.max(8, Math.round(cutCount * .45))}분`,
      scene: buildArt('cover', { uid: 'cover', el: dayEl, animal: branch.animal, H: 460 })
    },
    tagline: `${stem.short} 같은 ${branch.animal} — ${dominant} 기운으로 사는 사람`,
    dominant, isStrong, yongEl, spouseEl, partnerAnimal
  };
}
