/**
 * saju-pair.js — 「두 잔의 차」 궁합 특별편 (웹툰 맛보기)
 *
 * 두 사람의 사주를 찻집 '사주각'에 나란히 앉혀 5컷짜리 짧은 특별편으로 만든다.
 * 점수보다 '역할'과 '부딪히는 지점'을 대사로 풀어, 친구에게 바로 보내고 싶게 만든다.
 */
import { STEMS, BRANCHES } from './saju-data.js';
import { GAN_EL, hashStr, seededRandom } from './saju-engine.js';
import { toonCut } from './saju-storytoon.js';

const EL_NAME = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
const SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
const GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };

function stemOf(chart) { return STEMS.find(s => s.han === chart.dayGan) || STEMS[0]; }
function branchOf(chart) { return BRANCHES.find(b => b.han === chart.dayZhi) || BRANCHES[0]; }

export function buildPairToon(a, b, scoreData, txt) {
  const rng = seededRandom(hashStr(a.ilju + b.ilju + 'pairtoon'));
  const aStem = stemOf(a), bStem = stemOf(b);
  const aBr = branchOf(a), bBr = branchOf(b);
  const aEl = GAN_EL[a.dayGan], bEl = GAN_EL[b.dayGan];
  const aName = a.meta.name || '나', bName = b.meta.name || '상대';
  const aCall = a.meta.name || '나', bCall = b.meta.name || '너';

  /* 두 사람 사이의 기운 */
  let flow, flowLine;
  if (SAENG[aEl] === bEl) { flow = '상생'; flowLine = `${EL_NAME[aEl]}이 ${EL_NAME[bEl]}을 키운다`; }
  else if (SAENG[bEl] === aEl) { flow = '피생'; flowLine = `${EL_NAME[bEl]}이 ${EL_NAME[aEl]}을 키운다`; }
  else if (aEl === bEl) { flow = '비화'; flowLine = `둘 다 ${EL_NAME[aEl]} — 같은 결`; }
  else { flow = '상극'; flowLine = `${EL_NAME[aEl]}과 ${EL_NAME[bEl]}, 끌리지만 부딪힌다`; }

  const meetLine = {
    상생: '한 사람이 말하면, 다른 사람이 자연스럽게 이어받아.',
    피생: '받는 쪽이 편한데, 주는 쪽이 어느 날 지쳐.',
    비화: '친구처럼 편한데, 둘 다 양보를 안 해.',
    상극: '처음엔 강하게 끌리고, 나중에 같은 자리에서 부딪혀.'
  }[flow];

  const score = scoreData.score;
  const grade = scoreData.grade;

  const cuts = [
    toonCut({
      id: 'pair-01', no: '01', H: 'tall', img: '51_friend_counter', imgPos: '50% 44%',
      badge: '두 잔의 차 · 01', imgAlt: '찻집 카운터에 나란히 앉은 두 사람의 뒷모습',
      narr: ['00:17, 사주각. 오늘은 손님이 둘이다.'],
      bubbles: [
        { who: '도사', kind: 'say', text: '두 잔이면 차값도 두 개야.', pos: 'tr' },
        { who: aCall, kind: 'say', text: '제가 낼게요.', pos: 'bl' }
      ],
      aside: `${bCall}: “왜 네가 내?”`
    }),
    toonCut({
      id: 'pair-02', no: '02', H: 'tall', img: '47_two_cups', imgPos: '50% 46%',
      badge: '두 잔의 차 · 02', imgAlt: '두 찻잔 사이로 이어진 붉은 실',
      narr: [`${aName}의 ${aBr.animal} · ${bName}의 ${bBr.animal} — 잔 사이로 실이 걸렸다.`],
      bubbles: [
        { who: '도사', kind: 'say', text: `${flowLine}. 이건 점수가 아니라 방향이야.`, pos: 'tl' },
        { who: bCall, kind: 'say', text: '그래서… 잘 맞아요, 안 맞아요?', pos: 'br' }
      ],
      share: `${aName} × ${bName} — ${flowLine}`
    }),
    toonCut({
      id: 'pair-03', no: '03', H: 'tall', img: '05_love_destiny', imgPos: '50% 42%',
      badge: '두 잔의 차 · 03', imgAlt: '노을 카페에서 마주 앉은 두 사람',
      narr: [`첫 만남 — ${meetLine}`],
      bubbles: [
        { who: '도사', kind: 'say', text: `${score}점. ${grade}.`, pos: 'tr' },
        { who: aCall, kind: 'say', text: txt.lines[0] ? txt.lines[0].split('. ')[1] || txt.lines[0] : '…그래서 어떡하라고요.', pos: 'bl' }
      ]
    }),
    toonCut({
      id: 'pair-04', no: '04', H: 'tall', img: '06_love_tangle', imgPos: '50% 30%',
      badge: '두 잔의 차 · 04', imgAlt: '얽힌 붉은 실과 엇갈린 두 사람',
      narr: ['실이 한 번 꼬였다. 여기가 두 사람이 싸우는 자리야.'],
      bubbles: [
        { who: '도사', kind: 'say', text: '여기가 부딪히는 자리야. 서로 다른 데서 서운함이 쌓여.', pos: 'bl' },
        { who: bCall, kind: 'say', text: '…이거 우리 얘기 같은데.', pos: 'br' }
      ],
      aside: txt.fights || '',
      share: '궁합에서 제일 중요한 건, 어디서 부딪히는지 아는 것'
    }),
    toonCut({
      id: 'pair-05', no: '05', H: 'tall', img: '46_dawn_door', imgPos: '50% 40%',
      badge: '두 잔의 차 · 05', imgAlt: '새벽빛이 들어오는 문 앞의 두 사람',
      narr: ['새벽이 왔다. 두 잔이 동시에 비었다.'],
      bubbles: [
        { who: '도사', kind: 'say', text: txt.advice || '싸움이 길어지면 그날은 결론을 내지 마. 다음 날 아침에 다시 말해.', pos: 'tl' },
        { who: '도사', kind: 'say', text: '궁합은 점수가 아니라 역할이야. 누가 무엇을 맡을지 정하면, 점수는 따라와.', pos: 'br' }
      ],
      share: `궁합은 점수가 아니라 역할 — ${aName} × ${bName} ${score}점`
    })
  ];

  return {
    cuts, score, grade, flow, flowLine, meetLine,
    title: `${aName} × ${bName}`,
    sub: `${a.ilju} 일주 × ${b.ilju} 일주 · ${flow}`,
    headline: txt.headline,
    lines: txt.lines,
    fights: txt.fights,
    advice: txt.advice,
    roles: [
      `${aName} — ${aStem.core} · ${aBr.animal}의 결`,
      `${bName} — ${bStem.core} · ${bBr.animal}의 결`
    ]
  };
}
