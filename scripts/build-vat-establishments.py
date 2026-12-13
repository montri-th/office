"""VAT establishments registered at each office building, from CityMETER Company's building links (Office 0.7.1).

Owner 2026-12-13 21:05, VERBATIM: “2. นิติบุคคลที่ผูกกับ อาคารสำนักงานแล้ว ในเวบ demo = office เราแสดงรายชื่อสถานประกอบการใน
อาคารนั้นๆด้วยได้มั้ย … ถ้าทำได้ ขอให้ทำเลย”

  python3 -I scripts/build-vat-establishments.py --links <Company master export.xlsx> --links2 <company-r2 companion export.xlsx> \
    --coded <Company coded VAT table of the release> --extra <vat_extra.tsv> --offices data/offices.json --out data/vat-establishments.json

--links / --links2  tabs 37_BUILDING_LINKS (company-r1) and 40_BUILDING_LINKS_R2 (company-r2): a VAT establishment joined to
                    a venue when its registered VAT address carries the venue's building name and house number, or a
                    compatible address on the same road, in the same subdistrict (confidence high); joined by venue id
--coded             the 11-column table of CityMETER Company (scripts/build/load_vat2.py there), the release's areas
--extra             the same shards' full VAT approval date (Company scripts/build/extract_extra.py)
Only venues of research.TH.office that this demo carries are written; a row's name is the registered Thai name.
Exports are never committed; their SHA-256 are in the file's meta.
"""
import argparse, collections, hashlib, json, sys
import openpyxl


def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def rows(path, tab):
    ws = openpyxl.load_workbook(path, read_only=True)[tab]
    it = ws.iter_rows(values_only=True)
    head = next(it)
    return [dict(zip(head, r)) for r in it if r and r[0]]


ap = argparse.ArgumentParser()
for k in ('links', 'links2', 'coded', 'extra', 'offices', 'out'):
    ap.add_argument('--' + k, required=True)
ap.add_argument('--built', default='2026-12-13')
a = ap.parse_args()

offices = json.load(open(a.offices, encoding='utf-8'))
ids = set(offices['cols']['key']) if isinstance(offices.get('cols'), dict) and 'key' in offices['cols'] else None
if ids is None:
    sys.exit('data/offices.json: no office ids found')

links = [('company-r1', r) for r in rows(a.links, '37_BUILDING_LINKS')] + [('company-r2', r) for r in rows(a.links2, '40_BUILDING_LINKS_R2')]
office_links = [(rel, r) for rel, r in links if str(r.get('venue_dataset_id') or '') == 'research.TH.office']
names, vat = {}, {}
for line in open(a.coded, encoding='utf-8'):
    c = line.rstrip('\n').split('\t')
    names[(c[0], c[1])] = c[2]
for line in open(a.extra, encoding='utf-8'):
    x = line.rstrip('\n').split('\t')
    d = x[2].replace('-', '')
    vat[(x[0], x[1])] = int(d) if len(d) == 8 and d.isdigit() else 0

out, missing_venue, missing_row, seen = collections.defaultdict(list), collections.Counter(), 0, set()
for rel, r in office_links:
    vid = str(r['venue_id'])
    key = (str(r['juristic_id']), str(r['vat_branch_no']).zfill(5))
    if vid not in ids:
        missing_venue[vid] += 1
        continue
    if key not in names:
        missing_row += 1
        continue
    if (vid, key) in seen:
        continue
    seen.add((vid, key))
    out[vid].append([key[0], int(key[1]), names[key], vat.get(key, 0)])
for vid in out:
    out[vid].sort(key=lambda x: (x[1] != 0, x[2], x[1]))
if missing_row:
    sys.exit(f'{missing_row} links name an establishment that is not in the coded table')
n = sum(len(v) for v in out.values())
meta = {
    'dataset': 'research.TH.company (building links) for research.TH.office', 'built': a.built,
    'source': 'Revenue Department list of VAT registrants (data.rd.go.th vat_taxpayeraddress), file of 13 Nov 2026',
    'links': {'company-r1': '37_BUILDING_LINKS', 'company-r2': '40_BUILDING_LINKS_R2'},
    'rule': 'registered VAT address ↔ the building name and house number, or a compatible address on the same road, in the same subdistrict; confidence high; joined by venue id',
    'offices': len(out), 'rows': n, 'officesInDemo': len(ids),
    'notInDemo': dict(missing_venue),
    'inputs': {k: sha(getattr(a, k)) for k in ('links', 'links2', 'coded', 'extra')},
}
with open(a.out, 'w', encoding='utf-8', newline='\n') as f:
    f.write(json.dumps({'meta': meta, 'offices': dict(sorted(out.items()))}, ensure_ascii=False, separators=(',', ':')) + '\n')
print(json.dumps({'offices': len(out), 'rows': n, 'notInDemo': dict(missing_venue)}, ensure_ascii=False))
