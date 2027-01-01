# CityMETER Office 0.1.0 — verification

**Release 0.7.21 (2027-01-01, cache tag `20270101-r5`):** citymeter-shell 0.16.0. The menu lists Condo for Sale, Condo for Rent and House for Sale, a link to a condominium or an estate of theirs opens it, and the list of what opens, grows or closes near a place names the place itself “here”. Where the basemap maps no building, the grey CityMETER building under the coloured one of the open place is no longer drawn: it flickered through it. Otherwise this page looks and works as before. This demo's own tests pass.

**Release 0.7.20 (2027-01-01, cache tag `20270101-r4`):** citymeter-shell 0.15.0. A map that cannot start says why in plain words, a part of the page whose files a site does not hold leaves itself out, the market section says where a register does not reach, and a new block in it lists what opens, grows or closes near the place, each row with its year and the page it was read from. Otherwise this page looks and works as before. This demo's own tests pass.

**Release 0.7.19 (2027-01-01, cache tag `20270101-r1`):** citymeter-shell 0.14.0. Where the page is published its register arrives in parts: the whole country at once, with every point to about a kilometre, and the exact point and the sources of a place when a reader looks at its province. A place opens on its exact point as before, and every count, name and link is the same. The line under the answer that says use is counted also names the page of terms of use of the data. This demo's own tests pass.

**Release 0.7.18 (2026-12-31, cache tag `20261231-r7`):** citymeter-shell 0.13.0. The section of the neighbourhoods says what stands round the places of this kind more than round other businesses of the same district, and what customers told those who asked them. The registered people to December 2030 on a neighbourhood are the middle of the projection, no longer the low end of its range. An open neighbourhood stands clear of the legend, and its card on a phone keeps the count and the buttons. This demo's own tests pass.

**Release 0.7.17 (2026-12-31, cache tag `20261231-r6`):** 23 offices stand in their own building, 11 moved from a neighbour and 12 from no building (`scripts/building-links.json`; each read a second time against the name, levels and grounds of its element in the national OpenStreetMap extract). In `data/offices.json` only the point, the kind of point, the building link and the distances to stations of those 23 rows change; rent, area, floors, names and districts of all 608 are the same (compared field by field with 0.7.16). Every new point lies in the office's own district. The files were made by `scripts/apply-building-links.py` with the rail data of the last full build. This demo's own tests pass.

**Release 0.7.16 (2026-12-31, cache tag `20261231-r5`):** citymeter-shell 0.12.0: how much the page is used is counted in totals, without knowing who; a line under the answer says what is counted and turns it off. No data file changes. This demo's own tests pass.

**Release 0.7.15 (2026-12-31, cache tag `20261231-r1`):** citymeter-shell 0.11.0: a name typed opens what it means, every view has a short link to send, a place can be kept and set beside another, and the market section says its findings as cards with the people who live round a point and shows the neighbourhoods where this kind of business gathers. No data file changes. This demo's own tests pass.

Release 0.1.0 is the first Office release, built on CityMETER · Hotel 0.3.6 (montri-th/hotel @177e592): r1 (`5e2d128`,
cache tag `?v=20261105-r1`) and r2 (`fb2bbe7`, `?v=20261105-r2`, fixes found on the live r1 walk). Results are from
2026-11-05 (Asia/Bangkok). The commit that adds sections 4 and 5 changes documentation only; the final live attestation
of the published commit belongs in `RELEASE_RECEIPT.json` of the handoff bundle (it cannot live in the commit it attests).

## 0. Owner request

build and publish Office in the Hotel format using the research master updated from production; update the registry sheet — with the owner's choice of the same day:
read “CityMETER Office — Venue, Company & Building Research Master 2026-10-24” and update the Office row of the CityMETER
Dataset Registry (`R01_DATASETS`, `research.TH.office`).

## 1. Data build

- Tabs read from the live research master on 2026-11-05 (one CSV each, kept out of the repository; SHA-256 and row count
  in `meta.inputs` and `data/build-report.json`): `01_OFFICES` 612 rows · `15_PROJECTS` 76 · `18_ORGANIZATIONS` 80 ·
  `19_ORGANIZATION_ROLES` 582 · `23_OFFICE_ALIASES` 1,068 · `28_OFFICE_METRICS` 612.
- Output `data/offices.json`: 608 offices (4 aggregate references with child rows kept out: CP Tower 3, The 9th Towers
  Grand Rama 9, All Seasons Place, Royal Phuket Marina office rental components) · categories rental 216 · workspace 59 ·
  organisation 168 · own use and rental 3 · not yet classified 162 · evidence confirmed 293 · legacy 312 · review 3.
- District membership: name 543 · point 45 · province only 20 · conflicts 0 · name/point disagreements 0.
- Points 427 (181 rows without a point, kept in every total) · monthly rents 276 (dated 256: officebangkok.com 255,
  ddproperty.com 1; undated 20) · legacy-only prices 72 · floors known 360 · areas known 346 · organisations 77 (331 rows
  with one) · Transit stations 215 (@5f5232d, SHA-256 in `meta.context.rail`).
- Privacy: no address, telephone number, researcher note, ownership note, legal registration id or private repository
  link in the data (`meta.excludedFields`; `tests/data.test.js`); source links are public https pages; 135 rows without a
  public source link point to CityMETER production.

## 2. Tests and colour parity

- `npm test`: 125 pass, 0 fail (data invariants, both Aha fixtures and the tie rule, EVID-05 states, panels and copy
  rules, charts, scales, cues, camera, massing, building join and units, terrain, MapLibre guards, release consistency,
  handoff schema 1.5.0, publication hygiene).
- `npm run check:lds -- --lds <LDS 0.9.7 file>` against the normative file with SHA-256
  `d3085cbc0a50195f1cbf0c77b1d77c0d19b84364daf2948eb367348d65432d96`: **130 ok, 0 failed** (`count` and `price` LUTs,
  anchors, scale versions, `dataState`, series fills, theme tokens).

## 3. Local render (before publication)

Playwright + MapLibre GL JS 5.6.2 in the build container; the basemap, glyph and building tiles are stubbed there (no
network to OpenFreeMap or the production tile API), so these frames check layout, copy and data, not the city scene.
Frames at 1440 × 900 and 393 × 852, light and dark: overview (count Aha), rent switch (Bangkok and country), a district on
the rent measure, an office (dark), a station, the organisation chart and filter, the table, phone light overview and
phone dark rent. No page error, no horizontal overflow, no “undefined”/“NaN” in the text, Thai unclipped; ties read
“อันดับ 3 (ร่วม)”. Local renders are not proof of the live release — see section 4.

## 4. Live release

- GitHub Pages enabled on 2026-11-05 from `main` / root (repository settings, the owner's browser session); the site
  answered HTTP 200 about a minute later.
- r1 `5e2d128`: `npm run handoff:manifest` then `npm run verify:live` — **241 ok, 0 failed** (every published file:
  all tracked files but `tests/`, `scripts/`, dotfiles and `package.json`).
- Live walk of r1 in Chrome, desktop 1710 × 873 CSS px, dark (system theme): the first screen is the 3D city scene over
  บางรัก · ห้วยขวาง · วัฒนา · ปทุมวัน with “47% ของสำนักงานในกรุงเทพมหานคร อยู่ใน 4 เขตนี้ · 202 จาก 429 แห่ง”, rail
  71% / 53%, “อันดับ 1 นอกกรุงเทพมหานคร: อำเภอเมืองเชียงใหม่ 15 แห่ง”; the rent switch (ปทุมวัน ฿983 · 26 ราคา, คลองเตย
  ฿713 · 24, วัฒนา ฿665 · 29, ทั้งกรุงเทพมหานคร ฿610 · 250, ≤ 500 ม. ฿743 · 166 vs ฿500 · 80, บางพลี ฿550 · 5); district
  ปทุมวัน (rank 1 of 14 nationally, 46 แห่ง, 11%, 89% near rail); office 140 Wireless from its map label — the map turned
  3D and framed its CityMETER Building V4 footprint in the two-point view with the x-ray (“อาคารของสำนักงาน”), rent chip
  ฿1,000–1,200 /ตร.ม./เดือน · มิ.ย. 2569, ค่าเช่ารอบ ๆ 15 แห่ง (8 listed), one provenance line; station ราชดำริ (3 แห่ง,
  500 m ring, link to CityMETER Transit); the organisation chart (กรมสรรพากร 128, Regus 65, UnionSPACE 15 …). No console
  error, no horizontal overflow, no Hotel words, no “undefined”/“NaN”.
- Phone width: the window could not be resized (maximised), so the live page was framed at 393 × 852 CSS px in a
  same-origin iframe (media queries read the frame; touch-only behaviour is not exercised there): light overview (dock
  with the Aha and legend), light office 140 Wireless (building above the 56% sheet), dark rent overview. Layout held,
  Thai unclipped, no overflow.
- Found on the r1 walk and fixed in r2: the rent tile read “ค่าเช่ากลาง/ตร.ม.” without the month and the number of
  rents; list rows and the rent set read “/ตร.ม.”; the phone dock named the top median without its n; the district chart
  printed ฿982.5 beside the Aha's ฿983. r2: tile “ค่าเช่ากลาง/ตร.ม./เดือน” + “n ราคา”, rows “/ตร.ม./เดือน”, “(n ราคา)” with
  every secondary median, chart values rounded. (The pin layer's accessible name “หมุดสำนักงาน” was already corrected
  in r1 before publication; the r2 commit message lists it by mistake.) `npm test` 125 pass; local renders of the
  district rent panel (1440 × 900 dark) and the phone dock (393 × 852 dark, touch emulation) before the push.
- r2 `fb2bbe7`: Pages served the r2 tag about a minute after the push; `verify:live` **241 ok, 0 failed**; live walk:
  every script and stylesheet carries `?v=20261105-r2`, the ปทุมวัน rent tile reads “฿983 · ค่าเช่ากลาง/ตร.ม./เดือน · 26
  ราคา”, no console error.

## 5. Registry

CityMETER Dataset Registry — Product, Evidence, Usage & SEO, tab `R01_DATASETS`, edited in place in the owner's browser
on 2026-11-05 after re-reading the header (V `demo_web_url`, W `demo_repository_url`, X `demo_checked_on`, Y
`demo_check_note`) and confirming A11 = `research.TH.office`:

| Cell | Before | After |
|---|---|---|
| V11 | (empty) | https://montri-th.github.io/office/ |
| W11 | (empty) | https://github.com/montri-th/office |
| X11 | 11/1/2026 | 11/5/2026 |
| Y11 | ยังไม่พบ demo ใน repo ที่ตรวจ | HTTP 200; ชื่อหน้าตรงชุดข้อมูล; รุ่น 0.1.0 ?v=20261105-r2 (commit fb2bbe7); ไฟล์บน GitHub Pages ตรง repo 241/241; เดินเว็บจริง desktop และ 393 px ไม่มี console error |

The cell notes of V11, X11 and Y11 (the 1 Nov check: “ยังไม่พบ demo …”, check date) were rewritten to the 5 Nov
evidence, keeping the 1 Nov result as history. Read back from the sheet's CSV export (rows 10–12: only row 11 changed)
and by opening each note; Sheets showed “Saved to Drive”. No validation, protected range, row or column was touched.
The file also runs its own sync every 60 minutes (`R08_SYNC_STATUS`); the demo columns filled on 1 Nov for other rows
are still in place after many runs.

## 6. Releases 0.5.5 and 0.5.6 (2026-11-21, Asia/Bangkok)

Owner request (2026-11-20 23:27: proceed with the trial; if successful, run it to completion and update the Office demo and apply the new results to both Shopping Center and Office demos.

- Research master: the leasable-area check of 2026-11-20 wrote 76 cells of `28_OFFICE_METRICS`. These are 14 rows of AC:AG
  (leasable area, basis, scope, reference, public source link) plus H and Z of three rows (area status
  `source_scope_or_value_conflict` and a dated note). Read back from the sheet's CSV against the snapshot taken before the
  write: only those cells changed.
- Inputs: the six tabs exported on 2026-11-21 (SHA-256 and rows in `meta.inputs`; `28_OFFICE_METRICS` `dd1b97d5…`, 612
  rows), kept out of the repository.
- Build: `python3 -I scripts/build-data.py --csv <tabs> --read-on 2026-11-21 --index data/area-index.json --frames
  data/frames --transit <montri-th/transit @5f5232d> --out .` → `data/offices.json` SHA-256
  `4d225abba080832c99f5952decae6843cdaea1b1b490d7e39a7ac942728e6a77`.
- Compared with 0.5.4, everything published is equal except:
  - leasable area: 75 offices (61 before), each with its publisher, date token, check day and scope;
  - occupancy: date tokens;
  - three area statuses;
  - link indexes. The links they resolve to are identical.
- Tests: `npm test` 168 / 168 (0.5.5) and 169 / 169 (0.5.6).
- Local render: python Playwright with the system Chrome, tiles blocked.
  - Five offices in Thai and English at 1,280 px, and at 393 px with the full sheet: no text leaves its box, each scope
    summary is 44 px, captions are 12 px.
  - English harvest over 6 views, 40 offices and 3 stations: nothing left untranslated after the entries of 0.5.5.
- 0.5.5 preview: citymeter-pages-deploy run 44783205747, override `office` = `bdbee0d`, success.
- 0.5.5 production:
  - pull request #19 merged as `8e8d8be` at 17:29 UTC;
  - GitHub Pages deployment 7948214186 succeeded at 17:29:53 UTC;
  - publish run 44786004044 (17:43–17:44 UTC): 114 / 114 live checks, demo family check passed on the site and live;
  - `npm run verify:live`: 254 / 254 files match on https://montri-th.github.io/office/ (manifest 290 files, commit
    `8e8d8be`).
- Live in the owner's Chrome on citymeter.pages.dev (cache tag `20261121-r1`):
  - `?d=office&at=BKK`: provenance “ตรวจ 20 พ.ย. 2569”; first finding unchanged (47%, 202 of 429).
  - Mitrtown Office Tower in English: “Leasable area = 46,355 m² · per the owner · as of 30 Jun 2026” and “Occupancy =
    97% · for Apr–Jun 2026”.
  - Muang Thai Phatra Complex in English: “70,200 m² · per a press release · published in 2012 · checked 20 Nov 2026”.
  - Mitrtown in a 393 × 740 frame (dark, full sheet): rows inside their boxes; scope summaries 44 px.
- The live English harvest, with the map's tiles loaded, found two strings no local harvest showed: the building
  legend title “อาคารที่เปิดดูอยู่ · ขอบอาคาร CityMETER Building V4 และ OpenStreetMap” and the building credit “| อาคาร:”.
  Release 0.5.6 (cache tag `20261121-r2`) adds them to `js/lang-en.js`, with a test.
- 0.5.6 production:
  - pull request #20 merged as `9341045`;
  - GitHub Pages deployment 7948688221 succeeded;
  - publish run 44787455427 (17:52–17:53 UTC): 114 / 114 live checks, demo family check passed on the site and live;
  - `npm run verify:live`: 254 / 254 files match (manifest 290 files, commit `9341045`).
- Live in English with the map's tiles loaded (cache tag `20261121-r2`):
  - `?at=BKK/D/1007&m=rent` and WHA Tower leave nothing untranslated (`__citymeterI18n.missing` empty);
  - the building legend reads “Building being viewed · OpenStreetMap outline”;
  - WHA Tower reads “52,000 m² · per the owner · published 21 Jun 2022”.

## 7. Release 0.6.0 (2026-11-26, Asia/Bangkok)

- Owner 2026-11-26 06:14: check logos across all demos including Transit, prioritizing easy fixes and deferring blockers; on merging and publishing (answered before the merges at 08:45): ให้รวมและเผยแพร่ครบ 3 รายการ.
- Building logos (`DATA_METHOD.md` §11): 38 of 608 offices, from the research team's office logo library (38 collected of 42 targeted; files found by SHA-256; 21 kept, 17 trimmed or scaled to 384 px WebP); `npm test` 173 / 173. Locally at 1280 px and 393 px, light and dark, Thai and English; with `data/office-logos.json` blocked the page says “โลโก้อาคาร” is missing and draws no empty plate.
- 0.6.0 production:
  - pull request #22 merged as `0cb883c`; GitHub Pages deployment of `0cb883c` succeeded;
  - publish run 45738071278 assembled the site at 01:47:33 UTC (`/release.json`: office `0cb883c` 0.6.0 `20261126-r1`);
  - `npm run verify:live`: 294 / 294 files match (manifest 332 files, commit `0cb883c`).
- On citymeter.pages.dev in the owner's Chrome, 26 พ.ย. 2569 08:49–08:52: Park Silom's card shows its logo on the dark plate beside the name (cache tag `20261126-r1`, image loaded); The Unicorn in English (`lang=en`) shows its logo, image loaded.
- Not verified: 393 px on the live site (checked locally before release), a real phone, browsers other than Chrome.

## 7. Release 0.6.11 (2026-12-13, Asia/Bangkok)

Owner 2026-12-13 10:56: apply both recommended changes across the demo family (Empire Tower's point; the other item was the
family's D35 round, release 0.6.10).

- Research master, 01_OFFICES row OFF-114AC534D416 (sheet row 77): latitude 13.720401, longitude 100.530418,
  coordinate_basis `representative_point_inside_exact_named_original_OSM_building_polygon`, building_join_status
  `source_point_containment`, building_id `osm:way/32004527`, and a dated line appended to review_note. Written by ChatGPT
  on Claude's instruction after confirming the old values (13.7163612, 100.5231307, `repository_insert_plus_amendments`,
  `osm:way/1496838756`); read back by Claude from Google's CSV export of the tab: all six cells as written.
- Evidence: OpenStreetMap way 32004527 (`building=commercial`, `name=Empire Tower`, `wikidata=Q120546`,
  `note:building:levels=60`, version 12 of 2024-06-04); the new point is its pole of inaccessibility rounded to six
  decimals, 23 m from the nearest wall. The old point's building, way 1496838756, is `building=yes` with no name, about
  66 m², 906 m from the new point.
- Inputs: the six tabs exported to CSV on 2026-12-13 by ChatGPT (SHA-256 and rows in `meta.inputs`), kept out of the
  repository. The export wrote `occupancy_rate` of `28_OFFICE_METRICS` as stored fractions; the 18 filled cells were set to
  the sheet's displayed percentages read from Google's own CSV export of the tab (each fraction equals its percentage).
- Build: `python3 -I scripts/build-data.py --csv <tabs> --read-on 2026-12-13 --index data/area-index.json --frames
  data/frames --transit <montri-th/transit @5f5232d> --out .` → `data/offices.json` SHA-256
  `80db31f3411d4ce3b3c202899f1ac16a6ebd4d905b9b29cb6c1bf15a014b6207`.
- Compared with 0.6.10, everything published is equal except: Empire Tower (latitude, longitude, coordinate basis,
  building link, nearest rail station and its distance), the longitudes of Sathorn Thani 2 (100.530618 → 100.530617) and
  M.Thai Tower at All Seasons Place (100.547509 → 100.547508), whose cells now hold seven decimals, and
  `meta.checks.coordinateBases` (production points 333 → 332, OSM named-building points 9 → 10).
- Scan (OpenFreeMap z14 tiles of all 427 points, 2026-12-13): 280 points in an OpenStreetMap building, 147 in none; of
  189 offices with 20 floors or more, Empire Tower alone stood in a building under 400 m², and 58 stand in no building.
- Tests: `npm test` 195 / 195.


## 8. Release 0.6.12 (2026-12-13, Asia/Bangkok)

Owner 2026-12-13 14:10: complete all remaining office cases — answering whether the offices of 20 floors or more whose point stood in no
OpenStreetMap building should be moved inside their buildings as Empire Tower was (58 at 0.6.11's scan; 59 by the Overpass
check of the afternoon).

- Research master, 01_OFFICES: 45 rows written in three rounds (26, 10, 9) by ChatGPT on Claude's instruction — latitude,
  longitude, coordinate_basis, building_id, building_join_status, building_join_method and a dated line appended to
  review_note — each only after the row's old point matched the instruction. Claude read the sheet back after each round
  (Google's gviz CSV of the tab): all 45 rows equal in all seven cells and review_note; the other 567 rows equal in the
  same columns; after round 3, 73 of the 78 columns of the whole tab equal the 12:08 export with the 45 rows applied (the
  other five — business hours, electricity, water, `office_supply_reference`, `yolk_checked_at`, none read by the build —
  differ only where gviz types a column; sampled cells are equal).
- Evidence per point (`coordinate_basis`; the review_note line names the way, the tag and the source):
  - the OpenStreetMap building's own name or `addr:housename` — 26 (23 in round 1, CP Tower 1 Silom by `alt_name`,
    JLK Tower and RS Tower by `addr:housename:en`);
  - an address number on the building matching the office's published address (Chartered Square 152, Kronos 46,
    PUNN 1222, Vanit Place Aree 304, KingBridge 989), an alias (At Sathorn, “@Sathorn”), a named point or address node
    inside (AIA East Gateway, SM Tower, Supalai Grand Tower, Muang Thai Phatra Complex tower A 252/20), a named area with
    matching levels (Lake Rajada), or the name with its floors (The Rice, Amornpan 205 Tower (2)) — 13;
  - name not yet confirmed (`…not_name_verified`): an unnamed OpenStreetMap building that is the footprint of a
    CityMETER Building V4 tower whose height fits the floors (42 Tower 97 m, A Tower 93 m, TRR Tower 105 m) and Sathorn
    Prime (18 levels against 20 floors, beside the hotel at No. 36 on the same road) — 4; a CityMETER Building V4 building
    OpenStreetMap lacks (MEC Tower 67 m, Phairojkijja Tower 70 m), `building_join_status` `building_returned_api_context`,
    `building_join_method` `citymeter_v4_tile_polygon_containment`, no `building_id` — 2.
  Each new point is the interior point of its building (or of the tower part, where the building is mapped in parts),
  rounded to six decimals, 5.9 m or more from the nearest wall and inside no other building (Overpass, 13 Dec).
- Not moved (14): Ari Hills and Country Complex Tower A stand in a CityMETER Building V4 building already (D36 draws it);
  Olympia Thai Tower, A.P. Nakarintr and Ratchayothin Hills stand in a CityMETER Building V4 building whose height does
  not fit their floors; 66 Tower (OpenStreetMap maps only its construction site) and One Bangkok Tower 4 have no
  building in either source yet; Dhipaya Insurance Building, Kasemkij Building, SKYY9 Centre, Ramkhamhaeng Hills, Suan Lum
  Night Bazaar (OpenStreetMap: Whizdom Avenue Ratchada-Ladprao 71 m away, the market 182 m away) and SC Tower (“Shinawatra 1 Bldg.” 37 m away, two taller
  CityMETER buildings 18–19 m away) have no building tied to them by evidence; All Seasons Place is an aggregate reference
  row the demo leaves out.
- Inputs: 01_OFFICES as exported on 2026-12-13 12:08 with the 45 rows applied (SHA-256 ef3d8ed2…c1a628f, 612 rows, kept out
  of the repository); the other five tabs as in §7.
- Build: the §7 command → `data/offices.json` SHA-256
  `e6b12db6d5e8b8bba1901f68d834193a495ea6ed8cea383b2534b163d0b130ab`.
- Compared with 0.6.11, the 45 rows change their latitude, longitude, coordinate basis and building status, 43 their
  building link, 40 the distance to the nearest operating station and 14 to the nearest station under construction;
  nothing else in a row. Snapshot: offices within 500 m of an operating station outside the four focus districts 93 → 92
  of 175; in Bangkok the median asking rent within 500 m ฿742.5 (166 rents) → ฿750 (165), farther ฿500 (80 → 81 rents).
- Code: D36 (`js/massing.js` `shapeCmTile` `venues`; `js/app.js` passes every office point): the CityMETER Building V4
  building that holds an office's point is drawn even when an OpenStreetMap building stands within 20 m, unless an
  OpenStreetMap building holds the point. `scripts/build-data.py#COORD` names the new bases; `js/lang-en.js` their English.
- Tests: `npm test` 198 / 198 (`tests/massing-d36.test.js` new).
- Live (citymeter.pages.dev, Cloudflare run 49090352616: 144 / 144 live checks, family check live pass; Chrome,
  2026-12-13 16:05): cache tag `20261213-r4`; Ari Hills (OFF-932757EFA27F) opens on the CityMETER Building V4 tower of
  76 m that holds its point (D36), not on the 11 m neighbour.

## 9. Release 0.6.13 (2026-12-13, Asia/Bangkok)

Found while rebuilding CityMETER · Company on 0.6.12's points: Two Pacific Place now stood in its own building (way
1311693664, named Two Pacific Place, No. 142 Sukhumvit Road, 33 levels), and One Pacific Place's CityMETER production point
(13.7407664, 100.5543955) stood in the same building, so Company drew both offices as one place. OpenStreetMap maps One
Pacific Place separately: way 157851460, named One Pacific Place, No. 140 Sukhumvit Road (the row's own supply note reads
“140 One Pacific”), 22 levels against 20 floors in the sheet, 48 m from the old point. The fix follows Empire Tower's
(owner 2026-12-13 10:56: apply both recommended changes across the demo family) and the owner's 14:10: complete all remaining office cases.

- Research master, 01_OFFICES, row OFF-79D100DFEBBE: ChatGPT checked the old point and building, wrote latitude
  13.740353, longitude 100.554284, coordinate_basis `representative_point_inside_exact_named_original_OSM_building_polygon`,
  building_id `osm:way/157851460`, building_join_status `source_point_containment`, building_join_method
  `original_osm_polygon_containment`, and appended a dated line to review_note (round 4, on Claude's instruction). The new
  point is the interior point of way 157851460, 21.7 m from the nearest wall and inside no other building (Overpass,
  13 Dec).
- Read-back (Google's gviz CSV of the tab, the eight columns office_id, latitude, longitude, coordinate_basis,
  building_id, building_join_status, building_join_method, review_note): the row equal in all seven cells and review_note
  (SHA-256 prefix dff2d3b0171541d9, 617 characters); the other 611 rows equal to the 0.6.12 input in the same columns
  (coordinates compared at five decimals, as gviz rounds).
- Inputs: 01_OFFICES = 0.6.12's input with this row applied (SHA-256 b6ceb246…db0fa20e2e71, 612 rows, kept out of the
  repository); the other five tabs as in §7.
- Build: the §7 command → `data/offices.json` SHA-256
  `e87155bba1bb00c22e13e9fbd5337a7a3c3898e9ddd7f654df2a8ffd37200e05`.
- Compared with 0.6.12, only One Pacific Place changes: point, coordinate basis, building link (way 157851460) and the
  distance to BTS Nana (113 → 123 m); the link table gains way 157851460, so other rows' link indices shift by one with
  the same links. Snapshot figures unchanged. Coordinate bases: CityMETER production 287 → 286, inside the OpenStreetMap
  building of the same name 36 → 37.
- Still two or three office rows on one OpenStreetMap building (14 buildings, from the 0.6.13 input; not changed):
  Taisin Square Buildings 1–3 (way 318728686, one outline named Taisin Square); 140 Wireless and Kian Gwan House
  (145574808, named Kian Gwan House, No. 140/1; Kian Gwan House III is mapped 56 m away); Alma Link Building and
  UnionSPACE Chit Lom (538798647) and Charn Issara Tower I and UnionSPACE Silom (200980889) — coworking floors in their
  towers; Central Park Offices and at work — Central Park (1423494591), the same; Bangna Complex Office Tower and
  Thodsaphol Land 4 (1486896096, unnamed); Finansa / Italthai Tower BO4 and Italthai Tower (208691132, named Italthai
  Tower); Gaysorn Centre and Gaysorn Tower (332660380); IT Profressional Tower and SV City Tower (223171027, named เอสวี
  ทาวเวอร์; “SV City” is mapped 135 m away); Manoonpol Buildings 1 and 2 (331966765, unnamed); Phanjaphum Buildings 1
  and 2 (1220348108, named Panja Phum Building, No. 127); Sathorn Thani 1 and 2 (445154875, named Sathorn Thani
  Building, No. 90; two smaller ways named อาคารสาธรธานี 1 and 2 are mapped 26–44 m from the rows' points); Thaniya Plaza and its BTS Wing (43268017); Tonson
  Building and Tonson Tower (331967759). Each needs its own evidence; left to the research team.
- Tests: `npm test` 198 / 198.
- Live (citymeter.pages.dev, Cloudflare run 49091828180: 144 / 144 live checks, family check live pass; Chrome,
  2026-12-13 16:25): cache tag `20261213-r5`; One Pacific Place opens on its own building (OpenStreetMap, drawn 83 m
  from the CityMETER Building V4 height of the same building), the panel reads “จุดตัวแทนภายในรูปอาคาร OpenStreetMap
  ที่ชื่อตรงกัน” and นานา (สุขุมวิท) 120 ม.; Two Pacific Place opens on its own 125 m building.

## 10. Release 0.6.14 (2026-12-13, Asia/Bangkok)

A pass over the 14 buildings that §9 listed with two or three office rows, at the owner's request of 16:57 to go on with what could be done. Only one group had evidence enough for the sheet: Sathorn Thani 1 and 2. Both rows linked
way 445154875, the outline of No. 90 ถนนสาทรเหนือ (addr:housename อาคารสาธรธานี / Sathorn Thani Building, 20 levels, no
name tag) that holds both points. Inside it OpenStreetMap maps two building parts with the rows' names: way 157054617
(อาคารสาธรธานี 1 / Sathorn Thani 1 Building, 20 levels, height 68 m) holds Sathorn Thani 1's point and way 157054616
(อาคารสาธรธานี 2 / Sathorn Thani 2 Building, 19 levels, height 68 m) holds Sathorn Thani 2's (Overpass, 13 Dec). §9 was
wrong to place the named parts 26–44 m from the rows' points: each part holds its own row's point (Sathorn Thani 1's 12
m inside its walls, Sathorn Thani 2's 8 m; 44 m is Sathorn Thani 1's distance to the other part).

- Research master, 01_OFFICES (round 5, written by ChatGPT on Claude's instruction): building_id of OFF-27E6F05D17C8
  `osm:way/445154875` → `osm:way/157054617` and of OFF-2EC4F549C0B7 → `osm:way/157054616`; no point, basis or join cell
  changed. A dated line appended to review_note on 20 rows (the two above and the 18 rows of the groups below that need
  research), each ending “ยังไม่ได้แก้จุด ส่งทีมวิจัยตรวจ” where the point stays.
- Read-back (17:27; gviz CSV of the tab, the eight columns of §9): the 20 rows equal in building_id, review_note
  (SHA-256 per row) and the other seven cells; the other 592 rows equal to the 0.6.13 input in the eight columns
  (coordinates at five decimals).
- Inputs: 01_OFFICES = 0.6.13's input with round 5 applied (SHA-256 a232293e…5d372361ef, 612 rows, kept out of the
  repository); the other five tabs as in §7.
- Build: the §7 command → `data/offices.json` SHA-256
  `1a62a3c60da519d8ffb01d10b5de480993ef057e0fe98dde9e552f7be1c32d1e`.
- Compared with 0.6.13 (link indices resolved): only the two rows' building links change; the link table gains ways
  157054616 and 157054617 and drops 445154875, so other rows' link indices shift with the same links. Points, bases,
  stations, occupancy, lease and snapshot figures unchanged. The page shows the link in the panel's อาคาร line.
- Not changed, one building by design: Alma Link Building and UnionSPACE Chit Lom; Charn Issara Tower I and UnionSPACE
  Silom; Central Park Offices and at work — Central Park (a coworking floor in its tower).
- Not changed, with the research team (dated note in each row; ChatGPT gathers addresses and floors from the web, Office
  r6 research, no sheet writes; Claude checks any proposal against OpenStreetMap before a sheet edit): Taisin Square
  Buildings 1–3 (way 318728686); 140 Wireless and Kian Gwan House (145574808); Bangna Complex Office Tower and
  Thodsaphol Land 4 (1486896096, unnamed); Finansa / Italthai Tower BO4 (in Italthai Tower, 208691132); Gaysorn Centre
  (in Gaysorn Office Tower, 332660380); IT Profressional Tower and SV City Tower (223171027, named เอสวี ทาวเวอร์);
  Manoonpol Buildings 1 and 2 (331966765, unnamed); Phanjaphum Buildings 1 and 2 (1220348108, named Panja Phum Building,
  No. 127); Thaniya Plaza and its BTS Wing (43268017, named Thaniya Building, No. 52); Tonson Building (in Tonson Tower,
  331967759).
- Wording slip in the sheet: the round-5 note on both Sathorn Thani rows writes the outline as name=Sathorn Thani
  Building; OpenStreetMap carries that name as addr:housename. To be corrected in the next sheet round; nothing built
  reads the note.
- Tests: `npm test` 198 / 198.
- Live (citymeter.pages.dev, Cloudflare run 49098891026: 144 / 144 live checks, family check live pass; Chrome,
  2026-12-13 17:40): cache tag `20261213-r6` on every entry file; Sathorn Thani 1's panel links way 157054617 and
  Sathorn Thani 2's links way 157054616, the อาคาร line reading “หมุดอยู่ในรูปอาคาร · OpenStreetMap”; neither links way
  445154875.

## 11. Release 0.6.16 (2026-12-13, Asia/Bangkok)

The ten groups §10 left to the research team went to ChatGPT for web research (owner 2026-12-13 17:13: share the work with ChatGPT; brief “Office r6 research”, no sheet writes): addresses, floors and sources for the 18
rows. ChatGPT reported every row tied to a building by its sources. Claude spot-checked the sources on the web (Cushman
& Wakefield listings for Tonson Tower, Thaniya Towers A and B, Manoonpol 1 and 2, SV City Tower; CTBUH for SVOA Tower;
Bangkok Post and the owner's site for Gaysorn Centre) and checked every group against OpenStreetMap (Overpass, 13 Dec,
every building within 170 m of each point; interior points by the §8 helper).

- Moved, three rows (the building is in OpenStreetMap and the evidence names it):
  - Thaniya Plaza (OFF-085BADBAE540): Thaniya Tower A, 29 floors (Bangkok Office Finder, Lazudi) → way 155470253 (name
    Thaniya Shopping Center, building:levels 29, height 114 m, addr:street “52 Si Lom Rd”), the only 29-level building
    there; 13.729125, 100.533469, 14.8 m from its walls, also inside the podium way 200890475 (ศูนย์การค้าธนิยะ, No.
    52). Basis `…alias_named_levels_match`. Its old point stays with the BTS Wing row in way 43268017 (name Thaniya
    Building, the BTS Wing's other name, 11 floors).
  - Gaysorn Centre (OFF-295F68029B4B): Gaysorn Plaza was renamed Gaysorn Centre (Bangkok Post, 22 Apr 2023), one of the
    three Gaysorn Village buildings with Gaysorn Tower and Gaysorn Amarin (owner) → relation 20173918 (name Gaysorn
    Village, shop=mall, 6 levels, wikidata Q1021951, whose Wikipedia article reads “previously Gaysorn Plaza”);
    13.745048, 100.540716, 21.4 m from the walls of its larger outer ring, inside no other building. Basis
    `…alias_named_former_name_verified`; building_id `osm:relation/20173918`. The old point was in Gaysorn Office Tower
    (way 332660380).
  - SV City Tower (OFF-30E543AA7948): No. 896 Rama 3 (Cushman & Wakefield); SVOA Tower is another building (No. 900 by
    ChatGPT's reading of a 56-1 filing) → way 1353203683 (addr:housenumber 896, addr:housename SV City,
    building=apartments, 34 levels), OpenStreetMap's single outline of the whole SV City complex; 13.672581, 100.543476,
    37.2 m from its walls, inside no other building. Basis `…address_number_and_housename_match`. The old point is
    shared with IT Profressional Tower in way 223171027 (name เอสวี ทาวเวอร์, 30 levels, no number).
- Not moved, fifteen rows (dated finding in review_note): Taisin Square Buildings 1–3 (three buildings by the sources,
  one outline in OpenStreetMap); 140 Wireless (its point is in an unnamed 25-level part, way 1135149128, inside the No.
  140/1 outline way 145574808; the owner says it was rebuilt on the Kian Gwan House I site) and Kian Gwan House (No.
  140/1, Kian Gwan House II; its point is in the outline outside every part); Bangna Complex Office Tower and Thodsaphol
  Land 4 (one building under two names by the sources — a duplicate for the research team); Finansa / Italthai Tower BO4
  (No. 2032 by the sources, not mapped; a building named Italthai, way 331966753, 92 m away has no number or levels); IT
  Profressional Tower (= SVOA Tower by the 56-1 filing ChatGPT read; way 223171027 not confirmed as SVOA, 30 levels
  against 36 floors); Manoonpol Buildings 1 and 2 (Nos. 2884 and 2884/1, one outline); Phanjaphum Buildings 1 and 2 (11
  and 16 floors, one outline of 18 levels); Thaniya Plaza BTS Wing (already in way 43268017, Thaniya Building); Tonson
  Building (No. 50 Soi Tonson by the sources, not mapped; its point is in way 331967759, No. 900 Ploenchit with
  addr:housename อาคารต้นสน, the number of Tonson Tower).
- Corrections in the sheet notes: the round-5 note on Tonson Building called way 331967759 name=Tonson Tower (it carries
  addr:housename อาคารต้นสน); the round-5 notes on Sathorn Thani 1 and 2 called the outline name=Sathorn Thani Building
  (it is addr:housename). Round 6 appends the corrections.
- Research master, 01_OFFICES (round 6, written by ChatGPT on Claude's instruction): the six cells of the three moved
  rows (latitude, longitude, coordinate_basis, building_id, building_join_status `source_point_containment`,
  building_join_method `original_osm_polygon_containment`) and a dated review_note line on 20 rows.
- Read-back (18:04; gviz CSV of the tab, the eight columns of §9): the 20 rows equal in building_id, review_note and the
  other seven cells; the other 592 rows equal to the 0.6.14 input.
- Inputs: 01_OFFICES = 0.6.14's input with round 6 applied (SHA-256 e9b04ed2…d06cba8a, 612 rows, kept out of the
  repository); the other five tabs as in §7.
- Build: the §7 command → `data/offices.json` SHA-256
  `607a3a58b375def99d26034aedbc42798ed96c537057a020c905c21a0c0cb741`.
- Compared with 0.6.15 (link indices resolved): only the three moved rows change — point, coordinate basis (CityMETER
  production → confirmed by name, address or named point: 286 → 283 and 13 → 16), building link, and the nearest station
  for two (Gaysorn Centre 306 → 271 m, second station 758 → 829 m; Thaniya Plaza 61 → 114 m). Occupancy, lease and
  snapshot figures unchanged.
- Tests: `npm test` 201 / 201.
- Live (citymeter.pages.dev, Cloudflare run 49101837856: 144 / 144 live checks, family check live pass; Chrome,
  2026-12-13 18:12): cache tag `20261213-r8`; each moved office opens on its new building with the panel reading
  “จุดตัวแทนภายในรูปอาคาร OpenStreetMap ที่ยืนยันด้วยชื่อ ที่อยู่ หรือจุดชื่อในอาคาร”: Thaniya Plaza on the 29-level
  tower with its podium (link way 155470253, ศาลาแดง (สีลม) 110 ม.), Gaysorn Centre on the Gaysorn Village mall (link
  relation 20173918, ชิดลม 270 ม.), SV City Tower on OpenStreetMap's single outline of the SV City complex (link way
  1353203683), which the page extrudes as one 34-level block — a coarse shape until the towers are mapped apart.

## 12. Release 0.7.1 (2026-12-13, Asia/Bangkok)

VAT establishments at the building (owner 2026-12-13 21:05; `DATA_METHOD.md` §6b). Local checks before the release:

- `scripts/build-vat-establishments.py` on the exports of 37_BUILDING_LINKS and 40_BUILDING_LINKS_R2 and CityMETER
  Company's coded table of company-r2: 68 offices, 6,781 establishments, every venue id an office of this demo, no link
  without its establishment. Empire Tower 579 (528 head offices, 51 branches), as CityMETER Company counts it.
- `npm test` 206/206 (`tests/vat-establishments.test.js` new). Headless Chrome on the local tree: Empire Tower lists 579
  (20 shown, 559 folded), Thai at 1280 px and English at 393 px with no untranslated text and no horizontal scroll; an
  office without links reads “ยังไม่ได้จับคู่รายชื่อผู้จด VAT กับอาคารนี้ (จับคู่แล้ว 68 จาก 608 อาคาร)”.

Live (citymeter.pages.dev, Cloudflare run 49124439960: 144 / 144 live checks, family check live pass; GitHub Pages
attestation 299 ok, 0 failed; Chrome, 2026-12-13 21:57–22:12): cache tag `20261213-r10`; Empire Tower ends with
“นิติบุคคลที่จด VAT ที่อยู่อาคารนี้ · 579 สถานประกอบการ · สำนักงานใหญ่ 528 · สาขา 51”, 20 names and 559 folded; the first
name (บริษัท 123 เซอร์วิส จำกัด) opens its card in CityMETER Company 0.4.8 (head office แขวงยานนาวา เขตสาทร, VAT from
7 Aug 2012, building field เอ็มไพร์ ทาวเวอร์, a button to its building in 3D).
