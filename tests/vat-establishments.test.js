/** 0.7.1 · VAT establishments registered at each office building (data/vat-establishments.json, CityMETER Company's links). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));

test('every office of the file is an office of this demo; rows are VAT establishments with Thai names and VAT dates', () => {
  const v = read('data/vat-establishments.json');
  const ids = new Set(read('data/offices.json').cols.key);
  const offices = Object.entries(v.offices);
  assert.equal(offices.length, v.meta.offices);
  assert.equal(offices.reduce((s, [, rows]) => s + rows.length, 0), v.meta.rows);
  assert.equal(v.meta.officesInDemo, ids.size);
  for (const [id, rows] of offices) {
    assert.ok(ids.has(id), id);
    const seen = new Set();
    for (const [cid, br, name, vat] of rows) {
      assert.match(cid, /^0\d{12}$/, `${id} ${cid}`);
      assert.ok(Number.isInteger(br) && br >= 0 && br <= 99999, `${id} ${cid} ${br}`);
      assert.match(name, /[฀-๿]/, `${id} ${cid} name`);
      assert.ok(vat === 0 || (vat >= 19920101 && vat <= 20261231), `${id} ${cid} ${vat}`);
      assert.ok(!seen.has(`${cid}/${br}`), `${id}: ${cid}/${br} twice`);
      seen.add(`${cid}/${br}`);
    }
    // head offices first
    const firstBranch = rows.findIndex(r => r[1] !== 0);
    if (firstBranch >= 0) assert.ok(rows.slice(firstBranch).every(r => r[1] !== 0), id);
  }
  // Empire Tower: 579 establishments (528 head offices, 51 branches), as CityMETER Company 0.4.5 counts them
  const empire = v.offices['OFF-114AC534D416'];
  assert.equal(empire.length, 579);
  assert.equal(empire.filter(r => r[1] === 0).length, 528);
});

test('the panel lists them, says “at least”, links each name to CityMETER Company, and says when a building is not matched yet', async () => {
  const {vatSection, foundedYear} = await import('../js/panel.js');
  const v = read('data/vat-establishments.json');
  const html = vatSection({data: v}, 'OFF-114AC534D416');
  assert.match(html, /นิติบุคคลที่จด VAT ที่อยู่อาคารนี้/);
  assert.match(html, /อย่างน้อยเท่านี้ ไม่ใช่ผู้เช่าทั้งหมดของอาคาร/);
  assert.match(html, /company\/\?d=company&amp;n=company:0\d{12}/);
  assert.match(html, /e=building:OFF-114AC534D416/);
  assert.match(html, /lang="th" translate="no"/);
  assert.equal((html.match(/<li>/g) || []).length, 579);
  assert.match(vatSection({data: v}, 'OFF-NOT-MATCHED'), /ยังไม่ได้จับคู่รายชื่อผู้จด VAT กับอาคารนี้/);
  assert.equal(vatSection({failed: true}, 'OFF-114AC534D416'), '');
  assert.equal(foundedYear('0105537086432'), 1994);
  assert.equal(foundedYear('0993000009266'), null);
});
