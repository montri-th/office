/**
 * Offices by year built (time-series plan TS-22, series kind S2): the two readings put together from the records' own
 * year built, their coverage, and the views that show them.
 *   readings  every office with a year in the bars once (252 for the country), the line adds them up, a year without
 *             one is a measured 0, no direction word, the coverage of every place
 *   words     an office record is never called a building; the label names the history RECONSTRUCTED; no caveat
 *   views     the section under its heading on the overview and on a district, the source in the one provenance line,
 *             none on the rent measure, English without Thai
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from './helpers.js';
import {renderOverview, renderArea, trendSection} from '../js/panel.js';
import {buildOverview, buildAreaProfile, stationsOf} from '../js/profile-model.js';
import {summarizeAreaInsight, filterAreaRows} from '../js/area-insight.js';
import {summarize, unitWords} from '../js/model.js';
import {builtDocs, decades, decadeText, coverageHtml, trendAt, trendBlocks, trendSource} from '../js/trend-view.js';
import {direction, TREND_SCHEMA} from '../js/shell/trend.js';

const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const NAMES = {TH: ['ประเทศไทย', 'Thailand'], BKK: ['กรุงเทพมหานคร', 'Bangkok']};
const nameOf = (at, lang = 'th') => NAMES[at]?.[lang === 'en' ? 1 : 0] || at;
const CAVEAT = /ไม่ใช่|ยังไม่ได้ตรวจ|ยังไม่ยืนยัน|อาจเป็น|ไม่ได้แปลว่า|ค่าประมาณ|นับในยอดรวม|undefined|NaN/;

function docs() {
  const {data} = load();
  return {data, built: builtDocs(data.rows, {checkedOn: data.meta.checkedOn})};
}

test('every office with a year once: 252 of 608 for the country, the line adds them up', () => {
  const {data, built} = docs();
  const known = data.rows.filter(r => Number.isInteger(r.year));
  assert.equal(data.rows.length, 608);
  assert.equal(known.length, 252);
  assert.deepEqual(built.coverage.get('TH'), {known: 252, total: 608});
  const th = built.bars.areas.TH;
  assert.equal(th.reduce((s, p) => s + p[1], 0), 252, 'the bars add up to the offices with a year');
  assert.equal(built.line.areas.TH.at(-1)[1], 252, 'the line ends at the same number');
  assert.equal(th[0][0], String(Math.min(...known.map(r => r.year))));
  assert.equal(built.bars.time.end, String(Math.max(...known.map(r => r.year))));
  for (const p of th) assert.equal(p[2], p[1] ? 'measured' : 'measured_zero', `${p[0]}: a year without one is a measured 0`);
  for (const doc of [built.bars, built.line]) {
    assert.equal(doc.schema, TREND_SCHEMA);
    assert.equal(doc.measure.kind, 'S2');
    assert.equal(doc.direction.rule, 'none');
    assert.equal(direction(doc, 'TH').state, 'none', 'no direction word');
  }
  // Every place adds up: the districts of a province hold no more offices with a year than the province.
  for (const [at, c] of built.coverage) {
    assert.ok(c.known <= c.total, at);
    if (built.bars.areas[at]) assert.equal(built.bars.areas[at].reduce((s, p) => s + p[1], 0), c.known, at);
  }
  const bkk = built.coverage.get('BKK');
  const districts = [...built.coverage].filter(([at]) => at.startsWith('BKK/D/'));
  assert.ok(districts.reduce((s, [, c]) => s + c.known, 0) <= bkk.known);
});

test('the words: offices, never buildings; the history named RECONSTRUCTED; no caveat', () => {
  const {built} = docs();
  const html = trendBlocks(built, 'TH', {nameOf});
  const t = text(html);
  assert.match(t, /รู้ปีที่สร้าง 252 จาก 608 แห่ง \(41%\)/);
  assert.match(t, /ประกอบจากปีที่สร้างของสำนักงานที่อยู่ในระเบียนวันนี้ \(RECONSTRUCTED\)/);
  assert.match(t, /รายทศวรรษ: /);
  assert.match(t, /ประเทศไทย · สำนักงานตามปีที่สร้าง: /);
  assert.doesNotMatch(t, /อาคาร/, 'an office record is never called a building');
  assert.doesNotMatch(t, CAVEAT);
  assert.doesNotMatch(t, /เพิ่มขึ้น|ลดลง|ทรงตัว|โต/, 'no direction word, no growth claim');
  const sum = decades(built.bars, 'TH').reduce((s, d) => s + d.n, 0);
  assert.equal(sum, 252, 'the decades add up too');
  assert.equal(coverageHtml(null), '');
  const en = text(trendBlocks(built, 'TH', {nameOf, lang: 'en'}));
  assert.match(en, /Year built known for 252 of 608 offices/);
  assert.match(en, /By decade: /);
  assert.doesNotMatch(en, /[฀-๿]/, 'no Thai on the English page');
  assert.equal(trendBlocks(built, 'NOWHERE', {nameOf}), '', 'a place without an office with a year');
  assert.match(trendSource(built.bars), /^ปีที่สร้างตามระเบียน/);
  assert.doesNotMatch(decadeText(built.bars, 'TH', {lang: 'en'}), /[฀-๿]/);
});

test('the views: the section under its heading, the source in the one provenance line; none on the rent measure', () => {
  const {data, built} = docs();
  const {index} = load();
  const rows = data.rows;
  const at = trendAt({area: {id: '1007', province: 'BKK'}});
  assert.equal(at, 'BKK/D/1007');
  const trend = {html: trendBlocks(built, at, {nameOf}), source: trendSource(built.bars)};
  const ctx = {meta: data.meta, unit: unitWords('count'), index, filtered: false, trend};
  const area = renderArea(buildAreaProfile(rows, '1007', index, data.groups, {metric: 'count', evidence: data.evidence}), () => '#000', ctx);
  const insight = summarizeAreaInsight(rows, index, {metric: 'count'});
  const overview = renderOverview({insight, summary: summarize(filterAreaRows(rows, new Set(insight.areaIds))),
    overview: buildOverview(rows, index, {groups: data.groups, evidence: data.evidence, metric: 'count'}),
    focusMode: 'auto', provinces: [], unknownProvince: 0, province: '', stations: stationsOf(rows, 'count'), ctx: {...ctx, trend: {html: trendBlocks(built, 'TH', {nameOf}), source: trendSource(built.bars)}}});
  for (const html of [area, overview]) {
    assert.equal((html.match(/class="hint panel-foot provenance"/g) || []).length, 1, 'one provenance line');
    assert.match(text(html), /ปีที่สร้าง/);
    assert.match(text(html), /ปีที่สร้างตามระเบียน/);
    assert.ok(html.indexOf('trend-section') < html.indexOf('panel-foot provenance'));
    assert.doesNotMatch(text(html), CAVEAT);
  }
  assert.equal(trendSection({}), '');
});
