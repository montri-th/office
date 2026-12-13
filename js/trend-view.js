/**
 * Office · offices by the year their building was built (time-series plan TS-22, series kind S2), read with the shared
 * trend module (citymeter-shell, js/shell/trend.js) the way every demo reads a series. A history put together from the
 * year each office record carries (`row.year`, CityMETER production's own field; 252 of the 608 offices have one), never
 * a count of what stood in a year: an office pulled down is no longer a record, and one without a year is in neither
 * chart. An office record is never called a building (AGENTS.md), so the words are สำนักงาน and แห่ง. Built here from the
 * rows the page already holds; no file, no production call.
 *
 * Two readings, each its own chart:
 *   bars  offices by year built, from the place's first known year to the dataset's last one (a year without one is a
 *         measured 0 among the offices with a year)
 *   line  the same offices added up year by year: those of the dataset built by then
 * Above them the place's coverage — “รู้ปีที่สร้าง N จาก M แห่ง” with a meter, a numerator and its denominator — and the
 * label that names the history: put together from the year built of the offices on record today (RECONSTRUCTED), which
 * is also why one pulled down is not in it, said as what is counted rather than as a caveat; under the bars the count
 * by decade. No direction word: offices by year built do not say that office supply grew (`direction.rule` none).
 * Shown with the office count only and without a narrowing filter (the measure is a contract: the history counts every
 * office of the dataset), on the country and province overview and on a district.
 */
import {summaryText, chartHtml, tableHtml, chipsOf, dateLabel, isMeasured, TREND_SCHEMA} from './shell/trend.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const NUM = new Intl.NumberFormat('th-TH', {maximumFractionDigits: 0});
const NUM_EN = new Intl.NumberFormat('en-GB', {maximumFractionDigits: 0});

/** The trend address of a place: TH for the country, the province code, or a district `BKK/D/1039`. */
export function trendAt({province = '', area = null} = {}) {
  if (area?.id && area.province) return `${area.province}/D/${area.id}`;
  return province || 'TH';
}

const MEASURES = Object.freeze({
  bars: {id: 'office-built-by-year', th: 'สำนักงานตามปีที่สร้าง', en: 'Offices by year built', unit: 'แห่ง', unitEn: 'offices', denominator: null, kind: 'S2', additive: true, stock: false},
  line: {id: 'office-built-cumulative', th: 'สำนักงานที่สร้างแล้ว สะสม', en: 'Offices built by then', unit: 'แห่ง', unitEn: 'offices', denominator: null, kind: 'S2', additive: true, stock: true},
});
const DISPLAY = Object.freeze({
  bars: {chart: 'bars', transform: 'none', question: 'สำนักงานในพื้นที่นี้สร้างปีไหน', questionEn: 'In which years were the offices here built'},
  line: {chart: 'line', transform: 'none', question: 'สำนักงานที่รู้ปีที่สร้างสะสมมาอย่างไร', questionEn: 'How the offices with a known year add up'},
});

/** The places a row counts in: the country, its province and its district. */
const placesOf = r => ['TH', r.province, r.province && r.area ? `${r.province}/D/${r.area}` : ''].filter(Boolean);

/**
 * The two readings and the coverage of every place from the rows: {bars, line, coverage: Map(at → {known, total})}.
 * `checkedOn` dates the records (the dataset's check date).
 */
export function builtDocs(rows, {checkedOn = ''} = {}) {
  const coverage = new Map(), years = new Map();
  let first = Infinity, last = -Infinity;
  for (const r of rows || []) {
    for (const at of placesOf(r)) {
      const c = coverage.get(at) || {known: 0, total: 0};
      c.total++;
      if (Number.isInteger(r.year)) {
        c.known++;
        if (!years.has(at)) years.set(at, new Map());
        years.get(at).set(r.year, (years.get(at).get(r.year) || 0) + 1);
      }
      coverage.set(at, c);
    }
    if (Number.isInteger(r.year)) { first = Math.min(first, r.year); last = Math.max(last, r.year); }
  }
  const make = key => ({
    schema: TREND_SCHEMA,
    measure: {...MEASURES[key]},
    source: {name: 'CityMETER Office · ปีที่สร้างในระเบียนสำนักงาน (CityMETER production)', url: '', file: 'data/offices.json', retrievedAt: checkedOn, sha256: null, release: ''},
    time: {mode: 'YEAR', grain: 'year', start: String(first), end: String(last), preliminaryFrom: null, calendar: 'gregorian'},
    boundary: {level: 'D', version: 'CityMETER production base', crosswalk: ''},
    segments: [{id: 'records', from: String(first), to: String(last), definition: 'สำนักงานที่อยู่ในระเบียนวันนี้และรู้ปีที่สร้าง', definitionEn: 'offices on record today with a known year built'}],
    areas: {},
    display: {...DISPLAY[key], scale: 'landometer-series-10-v8', table: true},
    direction: {rule: 'none', flatPct: 2},
    notes: [],
  });
  const bars = make('bars'), line = make('line');
  if (!Number.isFinite(first)) return {bars, line, coverage};
  for (const [at, byYear] of years) {
    const start = Math.min(...byYear.keys());
    let sum = 0;
    bars.areas[at] = [];
    line.areas[at] = [];
    for (let y = start; y <= last; y++) {
      const n = byYear.get(y) || 0;
      sum += n;
      bars.areas[at].push([String(y), n, n ? 'measured' : 'measured_zero']);
      line.areas[at].push([String(y), sum, 'measured']);
    }
  }
  return {bars, line, coverage};
}

/** The count by Buddhist-era decade, oldest first: [{from, to, n}] (the last decade ends at the dataset's last year). */
export function decades(doc, at) {
  const out = new Map();
  for (const [period, n] of doc?.areas?.[at] || []) {
    if (!n) continue;
    const be = Number(period) + 543, from = Math.floor(be / 10) * 10;
    out.set(from, (out.get(from) || 0) + n);
  }
  return [...out].sort((a, b) => a[0] - b[0]).map(([from, n]) => ({from, n}));
}

/** The coverage line: the meter, the counts and the label of a reconstructed history. */
export function coverageHtml(c, {lang = 'th'} = {}) {
  if (!c?.total) return '';
  const e = lang === 'en', fmt = e ? NUM_EN : NUM;
  const pct = Math.round((c.known / c.total) * 100);
  const words = e ? `Year built known for ${fmt.format(c.known)} of ${fmt.format(c.total)} offices` : `รู้ปีที่สร้าง ${fmt.format(c.known)} จาก ${fmt.format(c.total)} แห่ง`;
  const label = e ? 'Put together from the year built of the offices on record today (RECONSTRUCTED)' : 'ประกอบจากปีที่สร้างของสำนักงานที่อยู่ในระเบียนวันนี้ (RECONSTRUCTED)';
  return `<p class="trend-coverage"><meter min="0" max="${c.total}" value="${c.known}" aria-label="${esc(words)}">${pct}%</meter><span class="data-number">${esc(words)} (${pct}%)</span></p>`
    + `<p class="trend-reconstructed"><span class="trend-label">${esc(label)}</span></p>`;
}

/** The decade line under the bars: “2530–2539: 4 · 2540–2549: 31 …” in the page's language. */
export function decadeText(doc, at, {lang = 'th'} = {}) {
  const list = decades(doc, at);
  if (!list.length) return '';
  const e = lang === 'en', fmt = e ? NUM_EN : NUM;
  const ce = from => `${from - 543}s`;
  return (e ? 'By decade: ' : 'รายทศวรรษ: ') + list.map(({from, n}) => `${e ? ce(from) : `${from}–${from + 9}`} ${fmt.format(n)}`).join(' · ');
}

function block(doc, at, {t, nameOf, lang, extra = ''}) {
  const e = lang === 'en';
  const chip = chipsOf(doc, at).includes('all') ? 'all' : '';
  const question = e ? doc.display?.questionEn : doc.display?.question;
  return `<div class="trend" data-schema="${TREND_SCHEMA}" data-measure="${esc(doc.measure.id)}" data-scale="${esc(doc.display.scale)}">`
    + (question ? `<p class="trend-question">${esc(question)}</p>` : '')
    + `<p class="trend-summary">${esc(summaryText(doc, at, {chip, lang, nameOf}))}</p>`
    + chartHtml(doc, at, {chip, lang, nameOf, t})
    + extra
    + `<details class="trend-table-fold"><summary>${e ? 'Show as a table' : 'ดูเป็นตาราง'}</summary>${tableHtml(doc, at, {chip, lang, nameOf})}</details>`
    + '</div>';
}

/**
 * The readings of one place: the coverage, the bars with the decade line, then the line. Empty when no office of the
 * place has a year (the section is then left out, never drawn empty).
 */
export function trendBlocks(docs, at, {t = '', nameOf = a => a, lang = 'th'} = {}) {
  const series = docs?.bars?.areas?.[at] || [];
  if (!series.some(p => isMeasured(p[2]) && p[1] > 0)) return '';
  const decade = decadeText(docs.bars, at, {lang});
  return coverageHtml(docs.coverage.get(at), {lang})
    + block(docs.bars, at, {t, nameOf, lang, extra: decade ? `<p class="hint trend-decades">${esc(decade)}</p>` : ''})
    + block(docs.line, at, {t, nameOf, lang});
}

/** The readings' source as one part of the view's provenance line, in the page's language. */
export function trendSource(doc, lang = 'th') {
  const read = doc?.source?.retrievedAt ? dateLabel(doc.source.retrievedAt, lang) : '';
  return lang === 'en' ? `year built as the records give it${read ? `, checked ${read}` : ''}` : `ปีที่สร้างตามระเบียน${read ? ` ตรวจ ${read}` : ''}`;
}

