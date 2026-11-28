/**
 * saju-webtoon.js — "내 사주 4컷 웹툰"
 * 원국(일간·일지·십성·신강약·대운·2027 세운)을 이야기 4컷으로 풀고,
 * 각 컷마다 오행 색감의 커스텀 SVG 일러스트 + 말풍선 대사를 붙입니다.
 * 같은 사주면 같은 그림·같은 대사가 나오도록 시드를 고정했습니다.
 */
import { ILJU, STEMS, BRANCHES, SIPSUNG } from './saju-data.js';
import { GAN_KOR, ZHI_KOR, GAN_EL, seededRandom, hashStr } from './saju-engine.js';
import { SIPSUNG_FLOW, DAEUN_FLOW, josa } from './saju-text.js';
import { ILGAN_DEEP, BRANCH_DEEP } from './saju-deep-data.js';

/* ---------------- 팔레트 ---------------- */
const TONE = {
  목: { a: '#5FBF8B', a2: '#BCEFD4', sky1: '#07130F', sky2: '#0E2A22', glow: '#2E7A57' },
  화: { a: '#E8735F', a2: '#FFC4B2', sky1: '#150809', sky2: '#35131A', glow: '#8E4034' },
  토: { a: '#DDB25A', a2: '#F8E4B4', sky1: '#120E07', sky2: '#2A1F10', glow: '#7A5A24' },
  금: { a: '#C9CFDB', a2: '#F4F7FC', sky1: '#0A0D12', sky2: '#1E2530', glow: '#5B6472' },
  수: { a: '#6C8FE0', a2: '#C3D6FF', sky1: '#060B16', sky2: '#0D1D36', glow: '#2E4F8E' }
};

const STARS = [
  [24, 28, 1], [52, 46, .8], [88, 22, 1.2], [130, 40, .7], [172, 18, 1],
  [214, 34, .8], [252, 20, 1.1], [300, 44, .7], [340, 26, 1], [372, 52, .8],
  [64, 70, .6], [196, 66, .9], [286, 72, .6], [356, 84, .7], [108, 58, .8]
];

/* ---------------- SVG 조각 ---------------- */
function stars(op = 1) {
  return STARS.map(([x, y, r], i) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#F6E7C1" opacity="${((0.14 + (i % 4) * 0.1) * op).toFixed(2)}"/>`).join('');
}

function pine(x, y, h, c) {
  return `<path d="M${x} ${y - h} L${x + h * .3} ${y - h * .58} L${x + h * .15} ${y - h * .58} L${x + h * .42} ${y - h * .26} L${x + h * .07} ${y} L${x - h * .07} ${y} L${x - h * .42} ${y - h * .26} L${x - h * .15} ${y - h * .58} L${x - h * .3} ${y - h * .58} Z" fill="${c}"/>`;
}

function frame(uid, t, body) {
  return `<svg class="toon-svg" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="사주 웹툰 일러스트">
<defs>
<linearGradient id="sky${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.sky1}"/><stop offset="1" stop-color="${t.sky2}"/></linearGradient>
<radialGradient id="glow${uid}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${t.glow}" stop-opacity=".62"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
<linearGradient id="floor${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070C" stop-opacity="0"/><stop offset="1" stop-color="#05070C" stop-opacity=".85"/></linearGradient>
</defs>
<rect width="400" height="250" fill="url(#sky${uid})"/>
${body}
<rect y="188" width="400" height="62" fill="url(#floor${uid})" opacity=".85"/>
</svg>`;
}

/** 오행별 배경 풍경 */
function scenery(el, uid) {
  const t = TONE[el];
  if (el === '목') {
    return `${stars(.6)}<circle cx="316" cy="46" r="104" fill="url(#glow${uid})"/>
<path d="M0 204 C62 186 118 200 176 191 C246 181 322 199 400 185 L400 250 L0 250Z" fill="#09150F"/>
<path d="M0 222 C84 210 152 226 224 217 C304 208 362 223 400 215 L400 250 L0 250Z" fill="#060D0A"/>
${pine(40, 224, 66, '#0C2018')}${pine(74, 226, 98, '#0E2419')}${pine(112, 224, 56, '#0B1D15')}${pine(352, 222, 70, '#0C2018')}
<g opacity=".55" fill="${t.a}">${[[48, 150, -18], [96, 132, 12], [332, 140, 24], [366, 168, -8], [148, 118, 6]]
      .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="2.6" transform="rotate(${r} ${x} ${y})"/>`).join('')}</g>`;
  }
  if (el === '화') {
    return `${stars(.35)}<circle cx="300" cy="74" r="132" fill="url(#glow${uid})"/>
<circle cx="300" cy="74" r="33" fill="#F6B29C" opacity=".95"/>
<circle cx="300" cy="74" r="47" fill="none" stroke="${t.a}" stroke-opacity=".4"/>
<circle cx="300" cy="74" r="64" fill="none" stroke="${t.a}" stroke-opacity=".16"/>
<path d="M0 198 C78 184 140 202 210 193 C292 182 350 200 400 189 L400 250 L0 250Z" fill="#190A0C"/>
<path d="M0 216 C92 205 162 221 242 213 C322 205 372 217 400 211 L400 250 L0 250Z" fill="#0E0608"/>
<g fill="${t.a}" opacity=".6">${[[70, 164, 1.6], [116, 130, 1.2], [168, 152, 1.4], [340, 158, 1.3], [372, 120, 1.1]]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
  }
  if (el === '토') {
    return `${stars(.5)}<circle cx="86" cy="52" r="96" fill="url(#glow${uid})"/>
<path d="M-12 250 L78 126 L150 208 L208 116 L302 250 Z" fill="#18130A" stroke="#3C2E14" stroke-width="1"/>
<path d="M176 250 L272 148 L342 214 L400 166 L400 250 Z" fill="#100D06" stroke="#33280F" stroke-width="1"/>
<path d="M0 232 C90 222 160 238 240 230 C320 222 370 234 400 228 L400 250 L0 250Z" fill="#0B0904"/>`;
  }
  if (el === '금') {
    return `${stars(.8)}<circle cx="318" cy="52" r="30" fill="#E6ECF7" opacity=".9"/>
<circle cx="318" cy="52" r="46" fill="none" stroke="${t.a}" stroke-opacity=".22"/>
<circle cx="318" cy="52" r="94" fill="url(#glow${uid})"/>
<path d="M18 250 L84 122 L146 250 Z" fill="#12161E" stroke="${t.a}" stroke-opacity=".28"/>
<path d="M120 250 L188 154 L252 250 Z" fill="#0E1219" stroke="${t.a}" stroke-opacity=".2"/>
<path d="M232 250 L302 96 L372 250 Z" fill="#141922" stroke="${t.a}" stroke-opacity=".3"/>
<path d="M0 236 C90 226 170 240 250 232 C330 224 376 236 400 231 L400 250 L0 250Z" fill="#080B11"/>`;
  }
  return `${stars(.9)}<circle cx="298" cy="58" r="30" fill="#DCE7FF" opacity=".92"/>
<circle cx="298" cy="58" r="118" fill="url(#glow${uid})"/>
<ellipse cx="298" cy="212" rx="46" ry="8" fill="${t.a}" opacity=".25"/>
<g stroke="${t.a}" fill="none" stroke-linecap="round">
<path d="M0 200 q26 -9 52 0 t52 0 t52 0 t52 0 t52 0 t52 0 t52 0" stroke-opacity=".3"/>
<path d="M0 216 q30 -10 60 0 t60 0 t60 0 t60 0 t60 0 t60 0" stroke-opacity=".22"/>
<path d="M0 232 q34 -11 68 0 t68 0 t68 0 t68 0 t68 0" stroke-opacity=".15"/>
</g>`;
}

/** 12지지 동물 귀·뿔 실루엣 */
function ears(animal, cx, cy, r, t, faded) {
  const g = `fill="#080B12" stroke="${t.a}" stroke-opacity="${faded ? .45 : .78}" stroke-width="1.6" stroke-linejoin="round"`;
  const s = r, y = cy - s;
  switch (animal) {
    case '쥐':
      return `<circle cx="${cx - s * .72}" cy="${y - s * .1}" r="${s * .36}" ${g}/><circle cx="${cx + s * .72}" cy="${y - s * .1}" r="${s * .36}" ${g}/><path d="M${cx + s * 1.35} ${cy + s * .85} q${s * .95} ${s * .45} ${s * .35} ${-s * .55}" fill="none" stroke="${t.a}" stroke-opacity=".45" stroke-width="2.2"/>`;
    case '소':
      return `<path d="M${cx - s * .7} ${y + s * .05} C${cx - s * 1.3} ${y - s * .25} ${cx - s * 1.36} ${y - s * .85} ${cx - s * 1.02} ${y - s * 1.05}" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .4 : .8}" stroke-width="${s * .16}" stroke-linecap="round"/><path d="M${cx + s * .7} ${y + s * .05} C${cx + s * 1.3} ${y - s * .25} ${cx + s * 1.36} ${y - s * .85} ${cx + s * 1.02} ${y - s * 1.05}" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .4 : .8}" stroke-width="${s * .16}" stroke-linecap="round"/>`;
    case '호랑이':
      return `<circle cx="${cx - s * .58}" cy="${y + s * .02}" r="${s * .28}" ${g}/><circle cx="${cx + s * .58}" cy="${y + s * .02}" r="${s * .28}" ${g}/><g stroke="${t.a}" stroke-opacity=".5" stroke-width="${s * .07}" stroke-linecap="round"><path d="M${cx} ${y + s * .3} v${s * .24}"/><path d="M${cx - s * .22} ${y + s * .34} v${s * .18}"/><path d="M${cx + s * .22} ${y + s * .34} v${s * .18}"/></g>`;
    case '토끼':
      return `<ellipse cx="${cx - s * .34}" cy="${y - s * .5}" rx="${s * .21}" ry="${s * .62}" transform="rotate(-10 ${cx - s * .34} ${y - s * .5})" ${g}/><ellipse cx="${cx + s * .34}" cy="${y - s * .5}" rx="${s * .21}" ry="${s * .62}" transform="rotate(10 ${cx + s * .34} ${y - s * .5})" ${g}/>`;
    case '용':
      return `<path d="M${cx - s * .55} ${y + s * .1} C${cx - s * .95} ${y - s * .45} ${cx - s * .55} ${y - s * .9} ${cx - s * 1.05} ${y - s * 1.15}" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .4 : .8}" stroke-width="${s * .12}" stroke-linecap="round"/><path d="M${cx + s * .55} ${y + s * .1} C${cx + s * .95} ${y - s * .45} ${cx + s * .55} ${y - s * .9} ${cx + s * 1.05} ${y - s * 1.15}" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .4 : .8}" stroke-width="${s * .12}" stroke-linecap="round"/><g stroke="${t.a}" stroke-opacity=".4" stroke-width="${s * .06}"><path d="M${cx + s * .5} ${cy + s * .35} l${s * .5} ${s * .1}"/><path d="M${cx - s * .5} ${cy + s * .35} l${-s * .5} ${s * .1}"/></g>`;
    case '뱀':
      return `<path d="M${cx} ${y + s * .02} C${cx - s * 1.22} ${y + s * .12} ${cx - s * 1.4} ${cy + s * .55} ${cx - s * 1.18} ${cy + s * .95} C${cx - s * .96} ${cy + s * 1.3} ${cx - s * .42} ${cy + s * 1.38} ${cx} ${cy + s * 1.32} C${cx + s * .42} ${cy + s * 1.38} ${cx + s * .96} ${cy + s * 1.3} ${cx + s * 1.18} ${cy + s * .95} C${cx + s * 1.4} ${cy + s * .55} ${cx + s * 1.22} ${y + s * .12} ${cx} ${y + s * .02} Z" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .35 : .6}" stroke-width="${s * .09}" stroke-linejoin="round"/>`;
    case '말':
      return `<path d="M${cx - s * .5} ${y + s * .12} L${cx - s * .62} ${y - s * .46} L${cx - s * .22} ${y + s * .02} Z" ${g}/><path d="M${cx + s * .5} ${y + s * .12} L${cx + s * .62} ${y - s * .46} L${cx + s * .22} ${y + s * .02} Z" ${g}/><path d="M${cx + s * .38} ${y - s * .02} q${s * .5} ${s * .1} ${s * .62} ${s * .62}" fill="none" stroke="${t.a}" stroke-opacity=".45" stroke-width="${s * .11}" stroke-linecap="round"/>`;
    case '양': {
      const horn = `<path d="M${cx - s * .46} ${y + s * .22} a${s * .32} ${s * .32} 0 1 1 ${s * .06} ${-s * .44}" fill="none" stroke="${t.a}" stroke-opacity="${faded ? .4 : .8}" stroke-width="${s * .16}" stroke-linecap="round"/>`;
      return horn + `<g transform="translate(${cx * 2} 0) scale(-1 1)">${horn}</g>`;
    }
    case '원숭이':
      return `<circle cx="${cx - s * 1.02}" cy="${cy - s * .05}" r="${s * .38}" ${g}/><circle cx="${cx + s * 1.02}" cy="${cy - s * .05}" r="${s * .38}" ${g}/>`;
    case '닭':
      return `<circle cx="${cx - s * .18}" cy="${y + s * .06}" r="${s * .14}" ${g}/><circle cx="${cx}" cy="${y - s * .02}" r="${s * .16}" ${g}/><circle cx="${cx + s * .18}" cy="${y + s * .06}" r="${s * .14}" ${g}/><path d="M${cx} ${cy + s * .3} l${s * .22} ${s * .1} l${-s * .22} ${s * .1} z" fill="${t.a}" fill-opacity=".7"/>`;
    case '개': {
      const ear = `<ellipse cx="${cx - s * .72}" cy="${cy - s * .46}" rx="${s * .23}" ry="${s * .45}" transform="rotate(20 ${cx - s * .72} ${cy - s * .46})" ${g}/>`;
      return ear + `<g transform="translate(${cx * 2} 0) scale(-1 1)">${ear}</g>`;
    }
    case '돼지':
      return `<path d="M${cx - s * .62} ${y + s * .06} L${cx - s * .78} ${y - s * .3} L${cx - s * .34} ${y - s * .04} Z" ${g}/><path d="M${cx + s * .62} ${y + s * .06} L${cx + s * .78} ${y - s * .3} L${cx + s * .34} ${y - s * .04} Z" ${g}/><ellipse cx="${cx}" cy="${cy + s * .34}" rx="${s * .3}" ry="${s * .2}" fill="${t.a}" fill-opacity=".22" stroke="${t.a}" stroke-opacity=".5"/><circle cx="${cx - s * .1}" cy="${cy + s * .34}" r="${s * .04}" fill="${t.a2}"/><circle cx="${cx + s * .1}" cy="${cy + s * .34}" r="${s * .04}" fill="${t.a2}"/>`;
    default:
      return '';
  }
}

/** 웹툰 캐릭터(흉상) — 동물 귀·표정 포함 */
function bust(cx, cy, r, t, opt = {}) {
  const { animal = '', faded = false, face = true } = opt;
  const op = faded ? .4 : 1;
  const dash = faded ? ' stroke-dasharray="4 6"' : '';
  const stroke = `stroke="${t.a}" stroke-opacity="${faded ? .5 : .85}"${dash}`;
  const eye = `fill="none" stroke="${t.a2}" stroke-opacity="${faded ? .45 : .95}" stroke-width="${(r * .08).toFixed(2)}" stroke-linecap="round"`;
  return `<g opacity="${op}">
<path d="M${cx - r * 1.9} 252 C${cx - r * 1.82} ${cy + r * 1.85} ${cx - r * 1.05} ${cy + r * .98} ${cx} ${cy + r * .98} C${cx + r * 1.05} ${cy + r * .98} ${cx + r * 1.82} ${cy + r * 1.85} ${cx + r * 1.9} 252 Z" fill="#080B12" ${stroke} stroke-width="1.4"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="#080B12" ${stroke} stroke-width="1.8"/>
${ears(animal, cx, cy, r, t, faded)}
${face ? `<path d="M${cx - r * .45} ${cy} q${r * .2} ${r * .22} ${r * .4} 0" ${eye}/><path d="M${cx + r * .05} ${cy} q${r * .2} ${r * .22} ${r * .4} 0" ${eye}/><path d="M${cx - r * .28} ${cy + r * .38} q${r * .28} ${r * .24} ${r * .56} 0" ${eye}/>` : ''}
</g>`;
}

function sparkles(t, list) {
  return `<g fill="${t.a2}" opacity=".55">${list.map(([x, y, r]) => `<path d="M${x} ${y - r} L${x + r * .28} ${y - r * .28} L${x + r} ${y} L${x + r * .28} ${y + r * .28} L${x} ${y + r} L${x - r * .28} ${y + r * .28} L${x - r} ${y} L${x - r * .28} ${y - r * .28} Z"/>`).join('')}</g>`;
}

/* ---------------- 컷별 일러스트 ---------------- */
function artScene(chart, t, uid) {
  const animal = BRANCHES.find(b => b.han === chart.dayZhi)?.animal || '';
  return frame(uid, t, `${scenery(GAN_EL[chart.dayGan], uid)}${bust(214, 132, 34, t, { animal })}${sparkles(t, [[152, 96, 5], [286, 92, 4], [312, 148, 3.4]])}`);
}

function artShadow(t, uid, animal) {
  return frame(uid, t, `${scenery('수', uid)}
<ellipse cx="292" cy="128" rx="86" ry="96" fill="#000" opacity=".28"/>
${bust(112, 136, 28, t, { animal, faded: true })}
${bust(300, 130, 32, t, { animal })}
<g stroke="${t.a}" stroke-opacity=".3" stroke-dasharray="5 7" fill="none"><path d="M144 118 C176 96 236 98 268 116"/></g>
<g font-family="'NoteSerifKR',serif" fill="${t.a}" fill-opacity=".5"><text x="112" y="74" text-anchor="middle" font-size="34">?</text><text x="330" y="86" text-anchor="middle" font-size="22">…</text></g>`);
}

/** 3컷 — 사랑: 마주 본 두 사람과 엇갈린 시선 */
function artLove(t, uid, animal) {
  const hearts = [[200, 96, 7], [186, 118, 4.4], [214, 122, 3.6], [168, 150, 3]];
  return frame(uid, t, `${scenery(t.a === '#E8735F' ? '화' : '목', uid)}
<g opacity=".9">
<ellipse cx="140" cy="196" rx="58" ry="10" fill="#000" opacity=".45"/>
<ellipse cx="264" cy="198" rx="58" ry="10" fill="#000" opacity=".45"/>
</g>
${bust(140, 132, 31, t, { animal, face: false })}
${bust(266, 132, 31, t, { animal, face: false })}
<g stroke="${t.a2}" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="3 6" fill="none"><path d="M172 150 C186 132 216 130 232 148"/></g>
<g fill="${t.a2}" fill-opacity=".62">${hearts.map(([x, y, r]) => `<path d="M${x} ${y + r * .35} C${x - r} ${y - r * .4} ${x - r * .45} ${y - r} ${x} ${y - r * .35} C${x + r * .45} ${y - r} ${x + r} ${y - r * .4} ${x} ${y + r * .35} Z"/>`).join('')}</g>
${sparkles(t, [[110, 88, 4], [300, 78, 5]])}`);
}

/** 4컷 — 돈과 커리어: 쌓인 동전과 우상향 흐름 */
function artMoney(t, uid) {
  const coins = [[120, 218], [140, 218], [130, 202], [176, 218], [196, 218], [186, 202], [166, 186]];
  const bars = [[300, 214, 22], [322, 190, 46], [344, 160, 76], [366, 128, 108]];
  return frame(uid, t, `${scenery('토', uid)}
<g opacity=".95">${coins.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="4.4" fill="${t.a}" fill-opacity=".55" stroke="${t.a2}" stroke-opacity=".6"/><rect x="${x - 11}" y="${y - 5}" width="22" height="5" fill="${t.a}" fill-opacity=".35"/>`).join('')}</g>
<g stroke="${t.a2}" stroke-opacity=".5"><path d="M284 226 L400 226"/></g>
<g>${bars.map(([x, y]) => `<rect x="${x}" y="${y}" width="13" height="${228 - y}" rx="3" fill="${t.a}" fill-opacity=".${y < 140 ? '7' : '4'}" stroke="${t.a2}" stroke-opacity=".35"/>`).join('')}</g>
<path d="M292 200 L320 176 L346 150 L392 108" fill="none" stroke="${t.a2}" stroke-opacity=".8" stroke-width="2" stroke-dasharray="6 4"/>
<path d="M392 108 l-11 1.5 l6 -10 z" fill="${t.a2}" fill-opacity=".9"/>
${bust(66, 128, 24, t, { animal: '용', face: false })}
${sparkles(t, [[252, 92, 4], [300, 66, 3.2]])}`);
}

function artChapter(t, uid, gz) {
  return frame(uid, t, `${scenery(GAN_EL[gz[0]], uid)}
<path d="M170 252 L191 146 L209 146 L230 252 Z" fill="#0A0E17" stroke="${t.a}" stroke-opacity=".22"/>
<ellipse cx="200" cy="212" rx="44" ry="9" fill="url(#glow${uid})" opacity=".8"/>
<g stroke="${t.a}" stroke-opacity=".72" stroke-width="1.6" fill="#0A0E17" stroke-linejoin="round">
<path d="M68 104 C140 126 260 126 332 104 L332 116 C260 138 140 138 68 116 Z"/>
<rect x="96" y="132" width="208" height="8" rx="3"/>
<rect x="110" y="140" width="13" height="112" rx="4"/>
<rect x="277" y="140" width="13" height="112" rx="4"/>
</g>
<text x="200" y="123" text-anchor="middle" font-size="15" letter-spacing="5" fill="${t.a2}" fill-opacity=".9" font-family="'NoteSerifKR',serif">${gz}</text>
<circle cx="146" cy="150" r="6" fill="${t.a}" fill-opacity=".25" stroke="${t.a}" stroke-opacity=".6"/>
<circle cx="254" cy="150" r="6" fill="${t.a}" fill-opacity=".25" stroke="${t.a}" stroke-opacity=".6"/>
${bust(200, 189, 13, t, { face: false })}
${sparkles(t, [[128, 82, 4], [286, 74, 5]])}`);
}

function artTrailer(t, uid, gz) {
  const holes = [];
  for (let x = 8; x < 400; x += 26) holes.push(`<rect x="${x}" y="9" width="12" height="7" rx="2" fill="#0A0E17" stroke="${t.a}" stroke-opacity=".25"/><rect x="${x}" y="234" width="12" height="7" rx="2" fill="#0A0E17" stroke="${t.a}" stroke-opacity=".25"/>`);
  return frame(uid, t, `${scenery(GAN_EL[gz[0]], uid)}
<path d="M150 250 L74 0 L326 0 L250 250 Z" fill="url(#glow${uid})" opacity=".55"/>
<circle cx="200" cy="150" r="54" fill="#080B12" stroke="${t.a}" stroke-opacity=".55"/>
<circle cx="200" cy="150" r="54" fill="url(#glow${uid})" opacity=".5"/>
<path d="M188 132 L216 150 L188 168 Z" fill="${t.a2}" fill-opacity=".9"/>
<text x="200" y="66" text-anchor="middle" font-family="'NoteSerifKR',serif" font-size="40" fill="${t.a2}" fill-opacity=".92" letter-spacing="4">2027</text>
<text x="200" y="214" text-anchor="middle" font-family="'NoteSerifKR',serif" font-size="24" fill="${t.a2}" fill-opacity=".85" letter-spacing="8">${gz}</text>
<g>${holes.join('')}</g>`);
}

/* ---------------- 대사 풀 ---------------- */
const STEM_LINE = {
  甲: '일단… 해보자. 안 되면 그때 생각하자.',
  乙: '어떻게든 되겠지. 나는 잘 자라니까.',
  丙: '여기요! 제가 여기 있어요.',
  丁: '조용히… 지켜보고 있을게요.',
  戊: '맡겨. 내가 지킬게.',
  己: '하나씩, 하나씩 챙기면 돼.',
  庚: '틀린 건 그냥 못 넘어가.',
  辛: '완벽하지 않으면 시작도 안 해.',
  壬: '흐름만 보면 답이 보여.',
  癸: '다들… 괜찮아?'
};

const BRANCH_SCENE = {
  子: '밤의 총명함이 서린 자리', 丑: '겨울 흙의 인내가 깔린 자리', 寅: '새벽 숲의 기세가 트인 자리',
  卯: '봄 새벽의 부드러움이 번진 자리', 辰: '젖은 흙에 큰 꿈이 묻힌 자리', 巳: '초여름의 지혜가 감춰진 자리',
  午: '한낮의 열정이 내리쬔 자리', 未: '마른 흙에 정이 쌓인 자리', 申: '가을 초입의 재주가 반짝인 자리',
  酉: '결실의 정교함이 벼려진 자리', 戌: '저녁 흙의 의리가 앉은 자리', 亥: '늦가을 물의 포용이 고인 자리'
};

const MASK = {
  비견: { out: '저는 그냥 제 길 갈게요.', in: '(사실… 인정받고 싶어 죽겠어)' },
  겁재: { out: '축하해요, 진심으로.', in: '(왜 저 사람이지…?)' },
  식신: { out: '괜찮아, 천천히 해.', in: '(내 계획은 이미 끝났어)' },
  상관: { out: '아 그거요? 별거 아니에요.', in: '(내가 다 맞는데…)' },
  편재: { out: '돈은 쫓지 않아요.', in: '(이번엔 진짜 크게 갈 수 있어)' },
  정재: { out: '그냥 안정적으로 살아요.', in: '(통장 숫자 보고 안심하는 중)' },
  편관: { out: '네, 제가 하겠습니다.', in: '(왜 나한테만…) ' },
  정관: { out: '규칙대로 하면 됩니다.', in: '(이건 좀 아닌데…)' },
  편인: { out: '별생각 없어요.', in: '(아까 그 말, 세 시간째 분석 중)' },
  정인: { out: '다들 좋은 분들이에요.', in: '(사실 혼자 있고 싶음)' }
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

/* 3~4컷 대사 풀 — 티키타카 */
const LOVE_SAY = {
  비견: '나 좋아하면 먼저 말해. 나는 기다리는 건 못 해.',
  겁재: '네가 누구를 더 좋아하는지, 나는 알아.',
  식신: '같이 밥 먹는 사람이 결국 오래 가더라.',
  상관: '재미없는 사람이랑은 한 시간도 못 있어.',
  편재: '연애도 타이밍이야. 지금이야.',
  정재: '약속은 지키는 사람이 좋아. 그게 다야.',
  편관: '나를 흔드는 사람보다, 나를 버텨주는 사람.',
  정관: '소개해줘. 진지한 거.',
  편인: '말 안 해도 알겠지, 하는 사람이 좋아.',
  정인: '다정한데, 나만 챙겨주는 사람.'
};
const PARTNER_SAY = {
  목: '그 사람은 왜 항상 괜찮대?',
  화: '너 요즘 좀 식은 것 같아.',
  토: '말을 안 하면 나는 모르겠어.',
  금: '그건 좀 아니지 않아?',
  수: '연락이 없으면 나는 다 상상해.'
};
const MONEY_SAY = {
  비견: '내 이름으로 한번 해볼 때가 왔어.',
  겁재: '이번 판은 내가 가져간다.',
  식신: '잘하는 걸로 먹고살면 되잖아.',
  상관: '내 재주에 값을 매겨야 해.',
  편재: '기회가 왔어. 작게라도 걸어보자.',
  정재: '한 달에 얼마씩, 그게 답이야.',
  편관: '버티면 남는다. 이번만 버티자.',
  정관: '자리부터 잡자. 돈은 따라와.',
  편인: '이 기술 하나면 돼. 하나만 제대로.',
  정인: '자격증이 돈이 되는 구조를 만들자.'
};
const MONEY_TIP = {
  비견: '대신 보증은 절대 서지 마. 그거 하나로 10년이 날아가.',
  겁재: '비상금을 먼저 떼어둬. 이기는 판에도 통장이 비면 진 거야.',
  식신: '잘하는 일을 기록으로 남겨. 안 보여주면 값을 못 받아.',
  상관: '재주에 값을 매겨. 싸게 하면 싸게 취급받아.',
  편재: '수입원마다 손익을 따로 적어. 안 적으면 반드시 새.',
  정재: '자동이체 하나만 늘려도 1년이 달라져.',
  편관: '레버리지는 30%까지만. 넘기면 한 번에 잃어.',
  정관: '자리와 평판이 먼저야. 돈은 그다음에 와.',
  편인: '기술 하나를 상품으로 만들어. 그게 진짜 돈이야.',
  정인: '배운 것 하나를 이번 달에 팔아봐. 준비만 하면 안 붙어.'
};

const ABSENT_TEXT = {
  재성: '재성(정재·편재)이 비어 있어 돈을 쫓기보다 하던 일에 몰입하는 구조예요.',
  관성: '관성(정관·편관)이 비어 있어 정해진 틀보다 내 방식이 편한 사주예요.',
  식상: '식상(식신·상관)이 비어 있어 표현을 아끼는 편이에요. 꺼내는 연습이 곧 재물이 돼요.',
  인성: '인성(정인·편인)이 비어 있어 혼자 익히기보다 사람에게 배우는 게 빨라요.',
  비겁: '비겁(비견·겁재)이 비어 있어 내 힘으로 밀기보다 사람에게 기대는 편이에요.'
};
const GROUPS = { 재성: ['정재', '편재'], 관성: ['정관', '편관'], 식상: ['식신', '상관'], 인성: ['정인', '편인'], 비겁: ['비견', '겁재'] };

const SEASON = { 寅: '봄', 卯: '봄', 辰: '환절기', 巳: '초여름', 午: '한여름', 未: '환절기', 申: '가을', 酉: '가을', 戌: '환절기', 亥: '늦가을', 子: '겨울', 丑: '겨울' };
const SIJIN = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

const EL_LINE = {
  목: '봄처럼 뻗어 나가는 힘', 화: '여름처럼 세상을 밝히는 힘', 토: '환절기처럼 품고 버티는 힘',
  금: '가을처럼 베어내고 마무리하는 힘', 수: '겨울 물처럼 흐르며 읽어내는 지혜'
};

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

/* ---------------- 메인 ---------------- */
/**
 * 4컷 웹툰 데이터 생성
 * @returns {{cuts: Array, tagline: string}}
 */
export function buildWebtoon(chart, report, score) {
  const rng = seededRandom(hashStr(`${chart.ilju}${chart.meta.solar}${chart.meta.solarTime}toon`));
  const stem = STEMS.find(s => s.kor === GAN_KOR[chart.dayGan]);
  const branch = BRANCHES.find(b => b.han === chart.dayZhi);
  const branchDeep = BRANCH_DEEP[chart.dayZhi] || BRANCH_DEEP['子'];
  const ilju = ILJU[chart.ilju] || { line: '', shadow: '', love: '' };
  const el = GAN_EL[chart.dayGan];
  const t = TONE[el];
  const meta = chart.meta;
  const sc = chart.sipsungCount;
  const dominant = report.brief.dominant;
  const strength = report.brief.strengthRatio;
  const isStrong = report.brief.strength.includes('신강');
  const cur = chart.daeun.current;
  const y27 = chart.seun.find(s => s.year === 2027) || chart.seun[1];
  const flow27 = SIPSUNG_FLOW[y27.sipsung] || SIPSUNG_FLOW['비견'];
  const hour = meta.solarTime ? Number(meta.solarTime.slice(0, 2)) : 12;
  const sijin = SIJIN[Math.floor(((hour + 1) % 24) / 2)];

  // 2027년이 일지·월지와 맺는 관계
  const PAIRS = {
    합: ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'],
    충: ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥']
  };
  const relText = [];
  ['일', '월'].forEach((pos) => {
    const z = pos === '일' ? chart.dayZhi : chart.pillars[1].zhi;
    const k = z + y27.gz[1];
    const k2 = y27.gz[1] + z;
    if (PAIRS.합.includes(k) || PAIRS.합.includes(k2)) relText.push(`${ZHI_KOR[z]}${ZHI_KOR[y27.gz[1]]} 육합 — ${pos}지의 인연이 부드럽게 풀려요.`);
    else if (PAIRS.충.includes(k) || PAIRS.충.includes(k2)) relText.push(`${ZHI_KOR[z]}${ZHI_KOR[y27.gz[1]]} 충 — ${pos}지 쪽에 이동·변동이 생기기 쉬워요.`);
  });

  const absentGroup = Object.keys(GROUPS).find(g => GROUPS[g].every(k => !sc[k]));

  // 배우자성 오행 → 상대 대사
  const GEUK_EL = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
  const partnerEl = meta.gender === 'M' ? GEUK_EL[el] : Object.keys(GEUK_EL).find(k => GEUK_EL[k] === el) || '목';
  const jae = (sc['정재'] || 0) + (sc['편재'] || 0);
  const gwan = (sc['정관'] || 0) + (sc['편관'] || 0);
  const spouseCnt = meta.gender === 'M' ? jae : gwan;
  const deepStem = ILGAN_DEEP[chart.dayGan] || null;
  const loveStar = [...new Set(chart.sinsal.map(s => s.name))].filter(n => n === '도화' || n === '홍염');

  const cuts = [];

  /* 1컷 — 태어난 날의 풍경 */
  cuts.push({
    no: 1,
    badge: '제1화',
    title: '태어난 날의 풍경',
    caption: `${meta.solar.replace(/-/g, '.')} ${meta.timeKnown ? `${sijin}시` : '(시간 모름)'} · ${meta.city}`,
    narr: [
      `${SEASON[chart.pillars[1].zhi]}의 ${meta.city}. 그날 태어난 아이의 중심엔 ${chart.dayGan}(${GAN_KOR[chart.dayGan]}) — ${stem.image}, 발밑엔 ${branch.animal}(${chart.dayZhi})의 자리, ${BRANCH_SCENE[chart.dayZhi]}.`,
      `중심 기운은 ${el} — ${EL_LINE[el]}. ${branch.traits}.`,
      `${ilju.line} ${deepStem ? deepStem.outer.split('.')[0] + '.' : ''}`
    ].filter(Boolean),
    bubbles: [
      { kind: 'say', who: '나', text: STEM_LINE[chart.dayGan] },
      { kind: 'say', who: '도사', text: `${branch.animal}의 날에 ${josa(stem.short, '을를')} 받았어. "${branchDeep.charm.split('.')[0]}" — 첫 장면부터 이 말이지.` }
    ],
    art: artScene(chart, t, 'c1'),
    foot: `#${stem.short} · #${branch.animal}의 날 · #${el}`
  });

  /* 2컷 — 아무도 모르는 속마음 */
  cuts.push({
    no: 2,
    badge: '제2화',
    title: '아무도 모르는 내 속마음',
    caption: `${dominant} ${sc[dominant] || 0}개 · ${report.brief.strength}`,
    narr: [
      `겉으로 보이는 나와, 남들이 모르는 진짜 나. ${dominant} 기운이 ${sc[dominant] || 0}개로 가장 많아요. ${SIPSUNG[dominant].when}.`,
      isStrong
        ? `중심이 강한 편(${strength}%)이라 남이 흔들려도 버티지만, 그 단단함이 고집으로 보일 때가 있어요.`
        : `기운이 여린 편(${strength}%)이라 좋은 사람 옆에서 크게 자라는 대신, 나쁜 환경에서 빨리 지쳐요.`,
      (absentGroup ? ABSENT_TEXT[absentGroup] : `${ilju.shadow}`) + (deepStem ? ` ${deepStem.inner.split('.')[0]}.` : '')
    ],
    bubbles: [
      { kind: 'say', who: '나', text: MASK[dominant].out },
      { kind: 'think', who: '속마음', text: MASK[dominant].in },
      { kind: 'say', who: '도사', text: deepStem ? deepStem.stress.split('.')[0] + '. 바로 그 순간이 급소야.' : '그 표정, 다 보여.' }
    ],
    art: artShadow(t, 'c2', branch.animal),
    foot: `#${dominant} ${sc[dominant] || 0}개 · #${isStrong ? '신강' : '신약'}`
  });

  /* 3컷 — 사랑과 관계 */
  cuts.push({
    no: 3,
    badge: '제3화',
    title: '사랑과 관계',
    caption: `일지 ${chart.dayZhi} · 배우자성 ${spouseCnt}개${loveStar.length ? ` · ${loveStar.join('·')}` : ''}`,
    narr: [
      `${branchDeep.rhythm} ${branch.love}.`,
      `배우자성(${meta.gender === 'M' ? '재성' : '관성'})이 ${spouseCnt}개. ${spouseCnt >= 2 ? '인연이 여러 번 오고, 그중 한 번은 결정적으로 깊어요.' : spouseCnt === 1 ? '인연이 한 번에 깊게 오는 대신, 타이밍을 놓치면 오래 기다려야 해요.' : '인연이 늦게 오는 편이라 먼저 다가가는 쪽이 유리해요.'}`,
      deepStem ? deepStem.loveFix : '좋아해도 말을 아끼는 편이라, 상대는 영원히 모를 수 있어요.'
    ],
    bubbles: [
      { kind: 'say', who: '상대', text: PARTNER_SAY[partnerEl] },
      { kind: 'say', who: '나', text: LOVE_SAY[dominant] || '나, 표현이 서툴러서 미안해.' },
      { kind: 'think', who: '도사', text: '이 사주의 이별은 싸워서가 아니라, 말을 안 해서 온다.' }
    ],
    art: artLove(t, 'c3', branch.animal),
    foot: `#${branch.animal}의 사랑 · #${partnerEl} 기운에 약함`
  });

  /* 4컷 — 돈과 커리어의 무기 */
  cuts.push({
    no: 4,
    badge: '제4화',
    title: '돈과 커리어의 무기',
    caption: `재성 ${jae} · 식상 ${(sc['식신'] || 0) + (sc['상관'] || 0)} · ${dominant} ${sc[dominant] || 0}`,
    narr: [
      deepStem ? deepStem.moneyIn : `재성이 ${jae}개. 돈은 쫓는 게 아니라, 잘하는 일에 몰입할 때 따라와요.`,
      `천직 1순위는 ${deepStem ? deepStem.jobs[0].n : '전문직'}입니다. ${deepStem ? deepStem.jobs[0].w + '.' : '한 우물을 파는 자리가 맞아요.'} ${deepStem ? deepStem.role : ''}`,
      `${dominant} 기운이 ${sc[dominant] || 0}개라 ${SIPSUNG[dominant].work}.`
    ],
    bubbles: [
      { kind: 'say', who: '나', text: MONEY_SAY[dominant] || '이번엔 진짜 해볼 거야.' },
      { kind: 'say', who: '도사', text: MONEY_TIP[dominant] || '벌기보다 남기는 구조를 먼저 만들어.' }
    ],
    art: artMoney(t, 'c4'),
    foot: `#${deepStem ? deepStem.jobs[0].n.replace(/[\s·]/g, '') : '전문성'} · #재물그릇_${report.brief.moneyGrade.replace(/\s/g, '')}`
  });

  /* 5컷 — 지금 지나가는 대운 */
  const daeunIdx = chart.daeun.list.findIndex(d => d.startYear === cur.startYear);
  cuts.push({
    no: 5,
    badge: '제5화',
    title: '지금, 이 대운의 장',
    caption: `${cur.gz} 대운 · ${cur.startAge}~${cur.endAge}세 (${cur.startYear}~${cur.endYear})`,
    narr: [
      `지금은 ${daeunIdx >= 0 ? `${daeunIdx + 1}번째` : '현재'} 대운, ${cur.gz}(${cur.ganKor}${cur.zhiKor}) ${cur.sipsung} 대운을 지나는 중이에요.`,
      pick(rng, DAEUN_FLOW[cur.sipsung] || [flow27.year[0]]),
      `이 장이 끝나면 다음 무대가 열립니다. 지금 이 10년에서 무엇을 남기느냐가 다음 장의 대사를 바꿔요.`
    ],
    bubbles: [
      { kind: 'say', who: '나', text: DAEUN_SAY[cur.sipsung] || '이 구간, 그냥 지나치지 말자.' },
      { kind: 'say', who: '도사', text: cur.startAge >= 30 ? '지금은 결과를 만들 때야. 다음 장은 그 결과로 시작해.' : '지금은 기반을 만드는 장이야. 조급해하지 마.' }
    ],
    art: artChapter(t, 'c5', cur.gz),
    foot: `#${cur.sipsung} 대운 · #${cur.startAge}~${cur.endAge}세`
  });

  /* 6컷 — 2027 정미년 예고편 */
  cuts.push({
    no: 6,
    badge: '제6화 · 예고편',
    title: '2027 정미년 예고편',
    caption: `${y27.year} ${y27.gz} · ${y27.sipsung}의 해`,
    narr: [
      `2027년은 ${y27.gz}(${GAN_KOR[y27.gan]}${ZHI_KOR[y27.zhi]})년. 일간 기준 ${y27.sipsung} 기운이 들어옵니다. ${pick(rng, flow27.year)}`,
      relText[0] || `일지와 특별한 충·합은 없어 흐름이 무난하게 이어져요. ${y27.sipsungZhi} 기운이 생활 속에서 은근히 작용합니다.`,
      `${flow27.keywords.join(' · ')} — 이 세 단어가 2027년의 지도예요.`
    ],
    bubbles: [
      { kind: 'shout', who: '예고', text: `2027 — ${flow27.keywords.map(k => k).join(' · ')}` },
      { kind: 'say', who: '나', text: SEUN_SAY[y27.sipsung] || '내년, 미리 준비해두자.' },
      { kind: 'think', who: '도사', text: '다음 화는 3월에 열린다. 그때 네가 뭘 하고 있느냐가 반이다.' }
    ],
    art: artTrailer(t, 'c6', y27.gz),
    foot: `#${flow27.keywords.join(' · #')}`
  });

  return {
    cuts,
    score,
    tagline: `${stem.short} 같은 ${branch.animal} — ${dominant} 기운으로 사는 사람`,
    closing: '여섯 장면이 끝나면, 진짜 이야기는 2027년 3월에 열립니다. 같은 사주라도 선택에 따라 결말은 달라져요.'
  };
}
