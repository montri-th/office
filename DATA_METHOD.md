# CityMETER · Office — data and method

How `data/offices.json` is built, what one row and one figure mean, and what the demo never claims. Every number below is
a snapshot of the data of release 0.5.5 (built 2026-11-21 from the research master tabs exported that day; rebuilt for
0.6.11 on 2026-12-13 with Empire Tower's point moved into its building, `handoff/VERIFICATION.md` §7, and for 0.6.12 the
same day with 45 more tall offices' points moved into their buildings, §8, and for 0.6.13 with One Pacific Place's, §9, and for 0.6.14 with Sathorn Thani 1 and 2's building links, §10, and for 0.6.16 with three more points moved, §11; the sheet's own
checks run 2026-10-24 to 2026-11-20, where 2026-11-20 is the leasable-area check of section 2); the page computes
everything from the data at run time, so these are fixtures, not constants.

## วิธีนับ — อ่านตัวเลขในหน้าอย่างไร

หน้าจอไม่มีคำเตือน (กติกาเจ้าของจาก CityMETER · Hotel 1 พ.ย. 2569: งดข้อความเตือนบนจอ) ทุกบรรทัดที่มาท้ายหน้ามีลิงก์ “วิธีนับ” มาที่นี่ ขอบเขตของตัวเลขอยู่ตรงนี้ที่เดียว

- **แห่ง (สำนักงาน)** = รายการสำนักงานหนึ่งรายการ (Office ID ของชีตวิจัย) อาจเป็นสำนักงานขององค์กร อาคารหรือส่วนสำนักงานให้เช่า หรือศูนย์พื้นที่ทำงานแบบบริการในอาคาร สำนักงานหนึ่งแห่งอาจเป็นแค่บางชั้นของอาคาร และศูนย์พื้นที่ทำงานในอาคารเป็นอีกรายการหนึ่ง จำนวนแห่งจึงไม่ใช่จำนวนอาคารหรือพื้นที่สำนักงาน ชุดข้อมูลเป็น research master ไม่ใช่สำมะโนสำนักงานทั้งประเทศ และไม่มีตัวหารระดับประเทศ เขตที่ “0 ที่พบ” คือไม่พบในชุดข้อมูลนี้
- **ค่าเช่าที่ประกาศ** = ค่าเช่าเริ่มต้นที่หน้าประกาศสาธารณะแสดง (ส่วนใหญ่เป็นหน้าของนายหน้า) บาทต่อตารางเมตรต่อเดือน พร้อมเดือนที่ประกาศ (พ.ค.–ต.ค. 2569) ราคาที่มีเดือนกำกับเกือบทั้งหมดมาจากเว็บประกาศรายเดียว (officebangkok.com 255 จาก 256 ราคา) ไม่ใช่ค่าเช่าตามสัญญา ค่าเช่าที่ตกลงกันจริง หรือค่าเฉลี่ยของอาคาร ส่วนใหญ่ยังไม่ได้ตรวจว่ารวม VAT และค่าบริการหรือไม่ (ชีตบันทึกฐานของทุกราคา)
- **ค่าเช่ากลาง** ของพื้นที่ = ค่ากลาง (median) ของค่าเช่าที่ประกาศของสำนักงานในพื้นที่ที่มีเดือนกำกับ ใช้เมื่อมีอย่างน้อย 5 ราคา พื้นที่ที่มีน้อยกว่าเป็นลายทแยงบนแผนที่ (“< 5 ราคา”) และแผงบอกจำนวนราคาที่มีพร้อมราคาของแต่ละสำนักงาน ราคาที่ไม่มีเดือนกำกับ (20 รายการ) แสดงรายสำนักงานเท่านั้น ไม่เข้าค่ากลาง พื้นที่ที่ไม่มีสำนักงานเลยไม่มีสี (นอกขอบเขตของมาตรวัดค่าเช่า)
- **ราคาที่บันทึก (เดิม)** = ราคาต่อตารางเมตรของ CityMETER production รุ่นเดิม ไม่ระบุรอบเวลา แสดงเฉพาะสำนักงานที่ไม่มีค่าเช่ารายเดือน ไม่เข้าค่ากลางหรือการจัดอันดับ
- **ชั้น** = จำนวนชั้นของอาคารที่สำนักงานอยู่ตามแหล่ง พร้อมสถานะ (ตรงกันมากกว่าหนึ่งแหล่ง · จากแหล่งหลัก · จากหน้าประกาศ · ค่าเดิมใน CityMETER production · แหล่งข้อมูลขัดกัน) ค่าที่แหล่งขัดกันแสดงพร้อมสถานะ แต่ไม่เข้ากลุ่มความสูง
- **พื้นที่ (ตร.ม.)** = พื้นที่ตามแหล่งพร้อมฐาน ส่วนใหญ่ไม่ระบุว่าเป็นพื้นที่เช่าหรือพื้นที่อาคารรวม ไม่นำมาบวกหรือหาค่าเฉลี่ย
- **พื้นที่ให้เช่า** = พื้นที่ให้เช่าของสำนักงานตามที่แหล่งเผยแพร่ บอกว่าใครเผยแพร่ (ตามเจ้าของ · ตามนายหน้า · ตามข่าวประชาสัมพันธ์) วันที่ของตัวเลข (“ข้อมูล ณ …”, ไตรมาส, ปีบัญชี, “เผยแพร่ …” เมื่อแหล่งบอกแค่วันเผยแพร่ หรือ “ไม่ระบุวันที่ของตัวเลข”) และวันที่ตรวจหน้าแหล่ง ขอบเขตของตัวเลขอยู่ใต้ “ขอบเขตตามแหล่ง” ตามถ้อยคำของแหล่ง บางรายการรวมพื้นที่ค้าปลีกหรือทั้งโครงการ แสดงรายสำนักงาน ไม่นำมาบวก เทียบ หรือหาค่าเฉลี่ย
- **อัตราการเช่า** = ตัวเลขที่เจ้าของรายงาน (เช่น รายงานประจำปีของกองทรัสต์) พร้อมวันที่ของตัวเลขแบบเดียวกับพื้นที่ให้เช่าและขอบเขตใต้ “ขอบเขตตามแหล่ง” (บางรายการเป็นทั้งพอร์ต ไม่ใช่เฉพาะสำนักงาน) แสดงรายสำนักงาน ไม่นำมาเฉลี่ย
- **สัดส่วนของจังหวัด** = สำนักงานในพื้นที่ ÷ สำนักงานทั้งจังหวัดในตัวกรอง รวมรายการที่ระบุได้แค่จังหวัด ซึ่งนับในยอดจังหวัดแต่ไม่อยู่ในสีของเขต/อำเภอใด
- **ใกล้รถไฟฟ้า** = ห่างจุดอ้างอิงของสถานีที่เปิดแล้วไม่เกิน 500 ม. เป็นระยะตรง ไม่ใช่ระยะเดินหรือเวลาเดินทาง นับเฉพาะสำนักงานที่มีพิกัด (ตัวตั้งและตัวหารอยู่ในคำอธิบายของแต่ละแท่ง) ค่าเช่ากลาง “≤ 500 ม.” กับ “ไกลกว่า” เทียบราคาที่ประกาศสองกลุ่มในจังหวัดเดียวกัน เป็นสิ่งที่วัดได้ในชุดข้อมูล ไม่ได้พิสูจน์ว่ารถไฟฟ้าทำให้ค่าเช่าสูงขึ้น
- **ค่าเช่ารอบ ๆ** = สำนักงานที่มีค่าเช่าที่ประกาศในระยะตรง 1 กม. เรียงใกล้ก่อน (ไม่เกิน 8 แห่ง) พร้อมจำนวนสำนักงานในรัศมีเดียวกันและค่ากลางของราคาที่มีเดือนกำกับ (เมื่อมีอย่างน้อย 5 ราคา) เป็นรายชื่อเริ่มต้นสำหรับเทียบ ไม่ใช่การประเมินมูลค่า
- **องค์กร** = องค์กรที่ชีตวิจัยผูกกับสำนักงานพร้อมบทบาท (ใช้เป็นสำนักงาน · ดำเนินการสำนักงาน · ผู้ให้บริการพื้นที่ทำงาน · เครือข่ายพื้นที่ทำงาน · แบรนด์ให้เช่า · อยู่ในพอร์ตที่เผยแพร่ · ผู้บริหารอาคารตามแหล่ง · ผู้ให้เช่าพื้นที่) เป็นข้อมูลตามแหล่ง ไม่ใช่การยืนยันว่าเป็นผู้เช่าหรือเจ้าของปัจจุบัน รายการประกาศของนายหน้า (เช่น CBRE) และแบรนด์ที่ยังไม่ยืนยันไม่แสดงเป็นองค์กรของสำนักงาน สำนักงานที่ไม่มีองค์กรในข้อมูลไม่ได้แปลว่าไม่มีผู้ใช้
- **ที่มาของรายการ** = ยืนยันจากแหล่งหลัก (หลักฐานจากองค์กร อาคาร หรือผู้ดำเนินการว่าเป็นสำนักงาน) · ข้อมูลเดิมจาก CityMETER production (312 รายการที่ยังมีแหล่งเดียวคือข้อมูลเดิมของระบบจริง ยังไม่ได้ตรวจซ้ำ) · รอตรวจหลักฐาน
- **อาคาร** = อาคารบนแผนที่ (CityMETER Building V4 หรือ OpenStreetMap ตามพื้นที่) ความสูง “สูงราว” เป็นค่าของชุดข้อมูลอาคาร ไม่ใช่ผลรังวัด “สำนักงานในอาคารนี้” = หมุดของสำนักงานอยู่ในขอบอาคาร · “อาคารใกล้หมุด” เป็นการเลือกมุมกล้องเท่านั้น ไม่ใช่การยืนยันว่าสำนักงานอยู่ในอาคารนั้น
- **สถานีที่กำลังสร้าง** = โครงการ ยังไม่ใช่บริการ

## 1. Sources

| Input | What it is | Published here? |
|---|---|---|
| Research master | Google Sheets “CityMETER Office — Venue, Company & Building Research Master 2026-10-24” (registry id `research.TH.office`, internal). Tabs read: `01_OFFICES`, `15_PROJECTS`, `18_ORGANIZATIONS`, `19_ORGANIZATION_ROLES`, `23_OFFICE_ALIASES`, `28_OFFICE_METRICS`, read from the live sheet on 2026-11-05 (one CSV per tab) | No. Only the SHA-256 and row count of each tab read (`meta.inputs`) and the derived columns in `data/offices.json` |
| CityMETER production base info | `https://landometer.com/api/v2/citymeter-v3/base/info/lv0` and `…/lv1/{uuid}` (77 provinces, 928 districts, production codes, Thai and English names, areaSqm) | Receipts only (`data/boundary-receipts.json`) |
| English district names | OpenGISData-Thailand `districts.geojson` @ `fafcea1` (CC BY 4.0, DOPA-credited; SHA-256 in `data/area-index.json → metadata.englishNames`), joined by production district code; read on the English page and in search, never as a boundary | Yes (the names, in `data/area-index.json`) |
| District outlines | Display geometry per province (`data/frames/{CODE}.json`) and province frames (`data/provinces.geojson`), unchanged from CityMETER · Hotel 0.3.6 | Yes |
| CityMETER · Transit | `montri-th/transit` `data/transit.json` @5f5232d (release `transit-data-2026-10-31-r1`, as of 2026-10-31, SHA-256 in `meta.context.rail`): the 195 operating stations and the stations under construction nearest an office | Station id, name, line labels, status and reference point of those stations |
| Building units | `data/building-units/` (which อปท./เขต draws CityMETER Building V4), unchanged from CityMETER · Hotel 0.3.6; a unit not in the files draws OpenStreetMap | Yes |

The rows come from the sources the research master lists per row (`sources[]` in the data): CityMETER Office V3 (the
office dataset of CityMETER production, 336 rows before the exclusions below; repository snapshot recorded in the
sheet), official pages of organisations and buildings (the Revenue Department office directory, corporate contact
pages), owner and workspace-operator portfolios, regional private offices, and broker portfolios checked against
primary pages (name, address, point, building scope and duplicates).

## 2. One row, two measures

**One row = one Office ID of `01_OFFICES`** (608 rows). The sheet's aggregate references are kept out of every figure
and named in `meta.excluded`, because the sheet counts them through their child rows (“CP3/Ninth parent ไม่ถูกนับซ้ำกับ
อาคารย่อย”): a row whose `qualification_status` is `aggregate_reference_excluded`, or a `multi_building_project_reference`
whose `office_supply_aggregation_role` is `parent_reference_not_additive_to_children`, when its project has child rows —
CP Tower 3 (2 children), The 9th Towers Grand Rama 9 (2), All Seasons Place (3: CRC, M.Thai and Capital Tower) and the
Royal Phuket Marina office rental components (7). Every other row counts once, as the sheet keeps it.

**Category** = `office_supply_model`: rental office (216) · managed workspace (59) · organisation's own office (168) · own
use and rental (3) · not yet classified (`unresolved` 157 + `rental_office_candidate` 5 = 162).
**Evidence** = `qualification_status`: confirmed from a primary source (293: `source_confirmed_office_site`,
`source_confirmed_office_purpose`, `office_use_confirmed_physical_split_pending`) · legacy record of CityMETER production
(312: `legacy_source_only`) · held for review (3).

**Measure `count` (default)** — offices per area, LDS `count` (a total, no denominator). A district with none under the
filters is a measured zero of this dataset (EVID-05 `measured_zero`: lowest sample + zero outline).

**Measure `rent`** — the median of the dated starting asking rents of an area's offices (THB per m² per month, LDS
`price`, “มูลค่าภายใต้หน่วยและช่วงเวลาเดียวกัน”): `28_OFFICE_METRICS.rent_min_thb_sqm_month` where `rent_status` is
`published_broker_value` and `rent_source_date` gives the month (256 of 276 monthly rents; listing months 2026-05 to
2026-10). EVID-05: an area with at least `RENT_MIN_N` = 5 such rents is `measured`; an area with offices but fewer is
`no_data` (hatch; its reason “ราคาประกาศ n รายการ” or “ไม่มีราคาประกาศ”); an area with no office is `out_of_scope` (bare
basemap). A rent is never 0. The 20 undated rents and the 72 legacy prices (`legacy_rent_min/max`, period not stated,
only for rows without a monthly rent) are shown per office only. The rent basis of each figure is kept with it
(`vocab.rentBasis`, named by what it is); the sheet's verification state — VAT and service-charge inclusion not verified
for 252 of the 276 monthly rents — is in `meta.rentBases`. Listing pages: the 256 dated rents come from
officebangkok.com (255) and ddproperty.com (1); the 20 undated ones from property.cbre.co.th (12), irentoffice.com (7)
and thelist.group (1). Every median therefore reads, in practice, one broker site's displayed starting rents.

Snapshot (no filter): offices 608 · dated rents 256, median ฿600 · Bangkok 429 offices, 250 dated rents, median ฿610 ·
districts with offices 128 · districts with a median 14 (all in Bangkok but one: บางพลี, Samut Prakan, ฿550 from 5).

**Leasable area and occupancy (per office only; never summed, compared or averaged)** — `office_leasable_area_sqm` of
`28_OFFICE_METRICS` (75 offices, 73 of them in Bangkok) with who published it, read from `office_leasable_area_basis`
(`scripts/build-data.py#lease_by`): the owner, operator, issuer or fund (66) · a broker's listing or market report (8,
`broker_*`, added on 2026-11-20) · a press release whose issuer is unclear (1, `press_release_*`); and `occupancy_rate`
(18 offices) as the owner reports it. Each figure keeps the date it refers to, read from its reference text
(`ref_when`; for occupancy `occupancy_as_of_date`, then the period columns, come first) — leasable area: a day (17), a
fiscal year (9), a quarter (3), a period (2), the publication of a figure whose own date is not stated (3), no date
(41, mostly undated owner and broker pages); occupancy: a day (11), a month (2), a period (5) — and the day its page was
checked when the reference says so. The panel words them (“ข้อมูล ณ 31 ธ.ค. 2568”, “ไตรมาส 4/2566”, “ปีบัญชี 2568”,
“ทั้งปี 2568”, “เผยแพร่ 21 มิ.ย. 2565”, “ไม่ระบุวันที่ของตัวเลข”, then “ตรวจ 20 พ.ย. 2569”) instead of the sheet's
reference text cut at 60 characters (before release 0.5.5), and folds the scope, in the source's own words, under
“ขอบเขตตามแหล่ง”. A scope can be more than the office part (an office tower with retail, a two-tower complex, a campus
at full completion). The dataset's check date in the provenance line (`meta.checkedOn`) is the latest of the sheet's
`checked_on`, `owner_metrics_checked_on` and these check days.

## 3. District membership (build time, never re-assigned on screen)

The row's own district name (`01_OFFICES.district`) is matched to a production district of its own province: Thai names
after the usual prefixes (อำเภอ, เขต) are dropped; “เมือง” alone is เมือง{province}; a Latin name (“Si Racha”, “Muang”) is
read against the English district names of the index (543 rows, `admin = name`). A row without a usable name is placed by
its selected point in a district outline of its own province (45, `point`). The rest stop at province (20). No point lies
in another province than its row's (0 conflicts), and no matched name disagrees with its point
(`checks.namePointDisagree` = 0).

## 4. Points

The sheet's selected point (427 rows), except for the 23 offices of the last paragraph of this section. The basis of each point is kept (`coordRole`: CityMETER production
point with the sheet's amendments, a point the source publishes, a map target of a named source, a representative point
inside the named OpenStreetMap building, a place the owner or user refers to, an organisation's published map point, a
point the official page states). None is a survey. 181 rows have no point and are drawn nowhere; they stay in every total.

Release 0.6.12 (owner 2026-12-13 14:10: complete all remaining office cases, of the offices of 20 floors or more whose point stood in no
OpenStreetMap building) moved 45 such points into their buildings in the sheet, each with the evidence it was placed on
in `coordinate_basis` and a dated `review_note`: the OpenStreetMap building's own name or `addr:housename` (26), an
address number, a named point or an alias inside it (13), a building whose height in CityMETER Building V4 or levels in
OpenStreetMap fit the floors, name not yet confirmed (4 in OpenStreetMap, 2 that only CityMETER Building V4 has). The
page names the basis of each (`coordRole`); the last two kinds say “ยังไม่ยืนยันชื่อ”. Fourteen of the 59 were not
moved: five already stand in a CityMETER Building V4 building, which the map now draws (D36) — for three of them the
building's height does not fit the floors, so it is not confirmed as theirs; two have no building in OpenStreetMap or
CityMETER Building V4 yet; for six no building could be tied to the office with evidence; one row is an aggregate
reference the demo leaves out (`handoff/VERIFICATION.md` §8 lists each).

Release 0.6.13 (2026-12-13) moved One Pacific Place (OFF-79D100DFEBBE) out of the building OpenStreetMap names Two
Pacific Place (way 1311693664, No. 142), where its CityMETER production point stood — the building 0.6.12 gave Two
Pacific Place — into its own: way 157851460, named One Pacific Place, No. 140 Sukhumvit Road (the number the row's own
supply note gives), 22 levels; basis `representative_point_inside_exact_named_original_OSM_building_polygon`, as Empire
Tower (`handoff/VERIFICATION.md` §9). Fourteen other buildings still hold two or three office rows each; some are one
building by design (a coworking floor in its tower, one outline for a complex), the others are left to the research
team (§9 lists them).

Release 0.6.14 (2026-12-13) linked Sathorn Thani 1 (OFF-27E6F05D17C8) and Sathorn Thani 2 (OFF-2EC4F549C0B7) to their own
buildings. Both rows had linked way 445154875, the outline of No. 90 ถนนสาทรเหนือ that holds both points; OpenStreetMap
maps the two towers inside it as building parts named อาคารสาธรธานี 1 (way 157054617, 20 levels, 68 m) and อาคารสาธรธานี 2
(way 157054616, 19 levels, 68 m), and each row's point lies inside its own part (Overpass, 13 Dec). Only building_id
changed; the points stay where they were (`handoff/VERIFICATION.md` §10). The ten buildings that still hold two or three
office rows without a design reason are with the research team; each of those rows carries a dated line in review_note.

Release 0.6.16 (2026-12-13) moved three of those offices into their own buildings, on ChatGPT's web research (Office r6
research) checked against OpenStreetMap: Thaniya Plaza (OFF-085BADBAE540) into the 29-level building OpenStreetMap names
Thaniya Shopping Center (way 155470253; Thaniya Tower A has 29 floors), Gaysorn Centre (OFF-295F68029B4B) into the
Gaysorn Village mall (relation 20173918; Gaysorn Plaza was renamed Gaysorn Centre) and SV City Tower (OFF-30E543AA7948)
into the outline of No. 896 Rama 3 named SV City (way 1353203683, the whole complex). Each keeps its evidence in
`coordinate_basis` (`…alias_named_levels_match`, `…alias_named_former_name_verified`,
`…address_number_and_housename_match`), read as “ยืนยันด้วยชื่อ ที่อยู่ หรือจุดชื่อในอาคาร”. The fifteen other rows of
those groups keep their points, with the research findings in review_note (`handoff/VERIFICATION.md` §11).

Release 0.7.17 (2026-12-31, at the owner's request): the building check of the whole register found 23 offices whose point
stood in a neighbour (11) or in no building of OpenStreetMap (12) while at least two kinds of facts name another building:
its name, its levels, the grounds of its project or the organisation's own map pin. Each was read a second time against the
element's own name, levels and grounds (23 of 23 right). `scripts/building-links.json` holds the building and a point well
inside it, which takes the place of the sheet's point for these rows; what is measured from a point (the nearest stations)
follows. Rent, area, floors, names and districts do not change. One office is now farther than 500 m from its station, so
the first finding reads 135 of 191 and the rents near rail 164 of 246. 219 offices have not been checked yet and keep the
sheet's point. `scripts/apply-building-links.py` puts the file into `data/` without a full build, which reads it too.

## 5. Context (straight lines, build time)

- Rail (CityMETER · Transit): the nearest operating station within 2 km of the office's point, and the nearest station
  under construction (a project). Distances are great-circle lines between reference points.
- Building join (`01_OFFICES.building_join_status`, the sheet's join of 2 Nov 2026): the point inside an OpenStreetMap
  building (with the way's link), a CityMETER building context, a named host without an outline yet, a conflict, none,
  or not checked — shown as the office's building status, never re-joined from it.
- The map's building (D36, release 0.6.12): where no OpenStreetMap building holds an office's point but a CityMETER
  Building V4 building does, that building is drawn even when an OpenStreetMap building stands within 20 m (D35 leaves
  such a building out elsewhere), so the office opens on its own building, not on the nearest one. Inside the four
  Bangkok districts drawn from OpenStreetMap alone (บางรัก, ป้อมปราบศัตรูพ่าย, สัมพันธวงศ์, ยานนาวา) the map does not read
  CityMETER Building V4, so there an office in a building OpenStreetMap lacks still opens on the nearest one.
- Organisations: `19_ORGANIZATION_ROLES` → `18_ORGANIZATIONS` by id. Left out as organisations of the office:
  `commercial_leasing_agent_listing` (CBRE 15, Cushman & Wakefield 1), `unverified_brand_affiliation` (6) and
  `co_marketing_association` (1). The sheet keeps two names for some companies as separate organisations (for example
  บริษัท ซี.พี.แลนด์ จำกัด (มหาชน) and C.P.Land Public Company Limited); the demo keeps them as the sheet has them.
- Projects (`15_PROJECTS.project_name`) and other names (`23_OFFICE_ALIASES`, address aliases left out) for search.

## 6. What the page computes

- The Aha (`js/area-insight.js`): count — the province with the most placed offices, its top districts (≤ 3; a tie at the
  cut joins while the focus stays ≤ 4 and leaves a district out, otherwise only the districts above the tie), the share of
  the province's offices, rail shares of the focus and the rest, and the district with the most outside the province;
  rent — the province with the most dated rents, its districts with the highest median (n ≥ 5), the province's median,
  the medians near rail (≤ 500 m) and farther, and the highest median outside the province.
- District and province choropleths: a 41-sample rank ramp of the measure (`js/scales.js#buildRamp`) over the areas being
  read; competition ranks in the district panel (tied districts share a rank, “อันดับ 3 (ร่วม)”).
- Charts: districts by the measure; district × category matrix of offices; organisations by offices.
- The rent comparison set (`compsetOf`): offices with a rent within 1 km, nearest first, every row of the dataset.

## 6a. Offices by year built (0.7.0, time-series plan TS-22)

- **What it counts:** offices of this dataset by the year built their record carries (`row.year`, CityMETER production's own field, shown on the office as “ปีที่สร้าง”): 252 of the 608 offices have one (1962–2025 CE, 2505–2568 BE); a value of −1 or none is no year. It is a history put together from today's records (series kind S2, RECONSTRUCTED): an office that was pulled down is no longer a record and is not in it, and an office without a year is in neither chart — so it is not the stock of offices of any past year, and a year with more offices built does not say that office supply grew.
- **On screen:** with the office count and no narrowing filter, the overview (the country, or the province of the filter) and a district end with “ปีที่สร้าง”: the coverage of the place (“รู้ปีที่สร้าง N จาก M แห่ง”, with a meter; numerator and denominator), the label “ประกอบจากปีที่สร้างของสำนักงานที่อยู่ในระเบียนวันนี้ (RECONSTRUCTED)”, the bars by year (from the place's first known year to the dataset's last; a year without one is a measured 0 among the offices with a year) with the count by Buddhist-era decade under them, and the same offices added up year by year. No direction word (`direction.rule` none), no range chips (the history is read whole). The source joins the view's one provenance line (“ปีที่สร้างตามระเบียน ตรวจ <date>”).
- **Built where:** in the browser from the rows the page already holds (`js/trend-view.js#builtDocs`, the shared trend file shape `citymeter-trend/1`); no new file and no production call. The rent measure shows none: the measure is a contract.
- **Never:** call the bars a supply, pipeline, completions or a growth; call an office record a building; add years that are not in the records; show a year without an office as no data (it is a measured 0 among the offices with a year) or an office without a year as 0.

## 6b. VAT establishments registered at the building (0.7.1)

Owner 2026-12-13 21:05: if feasible, immediately list linked establishments for each building in the Office demo.

- **What it lists:** for 68 of the 608 offices, the establishments of the Revenue Department's list of VAT registrants
  (data.rd.go.th, file of 13 Nov 2026) whose registered VAT address carries the building's name and house number, or a
  compatible address on the same road, in the same subdistrict (confidence high): tabs 37_BUILDING_LINKS (company-r1)
  and 40_BUILDING_LINKS_R2 (company-r2) of the research sheet of CityMETER Company, joined by the office id, never by a
  name. 6,781 establishments: each with its 13-digit number, branch (00000 = head office), registered Thai name and VAT
  approval day; the founding year comes from digits 5–7 of a DBD number (CityMETER Company `DATA_METHOD.md` §10).
- **File:** `data/vat-establishments.json`, written by `scripts/build-vat-establishments.py` from the exports of the two
  tabs and Company's coded VAT table (never committed; their SHA-256 are in its meta), read the first time an office
  opens. Empire Tower: 579 (528 head offices, 51 branches), the same as CityMETER Company counts it.
- **On screen:** an office with links ends with “นิติบุคคลที่จด VAT ที่อยู่อาคารนี้”: the number of establishments, head
  offices and branches, “อย่างน้อยเท่านี้ ไม่ใช่ผู้เช่าทั้งหมดของอาคาร”, the first 20 names (head offices first) and the
  rest folded; each name opens the juristic person in CityMETER Company, and a link opens the building there. An office
  without links says it is not matched yet (68 of 608).
- **Never:** call the list every tenant, a headcount, leased space or an occupancy; join an establishment to an office by
  a name; show an office without links as having none.
- **Next:** ChatGPT was asked on 13 Dec 2026 to link the other offices by the same rule (a new tab of the company-r2
  companion); the DBD read of CityMETER Company (crawl v2.1) adds each head office's own building and floor.

## 6s. Subdistricts (แขวง/ตำบล)

A district opens into its subdistricts: `at=BKK/S/103902`. The codes, the names and the outlines are those CityMETER · Administrative Area publishes (`../administrativearea/data/subdistricts/<CODE>.json`, format `citymeter-subdistricts/1`), read by relative URL one province at a time and never copied here. They are frames for navigation and counting, not an official boundary certificate.

- **Where a record stands.** A record stands where its own point stands; one whose point lies in another district than the one it is counted in stays with its district. Nothing is placed by the name of a place or by an address, and no record is moved to another district.
- **This release.** 427 of 608 records stand in a subdistrict (70.2%). The others: 181 have no usable point.
- **The sum.** The subdistricts of a district plus “ไม่ระบุแขวง/ตำบล” are the figure the page shows for the district, in each measure the level opens for (`tests/sublevel.test.js`).
- **Not known is not zero.** A subdistrict without a record reads as none only when every record of the district has a place; otherwise it is hatched, because one of them may stand there. Records whose value nobody recorded add nothing and are named apart.
- **Measures.** It opens by offices; by asking rent the page stays at districts, because a median needs five dated rents and is not a sum.
- **Colours and figures.** The page's own scale over the subdistricts of the open district (`js/sublevel.js` gives `buildAreaModel` and the district panel an index of subdistricts). No figure per square kilometre.

## 7. Colour and categorical rules

LDS 0.9.7 (v0.9.7-owner.1, color-srgb-10, base SHA-256 d3085cbc…96): `count` and `price` 41-sample LUTs copied exactly
(scaleVersion 4ff5c1fb… and a4fcda65…), identical HEX on both themes; EVID-05 treatments from the base `dataState`.
Categories bind to LDS series by stable id with the series shape cue (rental 2 square, workspace 1 circle, organisation 3
triangle, own use and rental 4 diamond, not yet classified 9 dash; no star). `npm run check:lds -- --lds <file>` compares
every shipped value with the source file.

## 8. Not published

Addresses (`office_location_reported`, `15_PROJECTS.address_reported`), telephone numbers, company location candidates,
tenant counts, researcher notes, ownership notes and owner-metric notes, observation ids, legal registration ids, the
private repository's raw ids and links, internal sheet URLs, and the README text of the sheet (`meta.excludedFields`).
Source links are public https pages only; legacy production rows link to CityMETER production.

The research master says “ยังไม่รับรองสิทธิ์การเผยแพร่ข้อมูลต้นทาง Office หรือ upstream datasets ต่อสาธารณะ”. The demo is
published on the owner's request of 2026-11-05; the rights of each upstream source stay with that source. OpenStreetMap
data © OpenStreetMap contributors (ODbL).

## 9. Research follow-ups (reported, not patched in `data/`)

- 135 rows have no public source link (their supply-classification source is the private repository); they link to
  CityMETER production.
- Some companies appear as two organisations (Thai and English names); merging them is the sheet's call.
- An organisation name in `18_ORGANIZATIONS` reads like an office (“Haadyai Nakarin office at ASEAN City Resort C.3”).
- 16 floor counts and 40 areas carry `source_scope_or_value_conflict`; three were set on 2026-11-20 — Sathorn Thani 1
  and 2 (OFF-27E6F05D17C8, OFF-2EC4F549C0B7) each carried 41,000 m², the two buildings together, and Shinawatra Tower II
  (OFF-F4D73C660219) carried 49,838 m², the figure of Phahol 8.
- The leasable-area check of 2026-11-20 (the 100 offices with the largest `area_sqm`) left these for the sheet's owner:
  Chamnan Phenjati Business Centre (OFF-AA576E92706E) carries 52,300 m², the lettable area a broker shows for Bangna
  Tower; Central Tower@Central World (OFF-AF2F445B6671) carries 80,000 m², which reads like the office space of The
  Offices at CentralWorld; Kasemkij Building (OFF-FD06D6E9E205, already marked as a conflict) carries Column Tower's
  34,270 m²; Chamchuri Square
  (OFF-BBDB330EB81B) carries 89,029 m², its tower GFA; Muang Thai Phatra Complex (OFF-97187C2CAFD1) carries 36,738 m²
  while the 70,200 m² leasable area published here covers both towers; Ample Tower, Empire Tower, U M Tower and Suan
  Lum Night Bazaar have sources that disagree or measure something else. The 14 leasable areas of that day keep the
  `owner_metrics_status` and `owner_metrics_checked_on` of the earlier owner-metrics pass; updating those is the
  sheet's call.
- Rent sources: 255 of the 256 dated rents come from one broker site; a second listing source (or the owners' own
  pages) would show whether the medians hold beyond that site.
- Dated rents outside Bangkok and Samut Prakan: 1 (Nonthaburi). The regional C.P. Tower rents (Hat Yai, Nakhon
  Ratchasima, Phitsanulok, Surat Thani, Udon Thani) have no listing month, so they are shown per office and stay out of
  every median.

## 10. Rebuild

```sh
python3 -I scripts/build-data.py --csv <dir of tab CSVs> --read-on YYYY-MM-DD \
  --index data/area-index.json --frames data/frames --transit <montri-th/transit checkout> --out .
npm test
```

The build stops on any value it has no rule for (a new category, evidence status, role, rent basis, floor status or
source version), so a sheet change is decided in the code, never guessed.

## 11. Building logos (release 0.6.0, 2026-11-26)

Owner 2026-11-26 06:14: check logos across all demos including Transit, prioritizing easy fixes and deferring blockers.

- Source: the research team's office web logo library (checked 2026-11-09): 42 targeted offices, 38 collected, 4 not found. Its manifest and files stay outside this repository; `data/office-logos.json` keeps the manifest's SHA-256 (`meta.manifestSha256`), each file's public facts and its public source page — never the sheet's id, row links or evidence notes.
- Join: a mapping is used when its result is `collected` and its role `venue_specific` (the building's own logo), by its Office ID (`entity_id` = `cols.key`), never by name; its file is found by the manifest's SHA-256. 38 offices of 608 have a logo; the other 570 read by their name.
- Display (the family rule of Fitness and Hotel): SVG and rasters ≤ 512 px and ≤ 64 KB keep their bytes (21); a transparent canvas whose artwork fills under 60 %, or an opaque canvas whose border is near-white on a white plate, is trimmed to the artwork + 6 % (empty margin only); larger files are scaled uniformly to 384 px on the longest side as WebP (lossless with alpha); 17 files are derived this way and keep the original's SHA-256 in `original`. No recolouring, ink cropping, tracing or upscaling.
- Plate: the library's recommended surface — dark → `#182327`, any other → `#FFFFFF` — the same on both themes; checked by eye on a contact sheet of all 38 (2026-11-26). Park Ventures Ecoplex and FYI Center are wordmarks set small inside a wide canvas: readable, but a tighter file from the owner's site would read better (proposed to the research team in the logo coverage proposals of 2026-11-26).
- Where: beside the office's name in its card (32 px) and at the end of every office row — the list, the asking rents and the comparison set (20 px). Decorative (`alt=""`): the name beside it is the identity. The file is optional (`PARTIAL`, “โลโก้อาคาร”): without it every office reads by its name.
- Rights: the marks belong to their owners; showing one to identify a building is not a trademark licence.

Rebuild:

```sh
python3 -I scripts/add-office-logos.py --manifest <office web logo library manifest.json> --assets <its assets folder> --checked-on YYYY-MM-DD
node --test tests/office-logos.test.js
```

## Names, links, buildings and people round a point (release 0.7.15)

- **A name typed.** The list under the search box is made in the browser from the data of this page (`js/find.js`) and from the names of provinces, districts and subdistricts of CityMETER · Administrative Area (`data/market/names.json`). A name written another way, on the other keyboard layout or with a word one or two keys off is still found; a guess stands apart under its own heading. A press opens the view the name means, and nothing in the data changes.
- **The building of a pin.** While nothing is open, a close view colours the building each point stands in, else the nearest one within 25 m. Footprints are OpenStreetMap, or CityMETER Building V4 where the unit rules say so. It does not confirm that the place occupies that building. CityMETER’s buildings are waited for 2.5 seconds at most; until they come, or when the service does not answer, OpenStreetMap’s are drawn in their place.
- **Where this kind of business gathers.** The market section names the neighbourhoods of this kind, what they stand with and the places that look the same and have none, from `data/market/zones/office.json` of CityMETER · Administrative Area (its DATA_METHOD, section 28). They are drawn from the points of this page and are no administrative area. Standing near is an observation, not a cause.
- **People round a point.** About how many people live within a distance of a point comes from CityMETER · Resident: the registered people of November 2026, shared over the buildings that should be homes, in squares of about 180 m. It is an estimate, rounded to two figures. It says nothing about who passes by, who buys, or tenants and workers registered elsewhere.
- **Kept places.** A place kept with «เก็บ» stays in the reader's own browser; which place it is, is never sent.

## Counting the use of the page (release 0.7.16)

When the page is left, one line of numbers goes to citymeter.pages.dev itself: which page, its language, a small or a wide screen, opened from another page of the site, by a link or by itself, first time, again or often, the seconds it was on screen, and how many times something was opened, found by typing, shared, kept, compared or followed (`js/shell/tally.js` holds the whole list). There is no name of a place in it, no words typed, no address, no code for a reader or a device, and no cookie; nothing ties one line to another. The lines are kept for up to three months, and totals after that. A line under the answer says so and turns it off for that browser; a browser that asks not to be tracked is not counted, and neither is a copy of the page on another site.

## What stands round them, and what customers say (release 0.7.18)

- **What stands round them** (`why` in `data/market/zones/office.json` of CityMETER · Administrative Area; its DATA_METHOD, section 28): up to 900 places of this kind, each set against two businesses of another kind in the same district, like it inside or outside a shopping centre. Only what differs clearly is said, with the middle value of either side: people living near, students, markets, a main road and so on. It says what is there, not why they came.
- **What customers told those who asked** (`asked`): surveys, studies and interviews, each with its page, year, country and who was asked. An answer from another country says so. It is what those people said there and then, not the customers of every shop.
- **Registered people to December 2030** on the card of a neighbourhood are the middle of the projection. Until the release before this one the card gave the low end of its range, about 3 percentage points lower.

## How the published page receives the register (release 0.7.19)

- **The whole country first.** Every record with what a view of the country needs: its name, its area, its figures, and its point rounded to two decimals of a degree (about 1 km). Counts, lists, searches and shared links read this file alone.
- **The rest by province.** The exact point and what only the record's own panel says (its sources and links) come when a reader opens a record, a province or a district, or moves the map close enough for a kilometre to be seen (zoom 9). A record opens on its exact point; subdistricts are counted on exact points.
- **Nothing is dropped.** The file in this repository is whole. Where the site is put together it is divided and proved to make the same register again; a part of another release is never mixed in.
