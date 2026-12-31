#!/usr/bin/env python3
"""Put the offices of scripts/building-links.json in their buildings, without the inputs of a full build.

  python3 -I scripts/apply-building-links.py --transit <checkout of montri-th/transit at the commit of meta.context.rail>
  python3 -I scripts/apply-building-links.py --transit … --check     write nothing; exit 1 when the files are not up to date

For those offices only: the point (`lat`, `lon`, and what kind of point it is, `coord`), the building (`mass`, `bld`) and
what is measured from the point, the nearest operating and future rail stations. Then the counts that follow from them in
data/build-report.json. Rent, area, floors, names, districts and every other office stay as the last full build wrote
them. scripts/build-data.py reads the same file, so a full build gives the same rows. It stops when an office is unknown
or its nearest station is not in the file.
"""
import argparse, collections, hashlib, importlib.util, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
_spec = importlib.util.spec_from_file_location('build_data', os.path.join(HERE, 'build-data.py'))
build = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(build)


def dumps(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--transit', required=True)
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    data_path, report_path = os.path.join(ROOT, 'data', 'offices.json'), os.path.join(ROOT, 'data', 'build-report.json')
    before, report_before = open(data_path, encoding='utf-8').read(), open(report_path, encoding='utf-8').read()
    data, report = json.loads(before), json.loads(report_before)
    if dumps(data) != before or json.dumps(report, ensure_ascii=False, indent=1) + '\n' != report_before:
        sys.exit('data/ is not as the builder writes it: a full build is needed')
    transit_path = os.path.join(a.transit, 'data', 'transit.json')
    if hashlib.sha256(open(transit_path, 'rb').read()).hexdigest() != data['meta']['context']['rail']['sha256']:
        sys.exit('--transit is not the rail data these offices were built with (meta.context.rail)')
    cols, stations = data['cols'], data['stations']
    grids = build.rail_grids(json.load(open(transit_path, encoding='utf-8')))
    at = {s['id']: i for i, s in enumerate(stations)}
    row = {k: i for i, k in enumerate(cols['key'])}
    url_at = {u: i for i, u in enumerate(data['urls'])}
    links = build.read_links()
    moved = []
    for oid, link in links.items():
        if oid not in row:
            sys.exit(f'{oid}: no office of this id')
        i = row[oid]
        url = build.link_url(link)
        if url not in url_at:
            url_at[url] = len(data['urls'])
            data['urls'].append(url)
        lon, lat = link['at']
        now = {'lat': round(lat, 6), 'lon': round(lon, 6), 'coord': build.LINK_COORD, 'mass': build.MASS.index('contained'), 'bld': url_at[url]}
        for (key, metres), grid in zip((('rail', 'railM'), ('rail2', 'rail2M')), grids):
            s, d = grid.nearest(lat, lon, build.RAIL_MAX_M)
            if s and s['id'] not in at:
                sys.exit(f"{oid}: its nearest station {s['id']} is not in data/offices.json: a full build is needed")
            now[key], now[metres] = (at[s['id']], int(round(d))) if s else (-1, -1)
        if any(cols[k][i] != v for k, v in now.items()):
            moved.append(oid)
        for k, v in now.items():
            cols[k][i] = v
    data['meta']['buildingLinks'] = build.links_meta(links)
    names = data['vocab']['coord']
    used = collections.Counter(names[k] for k in cols['coord'] if k >= 0)
    old = report['checks']['coordinateBases']
    report['checks']['coordinateBases'] = {**{k: used[k] for k in old if used.get(k)}, **{k: n for k, n in sorted(used.items()) if k not in old}}
    text = dumps(data)
    for f in report['files']:
        if f['path'] == 'data/offices.json':
            f.update(bytes=len(text.encode('utf-8')), sha256=hashlib.sha256(text.encode('utf-8')).hexdigest())
    report_text = json.dumps(report, ensure_ascii=False, indent=1) + '\n'
    fresh = text == before and report_text == report_before
    if not a.check and not fresh:
        open(data_path, 'w', encoding='utf-8').write(text)
        open(report_path, 'w', encoding='utf-8').write(report_text)
    print(json.dumps({'upToDate': fresh, 'offices': len(links), 'changed': moved}, ensure_ascii=False))
    if a.check and not fresh:
        sys.exit(1)


if __name__ == '__main__':
    main()
