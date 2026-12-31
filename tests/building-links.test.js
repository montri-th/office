/** The offices put in their own building (scripts/building-links.json, DATA_METHOD.md §4): the file, and the rows it moved. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {load, readJSON} from './helpers.js';

test('the 23 offices put in their own building: two kinds of facts each, and a point of their own inside it', () => {
  const links = readJSON('scripts/building-links.json'), {data, raw} = load(), rows = new Map(data.rows.map(r => [r.id, r]));
  assert.equal(links.links.length, 23);
  assert.deepEqual([links.links.filter(l => l.before === 'another building').length, links.links.filter(l => l.before === 'none').length], [11, 12]);
  const spots = new Set();
  for (const l of links.links) {
    const r = rows.get(l.office);
    assert.ok(new Set(l.facts).size >= 2 && l.facts.every(f => ['name', 'floors', 'site', 'pin'].includes(f)), l.office);
    assert.deepEqual([r.longitude, r.latitude], l.at, `${r.name}: the point of the file`);
    assert.equal(r.osmUrl, `https://www.openstreetmap.org/${l.osm}`, r.name);
    assert.ok(!spots.has(l.at.join()), `${r.name}: two offices of one building have a point each`);
    spots.add(l.at.join());
  }
  const said = raw.meta.buildingLinks;
  assert.deepEqual([said.offices, said.readOn, said.file], [23, '2026-12-31', 'scripts/building-links.json']);
  assert.doesNotMatch(JSON.stringify(links), /[\u0E01-\u0E3A\u0E40-\u0E4E]|https?:/, 'no name of a map element and no address of a source');
});
