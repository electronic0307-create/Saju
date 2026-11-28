/**
 * app.js — 사주각 UI
 */
import { computeChart, compatibility, CITIES } from './saju-engine.js';
import { buildReport, buildCompatibility } from './saju-text.js';
import { STEMS, BRANCHES, OHAENG, EL_COLOR, SINSAL, SIPSUNG } from './saju-data.js';
import {
  aiAvailable, aiExplain, getScriptConfig, saveScriptConfig, clearScriptConfig,
  scriptReady, scriptModeLabel, generateToonScript, testConnection,
  loadCachedScript, clearCachedScript
} from './aiClient.js';
import { scoreSaju } from './saju-score.js';
import { buildWebtoon } from './saju-webtoon.js';
import { buildDeep } from './saju-deep.js';
import { buildStorytoon } from './saju-storytoon.js';
import { buildDailyCut } from './saju-daily.js';
import { buildPairToon } from './saju-pair.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const state = {
  input: null, chart: null, report: null, unlocked: false,
  theme: 'life', secondGender: 'M', compat: null, score: null, deep: null,
  storytoon: null, daily: null, pair: null, cut: null
};

/* ---------------- form ---------------- */
let calendar = 'solar';
let gender = 'M';

function initForm() {
  $$('#cal-seg button').forEach(b => b.addEventListener('click', () => {
    calendar = b.dataset.cal;
    $$('#cal-seg button').forEach(x => x.classList.toggle('on', x === b));
    $('#leap-wrap').classList.toggle('hidden', calendar !== 'lunar');
    updateDatePreview();
  }));
  $('#gender-m').addEventListener('click', () => setGender('M'));
  $('#gender-f').addEventListener('click', () => setGender('F'));
  const tu = $('#time-unknown');
  tu.addEventListener('change', () => {
    $('#birth-time').disabled = tu.checked;
    $('#birth-time').style.opacity = tu.checked ? .4 : 1;
    updateTimePreview();
  });
  $('#btn-submit').addEventListener('click', submit);
  $('#city').addEventListener('change', () => updateTimePreview());
  $('#btn-reset').addEventListener('click', () => {
    document.body.classList.remove('unlocked');
    state.unlocked = false;
    $('#view-result').classList.remove('show');
    $('#view-compat').classList.remove('show');
    $('#view-landing').classList.remove('hidden');
    $('#sticky-cta').classList.remove('show');
    history.replaceState(null, '', location.pathname);
    $('#input').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('#btn-card').addEventListener('click', downloadCard);
  $('#btn-share').addEventListener('click', openShare);
  $('#btn-compat').addEventListener('click', openCompat);
  $('#btn-back-result').addEventListener('click', () => {
    $('#view-compat').classList.remove('show');
    $('#view-result').classList.add('show');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('#btn-compat-run').addEventListener('click', runCompat);
  $$('#c-gender-seg button').forEach(b => b.addEventListener('click', () => {
    state.secondGender = b.dataset.g;
    $$('#c-gender-seg button').forEach(x => x.classList.toggle('on', x === b));
  }));
  $$('.open-paywall').forEach(b => b.addEventListener('click', () => openModal('#paywall-modal')));
  $$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('.modal').classList.remove('show')));
  $('#btn-pay').addEventListener('click', doPay);
  $('#btn-notify').addEventListener('click', doNotify);
  $('#btn-copy').addEventListener('click', copyShare);
  $('#btn-native-share').addEventListener('click', nativeShare);
  $$('#themes .theme').forEach(t => t.addEventListener('click', () => {
    state.theme = t.dataset.theme;
    $$('#themes .theme').forEach(x => x.classList.toggle('active', x === t));
    if (state.report) scrollToTheme();
    else $('#input').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
  const dateEl = $('#birth-date');
  dateEl.max = new Date().toISOString().slice(0, 10);
  const upd = () => { updateDatePreview(); updateTimePreview(); };
  ['change', 'input'].forEach(ev => {
    dateEl.addEventListener(ev, upd);
    $('#birth-time').addEventListener(ev, upd);
    $('#leap').addEventListener(ev, upd);
    $('#true-solar').addEventListener(ev, upd);
  });
  upd();
  checkUnlock();
  checkUrlShare();
}

function updateDatePreview() {
  const el = $('#date-preview');
  const v = $('#birth-date').value;
  if (!v) { el.textContent = ''; return; }
  const [y, m, d] = v.split('-').map(Number);
  const wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(y, m - 1, d).getDay()];
  const label = calendar === 'lunar' ? `음력 ${y}년 ${m}월 ${d}일${$('#leap').checked ? ' (윤달)' : ''}` : `${y}년 ${m}월 ${d}일 ${wd}요일`;
  el.textContent = `${label} · ${calendar === 'lunar' ? '음력' : '양력'}`;
}

function updateTimePreview() {
  const el = $('#time-preview');
  if (!el) return;
  if ($('#time-unknown').checked) { el.textContent = '시간을 모르면 시주를 빼고 3주로 계산해요.'; return; }
  const v = $('#birth-time').value || '12:00';
  const [h, m] = v.split(':').map(Number);
  const names = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const idx = Math.floor(((h + 1) % 24) / 2);
  const label = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  let txt = `${label} ${h12}:${String(m).padStart(2, '0')} · ${names[idx]}시`;
  if ($('#true-solar').checked) {
    const city = CITIES[$('#city').value] || CITIES.seoul;
    const off = Math.round((city.lon - 15 * city.tz) * 4);
    const total = h * 60 + m + off;
    const ah = Math.floor(((total % 1440) + 1440) % 1440 / 60), am = ((total % 60) + 60) % 60;
    const aidx = Math.floor(((ah + 1) % 24) / 2);
    txt += ` → 진태양시 ${off > 0 ? '+' : ''}${off}분 보정 후 ${String(ah).padStart(2, '0')}:${String(am).padStart(2, '0')} · ${names[aidx]}시`;
  }
  el.textContent = txt;
}

function setGender(g) {
  gender = g;
  $('#gender-m').classList.toggle('on', g === 'M');
  $('#gender-f').classList.toggle('on', g === 'F');
}

function readForm() {
  const [y, m, d] = ($('#birth-date').value || '1996-05-15').split('-').map(Number);
  const timeUnknown = $('#time-unknown').checked;
  const [hh, mm] = ($('#birth-time').value || '12:00').split(':').map(Number);
  return {
    name: $('#name').value.trim(),
    year: y, month: m, day: d,
    hour: hh || 0, minute: mm || 0,
    calendar, leap: $('#leap').checked && calendar === 'lunar',
    gender, cityKey: $('#city').value,
    trueSolar: $('#true-solar').checked,
    useEot: $('#use-eot').checked,
    sect: Number($('#sect').value),
    timeKnown: !timeUnknown
  };
}

function submit() {
  const input = readForm();
  if (!input.year || !input.month || !input.day) return toast('생년월일을 입력해주세요.');
  state.input = input;
  const btn = $('#btn-submit');
  btn.disabled = true; btn.textContent = '만세력 계산 중…';
  setTimeout(() => {
    try {
      state.chart = computeChart(input);
      state.report = buildReport(state.chart);
      render();
      $('#view-landing').classList.add('hidden');
      $('#view-result').classList.add('show');
      $('#view-compat').classList.remove('show');
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
      btn.disabled = false; btn.textContent = '내 사주 펼치기';
      if (input.name) history.replaceState(null, '', location.pathname);
    } catch (e) {
      console.error(e);
      btn.disabled = false; btn.textContent = '내 사주 펼치기';
      toast('계산 중 문제가 생겼어요. 생년월일을 확인해주세요.');
    }
  }, 620);
}

/* ---------------- render ---------------- */
function render() {
  const c = state.chart, r = state.report;
  const meta = c.meta;
  const elClass = { 목: 'mok', 화: 'hwa', 토: 'to', 금: 'geum', 수: 'su' };

  /* head */
  const nameTxt = meta.name ? `${meta.name}님의 사주` : '당신의 사주';
  $('#result-head').innerHTML = `
    <div class="who">${meta.genderKor} · ${meta.solar.replace(/-/g, '.')} ${meta.timeKnown ? meta.solarTime : ''}</div>
    <h2>${escapeHtml(r.headline.title)}</h2>
    <p class="oneline">${escapeHtml(r.headline.oneLine)}</p>
    <div class="tag-row">${r.headline.tags.map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>
    <div class="meta-row">
      <span>${escapeHtml(r.iljuName)}</span>
      <span>${r.brief.strength}</span>
      <span>${meta.lunar}${meta.lunarLeap ? ' (윤달)' : ''}</span>
      <span>${meta.timeKnown ? '시간 반영' : '시간 모름 · 3주'}</span>
      <span>${escapeHtml(meta.city)} 기준</span>
    </div>`;

  /* 점수 · 심층 */
  const score = scoreSaju(c);
  state.score = score;
  const deep = buildDeep(c, r, score);
  state.deep = deep;
  $('#score-block').innerHTML = scoreHtml(score);

  /* 한눈에 보는 요약표 */
  $('#summary-block').innerHTML = briefHtml(deep, c, r);

  /* 만세력 원국 */
  $('#chart-note').textContent = meta.timeKnown ? '4주 8자' : '3주 6자 (시간 모름)';
  let chartHtml = '<div class="rh"></div>' + c.pillars.map(p => `<div class="ph">${p.pos}</div>`).join('');
  const rows = [
    ['십성', p => p.unknown ? '—' : (p.index === 2 ? '일간' : p.sipsung)],
    ['천간', p => p.unknown ? '<span class="unknown">?</span>' : `<span class="gan" style="color:${EL_COLOR[p.ganEl]}">${p.gan}</span><div class="kor">${p.ganKor}</div>`],
    ['지지', p => p.unknown ? '<span class="unknown">?</span>' : `<span class="zhi" style="color:${EL_COLOR[p.zhiEl]}">${p.zhi}</span><div class="kor">${p.zhiKor}</div>`],
    ['오행', p => p.unknown ? '' : `<span class="el el-${elClass[p.ganEl]}">${p.ganEl}</span> <span class="el el-${elClass[p.zhiEl]}">${p.zhiEl}</span>`],
    ['지지십성', p => p.unknown ? '—' : p.sipsungZhi],
    ['12운성', p => p.unknown ? '—' : p.unsung],
    ['납음', p => p.unknown ? '—' : p.nayin]
  ];
  rows.forEach(([label, fn]) => {
    chartHtml += `<div class="rh">${label}</div>`;
    chartHtml += c.pillars.map((p, i) => `<div class="pillar ${i === 2 ? 'day' : ''}">${fn(p)}</div>`).join('');
  });
  $('#chart').innerHTML = chartHtml;

  $('#janggan').innerHTML = '<div class="row"><span style="color:var(--muted-2)">지장간</span>' +
    c.pillars.filter(p => !p.unknown).map(p => `<span class="chip">${p.pos} ${p.janggan.map(j => `${j.gan}(${j.sipsung})`).join(' ')}</span>`).join('') + '</div>';

  const notes = [];
  notes.push(`양력 ${meta.solar} ${meta.timeKnown ? meta.solarTime : '(시간 모름)'}`);
  notes.push(meta.lunar + (meta.lunarLeap ? ' 윤달' : '') + (meta.calendar === 'lunar' ? ' (음력 입력)' : ''));
  if (meta.trueSolar) notes.push(`진태양시 ${meta.offsetMin}분 보정 → ${meta.adjustedTime}`);
  notes.push(`직전 절입 ${c.jieqi.prev.name} ${c.jieqi.prev.time.slice(5, 16)}`);
  notes.push(`공망 ${c.gongmang.join(' · ')}`);
  $('#calc-note').innerHTML = notes.map(n => `<span>· <b>${escapeHtml(n)}</b></span>`).join('');

  drawRadar(c.ohaeng.count);

  /* 장편 스크롤 웹툰 — 6잔의 차 */
  const st = buildStorytoon(c, r, score, deep);
  state.storytoon = st;
  state.localEpisodes = st.episodes;
  const daily = buildDailyCut(c, st);
  state.daily = daily;
  const cfg0 = getScriptConfig();
  if (scriptReady(cfg0) && cfg0.auto !== false) {
    const cached = loadCachedScript(c, cfg0);
    if (cached && Array.isArray(cached.episodes) && cached.episodes.length) {
      applyAiEpisodes(cached.episodes, cached.model || 'LLM', !!cached.partial);
    }
  }
  paintToon();

  /* paid */
  $('#month-grid').innerHTML = deep.months.map(m => `
    <div class="m ${m.band === '최고의 달' ? 'm-hi' : m.band === '조심할 달' ? 'm-lo' : ''}">
      <div class="mm">${m.month}월</div>
      <div class="sc ${m.score >= 75 ? 'hi' : m.score >= 62 ? 'mid' : 'lo'}">${m.score}</div>
      <div class="kk">${escapeHtml(m.keyword)}</div></div>`).join('');
  $('#month-detail').innerHTML = deep.months.map(m => `
    <div class="md">
      <div class="top"><span class="num">${m.month}월</span><span class="ttl">${escapeHtml(m.title)}</span><span class="band b-${m.score >= 75 ? 'hi' : m.score >= 62 ? 'mid' : 'lo'}">${escapeHtml(m.band)}</span><span class="score">${m.score}점</span></div>
      <p class="md-gz">${m.gz} · ${m.sipsung} 기운</p>
      <div class="md-lines">
        <p><b>총운</b> ${escapeHtml(m.total)}</p>
        <p><b>재물</b> ${escapeHtml(m.money)}</p>
        <p><b>직장·일</b> ${escapeHtml(m.work)}</p>
        <p><b>연애</b> ${escapeHtml(m.love)}</p>
      </div>
      <div class="md-tips">
        <p class="md-tip"><b>실행</b> ${escapeHtml(m.tip)}</p>
        <p class="md-tip av"><b>주의</b> ${escapeHtml(m.warn)}</p>
      </div>
    </div>`).join('');

  $('#years5').innerHTML = `
    <div class="y5-head"><span>연도</span><span>간지·기운</span><span>테마</span><span>점수</span></div>
    ${deep.years.map(y => `
      <div class="y5-row">
        <span class="y5-y">${y.year}</span>
        <span class="y5-gz">${y.gz}<i>${y.sipsung}</i></span>
        <span class="y5-t">${escapeHtml(y.theme)}<em>${escapeHtml(y.line)}</em></span>
        <span class="y5-s"><i style="width:${y.score}%"></i><b>${y.score}</b></span>
      </div>`).join('')}
    <p class="score-foot">연운은 그 해의 간지가 일간과 맺는 십성, 일지와의 합충을 반영한 재미용 점수입니다.</p>`;

  $('#highlights').innerHTML = `
    <h5 style="margin:0 0 8px;color:var(--gold-2);font-size:14px">💰 재물이 움직이는 달</h5>
    ${r.paid.moneyMonths.map(x => `<p style="font-size:13.5px;color:var(--muted)">${escapeHtml(x.text)}</p>`).join('') || '<p style="font-size:13.5px;color:var(--muted)">올해는 큰 재물 변동보다 기반 다지기가 좋아요.</p>'}
    <h5 style="margin:16px 0 8px;color:var(--gold-2);font-size:14px">🍀 귀인·도움의 달</h5>
    ${r.paid.helperMonths.map(x => `<p style="font-size:13.5px;color:var(--muted)">${escapeHtml(x.text)}</p>`).join('') || '<p style="font-size:13.5px;color:var(--muted)">귀인은 사람에게서 옵니다. 먼저 연락해보세요.</p>'}
    <h5 style="margin:16px 0 8px;color:var(--gold-2);font-size:14px">⚠ 주의할 달</h5>
    ${r.paid.cautionMonths.map(x => `<p style="font-size:13.5px;color:var(--muted)">${escapeHtml(x.text)}</p>`).join('')}`;

  $('#daeun-detail').innerHTML = wealthSvg(deep) + deep.daeun.map((d, i) => `
    <details class="acc" ${i === 0 ? 'open' : ''}>
      <summary><span class="acc-t">${escapeHtml(d.title)}${d.now ? ' <b class="now-tag">지금</b>' : ''}</span><span class="acc-sub">${escapeHtml(d.theme)} · 재산지수 ${d.wealth}</span></summary>
      <div class="acc-body">
        <p><b>기회</b> ${escapeHtml(d.chance)}</p>
        <p><b>리스크</b> ${escapeHtml(d.risk)}</p>
        <p><b>재물</b> ${escapeHtml(d.money)}</p>
        <p><b>인연</b> ${escapeHtml(d.love)}</p>
        <p class="tip-line"><b>조언</b> ${escapeHtml(d.advice)}</p>
      </div>
    </details>`).join('') + `
    <div class="md"><div class="top"><span class="num">평생 요약</span></div>
      <p>재물 — ${escapeHtml(r.paid.lifetime.money)}</p>
      <p>인연 — ${escapeHtml(r.paid.lifetime.love)}</p>
      <p>직업 — ${escapeHtml(r.paid.lifetime.work)}</p></div>`;

  if (state.unlocked) document.body.classList.add('unlocked');
  setupSticky();
  setupProgress();

  if (aiAvailable()) {
    aiExplain('personality', c, r).then(t => {
      if (!t) return;
      const el = document.createElement('div');
      el.className = 'ai-block';
      el.innerHTML = `<h4>AI 라이브 해설</h4>${t.split(/\n+/).filter(Boolean).map(x => `<p>${escapeHtml(x)}</p>`).join('')}
        <p style="font-size:11.5px;color:var(--muted-2);margin-top:8px">LLM이 계산된 원국을 바탕으로 작성했습니다.</p>`;
      const box = $('#summary-block');
      if (box) box.insertAdjacentHTML('beforeend', `<div class="acc-list" style="margin-top:4px">${el.innerHTML}</div>`);
    });
  }
}

/* ---------------- 컴팩트 점수표 ---------------- */
function scoreHtml(s) {
  const R = 46, C = 2 * Math.PI * R;
  const arc = ((s.total / 100) * C).toFixed(1);
  const tone = s.total >= 84 ? 'hi' : s.total >= 74 ? 'mid' : 'lo';
  const bandOf = v => (v >= 82 ? 'hi' : v >= 70 ? 'mid' : 'lo');
  return `
  <div class="block-head"><h3>사주 점수표</h3><span class="note">오행 균형 · 용신 · 2027 세운 반영</span></div>
  <div class="score-strip">
    <div class="score-ring small t-${tone}">
      <svg viewBox="0 0 110 110" aria-hidden="true">
        <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#F6E3B4"/><stop offset=".6" stop-color="#DDB56B"/><stop offset="1" stop-color="#C1934A"/>
        </linearGradient></defs>
        <circle cx="55" cy="55" r="${R}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="8"/>
        <circle cx="55" cy="55" r="${R}" fill="none" stroke="url(#ringGrad)" stroke-width="8" stroke-linecap="round"
          stroke-dasharray="${arc} ${C.toFixed(1)}" transform="rotate(-90 55 55)"/>
      </svg>
      <div class="score-num"><b>${s.total}</b><span>/ 100</span></div>
    </div>
    <div class="score-strip-txt">
      <div class="score-badges">
        <span class="badge-top">상위 ${s.topPct}%</span>
        <span class="badge-grade">${s.grade} · ${escapeHtml(s.gradeName)}</span>
      </div>
      <p class="score-sub">${escapeHtml(s.sub)}</p>
    </div>
  </div>
  <div class="area-pills">
    ${s.areas.map(a => `
      <div class="area-pill">
        <span class="ap-top">${a.icon} ${a.label}<b class="t-${bandOf(a.score)}">${a.score}</b></span>
        <span class="ap-bar"><i class="g-${bandOf(a.score)}" style="width:${a.score}%"></i></span>
      </div>`).join('')}
  </div>
  <p class="score-foot">점수는 원국 오행 균형 · 신강약 · 용신 · 2027 정미년 합충으로 계산한 재미용 지표예요. 같은 생년월일시면 항상 같은 점수가 나옵니다.</p>`;
}

/* ---------------- 한눈에 보는 요약표 ---------------- */
function briefHtml(deep, c, r) {
  const s = deep.summary;
  const strong = c.ohaeng.strongest, weak = c.ohaeng.weakest;
  const maxEl = Math.max(...Object.values(c.ohaeng.count), 1);
  const ssOrder = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  const ssMax = Math.max(...ssOrder.map(k => c.sipsungCount[k] || 0), 1);
  const groups = { 비겁: ['비견', '겁재'], 식상: ['식신', '상관'], 재성: ['편재', '정재'], 관성: ['편관', '정관'], 인성: ['편인', '정인'] };
  const groupTxt = Object.entries(groups).map(([g, ks]) => {
    const n = ks.reduce((a, k) => a + (c.sipsungCount[k] || 0), 0);
    return `<span class="chip-s">${g} <b style="color:var(--gold-2)">${n}</b></span>`;
  }).join('');
  const unique = [...new Map(c.sinsal.map(x => [x.name, x])).values()];
  const score = state.score;
  return `
  <summary class="brief-summary">
    <span class="brief-t">한눈에 보는 요약표</span>
    <span class="brief-sub">3줄 요약 · 오행 · 십성 · 신살 · 영역 점수</span>
    <span class="brief-arrow">▾</span>
  </summary>
  <div class="brief-body">
    <section class="brief-sec">
      <h4>3줄 요약</h4>
      <div class="sum-lines">${s.lines.map((l, i) => `<p><b>${String(i + 1).padStart(2, '0')}</b><span>${escapeHtml(l)}</span></p>`).join('')}</div>
      <div class="metrics">${s.metrics.map(m => `<div><span>${escapeHtml(m.k)}</span><b>${escapeHtml(m.v)}</b></div>`).join('')}</div>
      <div class="chips" style="margin-top:12px">${s.keywords.map(k => `<span class="chip-s">#${escapeHtml(k)}</span>`).join('')}</div>
    </section>

    <section class="brief-sec">
      <h4>오행 밸런스 <span class="note">총 ${c.ohaeng.total}자 기준</span></h4>
      <div class="el-layout">
        <div class="bars">${['목', '화', '토', '금', '수'].map(k => `
          <div class="bar-row">
            <span class="lab">${k}(${OHAENG[k].han})</span>
            <div class="bar"><i style="width:${(c.ohaeng.count[k] / maxEl) * 100}%;background:${EL_COLOR[k]}"></i></div>
            <span class="val">${c.ohaeng.count[k]} · ${c.ohaeng.pct[k]}%</span>
          </div>`).join('')}</div>
        <svg class="radar" id="radar" viewBox="0 0 200 200" aria-label="오행 레이더 차트"></svg>
      </div>
      <div class="advice">
        <div class="line"><b>${strong} ${c.ohaeng.count[strong]}개</b> — ${OHAENG[strong].over}</div>
        <div class="line"><b>${weak} ${c.ohaeng.count[weak]}개</b> — ${OHAENG[weak].under}</div>
        <div class="line"><b>처방</b> — ${OHAENG[weak].fix}. ${c.ohaeng.missing.length ? `${c.ohaeng.missing.join('·')} 기운이 아예 없으니 의식적으로 채우면 좋아요.` : '오행이 모두 있어 균형은 나쁘지 않아요.'}</div>
      </div>
    </section>

    <section class="brief-sec">
      <h4>십성 구조 <span class="note">${r.brief.dominant} 중심 · ${r.brief.strength}</span></h4>
      <div class="chips" style="margin-bottom:10px">${groupTxt}</div>
      ${ssOrder.map(k => `
        <div class="ss-row"><span style="color:${(c.sipsungCount[k] || 0) ? 'var(--text)' : 'var(--muted-2)'}">${k}</span>
          <div class="bar"><i style="width:${((c.sipsungCount[k] || 0) / ssMax) * 100}%;background:${(c.sipsungCount[k] || 0) ? 'linear-gradient(90deg,#D9B36C,#F3E2B8)' : 'transparent'}"></i></div>
          <span class="n">${c.sipsungCount[k] || 0}</span></div>`).join('')}
    </section>

    <section class="brief-sec">
      <h4>신살 <span class="note">겹치는 살은 한 번만 표시</span></h4>
      <div class="chips">${unique.length
        ? unique.map(x => `<span class="chip-s ${SINSAL[x.name]?.good === true ? 'good' : SINSAL[x.name]?.good === false ? 'bad' : ''}">${x.name}<span class="w">${x.where}</span></span>`).join('')
        : '<span class="chip-s">특이 신살 없음 — 담백한 원국</span>'}</div>
      <div class="sinsal-list">${unique.map(x => `<div><b>${x.name}</b> — ${SINSAL[x.name]?.desc || ''}</div>`).join('')}</div>
    </section>

    <section class="brief-sec">
      <h4>영역별 점수와 한 줄 코멘트</h4>
      <div class="area-list">
        ${score.areas.map(a => `
          <div class="area">
            <div class="area-top">
              <span class="area-name">${a.icon} ${a.label}</span>
              <span class="area-tag">${escapeHtml(a.tag)}</span>
              <span class="area-score">${a.score}<i>점</i></span>
            </div>
            <div class="gauge"><i class="g-${a.score >= 82 ? 'hi' : a.score >= 70 ? 'mid' : 'lo'}" style="width:${a.score}%"></i></div>
            <p class="area-cmt">${escapeHtml(a.comment)}</p>
          </div>`).join('')}
      </div>
    </section>
  </div>`;
}

/* ---------------- 장편 스토리툰 ---------------- */
function coverHtml(st) {
  return `
  <section class="toon-cover" id="ep-cover">
    <div class="cover-art">${st.cover.img
      ? `<img class="cover-img" src="${st.cover.img}" alt="사주각 표지 — 도사와 주인공" decoding="async">`
      : st.cover.scene}</div>
    <div class="cover-veil"></div>
    <div class="cover-body">
      <span class="cover-kicker">${escapeHtml(st.cover.kicker || '四柱閣 · 연속 웹툰')}${st.ai ? `<i class="cover-ai">✦ AI 맞춤 대본 · ${escapeHtml(st.ai.model || 'LLM')}${st.ai.partial ? ' (일부 로컬)' : ''}</i>` : ''}</span>
      <h2 class="cover-title">${escapeHtml(st.cover.title)}</h2>
      <p class="cover-sub">${escapeHtml(st.cover.sub)}</p>
      <p class="cover-tag">${escapeHtml(st.cover.tagline)}</p>
      <div class="cover-meta"><span>${escapeHtml(st.cover.chars)}</span><span>무료 6잔 + 특별편</span></div>
      <a class="btn primary" href="#ep0">00:17, 문을 열고 들어가기 →</a>
    </div>
  </section>`;
}

/* ---------------- 오늘의 문패 ---------------- */
function touchStreak(today) {
  let s = { last: '', n: 0 };
  try { s = JSON.parse(localStorage.getItem('sajugak_daily') || '{}'); } catch {}
  const d = new Date(`${today}T00:00:00`);
  const prev = s.last ? new Date(`${s.last}T00:00:00`) : null;
  const diff = prev ? Math.round((d - prev) / 86400000) : -1;
  if (!s.last || diff > 0) {
    s.n = diff === 1 ? (s.n || 0) + 1 : 1;
    s.last = today;
    try { localStorage.setItem('sajugak_daily', JSON.stringify(s)); } catch {}
  }
  return s.n || 1;
}

function dailyHtml(d, streak) {
  return `
  <section class="daily-plaque" id="daily">
    <div class="dp-rod"></div>
    <div class="dp-head">
      <span class="dp-kicker">오늘의 문패</span>
      <span class="dp-date">${escapeHtml(d.dateLabel)} · ${escapeHtml(d.iljin)}</span>
    </div>
    <div class="dp-body">
      <div class="dp-img">
        <img src="assets/img/toon/${d.card.img}.webp" alt="${escapeHtml(d.card.title)}" loading="lazy" decoding="async" style="object-position:${d.card.pos}">
        <span class="dp-tag">오늘의 1컷</span>
      </div>
      <div class="dp-txt">
        <p class="dp-cup">오늘의 찻잔 — ${escapeHtml(d.cupName)}</p>
        <p class="dp-line">${escapeHtml(d.line)}</p>
        <p class="dp-quote">“${escapeHtml(d.card.line)}”</p>
        <div class="dp-meter">
          <span class="dp-mk">찻잔 온도</span>
          <span class="dp-bar"><i style="width:${d.heat}%"></i></span>
          <b>${d.heat}°</b>
        </div>
        <div class="dp-meta">
          <span>행운의 시간 <b>${escapeHtml(d.luckyTime)}</b></span>
          <span>행운의 자리 <b>${escapeHtml(d.luckyPlace)}</b></span>
          <span>${escapeHtml(d.color.name)} <i class="dp-sw" style="background:${d.color.hex}"></i></span>
        </div>
        <div class="dp-actions">
          <button type="button" class="dp-btn" data-daily="save">🖼 1컷 저장</button>
          <button type="button" class="dp-btn" data-daily="share">🔗 운세 보내기</button>
        </div>
      </div>
    </div>
    <div class="dp-foot">
      <span>내일의 찻잔 — ${escapeHtml(d.tomorrow.rel)} · ${escapeHtml(d.tomorrow.line.split('.')[0])}</span>
      <span class="dp-streak">${streak > 1 ? `🔥 ${streak}일째 출석` : '오늘 첫 잔'}</span>
    </div>
  </section>`;
}

function resumeHtml() {
  let r = null;
  try { r = JSON.parse(localStorage.getItem('sajugak_resume') || 'null'); } catch {}
  if (!r || !r.cut || !state.storytoon) return '';
  const ep = state.storytoon.episodes.find(e => e.cuts.some(c => c.id === r.cut));
  if (!ep) return '';
  return `<div class="resume-chip" id="resume-chip" data-cut="${escapeHtml(r.cut)}">
    <span>지난번 여기까지 읽었어요</span><b>${escapeHtml(ep.cup ? ep.cup.no : ep.no)} · ${escapeHtml(ep.title)}</b><i>이어 읽기 →</i>
  </div>`;
}

/* ---------------- 궁합 티저 ---------------- */
function pairTeaserHtml() {
  return `
  <section class="pair-teaser" id="pair-teaser">
    <span class="pt-kicker">두 잔의 차 · 2인 궁합 특별편</span>
    <h3>친구를 데려와</h3>
    <p class="pt-lede">상대의 생년월일만 넣으면, 두 사람이 사주각에 나란히 앉아 차를 마시는 <b>5컷 특별편</b>이 열립니다. 점수가 아니라 ‘역할’로 풀어드려요.</p>
    <div class="pt-form">
      <div class="pt-row">
        <input class="input" id="pt-name" type="text" placeholder="상대 이름 (선택)" maxlength="12">
        <input class="input" id="pt-date" type="date" min="1900-01-01" max="2030-12-31" value="2001-05-20">
      </div>
      <div class="pt-row">
        <input class="input" id="pt-time" type="time" value="10:00">
        <div class="seg" id="pt-gender">
          <button type="button" data-g="F" class="on">여자</button>
          <button type="button" data-g="M">남자</button>
        </div>
        <button class="btn primary small" id="pt-run">두 잔 내리기</button>
      </div>
    </div>
    <div id="pair-result"></div>
  </section>`;
}

function episodeHtml(ep) {
  const cup = ep.cup || {};
  return `
  <section class="episode" id="${ep.id}" data-ep="${ep.id}" data-tone="${ep.tone}">
    <header class="ep-banner">
      <span class="ep-mark">${ep.no === 'PROLOGUE' ? '序' : (ep.no.replace(/[^0-9]/g, '') || '終')}</span>
      <div class="ep-no">${escapeHtml(ep.no)}</div>
      <h3 class="ep-title">${escapeHtml(ep.title)}</h3>
      <p class="ep-sub">${escapeHtml(ep.sub)}</p>
      <div class="ep-meta">${ep.cuts.length}컷${cup.taste ? ` · ${escapeHtml(cup.taste)}` : ''}</div>
      <div class="ep-rule"></div>
    </header>
    ${ep.cuts.map(cutHtml).join('')}
    ${ep.choice ? choiceHtml(ep.choice) : ''}
    <div class="ep-end">
      <span class="ep-end-label">${escapeHtml(ep.end.label)}</span>
      <p>${escapeHtml(ep.end.line)}</p>
      <div class="ep-next">다음 잔 · ${escapeHtml(ep.end.next)}</div>
    </div>
  </section>`;
}

function cutHtml(c) {
  const sfx = c.sfx ? `<span class="sfx" style="left:${c.sfx.x}%;top:${c.sfx.y}%;transform:rotate(${c.sfx.rot}deg);font-size:${c.sfx.size}px">${escapeHtml(c.sfx.text)}</span>` : '';
  const aside = c.aside ? `<div class="cut-aside"><p>${escapeHtml(c.aside)}</p></div>` : '';
  const foot = c.share ? `<div class="cut-foot"><button type="button" class="cut-save" data-cut="${c.id}">↗ 이 컷 저장 · 보내기</button></div>` : '';
  return `
  ${c.narr.length ? `<div class="narr-bar${c.dark ? ' dark' : ''}${c.gap ? ' gap-' + c.gap : ''}"><p>${escapeHtml(c.narr[0])}</p></div>` : ''}
  <article class="cut" id="${c.id}" data-h="${c.H}" data-no="${c.no}"${c.share ? ' data-share="1"' : ''}>
    <div class="cut-stage has-img">
      <img class="cut-img" src="${c.img}" alt="${escapeHtml(c.imgAlt || '')}" loading="lazy" decoding="async" style="object-position:${c.imgPos}">
      ${c.bubbles.map(panelBubble).join('')}
      ${sfx}
    </div>
    ${foot}
    ${aside}
  </article>
  ${c.choice ? choiceHtml(c.choice) : ''}`;
}

function panelBubble(b) {
  const kind = b.kind === 'think' ? 'think' : b.kind === 'shout' ? 'shout' : b.kind === 'narr' ? 'narr' : 'say';
  const who = b.who === '도사' ? 'dosa' : b.who === '나' ? 'me' : 'other';
  // 이름표 없이 종이색·테두리·꼬리로만 화자를 구분한다(진짜 웹툰 방식)
  return `<div class="pb pb-${kind} who-${who} pos-${b.pos || 'tl'}" data-who="${escapeHtml(b.who)}"><p>${escapeHtml(b.text)}</p></div>`;
}

/* ---------------- 인터랙티브 선택지 ---------------- */
function choiceHtml(ch) {
  return `<div class="choice-card" data-choice="${ch.id}">
    <span class="ch-glow"></span>
    <div class="ch-top">
      <span class="ch-kicker">${escapeHtml(ch.kicker)}</span>
      <b class="ch-q">${escapeHtml(ch.q)}</b>
      <p class="ch-hint">${escapeHtml(ch.hint)}</p>
    </div>
    <div class="ch-opts">${ch.options.map(o => `<button type="button" class="ch-opt" data-key="${o.key}"><span class="ch-ico">${o.ico}</span><span class="ch-label">${escapeHtml(o.label)}</span></button>`).join('')}</div>
    <div class="ch-res" hidden></div>
    <p class="ch-note">${escapeHtml(ch.note || '')}</p>
  </div>`;
}

function bindChoices() {
  document.querySelectorAll('#storytoon .choice-card').forEach(card => {
    if (card.dataset.bound) return;
    card.dataset.bound = '1';
    card.addEventListener('click', ev => {
      const retry = ev.target.closest('.ch-retry');
      if (retry) {
        const res = card.querySelector('.ch-res');
        res.hidden = true; res.classList.remove('show'); res.innerHTML = '';
        card.classList.remove('answered');
        card.querySelectorAll('.ch-opt').forEach(b => b.classList.remove('active'));
        return;
      }
      const btn = ev.target.closest('.ch-opt');
      if (!btn) return;
      const ch = state.storytoon && state.storytoon.choices && state.storytoon.choices[card.dataset.choice];
      if (!ch) return;
      const idx = ch.options.findIndex(o => o.key === btn.dataset.key);
      const opt = ch.options[idx];
      if (!opt) return;
      renderChoiceResult(card, ch, opt, idx);
      const res = card.querySelector('.ch-res');
      const top = card.getBoundingClientRect().top;
      if (top < 60) window.scrollBy({ top: top - 90, behavior: 'smooth' });
      res.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });
}

function renderChoiceResult(card, ch, opt, idx) {
  const res = card.querySelector('.ch-res');
  const verdict = opt.verdict || { tone: 'mid', text: '그럴 수도 있지.' };
  res.innerHTML = `
    <div class="ch-figure">
      <img src="assets/img/toon/13_dosa_smug.webp" alt="팩폭을 날리는 도사" loading="lazy" decoding="async">
      <span class="ch-verdict ${verdict.tone}">${escapeHtml(verdict.text)}</span>
    </div>
    <div class="ch-line"><span class="ch-who">도사</span><p>${escapeHtml(opt.dosa)}</p></div>
    <div class="ch-metrics">${(ch.metrics || opt.metrics || []).map((m, i) => `
      <div class="ch-metric${ch.metrics && i === idx ? ' on' : ''}"><span class="ch-mk">${escapeHtml(m.k)}</span><span class="ch-bar"><i style="width:${m.v}%"></i></span><b>${m.v}</b></div>`).join('')}</div>
    <ul class="ch-acts">${(opt.acts || []).map(a => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
    <div class="ch-line me"><span class="ch-who">나</span><p>${escapeHtml(opt.me)}</p></div>
    <div class="ch-foot"><button type="button" class="ch-retry">다시 골라보기</button></div>`;
  res.hidden = false;
  card.classList.add('answered');
  card.querySelectorAll('.ch-opt').forEach(b => b.classList.toggle('active', b.dataset.key === opt.key));
  requestAnimationFrame(() => res.classList.add('show'));
}

/* 스크롤에 맞춰 컷이 톡톡 등장 */
function setupToonReveal() {
  const root = document.querySelector('#storytoon');
  if (!root) return;
  root.classList.add('reveal-on');
  const items = [...root.querySelectorAll('.cut')];
  if (!('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('in')); return; }
  if (window.__toonRevealIO) window.__toonRevealIO.disconnect();
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
  items.forEach((el, i) => { if (i < 2) el.classList.add('in'); else io.observe(el); });
  window.__toonRevealIO = io;
  clearTimeout(window.__toonRevealT);
  window.__toonRevealT = setTimeout(() => items.forEach(el => el.classList.add('in')), 5000);
}

/* =========================================================
   컷 공유 · 저장 · 오늘의 문패 · 두 잔의 차
   ========================================================= */
function findCut(id) {
  if (state.storytoon) {
    for (const ep of state.storytoon.episodes) {
      const c = ep.cuts.find(x => x.id === id);
      if (c) return c;
    }
  }
  if (state.pair) {
    const c = state.pair.cuts.find(x => x.id === id);
    if (c) return c;
  }
  return null;
}

function bindCutShare() {
  document.querySelectorAll('#storytoon .cut-save, #pair-result .cut-save').forEach(btn => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', ev => {
      ev.preventDefault(); ev.stopPropagation();
      openCutSheet(btn.dataset.cut);
    });
  });
}

function openCutSheet(id) {
  const cut = findCut(id);
  if (!cut) return;
  state.cut = cut;
  let modal = $('#cut-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'modal cut-modal';
    modal.id = 'cut-modal';
    modal.innerHTML = `<div class="backdrop" data-close></div>
      <div class="sheet">
        <button class="close-x" data-close>×</button>
        <div id="cut-sheet-body"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => modal.classList.remove('show')));
  }
  const line = cut.share || (cut.bubbles[0] && cut.bubbles[0].text) || cut.imgAlt;
  $('#cut-sheet-body').innerHTML = `
    <span class="cs-kicker">이 컷 보내기</span>
    <p class="cs-line">${escapeHtml(line)}</p>
    <div class="cs-btns">
      <button class="btn primary block" id="cs-save">🖼 이 컷 이미지로 저장</button>
      <button class="btn ghost block" id="cs-link" style="margin-top:8px">🔗 링크 복사 (이 컷부터 열림)</button>
      <button class="btn ghost block" id="cs-share" style="margin-top:8px">📤 공유 시트 열기</button>
    </div>
    <p class="cs-note">링크에는 내 사주 정보(생년월일시)가 담깁니다. 필요한 사람에게만 보내세요.</p>`;
  modal.classList.add('show');
  $('#cs-save').addEventListener('click', () => { modal.classList.remove('show'); saveCutImage(cut); });
  $('#cs-link').addEventListener('click', () => copyText(buildShareUrl(cut.id), '이 컷 링크를 복사했어요.'));
  $('#cs-share').addEventListener('click', () => shareUrl(buildShareUrl(cut.id), '내 사주 웹툰 — 사주각', line));
}

/* ---------------- 오늘의 문패 ---------------- */
function bindDaily(d) {
  const root = $('#daily');
  if (!root) return;
  root.querySelectorAll('[data-daily]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.daily === 'save') saveDailyImage(d);
    else {
      const text = `${d.dateLabel} · ${d.iljin}\n${d.line}\n“${d.card.line}”\n\n사주각 — 오늘의 문패`;
      const native = navigator.share;
      if (native) {
        native.call(navigator, { title: '오늘의 문패 — 사주각', text, url: buildShareUrl(null) }).catch(() => {
          copyText(text + '\n' + buildShareUrl(null), '오늘의 운세를 복사했어요.');
        });
      } else copyText(text + '\n' + buildShareUrl(null), '오늘의 운세를 복사했어요.');
    }
  }));
}

/* ---------------- 두 잔의 차 (궁합 특별편) ---------------- */
function bindPairTeaser() {
  const run = $('#pt-run');
  if (!run) return;
  state.secondGender = 'F';
  $$('#pt-gender button').forEach(b => b.addEventListener('click', () => {
    state.secondGender = b.dataset.g;
    $$('#pt-gender button').forEach(x => x.classList.toggle('on', x === b));
  }));
  run.addEventListener('click', () => {
    if (!state.chart) return;
    const dateStr = $('#pt-date').value;
    if (!dateStr) return toast('상대 생년월일을 넣어주세요.');
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm] = ($('#pt-time').value || '12:00').split(':').map(Number);
    const input = {
      name: $('#pt-name').value.trim(), year: y, month: m, day: d, hour: hh || 0, minute: mm || 0,
      calendar: 'solar', gender: state.secondGender, cityKey: state.input.cityKey,
      trueSolar: state.input.trueSolar, useEot: state.input.useEot, sect: state.input.sect, timeKnown: true
    };
    const c2 = computeChart(input);
    const sc = compatibility(state.chart, c2);
    const txt = buildCompatibility(state.chart, c2, sc);
    state.pair = buildPairToon(state.chart, c2, sc, txt);
    state.compat = { chart: c2, score: sc, txt };
    $('#pair-result').innerHTML = pairHtml(state.pair);
    document.querySelectorAll('#pair-result .cut').forEach(el => el.classList.add('in'));
    bindCutShare();
    bindPairActions();
    const el = $('#pair-ep');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function pairHtml(pair) {
  return `
  <section class="pair-ep" id="pair-ep">
    <header class="ep-banner pair-banner">
      <span class="ep-mark">合</span>
      <div class="ep-no">두 잔의 차 · 특별편</div>
      <h3 class="ep-title">${escapeHtml(pair.title)}</h3>
      <p class="ep-sub">${escapeHtml(pair.sub)}</p>
      <div class="ep-meta">${pair.cuts.length}컷 · ${escapeHtml(pair.flowLine)}</div>
      <div class="ep-rule"></div>
    </header>
    ${pair.cuts.map(cutHtml).join('')}
    <div class="pair-card" id="pair-card">
      <div class="pc-top">
        <div class="pc-score"><b>${pair.score}</b><span>/100</span></div>
        <div class="pc-txt"><strong>${escapeHtml(pair.grade)}</strong><p>${escapeHtml(pair.headline)}</p></div>
      </div>
      <ul class="pc-lines">${pair.lines.map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
      <div class="pc-roles">${pair.roles.map(r => `<span>${escapeHtml(r)}</span>`).join('')}</div>
      <p class="pc-fight"><b>부딪히는 지점</b> ${escapeHtml(pair.fights)}</p>
      <p class="pc-advice"><b>풀어가는 법</b> ${escapeHtml(pair.advice)}</p>
      <div class="pc-actions">
        <button class="btn ghost small" id="pair-save">🖼 궁합 카드 저장</button>
        <button class="btn ghost small" id="pair-share">📤 친구에게 보내기</button>
        <button class="btn ghost small" id="pair-more">💞 자세한 궁합 보기</button>
      </div>
    </div>
  </section>`;
}

function bindPairActions() {
  const pair = state.pair;
  if (!pair) return;
  $('#pair-save')?.addEventListener('click', () => savePairImage(pair));
  $('#pair-share')?.addEventListener('click', () => {
    const text = `${pair.title} — ${pair.score}점 · ${pair.grade}\n${pair.headline}\n“${pair.flowLine}”\n\n사주각 — 두 잔의 차`;
    shareUrl(buildShareUrl(null), '두 잔의 차 — 사주각', text);
  });
  $('#pair-more')?.addEventListener('click', () => {
    if (!state.compat) return;
    $('#c-name').value = state.compat.chart.meta.name || '';
    $('#c-date').value = state.compat.chart.meta.solar;
    $('#c-time').value = state.compat.chart.meta.solarTime || '12:00';
    state.secondGender = state.compat.chart.meta.gender || 'F';
    $$('#c-gender-seg button').forEach(x => x.classList.toggle('on', x.dataset.g === state.secondGender));
    openCompat();
    runCompat();
  });
}

/* ---------------- 이어 읽기 ---------------- */
function bindResume() {
  const chip = $('#resume-chip');
  if (chip) chip.addEventListener('click', () => {
    const t = document.getElementById(chip.dataset.cut);
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if (window.__resumeTimer) clearInterval(window.__resumeTimer);
  window.__resumeTimer = setInterval(() => {
    if (!state.storytoon || !state.chart) return;
    const cuts = [...document.querySelectorAll('#storytoon .cut')];
    if (!cuts.length) return;
    let last = null;
    for (const c of cuts) {
      if (c.getBoundingClientRect().top < window.innerHeight * .45) last = c; else break;
    }
    if (!last) return;
    try {
      localStorage.setItem('sajugak_resume', JSON.stringify({ cut: last.id, ilju: state.chart.ilju }));
    } catch {}
  }, 1200);
}

function jumpToHashCut() {
  const m = location.hash.match(/[?&]c=([\w-]+)/);
  if (!m) return;
  const t = document.getElementById(m[1]);
  if (!t) return;
  setTimeout(() => t.scrollIntoView({ behavior: 'auto', block: 'start' }), 260);
}

/* ---------------- 공유 유틸 ---------------- */
function buildShareUrl(cutId) {
  const b64 = encodeShare().split('#s=')[1] || '';
  return `${location.origin}${location.pathname}#s=${b64}${cutId ? `&c=${cutId}` : ''}`;
}

async function copyText(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  toast(msg || '복사했어요.');
}

async function shareUrl(url, title, text) {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; } catch {}
  }
  copyText(`${text}\n${url}`, '링크를 복사했어요.');
}

/* ---------------- 캔버스 — 컷 이미지 ---------------- */
function loadImage(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}

function drawCover(g, img, x, y, w, h, pos) {
  const [px, py] = String(pos || '50% 40%').split(/\s+/).map(v => parseFloat(v) / 100);
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale, sh = h / scale;
  const sx = Math.max(0, Math.min(img.width - sw, (img.width - sw) * (px || .5)));
  const sy = Math.max(0, Math.min(img.height - sh, (img.height - sh) * (py || .4)));
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function roundRect2(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function drawBrand(g, W, H, label) {
  g.textAlign = 'left';
  g.fillStyle = '#D9B36C'; g.font = '700 26px NoteSansKR, sans-serif';
  g.fillText('四柱閣 · 사주각', 56, H - 54);
  g.fillStyle = 'rgba(236,232,223,.55)'; g.font = '400 22px NoteSansKR, sans-serif';
  g.textAlign = 'right';
  g.fillText(label || 'sajugak — 내 여덟 글자를 우려낸 차 한 잔', W - 56, H - 54);
  g.textAlign = 'left';
}

async function saveCutImage(cut) {
  await document.fonts.ready;
  const W = 1080, H = 1620, IMG_H = 1010;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#07090F'; g.fillRect(0, 0, W, H);
  try {
    const img = await loadImage(cut.img);
    drawCover(g, img, 0, 0, W, IMG_H, cut.imgPos);
  } catch {}
  const grd = g.createLinearGradient(0, IMG_H - 260, 0, IMG_H);
  grd.addColorStop(0, 'rgba(7,9,15,0)'); grd.addColorStop(1, 'rgba(7,9,15,.96)');
  g.fillStyle = grd; g.fillRect(0, IMG_H - 260, W, 260);

  let cy = IMG_H + 78;
  g.fillStyle = '#D9B36C'; g.font = '700 24px NoteSansKR, sans-serif';
  g.fillText(`제 ${cut.no} 컷`, 56, cy); cy += 34;
  if (cut.narr && cut.narr[0]) {
    g.fillStyle = 'rgba(236,232,223,.72)'; g.font = '400 27px NoteSansKR, sans-serif';
    cy = wrapText(g, cut.narr[0], 56, cy + 8, W - 112, 40) + 40;
  }
  const lines = [];
  cut.bubbles.forEach(b => {
    if (b.who && b.kind !== 'think' && b.kind !== 'narr') lines.push([b.who, b.text]);
    else lines.push(['', b.text]);
  });
  if (cut.aside) lines.push(['', cut.aside]);
  for (const [who, text] of lines.slice(0, 4)) {
    if (cy > H - 220) break;
    if (who) {
      g.fillStyle = who === '도사' ? '#9FB6E4' : '#E7C685';
      g.font = '700 23px NoteSansKR, sans-serif';
      g.fillText(who, 56, cy); cy += 32;
    }
    g.fillStyle = '#ECE8DF'; g.font = who ? '400 34px SajuToon, NoteSansKR, sans-serif' : '400 29px NoteSansKR, sans-serif';
    cy = wrapText(g, `“${text}”`, 56, cy + 6, W - 112, 44) + 40;
  }
  g.fillStyle = 'rgba(217,179,108,.16)'; g.fillRect(56, H - 92, W - 112, 1);
  drawBrand(g, W, H, '내 사주 웹툰 · sajugak');
  downloadCanvas(cv, `사주각_${cut.no}컷.png`);
  toast('이 컷을 이미지로 저장했어요.');
}

async function saveDailyImage(d) {
  await document.fonts.ready;
  const W = 1080, H = 1350, IMG_H = 700;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#07090F'; g.fillRect(0, 0, W, H);
  try {
    const img = await loadImage(`assets/img/toon/${d.card.img}.webp`);
    drawCover(g, img, 0, 0, W, IMG_H, d.card.pos);
  } catch {}
  const grd = g.createLinearGradient(0, IMG_H - 220, 0, IMG_H + 20);
  grd.addColorStop(0, 'rgba(7,9,15,0)'); grd.addColorStop(1, '#07090F');
  g.fillStyle = grd; g.fillRect(0, IMG_H - 220, W, 240);

  g.fillStyle = '#D9B36C'; g.font = '700 26px NoteSansKR, sans-serif';
  g.fillText(`오늘의 문패 · ${d.dateLabel}`, 64, IMG_H + 78);
  g.fillStyle = 'rgba(236,232,223,.6)'; g.font = '400 24px NoteSansKR, sans-serif';
  g.fillText(`${d.iljin} · 찻잔 온도 ${d.heat}°`, 64, IMG_H + 118);
  g.fillStyle = '#F6E3B4'; g.font = '700 30px NoteSansKR, sans-serif';
  g.fillText(d.cupName, 64, IMG_H + 172);

  let cy = IMG_H + 240;
  g.fillStyle = '#ECE8DF'; g.font = '400 36px SajuToon, NoteSansKR, sans-serif';
  cy = wrapText(g, d.line, 64, cy, W - 128, 54) + 54;
  g.fillStyle = '#C9C6BF'; g.font = '400 30px NoteSansKR, sans-serif';
  cy = wrapText(g, `“${d.card.line}”`, 64, cy + 10, W - 128, 44) + 44;
  g.fillStyle = 'rgba(236,232,223,.45)'; g.font = '400 24px NoteSansKR, sans-serif';
  g.fillText(`행운의 시간 ${d.luckyTime} · 행운의 자리 ${d.luckyPlace}`, 64, H - 130);
  g.fillStyle = 'rgba(217,179,108,.16)'; g.fillRect(64, H - 106, W - 128, 1);
  drawBrand(g, W, H, '매일 밤 00:17 · sajugak');
  downloadCanvas(cv, `사주각_오늘의문패_${d.date}.png`);
  toast('오늘의 1컷을 저장했어요.');
}

async function savePairImage(pair) {
  await document.fonts.ready;
  const W = 1080, H = 1350, IMG_H = 620;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#07090F'; g.fillRect(0, 0, W, H);
  try {
    const img = await loadImage('assets/img/toon/47_two_cups.webp');
    drawCover(g, img, 0, 0, W, IMG_H, '50% 46%');
  } catch {}
  const grd = g.createLinearGradient(0, IMG_H - 240, 0, IMG_H + 30);
  grd.addColorStop(0, 'rgba(7,9,15,0)'); grd.addColorStop(1, '#07090F');
  g.fillStyle = grd; g.fillRect(0, IMG_H - 240, W, 270);

  g.fillStyle = '#D9B36C'; g.font = '700 26px NoteSansKR, sans-serif';
  g.fillText('두 잔의 차 · 궁합 특별편', 64, IMG_H + 74);
  g.fillStyle = '#ECE8DF'; g.font = '700 52px NoteSerifKR, serif';
  g.fillText(pair.title, 64, IMG_H + 140);
  g.fillStyle = '#F6E3B4'; g.font = '700 92px NoteSerifKR, serif';
  g.fillText(`${pair.score}`, 64, IMG_H + 246);
  const scoreW = g.measureText(`${pair.score}`).width;
  g.fillStyle = 'rgba(236,232,223,.6)'; g.font = '400 26px NoteSansKR, sans-serif';
  g.fillText('/ 100', 64 + scoreW + 14, IMG_H + 244);
  g.fillStyle = '#ECE8DF'; g.font = '700 32px NoteSansKR, sans-serif';
  g.fillText(pair.grade, 64, IMG_H + 300);

  let cy = IMG_H + 348;
  g.fillStyle = '#C9C6BF'; g.font = '400 26px NoteSansKR, sans-serif';
  for (const line of pair.lines.slice(0, 2)) {
    cy = wrapText(g, line, 64, cy, W - 128, 42) + 42;
  }
  cy += 6;
  g.fillStyle = '#E8C98A'; g.font = '700 23px NoteSansKR, sans-serif';
  g.fillText('부딪히는 지점', 64, cy); cy += 34;
  g.fillStyle = 'rgba(236,232,223,.66)'; g.font = '400 23px NoteSansKR, sans-serif';
  cy = wrapText(g, pair.fights, 64, cy, W - 128, 34) + 34;
  g.fillStyle = 'rgba(217,179,108,.16)'; g.fillRect(64, H - 106, W - 128, 1);
  drawBrand(g, W, H, '궁합은 점수가 아니라 역할 · sajugak');
  downloadCanvas(cv, `사주각_궁합_${pair.title.replace(/\s/g, '')}.png`);
  toast('궁합 카드를 저장했어요.');
}

function downloadCanvas(cv, filename) {
  const a = document.createElement('a');
  a.href = cv.toDataURL('image/png');
  a.download = filename;
  a.click();
}

function toonCardHtml(card) {
  const c = state.chart, deep = state.deep;
  if (card.type === 'welcome') {
    return `<div class="info-card welcome">
      <div class="ic-head"><span>四柱閣 · 八字符</span><b>오늘의 차에 뜬 여덟 글자</b></div>
      <div class="welcome-grid">
        <div><span>원국</span><b>${escapeHtml(card.pillarTxt)}</b></div>
        <div><span>일간</span><b>${c.dayGan} · ${escapeHtml(card.stem.short)}</b></div>
        <div><span>일지</span><b>${c.dayZhi} · ${escapeHtml(card.animal)}</b></div>
        <div><span>오행</span><b>${['목', '화', '토', '금', '수'].map(k => `${k}${card.count[k]}`).join(' · ')}</b></div>
      </div>
    </div>`;
  }
  if (card.type === 'truth') {
    return `<div class="info-card truth">
      <div class="ic-head"><span>MASTER</span><b>도사의 고백</b></div>
      <p class="truth-line">“나는 가게를 지킨 게 아니라, 문을 닫은 거야.”</p>
      <div class="diag-grid">
        <div><span>지금 대운</span><b>${escapeHtml(card.cur.gz)} ${escapeHtml(card.cur.sipsung)}</b></div>
        <div><span>${escapeHtml(card.strengthLabel)}</span><b>${escapeHtml(card.dominant)} 기운</b></div>
      </div>
      <p class="truth-note">네 사주가 무서울 때가 와도, 문을 닫지는 마.</p>
    </div>`;
  }
  if (card.type === 'diagnosis') {
    const items = [
      ['일간', `${c.dayGan}(${c.pillars[2].ganKor}) · ${c.pillars[2].ganEl}`],
      ['신강·신약', deep.summary.metrics.find(m => m.k === '신강·신약')?.v || '—'],
      ['주도 십성', `${deep.summary.metrics.find(m => m.k === '주도 십성')?.v || ''}`],
      ['용신 방향', `${deep.yongEl} 보강`],
      ['부족 오행', `${deep.weakEl} ${c.ohaeng.count[deep.weakEl]}개`],
      ['신살', [...new Set(c.sinsal.map(x => x.name))].slice(0, 3).join(' · ') || '없음']
    ];
    return `<div class="info-card diag"><div class="ic-head"><span>四柱診斷</span><b>이 사주의 진단서</b></div>
      <div class="diag-grid">${items.map(([k, v]) => `<div><span>${escapeHtml(k)}</span><b>${escapeHtml(v)}</b></div>`).join('')}</div></div>`;
  }
  if (card.type === 'spouse') {
    return `<div class="info-card spouse">
      <div class="ic-head"><span>PROFILE</span><b>프로필 상세</b></div>
      <div class="spouse-row"><span>외형·분위기</span><p>${escapeHtml(card.spouse.look)}</p></div>
      <div class="spouse-row"><span>직업·생활</span><p>${escapeHtml(card.spouse.job)}</p></div>
      <div class="spouse-row"><span>인연의 결</span><p>${escapeHtml(card.spouse.from)}</p></div>
      <div class="spouse-tags"><span>${card.el}의 결</span><span>${escapeHtml(card.el)} 기운</span></div>
    </div>`;
  }
  if (card.type === 'chips') {
    return `<div class="info-card chips-card">
      <div class="ic-head"><span>MATCH</span><b>찰떡궁합 키워드</b></div>
      <div class="chips">
        ${card.partnerStems.map(s => `<span class="chip-s">${s} 일간</span>`).join('')}
        <span class="chip-s">배우자성 ${card.spouseEl}</span>
        ${card.loveStar.map(s => `<span class="chip-s">${s}</span>`).join('')}
        ${card.noble.map(s => `<span class="chip-s good">${s}</span>`).join('')}
      </div>
    </div>`;
  }
  if (card.type === 'timing') {
    return `<div class="info-card timing">
      <div class="ic-head"><span>TIMING</span><b>${card.genderM ? '정재' : '정관'}가 들어오는 해</b></div>
      <div class="timing-row">${card.years.length
        ? card.years.map(y => `<span class="year-chip"><b>${y.year}</b><i>${y.gz} · ${y.sp}</i></span>`).join('')
        : '<span class="year-chip muted">10년 안에 뚜렷한 해가 없어요 — 대운 흐름을 보세요</span>'}</div>
    </div>`;
  }
  if (card.type === 'fit') {
    return `<div class="info-card fit">
      <div class="ic-head"><span>MONEY</span><b>수입원 적합도</b></div>
      ${card.fit.map(f => `<div class="fit-row">
        <span class="fit-k">${escapeHtml(f.k)}<em>${escapeHtml(f.d)}</em></span>
        <span class="fit-bar"><i style="width:${f.v}%"></i></span>
        <b>${f.v}</b></div>`).join('')}
    </div>`;
  }
  if (card.type === 'jobs') {
    return `<div class="info-card jobs">
      <div class="ic-head"><span>CLASS</span><b>천직 TOP 5</b></div>
      <ol class="job-list">${card.jobs.map((j, i) => `
        <li><span class="rank">${i + 1}</span><div><b>${escapeHtml(j.n)}</b><em>${escapeHtml(j.w)}</em></div></li>`).join('')}</ol>
    </div>`;
  }
  if (card.type === 'career') {
    return `<div class="info-card career">
      <div class="ic-head"><span>CAREER</span><b>승부수 카드</b></div>
      <div class="diag-grid">
        <div><span>관성</span><b>${card.gwan}개</b></div>
        <div><span>인성</span><b>${card.inSeong}개</b></div>
        <div><span>현재 대운</span><b>${card.cur.gz} ${card.cur.sipsung}</b></div>
        <div><span>이동 창</span><b>${card.moveWindow.map(d => `${d.startAge}~${d.endAge}세`).join(' · ') || '현재 대운'}</b></div>
      </div>
    </div>`;
  }
  if (card.type === 'luck') {
    return `<div class="info-card luck">
      <div class="ic-head"><span>INVENTORY</span><b>개운 아이템 6종 · ${card.luck.element} 보강</b></div>
      <div class="luck-grid">${card.luck.items.map(it => `
        <div class="luck-card">
          <div class="lk-top"><span class="lk-ico">${it.icon}</span><span class="lk-lab">${escapeHtml(it.label)}</span></div>
          <div class="lk-val"${it.hex ? ` style="--sw:${it.hex}"` : ''}>${it.hex ? '<i class="sw"></i>' : ''}${escapeHtml(it.value)}</div>
          <p>${escapeHtml(it.note)}</p>
        </div>`).join('')}</div>
    </div>`;
  }
  if (card.type === 'routine') {
    return `<div class="info-card routine">
      <div class="ic-head"><span>ROUTINE</span><b>하루 10분 개운 루틴</b></div>
      <div class="routine">${card.routine.map(x => `
        <div class="rt"><span>${escapeHtml(x.t)}</span><p>${escapeHtml(x.d)}</p></div>`).join('')}</div>
    </div>`;
  }
  if (card.type === 'timeline') {
    return `<div class="info-card timeline">
      <div class="ic-head"><span>DAEUN</span><b>10년 대운 타임라인</b></div>
      <div class="tl-row">${card.list.map(d => `
        <div class="tl-item ${d.startYear === card.cur.startYear ? 'now' : ''}">
          <b>${d.startAge}</b><span>${d.gz}</span><i>${d.sipsung}</i>
        </div>`).join('')}</div>
      <p class="tl-note">숫자는 시작 나이(만) · 지금은 ${card.cur.gz} ${card.cur.sipsung} 대운</p>
    </div>`;
  }
  if (card.type === 'keywords') {
    return `<div class="info-card keywords">
      <div class="ic-head"><span>KEYWORD</span><b>${escapeHtml(card.label)}</b></div>
      <div class="chips">${card.keywords.map(k => `<span class="chip-s">#${escapeHtml(k)}</span>`).join('')}</div>
    </div>`;
  }
  return '';
}

/* ---------------- 화별 이동 바 ---------------- */
function notebookHtml(st) {
  const groups = st.episodes.map(ep => {
    const cards = ep.cuts.filter(c => c.card).map(c => toonCardHtml(c.card)).join('');
    const notes = (ep.notes || []).map(n => `<li>${escapeHtml(n)}</li>`).join('');
    if (!cards && !notes) return '';
    return `<details class="nb-sec">
      <summary>
        <span class="nb-ep">${escapeHtml(ep.no === 'PROLOGUE' ? '프롤로그' : ep.no)}</span>
        <b>${escapeHtml(ep.title)}</b>
        <i>${notes ? '메모 ' : ''}${ep.cuts.length}컷</i>
      </summary>
      <div class="nb-body">
        ${notes ? `<ul class="nb-notes">${notes}</ul>` : ''}
        <div class="nb-cards">${cards}</div>
      </div>
    </details>`;
  }).join('');
  return `<section class="dosa-note" id="dosa-note">
    <header class="note-head">
      <span class="note-kicker">APPENDIX · 四柱手帖</span>
      <h3>도사님의 요약 수첩</h3>
      <p>본편에서 말로 지나간 스펙만 표로 모았습니다. 읽는 동안엔 펼 필요 없어요.</p>
    </header>
    ${groups}
  </section>`;
}

function epNavHtml(st) {
  const shortNo = (ep) => ep.no === 'PROLOGUE' ? '序' : ep.id === 'ep6' ? '終' : (ep.no.replace(/[^0-9]/g, '') || '+');
  const label = (ep) => ep.no === 'PROLOGUE' ? '00:17' : (ep.label.replace(/^\d잔\s*/, '').replace(/^마지막 잔$/, '마지막') || ep.no);
  return `<div class="ep-nav-track">
    ${st.episodes.map(ep => `<a class="ep-chip" href="#${ep.id}" data-ep="${ep.id}"><b>${shortNo(ep)}</b><span>${escapeHtml(label(ep))}</span></a>`).join('')}
    <a class="ep-chip ep-chip-lock" href="#pair-teaser" data-ep="pair-teaser"><b>合</b><span>두 잔</span></a>
    <a class="ep-chip ep-chip-lock" href="#ep-special" data-ep="ep-special"><b>+</b><span>특별편</span></a>
  </div>
  <div class="ep-progress"><i id="ep-progress-bar"></i></div>`;
}

function bindEpisodeNav(st) {
  const nav = $('#ep-nav');
  if (!nav) return;
  const chips = [...nav.querySelectorAll('.ep-chip')];
  const eps = [...document.querySelectorAll('#webtoon-block .episode, #pair-teaser')];
  if (window.__epObserver) window.__epObserver.disconnect();
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const id = e.target.dataset.ep;
      chips.forEach(ch => ch.classList.toggle('active', ch.dataset.ep === id));
      const active = chips.find(ch => ch.dataset.ep === id);
      if (active && nav.scrollWidth > nav.clientWidth) {
        const r = active.getBoundingClientRect(), nr = nav.getBoundingClientRect();
        if (r.left < nr.left + 20 || r.right > nr.right - 20) {
          nav.scrollTo({ left: nav.scrollLeft + (r.left - nr.left) - 24, behavior: 'smooth' });
        }
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
  eps.forEach(ep => io.observe(ep));
  window.__epObserver = io;
  chips.forEach(ch => ch.addEventListener('click', (ev) => {
    const target = document.querySelector(ch.getAttribute('href'));
    if (!target) return;
    ev.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', ch.getAttribute('href'));
  }));
}

function setupProgress() {
  const bar = $('#ep-progress-bar');
  const viewer = $('#webtoon-block');
  if (!bar || !viewer) return;
  const onScroll = () => {
    const rect = viewer.getBoundingClientRect();
    const total = rect.height - window.innerHeight * .6;
    const done = Math.min(1, Math.max(0, (-rect.top + window.innerHeight * .3) / Math.max(1, total)));
    bar.style.width = (done * 100).toFixed(1) + '%';
  };
  window.removeEventListener('scroll', window.__epProg);
  window.__epProg = onScroll;
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function cardHtml(title, body, extra) {
  return `<div class="block-head"><h3>${title}</h3></div>${body.map(p => `<p>${escapeHtml(p)}</p>`).join('')}${extra}`;
}

function wealthSvg(deep) {
  const ds = deep.daeun;
  const W = 340, H = 146, x0 = 26, x1 = 314, y0 = 112, y1 = 34;
  const pts = ds.map((d, i) => {
    const x = x0 + (i * (x1 - x0)) / Math.max(1, ds.length - 1);
    const y = y0 - ((d.wealth - 15) / 85) * (y0 - y1);
    return { x, y, d };
  });
  const line = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${x0},${y0} ${line} ${x1},${y0}`;
  return `<div class="wealth">
    <div class="wealth-head"><span>재산 그래프</span><b>가장 좋은 구간: ${escapeHtml(deep.wealthPeak.age)} (${escapeHtml(deep.wealthPeak.label)})</b></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="대운별 재산 지수 그래프">
      <defs><linearGradient id="wgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9B36C" stop-opacity=".45"/><stop offset="1" stop-color="#D9B36C" stop-opacity="0"/></linearGradient></defs>
      <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="rgba(255,255,255,.12)"/>
      <polygon points="${area}" fill="url(#wgrad)"/>
      <polyline points="${line}" fill="none" stroke="#D9B36C" stroke-width="2" stroke-linejoin="round"/>
      ${pts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.8" fill="${p.d.now ? '#F3E2B8' : '#8E7434'}"/>
        <text x="${p.x.toFixed(1)}" y="${(p.y - 7).toFixed(1)}" text-anchor="middle" font-size="8" fill="#C9C6BF">${p.d.wealth}</text>
        <text x="${p.x.toFixed(1)}" y="140" text-anchor="middle" font-size="8" fill="#6F7284">${p.d.startAge}세</text>`).join('')}
    </svg>
    <p class="score-foot">재산 지수는 대운의 십성과 원국 재성·식상의 조화를 반영한 상대 지표입니다. 절대 금액이 아니라 “언제 힘이 실리는가”를 보는 용도예요.</p>
  </div>`;
}

/* ---------------- 6컷 웹툰 ---------------- */
function webtoonHtml(w) {
  return `
  <div class="block-head"><h3>내 사주 6컷 웹툰</h3><span class="note">${escapeHtml(w.tagline)}</span></div>
  <div class="toon">
    ${w.cuts.map(c => `
    <article class="cut" data-cut="${c.no}">
      <div class="cut-art">${c.art}<span class="cut-badge">${escapeHtml(c.badge)}</span></div>
      <div class="cut-body">
        <div class="cut-head"><h4>${c.no}컷 · ${escapeHtml(c.title)}</h4><span class="cut-cap">${escapeHtml(c.caption)}</span></div>
        ${c.narr.map(p => `<p class="cut-narr">${escapeHtml(p)}</p>`).join('')}
        <div class="bubbles">${c.bubbles.map(b => `<div class="bubble ${b.kind}"><span class="b-who">${escapeHtml(b.who)}</span>${escapeHtml(b.text)}</div>`).join('')}</div>
        <span class="cut-foot">${escapeHtml(c.foot)}</span>
      </div>
    </article>`).join('')}
  </div>
  <p class="toon-closing">${escapeHtml(w.closing)}</p>`;
}

function drawRadar(count) {
  const keys = ['목', '화', '토', '금', '수'];
  const cx = 100, cy = 100, R = 74;
  const maxV = Math.max(...keys.map(k => count[k]), 3);
  const pts = keys.map((k, i) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const rr = 20 + (count[k] / maxV) * (R - 20);
    return [cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr];
  });
  let grid = '';
  [0.33, 0.66, 1].forEach(f => {
    const p = keys.map((k, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      return `${cx + Math.cos(ang) * R * f},${cy + Math.sin(ang) * R * f}`;
    }).join(' ');
    grid += `<polygon points="${p}" fill="none" stroke="rgba(217,179,108,.14)"/>`;
  });
  const axes = keys.map((k, i) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(ang) * R}" y2="${cy + Math.sin(ang) * R}" stroke="rgba(255,255,255,.08)"/>
      <text x="${cx + Math.cos(ang) * (R + 14)}" y="${cy + Math.sin(ang) * (R + 14) + 4}" text-anchor="middle" font-size="10" fill="${EL_COLOR[k]}">${k}</text>`;
  }).join('');
  $('#radar').innerHTML = `${grid}${axes}
    <polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="rgba(217,179,108,.22)" stroke="#D9B36C" stroke-width="1.5"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="${EL_COLOR[keys[i]]}"/>`).join('')}`;
}

function scrollToTheme() {
  const map = { life: '#ep-cover', year: '#ep6', love: '#ep2', money: '#ep3' };
  const target = map[state.theme];
  if (typeof target === 'string') $(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------- sticky cta ---------------- */
function setupSticky() {
  const el = $('#sticky-cta');
  const hook = $('#ep-special');
  const onScroll = () => {
    if (!state.report || state.unlocked) { el.classList.remove('show'); return; }
    if (!hook) { el.classList.remove('show'); return; }
    const r = hook.getBoundingClientRect();
    // 잠금 섹션 안으로 들어왔을 때만 띄운다 — 본편 컷을 가리지 않도록
    el.classList.toggle('show', r.top < 80 && r.bottom > window.innerHeight * .55);
  };
  window.removeEventListener('scroll', window.__sticky);
  window.__sticky = onScroll;
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---------------- paywall ---------------- */
function openModal(sel) { $(sel).classList.add('show'); }
function closeModal(sel) { const el = $(sel); if (el) el.classList.remove('show'); }

function doPay() {
  const btn = $('#btn-pay');
  btn.disabled = true; btn.textContent = '결제 처리 중…';
  setTimeout(() => {
    state.unlocked = true;
    document.body.classList.add('unlocked');
    localStorage.setItem('sajugak_unlocked', '1');
    $('#paywall-modal').classList.remove('show');
    $('#sticky-cta').classList.remove('show');
    btn.disabled = false; btn.textContent = '결제하고 열기 (테스트)';
    toast('상세 리포트가 열렸어요. (테스트 모드)');
    document.querySelector('#paid-months .block-head').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 1100);
}

function doNotify() {
  localStorage.setItem('sajugak_notify', '1');
  $('#paywall-modal').classList.remove('show');
  toast('오픈 알림을 신청했어요. (테스트 저장)');
}

function checkUnlock() {
  if (localStorage.getItem('sajugak_unlocked') === '1') {
    state.unlocked = true;
    document.body.classList.add('unlocked');
  }
}

/* ---------------- share ---------------- */
function encodeShare() {
  const i = state.input;
  const obj = { y: i.year, m: i.month, d: i.day, h: i.hour, mi: i.minute, g: i.gender, c: i.cityKey, cal: i.calendar, lp: i.leap ? 1 : 0, ts: i.trueSolar ? 1 : 0, tk: i.timeKnown ? 1 : 0, n: i.name || '' };
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/=+$/, '');
  return `${location.origin}${location.pathname}#s=${b64}`;
}

function openShare() {
  $('#share-url').value = encodeShare();
  openModal('#share-modal');
}

async function copyShare() {
  const url = $('#share-url').value;
  try {
    await navigator.clipboard.writeText(url);
    toast('링크를 복사했어요.');
  } catch {
    $('#share-url').select();
    document.execCommand('copy');
    toast('링크를 복사했어요.');
  }
}

async function nativeShare() {
  const url = $('#share-url').value;
  if (navigator.share) {
    try { await navigator.share({ title: '내 사주 — 사주각', text: state.report.headline.oneLine, url }); return; } catch {}
  }
  copyShare();
}

function checkUrlShare() {
  const h = location.hash;
  if (!h.startsWith('#s=')) return;
  try {
    const raw = h.slice(3).split('&')[0];
    const obj = JSON.parse(decodeURIComponent(escape(atob(raw))));
    $('#birth-date').value = `${obj.y}-${String(obj.m).padStart(2, '0')}-${String(obj.d).padStart(2, '0')}`;
    $('#birth-time').value = `${String(obj.h).padStart(2, '0')}:${String(obj.mi).padStart(2, '0')}`;
    $('#name').value = obj.n || '';
    $('#city').value = obj.c || 'seoul';
    if (obj.cal === 'lunar') { calendar = 'lunar'; $$('#cal-seg button').forEach(b => b.classList.toggle('on', b.dataset.cal === 'lunar')); $('#leap-wrap').classList.remove('hidden'); $('#leap').checked = !!obj.lp; }
    setGender(obj.g === 'F' ? 'F' : 'M');
    $('#true-solar').checked = !!obj.ts;
    if (!obj.tk) { $('#time-unknown').checked = true; $('#birth-time').disabled = true; }
    setTimeout(submit, 120);
  } catch (e) { console.warn(e); }
}

/* ---------------- 사주 카드 ---------------- */
async function downloadCard() {
  const c = state.chart, r = state.report;
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  await document.fonts.ready;

  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0B0F1A'); bg.addColorStop(.55, '#121828'); bg.addColorStop(1, '#080A12');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  const glow = g.createRadialGradient(W * .8, 120, 0, W * .8, 120, 700);
  glow.addColorStop(0, 'rgba(217,179,108,.22)'); glow.addColorStop(1, 'rgba(217,179,108,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);

  g.strokeStyle = 'rgba(217,179,108,.35)'; g.lineWidth = 2;
  g.strokeRect(40, 40, W - 80, H - 80);

  g.fillStyle = 'rgba(217,179,108,.28)';
  g.font = '700 170px NoteSerifKR, serif';
  g.fillText('四柱', W - 390, 250);

  g.fillStyle = '#D9B36C'; g.font = '700 26px NoteSansKR, sans-serif';
  g.fillText('四柱閣  ·  SAJUGAK', 90, 120);

  g.fillStyle = '#ECE8DF'; g.font = '700 58px NoteSerifKR, serif';
  g.fillText((c.meta.name || '나') + '의 사주', 90, 230);

  g.fillStyle = '#9C9CAB'; g.font = '400 26px NoteSansKR, sans-serif';
  g.fillText(`${c.meta.solar.replace(/-/g, '.')} ${c.meta.timeKnown ? c.meta.solarTime : '(시간 모름)'} · ${c.meta.genderKor} · ${r.iljuName}`, 90, 280);

  // 한 줄
  g.fillStyle = '#F3E2B8'; g.font = '700 40px NoteSerifKR, serif';
  wrapText(g, r.headline.title, 90, 380, W - 180, 52);
  g.fillStyle = '#C9C6BF'; g.font = '400 27px NoteSansKR, sans-serif';
  wrapText(g, r.headline.oneLine, 90, 470, W - 180, 40);

  // 4주
  const startY = 590, boxW = 198, gap = 22, x0 = 90;
  c.pillars.forEach((p, i) => {
    const x = x0 + i * (boxW + gap);
    g.fillStyle = 'rgba(255,255,255,.04)'; g.strokeStyle = i === 2 ? 'rgba(217,179,108,.7)' : 'rgba(255,255,255,.1)';
    g.lineWidth = i === 2 ? 2 : 1;
    roundRect(g, x, startY, boxW, 250, 22); g.fill(); g.stroke();
    g.textAlign = 'center';
    g.fillStyle = '#9C9CAB'; g.font = '400 24px NoteSansKR, sans-serif';
    g.fillText(p.pos, x + boxW / 2, startY + 42);
    if (p.unknown) {
      g.fillStyle = '#6F7284'; g.font = '700 54px NoteSerifKR, serif';
      g.fillText('?', x + boxW / 2, startY + 130);
    } else {
      g.fillStyle = EL_COLOR[p.ganEl]; g.font = '700 74px NoteSerifKR, serif';
      g.fillText(p.gan, x + boxW / 2, startY + 130);
      g.fillStyle = EL_COLOR[p.zhiEl];
      g.fillText(p.zhi, x + boxW / 2, startY + 205);
      g.fillStyle = '#8A8A99'; g.font = '400 20px NoteSansKR, sans-serif';
      g.fillText(`${p.ganKor}${p.zhiKor}`, x + boxW / 2, startY + 238);
    }
    g.textAlign = 'left';
  });

  // 오행
  let bx = 90, by = 900;
  g.fillStyle = '#9C9CAB'; g.font = '400 24px NoteSansKR, sans-serif';
  g.fillText('오행', 90, by - 18);
  ['목', '화', '토', '금', '수'].forEach((k, i) => {
    const cnt = c.ohaeng.count[k];
    const w = 60 + cnt * 34;
    const yy = by + i * 44;
    g.fillStyle = 'rgba(255,255,255,.06)'; roundRect(g, 150, yy, 300, 16, 8); g.fill();
    g.fillStyle = EL_COLOR[k]; roundRect(g, 150, yy, Math.max(12, w), 16, 8); g.fill();
    g.fillStyle = '#C9C6BF'; g.font = '400 22px NoteSansKR, sans-serif';
    g.fillText(`${k} ${cnt}`, 470, yy + 16);
  });

  // 태그
  g.fillStyle = '#9C9CAB'; g.font = '400 24px NoteSansKR, sans-serif';
  g.fillText('키워드', 620, by - 18);
  r.headline.tags.slice(0, 4).forEach((t, i) => {
    const yy = by + i * 46;
    g.fillStyle = 'rgba(217,179,108,.12)'; roundRect(g, 620, yy, 340, 36, 18); g.fill();
    g.fillStyle = '#F3E2B8'; g.font = '400 22px NoteSansKR, sans-serif';
    g.fillText('#' + t, 640, yy + 25);
  });

  // 2027 키워드
  g.fillStyle = 'rgba(217,179,108,.1)'; roundRect(g, 90, 1150, W - 180, 90, 18); g.fill();
  g.fillStyle = '#D9B36C'; g.font = '700 24px NoteSansKR, sans-serif';
  g.fillText('2027 정미년', 116, 1188);
  g.fillStyle = '#ECE8DF'; g.font = '400 26px NoteSansKR, sans-serif';
  g.fillText(r.free.seun2027.keywords.map(k => '#' + k).join('   '), 116, 1218);
  g.fillStyle = '#9C9CAB'; g.font = '400 22px NoteSansKR, sans-serif';
  g.fillText('상세 월별 운세는 사주각에서', 116, 1252);

  g.fillStyle = '#6F7284'; g.font = '400 22px NoteSansKR, sans-serif';
  g.fillText('24절기 · 진태양시 보정 만세력 기반  |  sajugak.app', 90, 1290);

  const url = cv.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `사주카드_${c.meta.name || '나'}_${c.ilju}.png`;
  a.click();
  toast('사주 카드를 저장했어요.');
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function wrapText(g, text, x, y, maxW, lh) {
  // 공백 단위로 먼저 끊고, 한 단어가 너무 길 때만 글자 단위로 끊습니다.
  const words = String(text).split(' ');
  let line = '', yy = y;
  const push = () => { g.fillText(line, x, yy); yy += lh; line = ''; };
  for (const w of words) {
    const cand = line ? line + ' ' + w : w;
    if (g.measureText(cand).width <= maxW) { line = cand; continue; }
    if (line) push();
    if (g.measureText(w).width <= maxW) { line = w; continue; }
    for (const ch of w) {
      if (g.measureText(line + ch).width > maxW) push();
      line += ch;
    }
  }
  if (line) g.fillText(line, x, yy);
  return yy;
}

/* ---------------- 궁합 ---------------- */
function openCompat() {
  $('#view-result').classList.remove('show');
  $('#view-compat').classList.add('show');
  window.scrollTo({ top: 0 });
}

function runCompat() {
  if (!state.chart) return;
  const [y, m, d] = ($('#c-date').value || '2001-05-20').split('-').map(Number);
  const tu = $('#c-time-unknown').checked;
  const [hh, mm] = ($('#c-time').value || '12:00').split(':').map(Number);
  const input = {
    name: $('#c-name').value.trim(), year: y, month: m, day: d, hour: hh || 0, minute: mm || 0,
    calendar: 'solar', gender: state.secondGender, cityKey: state.input.cityKey,
    trueSolar: state.input.trueSolar, useEot: state.input.useEot, sect: state.input.sect, timeKnown: !tu
  };
  const c2 = computeChart(input);
  const score = compatibility(state.chart, c2);
  state.compat = { chart: c2, score };
  const txt = buildCompatibility(state.chart, c2, score);
  const aName = state.chart.meta.name || '나', bName = c2.meta.name || '상대';

  $('#compat-result').innerHTML = `
    <div class="card block">
      <div class="gauge">
        <div class="num">${score.score}</div>
        <div>
          <div class="grade">${escapeHtml(score.grade)}</div>
          <div class="sub">${escapeHtml(txt.headline)}</div>
        </div>
      </div>
      <div style="margin-top:18px" class="two-col">
        <div class="mini-card"><h5>${escapeHtml(aName)}</h5><p>${state.chart.ilju} 일주 · ${state.report.brief.strength}</p><p>${escapeHtml(state.report.headline.tags.slice(0,3).map(t=>'#'+t).join(' '))}</p></div>
        <div class="mini-card"><h5>${escapeHtml(bName)}</h5><p>${c2.ilju} 일주 · ${buildReport(c2).brief.strength}</p><p>${escapeHtml(buildReport(c2).headline.tags.slice(0,3).map(t=>'#'+t).join(' '))}</p></div>
      </div>
      ${txt.lines.map(l => `<p style="font-size:14.5px;color:#D6D3CB;margin:14px 0 0">${escapeHtml(l)}</p>`).join('')}
    </div>
    <div class="card block locked" id="compat-locked">
      <div class="block-head"><h3>더 깊은 궁합</h3><span class="note">상세</span></div>
      <div class="content">
        <p style="font-size:14px;color:var(--muted)"><b style="color:var(--gold-2)">부딪히는 지점</b> — ${escapeHtml(txt.fights)}</p>
        <p style="font-size:14px;color:var(--muted)"><b style="color:var(--gold-2)">잘 풀어가는 법</b> — ${escapeHtml(txt.advice)}</p>
      </div>
      <div class="lock-overlay">
        <div class="lock-ico">🔒</div>
        <h4>우리가 싸우는 이유까지</h4>
        <p>부딪히는 지점과 화해법, 오행 보완 포인트를 열어보세요.</p>
        <button class="btn primary small open-paywall">1,900원으로 열기</button>
      </div>
    </div>
    <div class="actions"><button class="btn ghost small" id="btn-compat-again">↺ 다른 사람과 해보기</button></div>`;
  $('#compat-result').classList.add('show');
  if (state.unlocked) document.body.classList.add('unlocked');
  $$('#compat-result .open-paywall').forEach(b => b.addEventListener('click', () => openModal('#paywall-modal')));
  $('#btn-compat-again').addEventListener('click', () => $('#compat-result').classList.remove('show'));
}

/* ---------------- util ---------------- */
function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}


/* =========================================================
   웹툰 다시 그리기 + AI 대본 (v8)
   ========================================================= */
function currentTopCutId() {
  const cuts = [...document.querySelectorAll('#storytoon .cut')];
  for (const c of cuts) {
    if (c.getBoundingClientRect().bottom > 80) return c.id;
  }
  return null;
}

function paintToon(anchorCut) {
  const st = state.storytoon;
  if (!st || !state.daily || !state.chart) return;
  const keep = anchorCut || null;
  const streak = touchStreak(state.daily.date);
  $('#storytoon').innerHTML = coverHtml(st) + resumeHtml() + dailyHtml(state.daily, streak)
    + st.episodes.map(episodeHtml).join('')
    + pairTeaserHtml()
    + notebookHtml(st);
  $('#ep-nav').innerHTML = epNavHtml(st);
  bindEpisodeNav(st);
  bindChoices();
  bindCutShare();
  bindDaily(state.daily);
  bindPairTeaser();
  bindResume();
  setupToonReveal();
  updateAiState();
  if (keep) {
    const el = document.getElementById(keep);
    if (el) el.scrollIntoView({ block: 'start' });
  } else {
    jumpToHashCut();
  }
}

function applyAiEpisodes(aiEps, model, partial = false) {
  const st = state.storytoon;
  if (!st) return;
  const local = state.localEpisodes || st.episodes;
  state.localEpisodes = local;
  const merged = aiEps.concat(local.slice(aiEps.length));
  state.storytoon = { ...st, episodes: merged, cutCount: merged.reduce((a, e) => a + e.cuts.length, 0), ai: { model, partial } };
  state.storytoon.cover = { ...st.cover, chars: `${state.storytoon.cutCount}컷 · 7장 · 선택지 3개 · AI 맞춤` };
}

function updateAiState() {
  const el = $('#ai-state');
  if (!el) return;
  const st = state.storytoon;
  const cfg = getScriptConfig();
  if (st && st.ai) {
    el.innerHTML = `✦ <b>AI 맞춤 대본</b> · ${escapeHtml(st.ai.model || 'LLM')}${st.ai.partial ? ' · 일부 장은 로컬 대본' : ''}`;
    el.classList.add('on');
    $('#ai-open').textContent = '✦ AI 대본 다시 짓기';
  } else if (scriptReady(cfg)) {
    el.innerHTML = `${scriptModeLabel(cfg)} 준비됨 — <b>AI 대본 짓기</b>를 누르면 이 사주로 다시 씁니다`;
    el.classList.remove('on');
    $('#ai-open').textContent = '✦ AI 대본 설정';
  } else {
    el.innerHTML = '지금은 <b>로컬 초장편 대본</b> · 키 없이 바로 읽기';
    el.classList.remove('on');
    $('#ai-open').textContent = '✦ AI 대본 설정';
  }
}

function setAiProgress(show, line, count) {
  const box = $('#ai-progress');
  if (!box) return;
  box.hidden = !show;
  if (line != null) $('#ai-progress-line').textContent = line;
  if (count != null) $('#ai-progress-count').textContent = count;
}

function syncAiForm(cfg) {
  $$('input[name="ai-mode"]').forEach(r => { r.checked = r.value === cfg.mode; });
  $('#ai-proxy').value = cfg.proxyUrl || '';
  $('#ai-provider').value = cfg.provider || 'openai';
  $('#ai-model').value = cfg.model || '';
  $('#ai-key').value = cfg.apiKey || '';
  $('#ai-proxy-field').hidden = cfg.mode !== 'proxy';
  $('#ai-direct-field').hidden = cfg.mode !== 'direct';
}

function readAiForm() {
  const mode = ($$('input[name="ai-mode"]').find(r => r.checked) || {}).value || 'off';
  return {
    mode,
    proxyUrl: $('#ai-proxy').value.trim(),
    provider: $('#ai-provider').value,
    model: $('#ai-model').value.trim(),
    apiKey: $('#ai-key').value.trim(),
    auto: true
  };
}

async function runAiScript() {
  if (!state.chart || !state.storytoon) return toast('먼저 사주를 펼쳐주세요.');
  const cfg = getScriptConfig();
  if (!scriptReady(cfg)) {
    openModal('#ai-modal');
    syncAiForm(cfg);
    return toast('프록시 URL이나 API 키를 먼저 넣어주세요.');
  }
  state.aiRun = { cancelled: false };
  const local = state.localEpisodes || state.storytoon.episodes;
  state.localEpisodes = local;
  setAiProgress(true, '1장 선공개를 준비하는 중 — 도사님이 찻잎을 고르고 있습니다', `0 / ${local.length}`);
  try {
    const result = await generateToonScript({
      chart: state.chart, report: state.report, deep: state.deep, toon: { ...state.storytoon, episodes: local }, cfg,
      onStatus: ({ phase, i, total, label }) => {
        if (state.aiRun.cancelled) return;
        if (phase === 'writing') setAiProgress(true, `${label} · 대본을 짓는 중 (${i + 1}장째)`, `${i} / ${total}`);
      },
      onEpisode: (ep, i, total, all) => {
        if (state.aiRun.cancelled) return;
        const anchor = i === 0 ? null : currentTopCutId();
        applyAiEpisodes(all, ep.ai ? ep.ai.model : 'LLM', false);
        paintToon(anchor);
        if (i === 0 && !anchor) {
          const first = document.querySelector('#ep0, #storytoon .episode');
          if (first) first.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
        setAiProgress(true, i === 0 ? '1장 선공개 — 나머지 잔을 우리는 중' : `${ep.no} 도착`, `${i + 1} / ${total}`);
        if (i === 0) toast('1장 선공개 — 도사님이 나머지 잔을 우리고 있어요.');
      }
    });
    if (state.aiRun.cancelled) { toast('AI 대본 생성을 멈췄어요. 지금까지 받은 장까지만 반영됩니다.'); return; }
    if (result.partial) {
      applyAiEpisodes(result.episodes, result.model || 'LLM', true);
      paintToon('ep0');
      toast(`AI 대본 일부만 받았어요 (${result.error || '응답 오류'}) — 남은 장은 로컬 대본입니다.`);
    } else {
      applyAiEpisodes(result.episodes, result.model || 'LLM', false);
      paintToon('ep0');
      toast(`AI 맞춤 대본 완성 — ${result.episodes.reduce((a, e) => a + e.cuts.length, 0)}컷`);
    }
  } catch (e) {
    console.warn('[app] AI 대본 실패', e);
    toast(`AI 대본을 받지 못했어요: ${String(e.message || e).slice(0, 80)} — 로컬 대본 그대로 둡니다.`);
  } finally {
    setAiProgress(false);
  }
}

function initAiUi() {
  const openBtn = $('#ai-open');
  if (openBtn) openBtn.addEventListener('click', () => {
    const cfg = getScriptConfig();
    if (state.storytoon && state.storytoon.ai) {
      // 이미 AI 대본이면: 다시 짓기
      clearCachedScript(state.chart, cfg);
      runAiScript();
      return;
    }
    openModal('#ai-modal');
    syncAiForm(cfg);
  });
  $$('input[name="ai-mode"]').forEach(r => r.addEventListener('change', () => {
    const mode = ($$('input[name="ai-mode"]').find(x => x.checked) || {}).value;
    $('#ai-proxy-field').hidden = mode !== 'proxy';
    $('#ai-direct-field').hidden = mode !== 'direct';
  }));
  const save = $('#ai-save');
  if (save) save.addEventListener('click', () => {
    const cfg = saveScriptConfig(readAiForm());
    syncAiForm(cfg);
    updateAiState();
    toast(cfg.mode === 'off' ? '로컬 대본으로 설정했어요.' : 'AI 설정을 저장했어요. (이 브라우저에만)');
  });
  const test = $('#ai-test');
  if (test) test.addEventListener('click', async () => {
    const cfg = saveScriptConfig(readAiForm());
    syncAiForm(cfg);
    const out = $('#ai-result');
    if (!scriptReady(cfg)) { out.textContent = '프록시 URL 또는 API 키를 먼저 입력하세요.'; return; }
    test.disabled = true;
    out.textContent = '연결 확인 중… (한 컷짜리 대본을 청해 봅니다)';
    try {
      const r = await testConnection(cfg);
      out.textContent = `✅ 연결 성공 · ${r.model} · ${r.ms}ms`;
      updateAiState();
    } catch (e) {
      out.textContent = `❌ 실패: ${e.message} — CORS·키·모델명을 확인하세요.`;
    } finally { test.disabled = false; }
  });
  const run = $('#ai-run');
  if (run) run.addEventListener('click', () => {
    saveScriptConfig(readAiForm());
    closeModal('#ai-modal');
    runAiScript();
  });
  const cancel = $('#ai-cancel');
  if (cancel) cancel.addEventListener('click', () => {
    if (state.aiRun) state.aiRun.cancelled = true;
    setAiProgress(false);
    toast('AI 대본 생성을 멈췄어요.');
  });
  updateAiState();
}

initForm();
initAiUi();
