/**
 * saju-toon-art.js — 장편 스크롤 웹툰용 SVG 일러스트 킷
 *
 * 컷마다 다른 구도·표정·소품을 그립니다. 모든 그림은 원국(일간 오행, 12지 동물,
 * 대운·세운 간지, 신살)에서 뽑은 값으로 만들어져 같은 사주면 같은 그림,
 * 다른 사주면 다른 그림이 나옵니다.
 *
 * 캔버스 폭은 400 고정, 높이는 wide=250 / mid=340 / tall=460.
 * preserveAspectRatio="xMidYMid slice" 로 컷 비율에 맞춰 잘라 씁니다.
 */

/* ---------------- 팔레트 ---------------- */
export const TONE = {
  목: { a: F('5FBF8B'), a2: F('C8F0DB'), sky1: F('06120E'), sky2: F('0C241C'), glow: F('2E7A57'), ink: F('040A07') },
  화: { a: F('E8735F'), a2: F('FFCDBD'), sky1: F('150708'), sky2: F('33131A'), glow: F('8E4034'), ink: F('0B0506') },
  토: { a: F('DDB25A'), a2: F('F9E8BE'), sky1: F('110E06'), sky2: F('281D0E'), glow: F('7A5A24'), ink: F('090701') },
  금: { a: F('C9CFDB'), a2: F('F6F9FF'), sky1: F('090C12'), sky2: F('1C2330'), glow: F('5B6472'), ink: F('05070B') },
  수: { a: F('6C8FE0'), a2: F('C9DAFF'), sky1: F('050A15'), sky2: F('0C1B33'), glow: F('2E4F8E'), ink: F('03060C') }
};
function F(h) { return '#' + h; }

const GOLD = '#D9B36C';
const GOLD2 = '#F3E2B8';
const INK = '#060810';

const STAR_FIELD = [
  [22, 26, 1.1], [48, 44, .8], [76, 20, 1.3], [104, 38, .7], [138, 16, 1],
  [170, 34, .85], [204, 22, 1.15], [238, 46, .7], [272, 18, 1], [306, 38, .8],
  [338, 24, 1.2], [368, 48, .75], [58, 74, .6], [124, 62, .9], [190, 78, .65],
  [256, 66, .85], [322, 74, .6], [382, 88, .8], [16, 108, .55], [352, 116, .7]
];

const rnd = (seed) => {
  let s = seed >>> 0;
  return () => {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const hash = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

/* ---------------- 기본 조각 ---------------- */
function stars(op = 1, boost = 0) {
  return STAR_FIELD.map(([x, y, r], i) =>
    `<circle cx="${x}" cy="${y + boost}" r="${r}" fill="${GOLD2}" opacity="${((0.12 + (i % 4) * 0.11) * op).toFixed(2)}"/>`).join('');
}

function twinkles(list, color, op = .7) {
  return `<g fill="${color}" opacity="${op}">${list.map(([x, y, r]) =>
    `<path d="M${x} ${y - r} L${x + r * .26} ${y - r * .26} L${x + r} ${y} L${x + r * .26} ${y + r * .26} L${x} ${y + r} L${x - r * .26} ${y + r * .26} L${x - r} ${y} L${x - r * .26} ${y - r * .26} Z"/>`).join('')}</g>`;
}

function pine(x, y, h, c, op = 1) {
  return `<path d="M${x} ${y - h} L${x + h * .3} ${y - h * .58} L${x + h * .15} ${y - h * .58} L${x + h * .42} ${y - h * .26} L${x + h * .07} ${y} L${x - h * .07} ${y} L${x - h * .42} ${y - h * .26} L${x - h * .15} ${y - h * .58} L${x - h * .3} ${y - h * .58} Z" fill="${c}" opacity="${op}"/>`;
}

/** 컷 프레임 — 배경 그라디언트 + 비네트 */
export function frame(uid, t, H, body, opt = {}) {
  const { vignette = true, grain = true } = opt;
  return `<svg class="toon-svg" viewBox="0 0 400 ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="사주 스토리툰 장면">
<defs>
<linearGradient id="sky${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.sky1}"/><stop offset=".62" stop-color="${t.sky2}"/><stop offset="1" stop-color="${t.ink}"/></linearGradient>
<radialGradient id="glow${uid}" cx="50%" cy="42%" r="46%"><stop offset="0" stop-color="${t.glow}" stop-opacity=".62"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
<radialGradient id="gold${uid}" cx="50%" cy="42%" r="46%"><stop offset="0" stop-color="${GOLD}" stop-opacity=".42"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient>
<linearGradient id="floor${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".9"/></linearGradient>
<linearGradient id="beam${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.a2}" stop-opacity=".34"/><stop offset="1" stop-color="${t.a2}" stop-opacity="0"/></linearGradient>
<filter id="soft${uid}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<rect width="400" height="${H}" fill="url(#sky${uid})"/>
${body}
${vignette ? `<rect width="400" height="${H}" fill="none" stroke="${INK}" stroke-width="46" opacity=".55"/>` : ''}
${grain ? `<rect width="400" height="${H}" fill="url(#floor${uid})" opacity=".55"/>` : ''}
</svg>`;
}

/* ---------------- 풍경 ---------------- */
export function landscape(el, uid, H, variant = 0) {
  const t = TONE[el];
  const G = H - 54;
  const r = rnd(hash(el + variant + H));
  const ridge = (y, amp, col, op) => {
    let d = `M0 ${y}`;
    for (let x = 0; x <= 400; x += 40) d += ` Q${x + 20} ${y - amp * (0.55 + r() * .9)} ${x + 40} ${y - amp * .2}`;
    return `<path d="${d} L400 ${H} L0 ${H} Z" fill="${col}" opacity="${op}"/>`;
  };
  const elSky = {
    목: () => `${stars(.55)}<circle cx="308" cy="64" r="112" fill="url(#glow${uid})"/>
      ${ridge(G - 34, 26, '#0B1F17', 1)}${ridge(G - 6, 18, '#071410', 1)}
      ${pine(38, G + 4, 68, '#0A1B13')}${pine(72, G + 6, 96, '#0B2118')}${pine(108, G + 2, 54, '#08170F')}${pine(356, G + 4, 74, '#0A1B13')}
      ${twinkles([[46, G - 60, 4], [96, G - 86, 3], [338, G - 48, 3.4]], t.a, .35)}`,
    화: () => `${stars(.3)}<circle cx="300" cy="76" r="140" fill="url(#glow${uid})"/>
      <circle cx="300" cy="76" r="34" fill="#F6B29C" opacity=".95"/>
      <circle cx="300" cy="76" r="48" fill="none" stroke="${t.a}" stroke-opacity=".4"/>
      <circle cx="300" cy="76" r="68" fill="none" stroke="${t.a}" stroke-opacity=".15"/>
      ${ridge(G - 30, 30, '#1A0B0D', 1)}${ridge(G - 2, 20, '#0E0608', 1)}
      <g fill="${t.a}" opacity=".55">${[[64, G - 54, 1.6], [116, G - 96, 1.2], [170, G - 70, 1.4], [344, G - 84, 1.3], [372, G - 40, 1.1]]
      .map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}"/>`).join('')}</g>`,
    토: () => `${stars(.5)}<circle cx="92" cy="58" r="96" fill="url(#glow${uid})"/>
      <path d="M-20 ${H} L74 ${G - 108} L148 ${G - 26} L206 ${G - 116} L300 ${H} Z" fill="#18130A" stroke="#3C2E14" stroke-width="1"/>
      <path d="M172 ${H} L270 ${G - 84} L340 ${G - 18} L400 ${G - 66} L400 ${H} Z" fill="#100D06" stroke="#33280F"/>
      ${ridge(G - 2, 14, '#0B0904', 1)}`,
    금: () => `${stars(.85)}<circle cx="316" cy="58" r="31" fill="#E6ECF7" opacity=".92"/>
      <circle cx="316" cy="58" r="48" fill="none" stroke="${t.a}" stroke-opacity=".2"/>
      <circle cx="316" cy="58" r="100" fill="url(#glow${uid})"/>
      <path d="M14 ${H} L82 ${G - 122} L146 ${H} Z" fill="#12161E" stroke="${t.a}" stroke-opacity=".26"/>
      <path d="M118 ${H} L188 ${G - 92} L252 ${H} Z" fill="#0E1219" stroke="${t.a}" stroke-opacity=".18"/>
      <path d="M230 ${H} L302 ${G - 146} L374 ${H} Z" fill="#141922" stroke="${t.a}" stroke-opacity=".3"/>
      ${ridge(G - 2, 12, '#080B11', 1)}`,
    수: () => `${stars(.9)}<circle cx="296" cy="60" r="31" fill="#DCE7FF" opacity=".9"/>
      <circle cx="296" cy="60" r="120" fill="url(#glow${uid})"/>
      <g stroke="${t.a}" fill="none" stroke-linecap="round" opacity=".28">
        <path d="M0 ${G - 20} q26 -9 52 0 t52 0 t52 0 t52 0 t52 0 t52 0 t52 0"/>
        <path d="M0 ${G - 4} q30 -10 60 0 t60 0 t60 0 t60 0 t60 0 t60 0"/>
        <path d="M0 ${G + 14} q34 -11 68 0 t68 0 t68 0 t68 0 t68 0"/>
      </g>
      <ellipse cx="296" cy="${G + 22}" rx="46" ry="7" fill="${t.a}" opacity=".22"/>`
  };
  return (elSky[el] || elSky['수'])();
}

/** 실내 — 창문/벽/바닥 */
export function interior(t, uid, H, opt = {}) {
  const { light = 'moon', warm = false } = opt;
  const G = H - 46;
  const winX = 244, winY = 54, winW = 112, winH = 132;
  const glowCol = warm ? '#F1C879' : '#9FB6E8';
  return `<rect width="400" height="${H}" fill="${t.ink}"/>
<rect width="400" height="${G}" fill="${t.sky2}" opacity=".55"/>
<rect x="${winX}" y="${winY}" width="${winW}" height="${winH}" rx="6" fill="url(#sky${uid})" stroke="${t.a}" stroke-opacity=".28"/>
<g stroke="${t.a}" stroke-opacity=".3"><path d="M${winX + winW / 2} ${winY} v${winH}"/><path d="M${winX} ${winY + winH / 2} h${winW}"/></g>
<rect x="${winX - 6}" y="${winY + winH}" width="${winW + 12}" height="7" rx="3" fill="${t.a}" opacity=".18"/>
<path d="M${winX} ${winY} L${winX + winW} ${winY + winH} L${winX - 40} ${G} L${winX - 130} ${G} Z" fill="url(#beam${uid})" opacity=".5"/>
<circle cx="${winX + 34}" cy="${winY + 34}" r="13" fill="${glowCol}" opacity=".8" filter="url(#soft${uid})"/>
<rect y="${G}" width="400" height="${H - G}" fill="${INK}" opacity=".9"/>
<path d="M0 ${G} H400" stroke="${t.a}" stroke-opacity=".2"/>
<g opacity=".5" fill="${t.a}">${[[40, 92], [58, 128], [30, 164]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>`;
}

/* ---------------- 캐릭터 ---------------- */
function animalEars(animal, cx, cy, r, t, faded) {
  const s = r;
  const y = cy - s;
  const g = `fill="${INK}" stroke="${t.a}" stroke-opacity="${faded ? .45 : .82}" stroke-width="1.8" stroke-linejoin="round"`;
  switch (animal) {
    case '쥐':
      return `<circle cx="${cx - s * .74}" cy="${y - s * .06}" r="${s * .36}" ${g}/><circle cx="${cx + s * .74}" cy="${y - s * .06}" r="${s * .36}" ${g}/>`;
    case '소':
      return [1, -1].map(k => `<path d="M${cx + k * s * .66} ${y + s * .08} C${cx + k * s * 1.28} ${y - s * .22} ${cx + k * s * 1.3} ${y - s * .82} ${cx + k * s * .96} ${y - s * 1.02}" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .4 : .8}" stroke-width="${s * .15}" stroke-linecap="round"/>`).join('');
    case '호랑이':
      return `<circle cx="${cx - s * .6}" cy="${y + s * .02}" r="${s * .26}" ${g}/><circle cx="${cx + s * .6}" cy="${y + s * .02}" r="${s * .26}" ${g}/>
        <g stroke="${t.a}" stroke-opacity=".45" stroke-width="${s * .07}" stroke-linecap="round"><path d="M${cx} ${y + s * .26} v${s * .2}"/><path d="M${cx - s * .2} ${y + s * .3} v${s * .15}"/><path d="M${cx + s * .2} ${y + s * .3} v${s * .15}"/></g>`;
    case '토끼':
      return `<ellipse cx="${cx - s * .32}" cy="${y - s * .52}" rx="${s * .2}" ry="${s * .6}" transform="rotate(-11 ${cx - s * .32} ${y - s * .52})" ${g}/><ellipse cx="${cx + s * .32}" cy="${y - s * .52}" rx="${s * .2}" ry="${s * .6}" transform="rotate(11 ${cx + s * .32} ${y - s * .52})" ${g}/>`;
    case '용':
      return [1, -1].map(k => `<path d="M${cx + k * s * .52} ${y + s * .12} C${cx + k * s * .92} ${y - s * .4} ${cx + k * s * .5} ${y - s * .86} ${cx + k * s * 1} ${y - s * 1.12}" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .4 : .8}" stroke-width="${s * .11}" stroke-linecap="round"/>`).join('') +
        `<g stroke="${t.a}" stroke-opacity=".35" stroke-width="${s * .05}"><path d="M${cx + s * .46} ${cy + s * .3} l${s * .48} ${s * .06}"/><path d="M${cx - s * .46} ${cy + s * .3} l${-s * .48} ${s * .06}"/></g>`;
    case '뱀':
      return `<path d="M${cx} ${y + s * .06} C${cx - s * 1.16} ${y + s * .14} ${cx - s * 1.34} ${cy + s * .5} ${cx - s * 1.12} ${cy + s * .9} C${cx - s * .9} ${cy + s * 1.24} ${cx - s * .4} ${cy + s * 1.3} ${cx} ${cy + s * 1.26} C${cx + s * .4} ${cy + s * 1.3} ${cx + s * .9} ${cy + s * 1.24} ${cx + s * 1.12} ${cy + s * .9} C${cx + s * 1.34} ${cy + s * .5} ${cx + s * 1.16} ${y + s * .14} ${cx} ${y + s * .06} Z" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .32 : .55}" stroke-width="${s * .08}" stroke-linejoin="round"/>`;
    case '말':
      return [1, -1].map(k => `<path d="M${cx + k * s * .48} ${y + s * .14} L${cx + k * s * .6} ${y - s * .44} L${cx + k * s * .2} ${y + s * .04} Z" ${g}/>`).join('');
    case '양': {
      const horn = (k) => `<path d="M${cx + k * s * .44} ${y + s * .22} a${s * .3} ${s * .3} 0 1 ${k > 0 ? 1 : 0} ${k * s * .06} ${-s * .42}" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .4 : .8}" stroke-width="${s * .15}" stroke-linecap="round"/>`;
      return horn(1) + horn(-1);
    }
    case '원숭이':
      return `<circle cx="${cx - s * 1}" cy="${cy - s * .04}" r="${s * .37}" ${g}/><circle cx="${cx + s * 1}" cy="${cy - s * .04}" r="${s * .37}" ${g}/>`;
    case '닭':
      return `<path d="M${cx - s * .2} ${y + s * .06} q${s * .2} ${-s * .3} ${s * .4} 0 q${-s * .2} ${s * .12} ${-s * .4} 0 Z" ${g}/>
        <path d="M${cx + s * .16} ${cy + s * .26} l${s * .24} ${s * .1} l${-s * .24} ${s * .12} z" fill="${t.a}" fill-opacity=".65"/>`;
    case '개':
      return [1, -1].map(k => `<ellipse cx="${cx + k * s * .72}" cy="${cy - s * .44}" rx="${s * .22}" ry="${s * .44}" transform="rotate(${k * 20} ${cx + k * s * .72} ${cy - s * .44})" ${g}/>`).join('');
    case '돼지':
      return [1, -1].map(k => `<path d="M${cx + k * s * .6} ${y + s * .08} L${cx + k * s * .76} ${y - s * .28} L${cx + k * s * .32} ${y - s * .02} Z" ${g}/>`).join('') +
        `<ellipse cx="${cx}" cy="${cy + s * .34}" rx="${s * .29}" ry="${s * .19}" fill="${t.a}" fill-opacity=".2" stroke="${t.a}" stroke-opacity=".45"/>`;
    default:
      return '';
  }
}

/** 눈 한 켤레 — 웹툰식 만화 눈(흰자 + 동공 + 하이라이트) */
function eye(lx, ey, r, t, kind) {
  const W = r * .15, Hh = r * .2;
  const line = `stroke="${t.a2}" stroke-opacity=".9" stroke-width="${(r * .045).toFixed(2)}" stroke-linecap="round" fill="none"`;
  if (kind === 'closed') return `<path d="M${lx - W} ${ey} q${W} ${r * .12} ${W * 2} 0" ${line}/>`;
  if (kind === 'happy') return `<path d="M${lx - W} ${ey + r * .02} q${W} ${-r * .15} ${W * 2} 0" ${line}/>`;
  if (kind === 'narrow') return `<path d="M${lx - W} ${ey - r * .02} q${W} ${r * .08} ${W * 2} ${-r * .02}" ${line}/><circle cx="${lx}" cy="${ey + r * .02}" r="${r * .04}" fill="${t.a2}"/>`;
  if (kind === 'wide') return `<ellipse cx="${lx}" cy="${ey}" rx="${W * .95}" ry="${Hh}" fill="${t.a2}" opacity=".92"/><circle cx="${lx}" cy="${ey}" r="${r * .075}" fill="#0A0D16"/><circle cx="${lx - r * .022}" cy="${ey - r * .03}" r="${r * .024}" fill="#FFFFFF" opacity=".95"/>`;
  return `<ellipse cx="${lx}" cy="${ey}" rx="${W}" ry="${Hh * .9}" fill="${t.a2}" opacity=".9"/><circle cx="${lx}" cy="${ey}" r="${r * .06}" fill="#0A0D16"/><circle cx="${lx - r * .02}" cy="${ey - r * .028}" r="${r * .019}" fill="#FFFFFF" opacity=".95"/>`;
}

/** 표정 — 눈/눈썹/입 */
function face(cx, cy, r, t, expr = 'neutral') {
  const lx = cx - r * .33, rx = cx + r * .33, ey = cy + r * .03;
  const brow = `stroke="${t.a2}" stroke-opacity=".62" stroke-width="${(r * .05).toFixed(2)}" stroke-linecap="round" fill="none"`;
  const mouth = (d, o = .85) => `<path d="${d}" stroke="${t.a2}" stroke-opacity="${o}" stroke-width="${(r * .055).toFixed(2)}" stroke-linecap="round" fill="none"/>`;
  const blush = `<ellipse cx="${cx - r * .52}" cy="${cy + r * .3}" rx="${r * .11}" ry="${r * .06}" fill="#E8735F" opacity=".26"/><ellipse cx="${cx + r * .52}" cy="${cy + r * .3}" rx="${r * .11}" ry="${r * .06}" fill="#E8735F" opacity=".26"/>`;
  switch (expr) {
    case 'smile':
      return `${eye(lx, ey, r, t, 'happy')}${eye(rx, ey, r, t, 'happy')}
        <path d="M${lx - r * .12} ${ey - r * .24} q${r * .12} ${-r * .05} ${r * .24} 0" ${brow}/><path d="M${rx - r * .12} ${ey - r * .24} q${r * .12} ${-r * .05} ${r * .24} 0" ${brow}/>
        ${mouth(`M${cx - r * .14} ${cy + r * .42} q${r * .14} ${r * .16} ${r * .28} 0`)}${blush}`;
    case 'closed':
      return `${eye(lx, ey, r, t, 'closed')}${eye(rx, ey, r, t, 'closed')}
        ${mouth(`M${cx - r * .1} ${cy + r * .44} q${r * .1} ${r * .08} ${r * .2} 0`, .7)}`;
    case 'sad':
      return `${eye(lx, ey, r, t, 'narrow')}${eye(rx, ey, r, t, 'narrow')}
        <path d="M${lx - r * .14} ${ey - r * .16} q${r * .13} ${-r * .11} ${r * .26} ${-r * .02}" ${brow}/><path d="M${rx + r * .14} ${ey - r * .16} q${-r * .13} ${-r * .11} ${-r * .26} ${-r * .02}" ${brow}/>
        ${mouth(`M${cx - r * .13} ${cy + r * .46} q${r * .13} ${-r * .09} ${r * .26} 0`)}
        <path d="M${rx + r * .02} ${ey + r * .1} q${r * .05} ${r * .14} 0 ${r * .19} q${-r * .05} ${-r * .05} 0 ${-r * .19} Z" fill="${t.a2}" opacity=".65"/>`;
    case 'shock':
      return `${eye(lx, ey, r, t, 'wide')}${eye(rx, ey, r, t, 'wide')}
        <path d="M${lx - r * .16} ${ey - r * .28} l${r * .26} ${-r * .06}" ${brow}/><path d="M${rx + r * .16} ${ey - r * .28} l${-r * .26} ${-r * .06}" ${brow}/>
        <ellipse cx="${cx}" cy="${cy + r * .46}" rx="${r * .09}" ry="${r * .13}" fill="${t.a2}" opacity=".9"/>
        <g stroke="${t.a2}" stroke-opacity=".5" stroke-width="${r * .04}" stroke-linecap="round"><path d="M${cx - r * .78} ${cy - r * .5} l${-r * .1} ${-r * .12}"/><path d="M${cx + r * .78} ${cy - r * .5} l${r * .1} ${-r * .12}"/></g>`;
    case 'determined':
      return `${eye(lx, ey, r, t, 'narrow')}${eye(rx, ey, r, t, 'narrow')}
        <path d="M${lx - r * .16} ${ey - r * .22} q${r * .14} ${r * .04} ${r * .28} ${r * .1}" ${brow}/><path d="M${rx + r * .16} ${ey - r * .22} q${-r * .14} ${r * .04} ${-r * .28} ${r * .1}" ${brow}/>
        ${mouth(`M${cx - r * .12} ${cy + r * .44} h${r * .24}`, .95)}`;
    case 'wink':
      return `${eye(lx, ey, r, t, 'happy')}${eye(rx, ey, r, t, 'normal')}
        ${mouth(`M${cx - r * .1} ${cy + r * .42} q${r * .13} ${r * .15} ${r * .26} ${-r * .02}`)}${blush}`;
    case 'smug':
      return `${eye(lx, ey, r, t, 'narrow')}${eye(rx, ey, r, t, 'happy')}
        <path d="M${lx - r * .14} ${ey - r * .24} h${r * .26}" ${brow}/>
        ${mouth(`M${cx - r * .1} ${cy + r * .44} q${r * .17} ${r * .11} ${r * .28} ${-r * .05}`)}`;
    default:
      return `${eye(lx, ey, r, t, 'normal')}${eye(rx, ey, r, t, 'normal')}
        <path d="M${lx - r * .12} ${ey - r * .25} h${r * .24}" ${brow} stroke-opacity=".4"/><path d="M${rx - r * .12} ${ey - r * .25} h${r * .24}" ${brow} stroke-opacity=".4"/>
        ${mouth(`M${cx - r * .08} ${cy + r * .44} h${r * .16}`, .5)}`;
  }
}

/**
 * 흉상 캐릭터
 * @param {number} cx 머리 중심 x
 * @param {number} cy 머리 중심 y
 * @param {number} r 머리 반지름
 */
export function bust(cx, cy, r, t, opt = {}) {
  const { animal = '', expr = 'neutral', faded = false, H = 460, flip = false, body = true } = opt;
  const op = faded ? .42 : 1;
  const dash = faded ? ' stroke-dasharray="4 6"' : '';
  const stroke = `stroke="${t.a}" stroke-opacity="${faded ? .5 : .85}"${dash}`;
  const shoulderY = cy + r * 1.02;
  const g = `<g opacity="${op}"${flip ? ` transform="translate(${cx * 2} 0) scale(-1 1)"` : ''}>
${body ? `<path d="M${cx - r * 1.68} ${H + 4} L${cx - r * 1.56} ${cy + r * 2.5} C${cx - r * 1.4} ${cy + r * 1.55} ${cx - r * .92} ${cy + r * 1.06} ${cx - r * .44} ${cy + r * 1.02} L${cx + r * .44} ${cy + r * 1.02} C${cx + r * .92} ${cy + r * 1.06} ${cx + r * 1.4} ${cy + r * 1.55} ${cx + r * 1.56} ${cy + r * 2.5} L${cx + r * 1.68} ${H + 4} Z" fill="${INK}" ${stroke} stroke-width="1.5"/>
<path d="M${cx - r * .44} ${cy + r * 1.06} L${cx} ${cy + r * 1.4} L${cx + r * .44} ${cy + r * 1.06}" fill="none" stroke="${t.a2}" stroke-opacity=".16" stroke-width="1.3"/>
<path d="M${cx - r * .5} ${shoulderY + r * .03} L${cx - r * .4} ${cy + r * 1.02}" stroke="${t.a}" stroke-opacity=".3" stroke-width="1.2"/>
<path d="M${cx + r * .5} ${shoulderY + r * .03} L${cx + r * .4} ${cy + r * 1.02}" stroke="${t.a}" stroke-opacity=".3" stroke-width="1.2"/>
<path d="M${cx - r * 1.34} ${cy + r * 2.1} C${cx - r * 1.16} ${cy + r * 1.62} ${cx - r * .8} ${cy + r * 1.38} ${cx - r * .56} ${cy + r * 1.34}" fill="none" stroke="${t.a2}" stroke-opacity=".26" stroke-width="1.6"/>` : ''}
<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0A0D16" ${stroke} stroke-width="1.9"/>
<path d="M${cx - r * 1.02} ${cy - r * .04} C${cx - r * 1.04} ${cy - r * .7} ${cx - r * .58} ${cy - r * 1.04} ${cx} ${cy - r * 1.04} C${cx + r * .6} ${cy - r * 1.04} ${cx + r * 1.04} ${cy - r * .7} ${cx + r * 1.02} ${cy - r * .04} C${cx + r * .9} ${cy - r * .34} ${cx + r * .66} ${cy - r * .44} ${cx + r * .36} ${cy - r * .4} C${cx + r * .06} ${cy - r * .36} ${cx - r * .06} ${cy - r * .2} ${cx - r * .3} ${cy - r * .26} C${cx - r * .56} ${cy - r * .32} ${cx - r * .72} ${cy - r * .16} ${cx - r * 1.02} ${cy - r * .04} Z" fill="#05070D" stroke="${t.a}" stroke-opacity="${faded ? .3 : .55}" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M${cx - r * .9} ${cy - r * .5} C${cx - r * .7} ${cy - r * .84} ${cx - r * .3} ${cy - r * .96} ${cx + r * .05} ${cy - r * .94}" fill="none" stroke="${t.a2}" stroke-opacity="${faded ? .18 : .4}" stroke-width="${r * .035}" stroke-linecap="round"/>
${animalEars(animal, cx, cy, r, t, faded)}
${face(cx, cy, r, t, expr)}
</g>`;
  return g;
}

/** 실루엣(운명의 짝·군중) */
export function silhouette(cx, cy, r, t, opt = {}) {
  const { animal = '', H = 460, q = false, label = '' } = opt;
  const shoulderY = cy + r * .92;
  return `<g>
<path d="M${cx - r * 1.9} ${H + 4} C${cx - r * 1.8} ${shoulderY + r * 1.45} ${cx - r * 1.06} ${shoulderY} ${cx} ${shoulderY} C${cx + r * 1.06} ${shoulderY} ${cx + r * 1.8} ${shoulderY + r * 1.45} ${cx + r * 1.9} ${H + 4} Z" fill="#0B0F19" stroke="${t.a}" stroke-opacity=".4" stroke-dasharray="5 7"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0B0F19" stroke="${t.a}" stroke-opacity=".45" stroke-dasharray="5 7" stroke-width="1.6"/>
${animalEars(animal, cx, cy, r, t, true)}
${label ? `<text x="${cx}" y="${cy + r * .12}" text-anchor="middle" font-size="${r * .5}" fill="${t.a2}" fill-opacity=".4" font-family="'NoteSerifKR',serif">${label}</text>` : ''}
</g>`;
}

/* ---------------- 소품 ---------------- */
function coins(list, t) {
  return `<g>${list.map(([x, y, s = 1]) => `<ellipse cx="${x}" cy="${y}" rx="${11 * s}" ry="${4.4 * s}" fill="${TONE.토.a}" fill-opacity=".55" stroke="${GOLD2}" stroke-opacity=".55"/><rect x="${x - 11 * s}" y="${y - 5 * s}" width="${22 * s}" height="${5 * s}" fill="${TONE.토.a}" fill-opacity=".32"/>`).join('')}</g>`;
}

function heart(x, y, r, col = '#E8735F', op = .7) {
  return `<path d="M${x} ${y + r * .35} C${x - r} ${y - r * .4} ${x - r * .45} ${y - r} ${x} ${y - r * .35} C${x + r * .45} ${y - r} ${x + r} ${y - r * .4} ${x} ${y + r * .35} Z" fill="${col}" opacity="${op}"/>`;
}

function rain(seed, H, t, op = .3) {
  const r = rnd(seed);
  let out = '';
  for (let i = 0; i < 46; i++) {
    const x = r() * 420 - 10, y = r() * H, len = 8 + r() * 22;
    out += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l-4 ${len.toFixed(0)}" stroke="${t.a2}" stroke-opacity="${(op * (.4 + r() * .6)).toFixed(2)}" stroke-width="1"/>`;
  }
  return out;
}

function cracks(col = '#E8735F') {
  return `<g stroke="${col}" stroke-opacity=".55" fill="none" stroke-width="1.3">
<path d="M200 40 L188 96 L204 128 L182 196 L196 250"/>
<path d="M188 96 L150 118 M204 128 L246 148 M182 196 L140 214 M196 250 L232 288"/>
<path d="M150 118 L142 96 M246 148 L268 178 M140 214 L112 208"/>
</g>`;
}

/* ---------------- 장면 ---------------- */
const SCENES = {
  /* 프롤로그 — 태어난 날 */
  birth: (u, t, H, o) => `${landscape(o.el, u, H, 1)}
${stars(.5)}
<g opacity=".9"><circle cx="200" cy="${H - 96}" r="52" fill="url(#gold${u})"/><ellipse cx="200" cy="${H - 58}" rx="70" ry="13" fill="${t.a}" opacity=".18"/></g>
${bust(200, H - 178, 34, t, { animal: o.animal, expr: 'closed', H })}
<g stroke="${GOLD}" stroke-opacity=".5" fill="none"><path d="M158 ${H - 236} q42 -26 84 0"/></g>
${twinkles([[150, H - 250, 5], [252, H - 244, 4]], GOLD2, .6)}`,

  pillars: (u, t, H, o) => `${landscape(o.el, u, H, 2)}
<g opacity=".95">${[0, 1, 2, 3].map(i => {
    const x = 60 + i * 94, y = H * .22 + (i % 2) * 10;
    const gz = o.gz ? o.gz[i] : '';
    return `<rect x="${x - 32}" y="${y}" width="64" height="128" rx="12" fill="${INK}" fill-opacity=".55" stroke="${i === 2 ? GOLD : t.a}" stroke-opacity="${i === 2 ? .8 : .35}"/>
      <text x="${x}" y="${y + 56}" text-anchor="middle" font-size="34" font-family="'NoteSerifKR',serif" fill="${i === 2 ? GOLD2 : t.a2}">${gz[0] || ''}</text>
      <text x="${x}" y="${y + 106}" text-anchor="middle" font-size="34" font-family="'NoteSerifKR',serif" fill="${i === 2 ? GOLD2 : t.a2}" opacity=".9">${gz[1] || ''}</text>`;
  }).join('')}</g>
<circle cx="200" cy="${H - 70}" r="60" fill="url(#gold${u})" opacity=".8"/>`,

  cover: (u, t, H, o) => `${landscape(o.el, u, H, 3)}
<circle cx="200" cy="${H * .34}" r="146" fill="url(#gold${u})"/>
<circle cx="200" cy="${H * .34}" r="88" fill="${t.glow}" opacity=".24"/>
${bust(200, H * .36, 40, t, { animal: o.animal, expr: 'determined', H })}
<g fill="${GOLD}" font-family="'NoteSerifKR',serif">${[[62, H * .26, 30, .3], [330, H * .3, 24, .26], [92, H * .52, 18, .18], [310, H * .54, 20, .18]].map(([x, y, s, op]) => `<text x="${x}" y="${y}" font-size="${s}" opacity="${op}">四</text>`).join('')}</g>
<g stroke="${GOLD2}" stroke-opacity=".26" fill="none"><circle cx="200" cy="${H * .34}" r="118" stroke-dasharray="3 9"/></g>
${twinkles([[118, H * .18, 7], [292, H * .18, 6], [140, H * .66, 5], [268, H * .7, 4]], GOLD2, .7)}`,

  /* 1화 — 두 개의 얼굴 */
  mirror: (u, t, H, o) => `${interior(t, u, H, { light: 'moon' })}
<defs><clipPath id="mir${u}"><rect x="96" y="${(H * .18).toFixed(0)}" width="132" height="206" rx="66"/></clipPath></defs>
<g>
<rect x="86" y="${H * .18}" width="152" height="226" rx="76" fill="${INK}" fill-opacity=".6" stroke="${GOLD}" stroke-opacity=".55"/>
<rect x="96" y="${H * .18 + 10}" width="132" height="206" rx="66" fill="#0A1220" stroke="${t.a}" stroke-opacity=".35"/>
<g clip-path="url(#mir${u})">
<rect x="96" y="${H * .18 + 10}" width="132" height="206" fill="#080F1B"/>
${bust(162, H * .4, 33, t, { animal: o.animal, expr: 'smile', H: H * .18 + 216 })}
<path d="M110 ${H * .26} L210 ${H * .22} L232 ${H * .3} L120 ${H * .36} Z" fill="${t.a2}" opacity=".07"/>
</g>
<g stroke="#9FB6E8" stroke-opacity=".35" stroke-width="1.1" fill="none"><path d="M150 ${H * .2} l8 26 l-10 18 l9 34"/><path d="M158 ${H * .46} l-16 12 M167 ${H * .78} l14 10"/></g>
<ellipse cx="162" cy="${H * .18 + 230}" rx="56" ry="6" fill="${t.a}" opacity=".2"/>
</g>
${bust(300, H * .52, 40, t, { animal: o.animal, expr: 'smug', H, flip: true })}
<path d="M234 ${H * .46} q28 -12 48 -4" stroke="${t.a}" stroke-opacity=".3" stroke-dasharray="4 6" fill="none"/>`,

  crowd: (u, t, H, o) => `${interior(t, u, H, { light: 'moon', warm: true })}
<g opacity=".55">${[[52, H * .5, 20], [104, H * .58, 24], [300, H * .52, 26], [356, H * .6, 21]].map(([x, y, r]) => silhouette(x, y - r, r, t, { H })).join('')}</g>
${bust(200, H * .44, 34, t, { animal: o.animal, expr: 'neutral', H })}
<g fill="${GOLD2}" opacity=".5" font-family="'NoteSansKR',sans-serif" font-size="11">
<text x="300" y="${H * .3}">"저 사람 좀 봐"</text><text x="60" y="${H * .26}">"말은 없는데…"</text></g>`,

  room: (u, t, H, o) => `${interior(t, u, H, { light: 'moon' })}
<ellipse cx="200" cy="${H - 60}" rx="120" ry="40" fill="${INK}" opacity=".6"/>
${bust(200, H * .52, 46, t, { animal: o.animal, expr: 'sad', H })}
<g opacity=".9"><ellipse cx="200" cy="${H * .44}" rx="76" ry="62" fill="#05070C" opacity=".55"/></g>
<g fill="none" stroke="${t.a2}" stroke-opacity=".28" stroke-width="1.2"><circle cx="286" cy="${H * .3}" r="4"/><circle cx="300" cy="${H * .36}" r="6"/><circle cx="316" cy="${H * .44}" r="9"/></g>
${stars(.4)}`,

  storm: (u, t, H, o) => `${landscape('수', u, H, 5)}
<rect width="400" height="${H}" fill="#05070C" opacity=".45"/>
${rain(o.seed || 7, H, t, .34)}
<path d="M300 20 L282 92 L308 104 L272 190" stroke="${GOLD2}" stroke-opacity=".5" fill="none" stroke-width="2.4"/>
${bust(190, H * .5, 44, t, { animal: o.animal, expr: 'shock', H })}
${cracks('#E8735F')}
<g stroke="${t.a2}" stroke-opacity=".25" stroke-width="1.4" fill="none"><path d="M120 ${H * .3} l-26 -12"/><path d="M262 ${H * .26} l24 -14"/></g>`,

  weapon: (u, t, H, o) => `${landscape(o.el, u, H, 6)}
<circle cx="200" cy="${H * .44}" r="120" fill="url(#gold${u})"/>
<g transform="rotate(-18 200 ${H * .5})">
<rect x="192" y="${H * .16}" width="16" height="${H * .46}" rx="6" fill="${GOLD2}" opacity=".9"/>
<rect x="196" y="${H * .16}" width="4" height="${H * .46}" fill="#FFF8E4" opacity=".9"/>
<rect x="168" y="${H * .62}" width="64" height="10" rx="5" fill="${GOLD}" opacity=".8"/>
</g>
${bust(200, H * .56, 40, t, { animal: o.animal, expr: 'determined', H })}
${twinkles([[150, H * .3, 7], [258, H * .34, 5], [140, H * .66, 4]], GOLD2, .7)}`,

  split: (u, t, H, o) => `${interior(t, u, H, { light: 'moon' })}
<rect x="200" width="200" height="${H}" fill="${TONE.화.sky2}" opacity=".45"/>
<line x1="200" y1="0" x2="200" y2="${H}" stroke="${GOLD}" stroke-opacity=".35" stroke-dasharray="6 8"/>
${bust(112, H * .48, 38, t, { animal: o.animal, expr: 'smile', H })}
${bust(292, H * .48, 38, t, { animal: o.animal, expr: 'smug', H, faded: false })}
<g fill="${GOLD2}" opacity=".55" font-size="13" font-family="'NoteSansKR',sans-serif"><text x="66" y="${H * .3}">치트키</text><text x="268" y="${H * .3}">독</text></g>
<path d="M262 ${H * .62} q20 10 40 0" stroke="#E8735F" stroke-opacity=".4" fill="none"/>`,

  /* 2화 — 인연 */
  meet: (u, t, H, o) => `${landscape('화', u, H, 4)}
<circle cx="200" cy="${H * .42}" r="96" fill="url(#gold${u})" opacity=".7"/>
<ellipse cx="126" cy="${H - 62}" rx="58" ry="9" fill="#000" opacity=".4"/>
<ellipse cx="278" cy="${H - 60}" rx="58" ry="9" fill="#000" opacity=".4"/>
${bust(126, H * .52, 36, t, { animal: o.animal, expr: 'smile', H })}
${bust(278, H * .52, 36, '#C9CFDB' === t.a ? t : TONE.금, { animal: o.partnerAnimal || '', expr: 'smile', H })}
<g stroke="${GOLD2}" stroke-opacity=".5" stroke-width="1.3" stroke-dasharray="3 6" fill="none"><path d="M162 ${H * .58} C180 ${H * .5} 220 ${H * .5} 240 ${H * .57}"/></g>
${[0, 1, 2, 3].map(i => heart(200 + (i % 2 ? 22 : -20) * (1 + i * .2), H * (.34 - i * .05), 6 - i, '#E8735F', .55)).join('')}
${twinkles([[112, H * .28, 5], [296, H * .26, 4]], GOLD2, .6)}`,

  silhouette: (u, t, H, o) => `${landscape('수', u, H, 7)}
<circle cx="200" cy="${H * .46}" r="104" fill="url(#glow${u})"/>
<ellipse cx="200" cy="${H - 58}" rx="84" ry="12" fill="${t.a}" opacity=".18"/>
${silhouette(200, H * .46, 52, t, { animal: o.partnerAnimal || '', H, q: true, label: '?' })}
<g fill="${TONE[o.partnerEl]?.a2 || GOLD2}" opacity=".5">${[[126, H * .3, 4], [282, H * .28, 5], [116, H * .66, 3], [292, H * .68, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
<g stroke="${GOLD}" stroke-opacity=".3" fill="none"><path d="M136 ${H * .82} q64 18 128 0"/></g>`,

  profile: (u, t, H, o) => `${interior(t, u, H, { light: 'moon', warm: true })}
<defs><clipPath id="pf${u}"><rect x="22" y="24" width="92" height="112" rx="10"/></clipPath></defs>
<g transform="translate(70 ${(H * .13).toFixed(0)})">
<rect width="260" height="308" rx="18" fill="#0B111F" stroke="${GOLD}" stroke-opacity=".45"/>
<rect x="1" y="1" width="258" height="306" rx="17" fill="none" stroke="${t.a}" stroke-opacity=".18"/>
<rect x="22" y="24" width="92" height="112" rx="10" fill="${INK}" stroke="${t.a}" stroke-opacity=".3"/>
<g clip-path="url(#pf${u})"><rect x="22" y="24" width="92" height="112" fill="#070C16"/>
${bust(68, 82, 26, t, { animal: o.partnerAnimal || '', expr: 'closed', H: 136 })}
<rect x="22" y="24" width="92" height="112" fill="none" stroke="${GOLD}" stroke-opacity=".2"/></g>
<text x="130" y="48" font-size="12" fill="${GOLD}" font-family="'NoteSansKR',sans-serif" letter-spacing="2">DESTINY</text>
<text x="130" y="76" font-size="21" fill="${GOLD2}" font-family="'NoteSerifKR',serif">운명의 짝</text>
<text x="130" y="100" font-size="13" fill="${t.a2}" fill-opacity=".8" font-family="'NoteSansKR',sans-serif">${o.partnerEl || ''}의 결 · ${o.partnerAnimal || '?'}의 인상</text>
${[0, 1, 2].map(i => `<rect x="130" y="${114 + i * 14}" width="${92 - i * 18}" height="6" rx="3" fill="${GOLD2}" opacity="${.26 - i * .05}"/>`).join('')}
${[0, 1, 2, 3].map(i => `<rect x="22" y="${162 + i * 24}" width="${206 - i * 26}" height="8" rx="4" fill="${t.a2}" opacity=".2"/>`).join('')}
<g>${[0, 1, 2].map(i => `<rect x="${22 + i * 30}" y="266" width="22" height="20" rx="6" fill="${t.a}" opacity=".16" stroke="${GOLD}" stroke-opacity=".3"/>`).join('')}</g>
<g font-family="'NoteSerifKR',serif" font-size="12" fill="${GOLD2}" opacity=".55"><text x="164" y="282">FATE MATCH</text></g>
</g>`,

  thread: (u, t, H, o) => `${landscape('목', u, H, 8)}
<g fill="none" stroke="${GOLD}" stroke-opacity=".45" stroke-width="1.6">
<path d="M60 ${H * .3} C150 ${H * .1} 240 ${H * .7} 340 ${H * .36} C260 ${H * .5} 180 ${H * .2} 90 ${H * .62} C160 ${H * .8} 260 ${H * .3} 330 ${H * .66}"/>
<path d="M60 ${H * .42} C160 ${H * .2} 200 ${H * .8} 330 ${H * .44}"/>
</g>
${bust(200, H * .52, 34, t, { animal: o.animal, expr: 'sad', H })}
<g stroke="${t.a2}" stroke-opacity=".3" stroke-width="1.2" fill="none"><path d="M150 ${H * .34} q-16 -12 -30 -4"/><path d="M252 ${H * .6} q16 12 30 4"/></g>`,

  bond: (u, t, H, o) => `${landscape(o.el, u, H, 9)}
<circle cx="200" cy="${H * .46}" r="110" fill="url(#gold${u})"/>
${bust(132, H * .52, 34, t, { animal: o.animal, expr: 'smile', H })}
${bust(268, H * .52, 34, TONE[o.partnerEl] || t, { animal: o.partnerAnimal || '', expr: 'smile', H })}
<path d="M168 ${H * .5} q32 -26 64 0" stroke="${GOLD2}" stroke-opacity=".65" stroke-width="2" fill="none"/>
<g font-family="'NoteSerifKR',serif" font-size="20" fill="${GOLD2}" opacity=".75"><text x="200" y="${H * .32}" text-anchor="middle">合</text></g>
${twinkles([[100, H * .3, 5], [304, H * .3, 5], [200, H * .74, 4]], GOLD2, .6)}`,

  gate: (u, t, H, o) => `${landscape('화', u, H, 10)}
<g stroke="${GOLD}" stroke-opacity=".55" fill="none" stroke-width="3">
<path d="M120 ${H - 40} L120 ${H * .22} Q200 ${H * .1} 280 ${H * .22} L280 ${H - 40}"/>
<path d="M96 ${H * .26} Q200 ${H * .13} 304 ${H * .26}"/>
</g>
<rect x="120" y="${H * .22}" width="160" height="${H * .62}" fill="url(#gold${u})" opacity=".4"/>
${bust(200, H * .52, 32, t, { animal: o.animal, expr: 'wink', H })}
<g fill="none" stroke="${GOLD2}" stroke-opacity=".6"><circle cx="200" cy="${H * .32}" r="9"/><circle cx="200" cy="${H * .32}" r="13" opacity=".4"/></g>
${heart(252, H * .36, 8, '#E8735F', .55)}`,

  /* 3화 — 재물 */
  road: (u, t, H, o) => `${landscape('토', u, H, 11)}
<path d="M170 ${H} L192 ${H * .44} L208 ${H * .44} L230 ${H} Z" fill="${GOLD}" opacity=".22"/>
<path d="M186 ${H} L197 ${H * .44} M214 ${H} L203 ${H * .44}" stroke="${GOLD2}" stroke-opacity=".5" stroke-dasharray="8 10"/>
<circle cx="200" cy="${H * .4}" r="52" fill="url(#gold${u})"/>
${coins([[120, H * .86], [146, H * .86], [133, H * .8], [268, H * .9], [292, H * .9]], t)}
${bust(200, H * .58, 32, t, { animal: o.animal, expr: 'determined', H })}
${twinkles([[160, H * .34, 5], [246, H * .3, 4]], GOLD2, .6)}`,

  leak: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<g transform="translate(104 ${H * .32}) rotate(-6)">
<rect width="196" height="120" rx="14" fill="#1A1420" stroke="${GOLD}" stroke-opacity=".45"/>
<rect x="16" y="18" width="120" height="9" rx="4" fill="${GOLD2}" opacity=".28"/>
<rect x="16" y="38" width="86" height="7" rx="3" fill="${GOLD2}" opacity=".2"/>
<rect x="16" y="54" width="104" height="7" rx="3" fill="${GOLD2}" opacity=".2"/>
<path d="M150 96 q18 10 34 0 q-6 -12 -34 0" fill="${INK}" stroke="#E8735F" stroke-opacity=".5"/>
</g>
${coins([[150, H * .78, .8], [168, H * .86, .9], [142, H * .92, .7], [190, H * .94, .8], [210, H * .88, .6]], t)}
<g stroke="#E8735F" stroke-opacity=".4" stroke-width="1.2" fill="none"><path d="M160 ${H * .62} q6 20 -6 34"/></g>
${bust(304, H * .55, 34, t, { animal: o.animal, expr: 'shock', H })}`,

  vault: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<g>
<ellipse cx="200" cy="${H - 76}" rx="104" ry="16" fill="${t.a}" opacity=".18"/>
<path d="M118 ${H - 92} Q200 ${H - 20} 282 ${H - 92} Q200 ${H - 120} 118 ${H - 92} Z" fill="#151018" stroke="${GOLD}" stroke-opacity=".5"/>
<path d="M132 ${H - 96} Q200 ${H - 64} 268 ${H - 96}" fill="none" stroke="${GOLD2}" stroke-opacity=".3"/>
<g>${[[160, H - 108], [186, H - 114], [214, H - 112], [240, H - 106], [200, H - 122]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="16" ry="6" fill="${GOLD}" opacity=".8"/>`).join('')}</g>
</g>
<circle cx="200" cy="${H * .5}" r="76" fill="url(#gold${u})" opacity=".7"/>
${bust(200, H * .46, 30, t, { animal: o.animal, expr: 'smile', H: H - 96 })}
${twinkles([[128, H * .32, 5], [276, H * .3, 4]], GOLD2, .55)}`,

  trap: (u, t, H, o) => `${landscape('금', u, H, 12)}
<rect width="400" height="${H}" fill="#05070C" opacity=".35"/>
${bust(200, H * .46, 34, t, { animal: o.animal, expr: 'neutral', H })}
<g stroke="#E8735F" stroke-opacity=".5" fill="none" stroke-width="2"><path d="M120 ${H - 70} L200 ${H - 46} L280 ${H - 70}"/><path d="M140 ${H - 58} L128 ${H - 94} M170 ${H - 52} L164 ${H - 96} M200 ${H - 46} L200 ${H - 100} M230 ${H - 52} L236 ${H - 96} M260 ${H - 60} L272 ${H - 94}"/></g>
<g fill="#E8735F" opacity=".5" font-family="'NoteSansKR',sans-serif" font-size="12"><text x="286" y="${H * .3}">위험</text></g>
${rain(21, H, t, .2)}`,

  /* 4화 — 직장 */
  office: (u, t, H, o) => `${interior(t, u, H, { light: 'moon' })}
<g stroke="${t.a}" stroke-opacity=".2">${[0, 1, 2].map(i => `<rect x="${40 + i * 44}" y="${H * .3}" width="26" height="20" fill="${t.a}" opacity=".06"/><rect x="${300 + (i % 2) * 44}" y="${H * .36 + i * 10}" width="26" height="20" fill="${t.a}" opacity=".06"/>`).join('')}</g>
<rect x="108" y="${H - 150}" width="184" height="14" rx="6" fill="#12161F" stroke="${t.a}" stroke-opacity=".25"/>
<rect x="150" y="${H - 208}" width="100" height="62" rx="6" fill="#0B1220" stroke="${t.a}" stroke-opacity=".3"/>
<rect x="158" y="${H - 200}" width="84" height="44" rx="3" fill="${t.a}" opacity=".08"/>
<rect x="192" y="${H - 146}" width="16" height="16" fill="#12161F"/>
${bust(96, H * .5, 32, t, { animal: o.animal, expr: 'determined', H })}`,

  stage: (u, t, H, o) => `${landscape('화', u, H, 13)}
<path d="M250 0 L196 ${H} L372 ${H} L400 0 Z" fill="url(#beam${u})" opacity=".75"/>
<circle cx="196" cy="${H * .44}" r="86" fill="url(#gold${u})"/>
<g opacity=".5">${[[62, H - 26, 15], [104, H - 18, 17], [292, H - 18, 17], [336, H - 26, 15]].map(([x, y, r]) => silhouette(x, y - r, r, t, { H })).join('')}</g>
${bust(196, H * .44, 32, t, { animal: o.animal, expr: 'smile', H: H - 34 })}
<g stroke="${GOLD2}" stroke-opacity=".55" stroke-width="1.6" fill="none"><path d="M300 ${H - 30} v-96"/><ellipse cx="300" cy="${H - 132}" rx="9" ry="12"/></g>
<g stroke="${GOLD2}" stroke-opacity=".4" fill="none"><path d="M150 ${H - 64} h120"/><path d="M164 ${H - 64} v8 M186 ${H - 64} v8 M208 ${H - 64} v8 M230 ${H - 64} v8 M252 ${H - 64} v8"/></g>
<g fill="${GOLD2}" opacity=".6">${[[120, H * .26, 5], [292, H * .22, 6], [150, H * .78, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`,

  boss: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<rect x="120" y="${H * .16}" width="160" height="${H * .66}" rx="6" fill="#0A0F1A" stroke="${GOLD}" stroke-opacity=".45"/>
<rect x="132" y="${H * .18}" width="136" height="${H * .62}" rx="4" fill="${t.a}" opacity=".06"/>
<circle cx="262" cy="${H * .5}" r="4" fill="${GOLD}" opacity=".7"/>
<path d="M120 ${H * .16} L280 ${H * .82}" stroke="${GOLD2}" stroke-opacity=".12"/>
${bust(88, H * .56, 32, t, { animal: o.animal, expr: 'neutral', H })}
<g stroke="${t.a2}" stroke-opacity=".3" stroke-width="1.2" fill="none"><path d="M136 ${H * .3} q-14 -8 -28 0"/><path d="M136 ${H * .36} q-10 -6 -20 0"/></g>`,

  team: (u, t, H, o) => `${interior(t, u, H, { light: 'moon' })}
<circle cx="200" cy="${H * .5}" r="110" fill="url(#glow${u})" opacity=".8"/>
${silhouette(84, H * .58, 26, t, { H })}
${silhouette(316, H * .58, 26, t, { H })}
${bust(200, H * .48, 40, t, { animal: o.animal, expr: 'smile', H })}
<g stroke="${GOLD}" stroke-opacity=".3" fill="none"><path d="M116 ${H * .6} q84 30 168 0"/></g>
${twinkles([[140, H * .28, 4], [262, H * .26, 4]], GOLD2, .5)}`,

  cross: (u, t, H, o) => `${landscape('목', u, H, 14)}
<g stroke="${GOLD}" stroke-opacity=".45" fill="none" stroke-width="2">
<path d="M200 ${H - 40} L200 ${H * .62} L92 ${H * .24}"/><path d="M200 ${H * .62} L312 ${H * .24}"/>
</g>
<path d="M200 ${H - 40} L200 ${H * .62} L312 ${H * .24}" stroke="${GOLD2}" stroke-opacity=".55" stroke-dasharray="6 8"/>
${bust(200, H * .6, 30, t, { animal: o.animal, expr: 'determined', H })}
<g font-family="'NoteSansKR',sans-serif" font-size="11" fill="${GOLD2}" opacity=".55"><text x="70" y="${H * .2}">남는다</text><text x="300" y="${H * .2}">떠난다</text></g>`,

  /* 5화 — 건강·개운 */
  health: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp' })}
<g stroke="${t.a2}" stroke-opacity=".45" fill="none" stroke-width="1.6">
<path d="M36 ${H * .34} h48 l12 -26 l16 52 l14 -34 l10 18 h40 l14 -22 l14 44 l12 -26 h60 l16 30 l14 -48 l12 30 h64"/>
</g>
<rect x="152" y="${H * .52}" width="42" height="70" rx="7" fill="#0F1726" stroke="${t.a}" stroke-opacity=".35"/>
<rect x="164" y="${H * .48}" width="18" height="12" rx="3" fill="${GOLD}" opacity=".5"/>
<rect x="206" y="${H * .6}" width="42" height="62" rx="7" fill="#0F1726" stroke="${t.a}" stroke-opacity=".35"/>
<rect x="218" y="${H * .56}" width="18" height="12" rx="3" fill="${GOLD}" opacity=".35"/>
<circle cx="300" cy="${H * .3}" r="22" fill="#E8735F" opacity=".14"/>
<text x="300" y="${H * .32}" text-anchor="middle" font-size="18" fill="#E8735F" opacity=".8" font-family="'NoteSerifKR',serif">!</text>
${bust(96, H * .52, 32, t, { animal: o.animal, expr: 'sad', H })}`,

  rest: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<path d="M120 ${H * .14} L360 ${H * .14} L300 ${H} L60 ${H} Z" fill="url(#beam${u})" opacity=".7"/>
<ellipse cx="200" cy="${H - 70}" rx="86" ry="20" fill="${t.a}" opacity=".14"/>
<rect x="154" y="${H - 116}" width="92" height="42" rx="16" fill="#171320" stroke="${GOLD}" stroke-opacity=".3"/>
${bust(200, H * .46, 32, t, { animal: o.animal, expr: 'closed', H: H - 116 })}
<g stroke="${GOLD2}" stroke-opacity=".5" fill="none"><path d="M92 ${H * .3} q-8 16 4 26 q10 -12 4 -26"/></g>
${twinkles([[300, H * .3, 4], [112, H * .2, 3]], GOLD2, .4)}`,

  talisman: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<circle cx="200" cy="${H * .44}" r="120" fill="url(#gold${u})"/>
<g>${[0, 1, 2, 3, 4, 5].map(i => {
    const a = (-90 + i * 60) * Math.PI / 180;
    const x = 200 + Math.cos(a) * 88, y = H * .44 + Math.sin(a) * 88;
    return `<rect x="${x - 15}" y="${y - 22}" width="30" height="44" rx="4" fill="#F1E3C2" opacity=".82" stroke="${GOLD}" stroke-opacity=".7" transform="rotate(${i * 12 - 30} ${x} ${y})"/>
      <text x="${x}" y="${y + 6}" text-anchor="middle" font-size="15" fill="#7B2E22" opacity=".85" font-family="'NoteSerifKR',serif" transform="rotate(${i * 12 - 30} ${x} ${y})">${['運', '福', '財', '緣', '健', '和'][i]}</text>`;
  }).join('')}</g>
${bust(200, H * .58, 30, t, { animal: o.animal, expr: 'smile', H })}
${twinkles([[100, H * .3, 5], [302, H * .3, 5], [200, H * .14, 4]], GOLD2, .6)}`,

  routine: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<path d="M120 ${H * .1} L380 ${H * .1} L300 ${H} L40 ${H} Z" fill="url(#beam${u})" opacity=".8"/>
<circle cx="252" cy="${H * .3}" r="42" fill="${GOLD2}" opacity=".16"/>
<g stroke="${GOLD}" stroke-opacity=".5" fill="none"><circle cx="96" cy="${H - 108}" r="26"/><path d="M96 ${H - 132} v6 M96 ${H - 84} v6 M68 ${H - 108} h6 M118 ${H - 108} h6"/></g>
${bust(200, H * .5, 34, t, { animal: o.animal, expr: 'smile', H })}
<g>${[[140, H - 60], [260, H - 56]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="7" fill="${t.a}" opacity=".18"/>`).join('')}</g>`,

  /* 6화 — 대운 */
  river: (u, t, H, o) => `${landscape('수', u, H, 15)}
<circle cx="300" cy="${H * .2}" r="30" fill="#DCE7FF" opacity=".7"/>
<g fill="none" stroke="${GOLD}" stroke-opacity=".4" stroke-width="1.4">
<path d="M0 ${H * .62} q60 -18 120 0 t120 0 t120 0 t80 0"/>
<path d="M0 ${H * .72} q70 -20 140 0 t140 0 t120 0"/>
</g>
<g>${[0, 1, 2, 3, 4].map(i => `<rect x="${56 + i * 66}" y="${H * .34 + (i % 2) * 10}" width="46" height="32" rx="7" fill="${INK}" fill-opacity=".62" stroke="${GOLD}" stroke-opacity=".32"/>
  <text x="${79 + i * 66}" y="${H * .34 + 23 + (i % 2) * 10}" text-anchor="middle" font-size="12" fill="${GOLD2}" opacity=".8" font-family="'NoteSansKR',sans-serif">${(o.marks && o.marks[i]) || ''}살</text>`).join('')}</g>
${bust(200, H * .56, 30, t, { animal: o.animal, expr: 'neutral', H })}
${twinkles([[90, H * .2, 4], [220, H * .16, 5]], GOLD2, .4)}`,

  clock: (u, t, H, o) => `${landscape(o.el, u, H, 16)}
<circle cx="200" cy="${H * .44}" r="96" fill="url(#glow${u})"/>
<g stroke="${GOLD}" stroke-opacity=".5" fill="none">
<circle cx="200" cy="${H * .44}" r="72"/><circle cx="200" cy="${H * .44}" r="60" stroke-opacity=".2"/>
<path d="M200 ${H * .44} v-46" stroke="${GOLD2}" stroke-width="2"/><path d="M200 ${H * .44} l34 22" stroke="${GOLD2}" stroke-width="1.6"/>
</g>
<g fill="${GOLD2}" opacity=".5">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => {
    const a = (i * 30 - 90) * Math.PI / 180;
    return `<circle cx="${200 + Math.cos(a) * 66}" cy="${H * .44 + Math.sin(a) * 66}" r="${i % 3 === 0 ? 2.4 : 1.4}"/>`;
  }).join('')}</g>
${bust(200, H * .74, 26, t, { animal: o.animal, expr: 'determined', H: H - 10 })}`,

  film: (u, t, H, o) => `${landscape(o.el, u, H, 17)}
${Array.from({ length: 16 }, (_, i) => `<rect x="${6 + i * 26}" y="8" width="12" height="7" rx="2" fill="${INK}" stroke="${GOLD}" stroke-opacity=".22"/><rect x="${6 + i * 26}" y="${H - 15}" width="12" height="7" rx="2" fill="${INK}" stroke="${GOLD}" stroke-opacity=".22"/>`).join('')}
<path d="M150 ${H} L74 0 L326 0 L250 ${H} Z" fill="url(#gold${u})" opacity=".6"/>
<circle cx="200" cy="${H * .5}" r="58" fill="${INK}" fill-opacity=".85" stroke="${GOLD}" stroke-opacity=".55"/>
<circle cx="200" cy="${H * .5}" r="58" fill="url(#gold${u})" opacity=".5"/>
<path d="M188 ${H * .5 - 18} L218 ${H * .5} L188 ${H * .5 + 18} Z" fill="${GOLD2}" opacity=".92"/>
<text x="200" y="${H * .24}" text-anchor="middle" font-family="'NoteSerifKR',serif" font-size="42" fill="${GOLD2}" fill-opacity=".92" letter-spacing="3">2027</text>
<text x="200" y="${H * .88}" text-anchor="middle" font-family="'NoteSerifKR',serif" font-size="22" fill="${GOLD2}" fill-opacity=".8" letter-spacing="6">${o.gz || ''}</text>`,

  teaser: (u, t, H, o) => `${interior(t, u, H, { light: 'moon' })}
<rect width="400" height="${H}" fill="#04060B"/>
<path d="M0 ${H * .7} L400 ${H * .7} L400 ${H} L0 ${H} Z" fill="#080B13"/>
<g opacity=".8"><circle cx="200" cy="${H * .42}" r="74" fill="url(#glow${u})"/></g>
${bust(200, H * .5, 40, t, { animal: o.animal, expr: 'smug', H, faded: true })}
<g font-family="'NoteSerifKR',serif" fill="${GOLD2}" opacity=".85"><text x="200" y="${H * .16}" text-anchor="middle" font-size="17" letter-spacing="6">다음 화</text></g>
<g stroke="${GOLD}" stroke-opacity=".4" fill="none"><path d="M120 ${H * .2} h160"/></g>
<text x="200" y="${H * .86}" text-anchor="middle" font-size="30" fill="${GOLD}" opacity=".85" font-family="'NoteSerifKR',serif">🔒</text>`,

  coin: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<circle cx="200" cy="${H * .42}" r="104" fill="url(#gold${u})"/>
${coins([[150, H * .66], [176, H * .62], [202, H * .6], [228, H * .63], [252, H * .68], [186, H * .72], [216, H * .74]], t)}
<g>${[0, 1, 2, 3, 4].map(i => `<rect x="${92 + i * 46}" y="${H * .78 - i * 14}" width="18" height="${i * 14 + 16}" rx="4" fill="${GOLD}" opacity=".25" stroke="${GOLD2}" stroke-opacity=".3"/>`).join('')}</g>
${bust(200, H * .38, 28, t, { animal: o.animal, expr: 'smile', H: H * .55 })}`,

  moon: (u, t, H, o) => `${landscape(o.el, u, H, 18)}
<circle cx="200" cy="${H * .34}" r="60" fill="#EFE7D2" opacity=".9"/>
<circle cx="182" cy="${H * .32}" r="10" fill="${t.a}" opacity=".12"/>
<circle cx="216" cy="${H * .38}" r="14" fill="${t.a}" opacity=".1"/>
${bust(200, H * .62, 34, t, { animal: o.animal, expr: 'smile', H })}
${stars(.7)}`,

  rainWindow: (u, t, H, o) => `${interior(t, u, H, { light: 'moon' })}
${rain(33, H, t, .28)}
${bust(200, H * .56, 38, t, { animal: o.animal, expr: 'sad', H })}
<g stroke="${t.a2}" stroke-opacity=".18" fill="none"><path d="M244 ${H * .18} q10 20 0 40"/><path d="M268 ${H * .22} q12 24 0 48"/></g>`,

  handshake: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<circle cx="200" cy="${H * .46}" r="100" fill="url(#gold${u})"/>
<g stroke="${GOLD2}" stroke-opacity=".7" fill="none" stroke-width="3">
<path d="M110 ${H * .58} q34 -30 74 -6"/><path d="M290 ${H * .58} q-34 -30 -74 -6"/>
</g>
${bust(96, H * .5, 28, t, { animal: o.animal, expr: 'smile', H })}
${silhouette(304, H * .5, 28, t, { H })}
${twinkles([[200, H * .32, 6]], GOLD2, .7)}`,

  stairs: (u, t, H, o) => `${interior(t, u, H, { light: 'moon' })}
<g fill="${t.a}" fill-opacity=".1" stroke="${GOLD}" stroke-opacity=".3">${[0, 1, 2, 3, 4].map(i => `<rect x="${40 + i * 30}" y="${H - 90 - i * 36}" width="${326 - i * 60}" height="${24 + i * 8}"/>`).join('')}</g>
${bust(200, H * .46, 28, t, { animal: o.animal, expr: 'determined', H })}
<g stroke="${GOLD2}" stroke-opacity=".5" fill="none"><path d="M200 ${H * .6} v${H * .16}"/><path d="M188 ${H * .72} l12 12 l12 -12"/></g>`,

  mirrorCracked: (u, t, H, o) => `${interior(t, u, H, { light: 'moon' })}
<rect x="104" y="${H * .14}" width="192" height="${H * .7}" rx="18" fill="#0A1220" stroke="${GOLD}" stroke-opacity=".5"/>
${silhouette(200, H * .42, 46, t, { animal: o.animal, H: H * .14 + H * .7 })}
${cracks('#9FB6E8')}
${rain(45, H, t, .18)}`,

  spark: (u, t, H, o) => `${landscape(o.el, u, H, 19)}
<circle cx="200" cy="${H * .44}" r="70" fill="url(#gold${u})"/>
${[0, 1, 2, 3, 4, 5, 6, 7].map(i => {
    const a = i * Math.PI / 4;
    return `<path d="M${200 + Math.cos(a) * 60} ${H * .44 + Math.sin(a) * 60} L${200 + Math.cos(a) * (96 + (i % 3) * 12)} ${H * .44 + Math.sin(a) * (96 + (i % 3) * 12)}" stroke="${GOLD2}" stroke-opacity=".45" stroke-width="2"/>`;
  }).join('')}
${bust(200, H * .52, 34, t, { animal: o.animal, expr: 'determined', H })}
${twinkles([[200, H * .22, 6], [120, H * .4, 4], [282, H * .38, 4]], GOLD2, .6)}`,

  window: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<path d="M0 ${H * .8} L400 ${H * .8} L400 ${H} L0 ${H} Z" fill="${INK}" opacity=".8"/>
${bust(200, H * .56, 36, t, { animal: o.animal, expr: 'closed', H })}
${twinkles([[180, H * .3, 4], [226, H * .26, 3]], GOLD2, .5)}`,

  empty: (u, t, H, o) => `${landscape(o.el, u, H, 20)}
<circle cx="200" cy="${H * .42}" r="88" fill="url(#glow${u})"/>
${bust(200, H * .54, 36, t, { animal: o.animal, expr: 'neutral', H })}
${stars(.6)}`,

  crowdUp: (u, t, H, o) => `${interior(t, u, H, { light: 'moon', warm: true })}
<g opacity=".45">${[[46, H * .66], [90, H * .74], [310, H * .7], [356, H * .76]].map(([x, y], i) => silhouette(x, y - 18, 18 + i * 2, t, { H })).join('')}</g>
<circle cx="200" cy="${H * .4}" r="96" fill="url(#gold${u})"/>
${bust(200, H * .52, 42, t, { animal: o.animal, expr: 'smile', H })}
<g fill="${GOLD2}" opacity=".45" font-family="'NoteSansKR',sans-serif" font-size="10"><text x="290" y="${H * .28}">"역시"</text><text x="60" y="${H * .24}">"대단해"</text></g>`,

  plant: (u, t, H, o) => `${interior(t, u, H, { light: 'lamp', warm: true })}
<g stroke="${TONE.목.a}" fill="none" stroke-opacity=".7">
<path d="M200 ${H - 60} q-4 -80 -22 -120"/><path d="M200 ${H - 60} q6 -70 24 -104"/>
<g fill="${TONE.목.a}" fill-opacity=".25"><ellipse cx="170" cy="${H - 168}" rx="20" ry="9" transform="rotate(-28 170 ${H - 168})"/><ellipse cx="232" cy="${H - 156}" rx="22" ry="10" transform="rotate(24 232 ${H - 156})"/><ellipse cx="186" cy="${H - 204}" rx="16" ry="8" transform="rotate(-10 186 ${H - 204})"/></g>
</g>
<path d="M162 ${H - 62} h76 l-10 40 h-56 Z" fill="#171320" stroke="${GOLD}" stroke-opacity=".3"/>
${bust(300, H * .5, 30, t, { animal: o.animal, expr: 'smile', H })}
${twinkles([[152, H * .28, 4]], GOLD2, .4)}`
};

/* uid 없이 그리는 bust 내부 glow 참조 제거용 래퍼 */
function safeScene(fn) { return fn; }

/**
 * 장면 생성
 * @param {string} key SCENES 키
 * @param {object} ctx {uid, el, animal, H, expr, ...}
 */
export function buildArt(key, ctx) {
  const { uid = 'a0', el = '수', animal = '', H = 460, tone } = ctx;
  const t = tone ? { ...TONE[el], ...tone } : TONE[el];
  const fn = SCENES[key] || SCENES.empty;
  const body = fn(uid, t, H, { ...ctx, el });
  return frame(uid, t, H, body, { vignette: true });
}

export const SCENE_KEYS = Object.keys(SCENES);
export const HEIGHTS = { wide: 250, mid: 340, tall: 460 };
