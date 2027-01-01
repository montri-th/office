/**
 * CityMETER · Office — application orchestration.
 *
 * One committed selection drives everything. Three row scopes, named the same way everywhere:
 *   scopeRows — rows after the search/group/evidence/floors/province/organisation filters, BEFORE any district
 *               selection or district focus: the comparison base for the Aha, the choropleth, the charts and every rank.
 *   baseRows  — scopeRows narrowed by the selected เขต/อำเภอ (if any).
 *   rows      — baseRows narrowed by the district focus (if any): pins with detail, counters, the table.
 *
 * Measure (DATA_METHOD.md §2, state.metric): `count` (default) = office records (“แห่ง”, LDS `count`); `rent` = the
 * median of the dated starting asking rents of an area's offices (THB/m²/month, LDS `price`; a median from
 * RENT_MIN_N rents, else the area reads no_data with its n). The map, the legend, the labels, the Aha, the ranks and the
 * district chart read the same measure.
 *
 * District focus has three modes (state.focusAreaIds / state.autoFocus):
 *   auto     — default: up to three เขต/อำเภอ with the most of the measure in the province that holds the most of it
 *              at district level (a tie joins while the focus stays ≤ 4), so the first screen is one coherent 3D city scene.
 *   explicit — ?areas=a,b,c chosen by the user.
 *   none     — ?areas=all: every district filled, nothing quiet.
 *
 * National scale: the area index (data/area-index.json) has every district without geometry, so ranks, panels,
 * charts and camera fits work at once; outlines arrive per province (js/frames.js) — the provinces the selection
 * needs, and the provinces under the map once it is zoomed in to district level.
 *
 * Focus + quiet on the map: data fills, cue pins and rounded focus massing only for the focused part; everything
 * else stays visible but quiet (outline-only districts, grey dots, pale city massing). Below PROVINCE_FILL_MAX_ZOOM
 * the province frames carry the reading — except with a จังหวัด filter: that province shows its own เขต/อำเภอ at every
 * zoom (province view) and is fitted whole.
 *
 * Context from the same registry: rail stations of CityMETER · Transit (operating stations drawn quietly and
 * clickable → the station panel: offices within 500 m). Distances are straight lines between reference points.
 *
 * Buildings: the points of the scope are joined to the focus-tier footprints the map draws — OpenStreetMap, or
 * CityMETER Building V4 inside a CityMETER unit (js/shell/building-units.js) — (js/shell/building-join.js, “จุดตกในอาคาร”; pieces
 * of one building cut by a tile edge are one building). A building is a click target: its one office, else the
 * building panel. The building being looked at — the open building, the open office's building (focusTarget) — is
 * drawn over every other building (x-ray, js/shell/venue-xray.js), the focus buildings in front of it turn see-through, and
 * the camera looks at it in two-point perspective, zoomed to fit the free part of the map, from every way in
 * (frameFocus; the Fitness / Shopping centers / Hotel building camera).
 *
 * Map clicks, in order: focus pin → the building being looked at (x-ray: frame again) → focus building → station →
 * below PROVINCE_FILL_MAX_ZOOM a เขต/อำเภอ of the selected จังหวัด, else a province → เขต/อำเภอ (`area-hit`, every
 * zoom from AREA_MIN_ZOOM). Quiet context dots are never targets.
 * An open เขต/อำเภอ is read by its แขวง/ตำบล (js/sublevel.js): their fills, names and list; the mode `sub` is the district's own panel
 * for one of them.
 * Panel modes: overview (+ organisation card with an organisation filter) | area | sub | station | building | office (with a
 * back stack). URL state (own names, inside): filters, metric, area, areas, view, office, station, view3d — written in the shared
 * grammar d · at · e · m · f.* · focus · view · v3d by citymeter-shell (js/shell/url.js), with a browser history
 * entry per level (the back button goes up a level).
 */
import {registerDataNames} from './lang.js';
import {provinces as provinceList, provinceByCode, provinceCodeFrom, setProvinces, decodeDataset, filterRows, summarize, hasPoint, unitWords, SIZE_BANDS, pinRadius, rentStats, RENT_MIN_N} from './model.js';
import {buildAreaIndex, areaWord, areaLocator, recordBounds} from './areas.js';
import {summarizeAreaInsight, filterAreaRows} from './area-insight.js';
import {renderInsightChart} from './charts.js';
import {loadMapLibrary} from './shell/vendors.js';
import {installBranchPins, DETAIL_MIN_ZOOM} from './pins.js';
import {installAreaLayers, installAreaLabels, buildAreaModel, setFillSwitchZoom, AREA_MIN_ZOOM, PROVINCE_VIEW_MIN_ZOOM, FILL_MAX_ZOOM, AREA_LAYERS, firstLineLayerId} from './map-layers.js';
import {installProvinceLayers, buildProvinceModel, PROVINCE_FILL_MAX_ZOOM, PROVINCE_LABEL_MAX_ZOOM} from './provinces.js';
import {createFrameStore, provinceLocator} from './frames.js';
import {buildOverview, buildAreaProfile, buildOfficeDetail, buildBuildingProfile, buildOrgProfile, buildStationProfile, stationsOf, listOrder, STATION_RADIUS_M} from './profile-model.js';
import {renderOverview, renderArea, renderBuilding, renderOffice, renderStation, renderOrgCard, renderFilterChips, subLine, esc, num, pct, words, meters, priceText, rentText} from './panel.js';
import {decodeOfficeLogos, setOfficeLogos} from './office-logos.js';
import {installStationLayer} from './stations.js';
import {joinBuildings, nearestBuilding} from './shell/building-join.js';
import {buildMapStyle, basemapPalette, TILEJSON_URL, MASSING_BEFORE, VENUE_XRAY_BEFORE} from './shell/map-style.js';
import {installMassing, outerRings} from './massing.js';
import {createBuildingUnitStore, cmTileUrl, CM_ATTRIBUTION} from './shell/building-units.js';
import {presetFor, applyPreset, fitPitched, fitBuilding, twoPointBearing, screenBounds, groundAt, BUILDING_MAX_ZOOM} from './shell/camera.js';
import {installVenueXray} from './shell/venue-xray.js';
import {guardRetainedTiles, guardElevationFreeze, mapBudget, budgetPixelRatio, watchContext, mapTrouble} from './shell/maplibre-guard.js';
import {buildBreadcrumb, renderBreadcrumb, breadcrumbText} from './breadcrumb.js';
import {rampLegendHTML} from './scales.js';
import {cueMarkup} from './cues.js';
import {installOfficeLabels} from './labels.js';
import {installTerrain, TERRAIN} from './shell/terrain.js';
import {createCodec, createNavigator, parseTime} from './shell/url.js';
import {createSubLevel, districtOfCode, provinceOfCode, fitArea} from './sublevel.js';
import {openParts, refill} from './shell/parts.js';
import {LANG} from './shell/i18n.js';
import {builtDocs, trendAt, trendBlocks, trendSource} from './trend-view.js';
import {pageTitle} from './shell/title.js';
import {installFinder} from './shell/finder.js';
import {zoneOpen, watchZone} from './shell/zones.js';
import {installLitPlaces} from './shell/lit-places.js';
import {LOOK} from './look.js';
import * as FIND from './find.js';
import {createMarket} from './shell/market.js';
import {pageFreshness} from './shell/fresh-line.js';

const freshness = pageFreshness();        // which source waits for its next round (data/freshness.json)

const $ = id => document.getElementById(id);
const FIELDS = ['search', 'group', 'ev', 'size', 'province', 'org'];
/** Filters that remove rows from a district (the province does not narrow its own districts). */
const NARROWING = ['search', 'group', 'ev', 'size', 'org'];
const BANGKOK = {center: [100.56, 13.735], zoom: 11.5};
/** Release tag of this module (index.html import map) — also versions the province frame files. */
const RELEASE = (() => { try { return new URL(import.meta.url).searchParams.get('v') || ''; } catch { return ''; } })();
const THEME_KEY = 'citymeter-office-theme';
const COLLATOR = new Intl.Collator('th');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobilePortrait = () => matchMedia('(max-width: 760px) and (orientation: portrait)').matches;

const state = {
  data: null, index: null, provincesGeo: null, frames: null,
  vat: null, vatTask: null, vatFailed: false, // 0.7.1 · data/vat-establishments.json, read when an office first opens
  scopeRows: [], baseRows: [], rows: [], insight: null,
  view: 'areas', page: 0, metric: 'count', stationById: new Map(), stationProfile: null, stations: null,
  focusAreaIds: [], autoFocus: true, focusIds: [], selectedArea: '', selectedSub: '', subLevel: null, selectedId: '',
  panel: {mode: 'overview', id: ''}, history: [],
  map: null, loaded: false, mapTheme: '', popup: null, initialCameraDone: false, tileTemplate: '',
  view3d: true, showAreas: true,
  pins: null, massing: null, areaLayers: null, labels: null, areaModel: null,
  provinceLayers: null, provinceLabels: null, provinceModel: null, rowById: new Map(),
  scopeKey: '', join: null, buildingSel: null, labelView: new Map(), renderedSig: '', locateArea: null, locateProvince: null,
  blueBuildings: false, lastPreset: '',
  // Building camera: the x-ray solid, what was framed last ({id, key, refits}) and whether the user moved the map since.
  xray: null, framed: null, userCamera: false,
  // Offices by year built (TS-22): the two readings, put together once from every row; `t`, the period the address
  // names (Christian era).
  built: null, t: '',
};

/* ---------- address (citymeter-shell, js/shell/url.js) ---------- */
// The page keeps its own parameter names inside (saveURL / restoreFromURL); the shell writes them in the shared
// grammar d · at · e · m · f.* · focus · view · v3d, and opening an area or an item adds one browser history entry,
// so the back button goes up a level. Old links (?area=, ?office= …) still open and are rewritten.
// The `e` kinds are provisional until the dataset registry declares them.
const nav = createNavigator(createCodec({
  dataset: 'office', levels: ['P', 'D', 'S'], place: {province: 'province', D: 'area', S: 'sub'},
  items: {office: 'office', station: 'station'}, filters: FIELDS,
  provinceOf: (code, kind) => (kind === 'S' ? provinceOfCode(code) : state.index?.byId.get(code)?.province || ''),
}), {onPop: restoreFromHistory});

/* ---------- helpers ---------- */
const values = () => Object.fromEntries(FIELDS.map(k => [k, $(k).value]));
const unit = () => unitWords(state.metric);
const rowById = id => state.rowById.get(id) || null;
/** Every office point [lon, lat]: the massing keeps the CityMETER building that holds one where no OSM building does (D36). */
const venuePoints = () => (state.venuePoints ??= (state.data?.rows || []).filter(hasPoint).map(r => [r.longitude, r.latitude]));
const areaById = id => state.index.byId.get(id) || null;
const stationById = id => (id && state.stationById.get(id)) || null;
const provinceRecord = code => state.index.provinceById.get(code) || null;
// Null-safe: an embedding page or extension may detach the tray while map callbacks are still queued.
const bottomSpace = () => ($('insights')?.getBoundingClientRect().height ?? 0) + 12;
/** Area/province labels also keep clear of the map attribution (its live height is --attrib-height on .map-panel). */
const labelBottomSpace = () => { const panel = document.querySelector('.map-panel'); return bottomSpace() + (panel ? parseFloat(getComputedStyle(panel).getPropertyValue('--attrib-height')) || 0 : 0); };
const activeFilterCount = f => FIELDS.filter(k => f[k]).length;
const overviewPanel = () => ({mode: 'overview', id: ''});
const announce = text => { $('announcement').textContent = text; };
const theme = () => document.documentElement.dataset.theme;
const focusMode = () => (state.focusAreaIds.length ? 'explicit' : state.focusIds.length ? 'auto' : 'none');
const sheetOpen = () => mobilePortrait() && $('panel').classList.contains('is-open');
const animate = () => !reduced();
const cssVar = (name, fallback = '') => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
/** The building being looked at (building mode): {key, kind, footprint, rows, height}. */
const currentBuilding = () => (state.panel.mode === 'building' ? state.buildingSel : null);
/**
 * A building and an office with a point are looked at in two-point perspective (eye), framed to the free part of the
 * map (the Fitness / Shopping centers building camera, owner 2026-10-29: always show selected or focused buildings in 2-point perspective; fit them to the viewport).
 */
const twoPoint = () => state.panel.mode === 'building' || (state.panel.mode === 'office' && hasPoint(rowById(state.panel.id)));
const cameraPreset = () => presetFor({view3d: state.view3d, mode: state.panel.mode === 'overview' ? 'overview' : 'detail', twoPoint: twoPoint()});

function saveURL() {
  const f = values(), p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) p.set(k, v);
  if (state.metric !== 'count') p.set('metric', state.metric);
  if (state.t) p.set('t', state.t);
  if (state.selectedArea) p.set('area', state.selectedArea);
  if (state.selectedSub) p.set('sub', state.selectedSub);
  if (state.focusAreaIds.length) p.set('areas', state.focusAreaIds.join(','));
  else if (!state.autoFocus) p.set('areas', 'all');
  if (state.view !== 'areas') p.set('view', state.view);
  if (state.panel.mode === 'office' && state.panel.id) p.set('office', state.panel.id);
  if (state.panel.mode === 'station' && state.panel.id) p.set('station', state.panel.id);
  if (!state.view3d) p.set('view3d', '0');
  // A building view has no address of its own: the address stays on what it was opened from.
  if (state.panel.mode !== 'building') nav.commit(p, {replace: Boolean(state.fell)});
  state.fell = false;
}

/* ---------- theme ---------- */
function applyTheme() {
  const value = $('theme').value;
  const next = value === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : value;
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME_KEY, value); } catch {}
  if (state.map && next !== state.mapTheme) {
    state.loaded = false;
    disposeSpatial();
    state.mapTheme = next;
    state.map.setStyle(buildMapStyle(next), {diff: false});
  }
  if (state.data) drawChart();
}

function disposeSpatial() {
  for (const k of ['officeLabels', 'terrain', 'xray', 'massing', 'pins', 'stations']) { try { state[k]?.dispose(); } catch (e) { console.warn('dispose', k, e); } state[k] = null; }
  subs.dispose(); state.areaLayers = null; state.provinceLayers = null; state.join = null; refreshJoin.key = ''; syncFocusBuilding.key = '';
}

// ---- the register arrives in parts (js/shell/parts.js): the exact points and the sources of a province come when it is looked into ----
/** What a record says only once its part is here. */
const LATE = Object.freeze(['longitude', 'latitude', 'source', 'url', 'osmUrl', 'rent']);
/** The provinces of some records, and of what stands round them or round a point. */
const partsOf = (rows, points = []) => [...rows.map(r => r?.province), ...state.parts.near([...rows.map(r => [r?.longitude, r?.latitude]), ...points])];
/** A place opens with its exact point and its sources, and those round it: their parts are read first. True while they are on their way. */
function waitFor(rows, again, points) {
  if (!state.parts || state.parts.whole || state.parts.has(partsOf(rows, points))) return false;
  $('panel').setAttribute('aria-busy', 'true');
  state.parts.need(partsOf(rows, points)).then(() => { $('panel').removeAttribute('aria-busy'); again(); });
  return true;
}
/** What the view looks into: the chosen province, the open area, and the areas in focus. */
function lookInto() {
  if (!state.parts || state.parts.whole) return null;
  return state.parts.need([values().province, ...[state.selectedArea, ...(state.focusIds || [])].map(id => id && (areaById(id)?.province || id))]);
}
/** The open record or station of an address: [records, points]. */
const openOf = () => { const {mode, id} = state.panel, s = mode === 'station' ? stationById(id) : null; return [mode === 'office' ? [rowById(id)] : [], s ? [[s.lon, s.lat]] : []]; };
/** Parts have come: the same records say it exactly now. The view, the panel and the camera stay as they are. */
function onParts([rows]) {
  refill(state.data.rows, decodeDataset(state.raw, state.index, rows).rows, LATE);
  state.arrived = (state.arrived || 0) + 1;
  refreshJoin.key = ''; syncFocusBuilding.key = '';
  if (!state.started) return;
  updatePins();
  if (state.loaded) updateSpatialLayers();
}
/** The rows of the quiet dots: the same list until the view changes, or a part has moved some of them. */
function pinContext(rows) {
  if (pinContext.of !== rows || pinContext.at !== state.arrived) Object.assign(pinContext, {of: rows, at: state.arrived, rows: state.arrived ? rows.slice() : rows});
  return pinContext.rows;
}
/** The outlines of a province are read after its places are here in full, so its subdistricts are counted once and rightly. */
const outlineJSON = async (resource, options) => { await state.parts?.need([/([A-Z]{3})\.json$/.exec(resource)?.[1]]); return fetchJSON(resource, options); };
/** The longest the page waits, at its start, for the exact points of what it opens on. */
const PART_WAIT_MS = 2500;
const forParts = asked => Promise.race([asked, new Promise(resolve => setTimeout(resolve, PART_WAIT_MS))]);

/* ---------- เขต/อำเภอ → แขวง/ตำบล (js/sublevel.js, js/shell/subareas.js) ---------- */
/** How long a link to a district or a subdistrict waits for the outlines of its province before the page shows. */
const OUTLINES_WAIT_MS = 2500;
/** The chips of the subdistricts: every other name on the map keeps clear of them. */
const SUB_CHIPS = '.subarea-chip:not([hidden])';
const subs = createSubLevel({
  fetchJSON: outlineJSON, lang: LANG, dataset: 'office', index: () => state.index, buildModel: buildAreaModel,
  pointOf: r => (hasPoint(r) ? [r.longitude, r.latitude] : null),
  opens: metric => metric === 'count',
  words: {
    count: {th: 'แห่ง', en: ['office', 'offices'], none: ['สำนักงาน', 'offices']},
  },
  onRead: onOutlines, onFail: (code, error) => { partial('subareas'); console.warn('Subdistrict outlines unavailable', code, error); onOutlines(code); },
});
/** The deepest open area as a record of the page: the subdistrict, else its district (with the outline its subdistricts draw while its own frame is not read); null without one. */
function openRecord() {
  const district = state.selectedArea ? areaById(state.selectedArea) : null;
  return (state.selectedSub && state.subLevel?.index.byId.get(state.selectedSub)) || (district && !district.feature && state.subLevel ? {...district, feature: subs.outline(district.id)} : district);
}
/** The names a subdistrict stands under, in both languages: its district and its province. */
const namesAbove = () => { const a = areaById(state.selectedArea), p = provinceByCode(a?.province); return {district: {th: `${areaWord(a?.province)}${a?.name || ''}`, en: a?.nameEn || a?.name || ''}, province: {th: p?.th || '', en: p?.en || p?.th || ''}}; };

/**
 * The subdistricts of the open district under the filters and the measure (state.subLevel; null while the outlines of its
 * province are read). A code the outlines do not hold, outlines that did not arrive, or a measure that stays at districts
 * opens the district instead, and the address is rewritten without a step of its own (state.fell).
 */
function openLevel(area) {
  if (state.selectedSub && (!area || districtOfCode(state.selectedSub) !== area.id)) state.selectedSub = '';
  state.subLevel = area ? subs.open(area.id, state.scopeRows, state.metric) : null;
  if (state.selectedSub && !subs.holds(state.selectedSub, state.metric)) { state.selectedSub = ''; state.fell = true; }
}
/** The outlines of a province arrived (or did not): the open district is read again; a subdistrict that waited for them is framed. */
function onOutlines(province) {
  if (!state.data || !state.selectedArea || provinceOfCode(state.selectedArea) !== province || !onOutlines.ready) return;
  update({fit: state.panel.mode === 'sub' && !state.subLevel});
}
/** Open a subdistrict (a press on the map, a chip, the list, a crumb): the district's own panel, camera and buildings, one level down. */
function selectSub(code, {fromMap = false} = {}) {
  const district = areaById(districtOfCode(code));
  if (!district) return;
  if (state.panel.mode !== 'sub' || state.panel.id !== code) pushHistory();
  alignProvince(district.province);
  state.selectedArea = district.id;
  state.selectedSub = code;
  state.focusAreaIds = [];
  state.panel = {mode: 'sub', id: code};
  update();
  if (!fromMap) openMobilePanel();
  if (state.loaded) fitRecord(openRecord(), {maxZoom: 16});
}
/** The subdistricts in the panel of the open district. */
function subareasHTML() {
  if (state.subLevel) return subs.listHtml(state.subLevel, {names: namesAbove()});
  const word = subs.wordOf(state.selectedArea);
  return state.metric === 'rent' && word ? `<section class="panel-section"><p class="links"><button type="button" class="btn quiet" data-action="set-metric" data-value="count">${LANG === 'en' ? 'See subdistricts by offices' : `ดูราย${word}ด้วยจำนวนสำนักงาน`}</button></p></section>` : '';
}
/** The panel of the open subdistrict: the page's own district panel over its rows; one line while the outlines are read. */
function subPanel(code, profile, ctx) {
  const lv = state.subLevel;
  if (!lv) return subs.waitingHtml(state.selectedArea);
  const p = profile(lv);
  return renderArea({...p, words: {...p.words, area: subs.word(lv)}, rank: null, sub: subs.view(lv, code, {names: namesAbove()})}, countClassOf, ctx);
}

/* ---------- selection ---------- */
function update({fit = false} = {}) {
  const f = values();
  // The scope only changes with the filters: a selection reuses it (and the pins keep their context).
  const scopeKey = JSON.stringify(f);
  if (scopeKey !== state.scopeKey) { state.scopeRows = filterRows(state.data.rows, f); state.scopeKey = scopeKey; }
  const area = state.selectedArea ? areaById(state.selectedArea) : null;
  const station = state.panel.mode === 'station' ? stationById(state.panel.id) : null;
  openLevel(area);
  state.baseRows = state.selectedSub && state.subLevel ? state.subLevel.rowsOf(state.selectedSub) : area ? state.scopeRows.filter(r => r.area === area.id) : state.scopeRows;
  state.insight = summarizeAreaInsight(state.scopeRows, state.index, {metric: state.metric});
  state.focusIds = state.focusAreaIds.length ? state.focusAreaIds : (state.autoFocus && !zoneOpen() && !area && !station ? state.insight.areaIds : []);
  state.rows = state.focusIds.length ? filterAreaRows(state.baseRows, new Set(state.focusIds)) : state.baseRows;
  state.stationProfile = station ? buildStationProfile(station, {scopeRows: state.scopeRows, groups: state.data.groups, metric: state.metric}) : null;
  state.page = 0;
  if (update.modelScope !== state.scopeRows || update.modelProvince !== f.province || update.modelMetric !== state.metric) {
    state.areaModel = buildAreaModel(state.scopeRows, state.index, {province: f.province, metric: state.metric});
    update.modelScope = state.scopeRows; update.modelProvince = f.province; update.modelMetric = state.metric;
  }

  // Keep the panel honest: drop an office or building that left the filtered scope.
  const fallback = () => (area ? {mode: 'area', id: area.id} : overviewPanel());
  if (state.panel.mode === 'office' && !state.scopeRows.some(r => r.id === state.panel.id)) { state.panel = fallback(); state.history = []; }
  if (state.panel.mode === 'station' && !station) { state.panel = fallback(); state.history = []; }
  if (state.panel.mode === 'building') {
    // The building keeps its key: its list follows the filters (the join is redone for the new scope; without a map
    // the rows it had are narrowed by the scope); none left → back to the district.
    const b = state.buildingSel;
    refreshJoin();
    const rows = !b ? [] : state.join ? buildingRows(b.key) : b.rows.filter(r => state.scopeRows.includes(r));
    if (rows.length) state.buildingSel = {...b, rows};
    else { state.panel = fallback(); state.history = []; state.buildingSel = null; }
  }
  if (state.panel.mode === 'area' && !area) state.panel = overviewPanel();
  if (state.panel.mode === 'overview' && area) state.panel = fallback();
  // An open subdistrict has the panel of its own; one that closed leaves its district's.
  if (state.selectedSub && ['area', 'sub'].includes(state.panel.mode)) state.panel = {mode: 'sub', id: state.selectedSub};
  else if (state.panel.mode === 'sub') state.panel = area ? {mode: 'area', id: area.id} : overviewPanel();
  if (state.panel.mode !== 'office') { state.selectedId = ''; state.pins?.select(''); state.popup?.remove(); state.popup = null; }
  else state.selectedId = state.panel.id;
  state.stations?.select(state.panel.mode === 'station' ? state.panel.id : '', STATION_RADIUS_M);
  ensureFrames();

  const s = summarize(state.rows);
  $('filter-count').textContent = activeFilterCount(f) ? String(activeFilterCount(f)) : '';
  $('filter-chips').innerHTML = renderFilterChips(f, {
    group: Object.fromEntries(state.data.groups.map(g => [g.id, g.th])), ev: Object.fromEntries(state.data.evidence.map(e => [e.id, e.th])),
    size: Object.fromEntries(SIZE_BANDS.map(b => [b.id, b.th])),
    province: Object.fromEntries(provinceList().map(p => [p.code, p.th])), org: Object.fromEntries(state.data.orgs.map(o => [o.id, o.short]))});
  renderPanel(s);
  renderLegend();
  syncMetricSwitch();
  if (state.loaded) {
    updatePins();
    updateSpatialLayers();
    if (fit) fitMap();
    else if (state.lastPreset && cameraPreset() !== state.lastPreset) applyPreset(state.map, cameraPreset(), {animate: animate()});
    state.lastPreset = cameraPreset();
  }
  drawChart();
  syncList();
  lookInto();
  saveURL();
  announce(`พบสำนักงาน ${num(s.count)} แห่ง${s.rentN ? ` ราคาประกาศ ${num(s.rentN)} รายการ` : ''}`);
}

/** Rows with full detail on the map, in the counter and in the table: the open building's or station's rows, else the focused rows. */
function detailRows() {
  const b = currentBuilding();
  if (b) return b.rows;
  if (state.panel.mode === 'station' && state.stationProfile) return state.stationProfile.rows;
  return state.rows;
}

/** Counter + table follow the rows that carry detail. */
function syncList() {
  const rows = detailRows(), b = currentBuilding();
  const st = state.panel.mode === 'station' ? state.stationProfile?.station : null;
  $('result-count').textContent = num(rows.length);
  $('results-title').textContent = b ? 'สำนักงานในอาคารนี้' : st ? `สำนักงานรอบสถานี${st.name} ${meters(STATION_RADIUS_M)}` : 'สำนักงานตามตัวกรอง';
  const sig = rows.map(r => r.id).join(',');
  if (syncList.sig !== sig) state.page = 0;
  syncList.sig = sig;
  renderTable();
}

function updatePins() {
  if (!state.pins) return;
  const focus = detailRows();
  const selected = state.selectedId ? rowById(state.selectedId) : null;
  const ids = new Set(focus.map(r => r.id));
  const list = selected && !ids.has(selected.id) ? [...focus, selected] : focus;
  // Context = the whole scope (same array while the filters are unchanged → not re-sent); focus symbols cover their own dot.
  state.pins.update(list, {context: pinContext(state.scopeRows)});
  if (state.selectedId) state.pins.select(state.selectedId);
  // Names near the middle of the view follow the same focus rows (the open office has its popup instead).
  state.officeLabels?.update(list, {selectedId: state.selectedId});
}

/* ---------- province frames on demand ---------- */
/** Provinces the current selection needs outlines for (fills, massing regions, hit targets). */
function wantedProvinces() {
  const codes = new Set();
  const f = $('province').value;
  if (f) codes.add(f);
  const area = state.selectedArea && areaById(state.selectedArea);
  if (area) codes.add(area.province);
  for (const id of state.focusIds) { const a = areaById(id); if (a) codes.add(a.province); }
  if (state.panel.mode === 'office') { const r = rowById(state.panel.id); if (r?.province) codes.add(r.province); }
  if (state.panel.mode === 'station') for (const r of state.stationProfile?.rows || []) if (r.province) codes.add(r.province);
  return [...codes].filter(Boolean).slice(0, 8);
}
function ensureFrames() { state.frames?.ensureMany(wantedProvinces()); }

/** Once the map shows districts, load the provinces under it (nearest the centre first, bounded). */
function ensureFramesInView() {
  const map = state.map;
  if (!map || !state.frames || !state.provincesGeo?.features?.length || map.getZoom() < AREA_MIN_ZOOM - 0.5) return;
  state.locateProvince ||= provinceLocator(state.provincesGeo);
  const el = map.getContainer(), w = el.clientWidth, h = el.clientHeight;
  const found = new Map();
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const sx = ((i + 0.5) / 5) * w, sy = ((j + 0.5) / 4) * h;
    const code = state.locateProvince(map.unproject([sx, sy]).toArray());
    if (!code) continue;
    const d = Math.hypot(sx - w / 2, sy - h / 2);
    if (!found.has(code) || d < found.get(code)) found.set(code, d);
  }
  state.frames.ensureMany([...found].sort((a, b) => a[1] - b[1]).slice(0, 6).map(([code]) => code));
}

function onFramesLoaded() {
  state.locateArea = null;
  refreshLabelView.key = '';
  if (!state.loaded) return;
  state.areaLayers?.setFrames(state.frames.areas());
  updateSpatialLayers();
  scheduleLabelView();
}

/* ---------- breadcrumb ---------- */
function renderCrumbs() {
  const {mode, id} = state.panel;
  let crumbs;
  if (mode === 'office' || mode === 'building') {
    const r = mode === 'office' ? rowById(id) : currentBuilding()?.rows[0];
    crumbs = buildBreadcrumb({area: r?.area ? areaById(r.area) : null, province: r?.province || '', sub: subs.crumbOf(r, state.metric)});
  } else {
    crumbs = buildBreadcrumb({province: $('province').value, area: state.selectedArea ? areaById(state.selectedArea) : null, sub: subs.crumb(state.selectedSub)});
  }
  $('crumbs').innerHTML = renderBreadcrumb(crumbs);
  // Tab title: what the view shows, then the product, ≤ 60 characters (LDS FAVICON-01, js/shell/title.js).
  const st = mode === 'station' ? stationById(id) : null;
  const place = crumbs[crumbs.length - 1].label;
  document.title = pageTitle(mode === 'office' ? rowById(id)?.name || place
    : mode === 'building' ? `อาคาร ${place}` : st ? `สถานี${st.name}` : `${unit().subject} ${place}`);
  return crumbs;
}

/* ---------- panel ---------- */
const countClassOf = a => state.areaModel?.byId.get(a.id)?.fill || 'var(--scale-count-3)';

function panelCtx() {
  const f = values();
  const osm = /planet\/(\d{4})(\d{2})(\d{2})_/.exec(state.tileTemplate || '');
  return {meta: state.data.meta || {}, unit: unit(), index: state.index, filtered: NARROWING.some(k => f[k]), osmDate: osm ? `${osm[1]}-${osm[2]}-${osm[3]}` : '',
    vat: state.vat ? {data: state.vat} : state.vatFailed ? {failed: true} : {loading: true}};
}
/* VAT establishments of each office building (0.7.1, data/vat-establishments.json from CityMETER Company), read the
 * first time an office opens; the panel redraws when it arrives. */
function loadVat() {
  if (state.vat || state.vatTask) return state.vatTask;
  state.vatTask = fetchJSON(`data/vat-establishments.json${RELEASE ? `?v=${RELEASE}` : ''}`, {timeout: 45000}).then(j => {
    if (!j?.offices) throw new Error('Invalid VAT establishments');
    state.vat = j;
    if (state.panel.mode === 'office') renderPanel();
  }).catch(e => { state.vatFailed = true; state.vatTask = null; partial('data/vat-establishments.json'); console.warn('VAT establishments unavailable', e); if (state.panel.mode === 'office') renderPanel(); });
  return state.vatTask;
}

/* ---------- offices by year built (TS-22) ---------- */
/** The name a reading's area reads under: ประเทศไทย, the province, เขต/อำเภอ and the district (English where it exists). */
function trendName(at, lang = LANG) {
  if (at === 'TH') return lang === 'en' ? 'Thailand' : 'ประเทศไทย';
  const [code, , district] = at.split('/');
  if (!district) { const p = provinceByCode(code); return (lang === 'en' ? p?.en : p?.th) || code; }
  const a = areaById(district);
  if (!a) return at;
  return lang === 'en' && a.nameEn ? a.nameEn : `${areaWord(a.province)}${a.name}`;
}
/**
 * The readings for the overview (the country, or the province of the filter) or a district, with the source for the
 * provenance line: the office count only and without a narrowing filter, because the history counts every office of
 * the dataset (the measure is a contract).
 */
function trendCtx(ctx, area) {
  if (state.metric !== 'count' || ctx.filtered) return null;
  state.built ||= builtDocs(state.data.rows, {checkedOn: state.data.meta?.checkedOn || ''});
  const at = trendAt({province: area ? '' : values().province, area});
  const html = trendBlocks(state.built, at, {t: state.t, nameOf: trendName, lang: LANG});
  return html ? {html, source: trendSource(state.built.bars, LANG)} : null;
}

/** Rows for the province frames: current filters WITHOUT the province filter, so every frame keeps its own count. */
function provinceScopeRows() {
  const f = {...values(), province: ''}, key = JSON.stringify(f);
  if (key !== provinceScopeRows.key) { provinceScopeRows.key = key; provinceScopeRows.rows = filterRows(state.data.rows, f); }
  return provinceScopeRows.rows;
}
function provinceSummaries() {
  try {
    const current = state.provinceModel?.metric === state.metric ? state.provinceModel : null;
    const list = current?.provinces || (state.provincesGeo?.features?.length ? buildProvinceModel(provinceScopeRows(), state.provincesGeo, {metric: state.metric}).provinces : []);
    return list.filter(p => p.value > 0).sort((a, b) => b.value - a.value || COLLATOR.compare(a.name, b.name));
  } catch { return []; }
}

/** The Aha of a user-chosen focus: the chosen districts and the rows in them. */
function explicitInsight() {
  const areas = state.focusAreaIds.map(areaById).filter(Boolean).map(a => {
    const rs = state.rows.filter(r => r.area === a.id), rent = rentStats(rs);
    return {...a, count: rs.length, rentN: rent.n, rentMedian: rent.median,
      value: state.metric === 'rent' ? (rent.n >= RENT_MIN_N ? rent.median : null) : rs.length};
  });
  return {...state.insight, areas, areaIds: areas.map(a => a.id), count: state.rows.length, value: areas.reduce((s, a) => s + (a.value || 0), 0)};
}

// Reading the market (shared shell, js/shell/market.js): the area on screen, or the whole country without one, or the office that is open.
const market = createMarket({fetchJSON, dataset: 'office'});
function marketView() {
  if (state.panel.mode === 'sub') return {code: `${provinceOfCode(state.selectedArea)}/S/${state.selectedSub}`};
  const {mode, id} = state.panel, r = mode === 'office' ? rowById(id) : mode === 'building' ? currentBuilding()?.rows.find(hasPoint) : null, a = mode === 'area' && areaById(id);
  if (r) return hasPoint(r) ? {lon: r.longitude, lat: r.latitude, province: r.province, district: r.area || ''} : {code: r.area ? `${r.province}/D/${r.area}` : r.province};
  return a ? {code: `${a.province}/D/${a.id}`} : mode === 'overview' ? {code: values().province || 'TH'} : null;
}

function renderPanel(summary = summarize(state.rows)) {
  const view = $('panel-view');
  const {mode, id} = state.panel;
  renderCrumbs();
  const groups = state.data.groups, ctx = panelCtx(), metric = state.metric;
  if (mode === 'area' || mode === 'overview') ctx.trend = trendCtx(ctx, mode === 'area' ? areaById(id) : null);
  let html = '';
  if (mode === 'area') ctx.subareas = subareasHTML();
  if (mode === 'area') html = renderArea(buildAreaProfile(state.scopeRows, id, state.index, groups, {metric, evidence: state.data.evidence}), countClassOf, ctx);
  else if (mode === 'sub') html = subPanel(id, lv => buildAreaProfile(lv.rows, id, lv.index, groups, {metric, evidence: state.data.evidence}), ctx);
  else if (mode === 'station') html = renderStation(state.stationProfile, ctx);
  else if (mode === 'building') html = renderBuilding(buildBuildingProfile(currentBuilding(), state.index, groups), ctx);
  else if (mode === 'office') { loadVat(); html = renderOffice(buildOfficeDetail(rowById(id), {scopeRows: state.scopeRows, allRows: state.data.rows, index: state.index, groups, building: officeBuilding(id)}), ctx); }
  state.renderedSig = panelSpatialSig();
  if (!html) {
    const f = values();
    const overview = buildOverview(state.scopeRows, state.index, {province: f.province, groups, evidence: state.data.evidence, metric});
    const insight = focusMode() === 'explicit' ? explicitInsight() : state.insight;
    const orgCard = f.org && f.org !== 'none' ? renderOrgCard(buildOrgProfile(f.org, {allRows: state.data.rows, scopeRows: state.scopeRows, index: state.index, data: state.data, metric}), ctx) : '';
    html = renderOverview({insight, summary, overview, focusMode: focusMode(), classOf: countClassOf, provinces: f.province ? [] : provinceSummaries(),
      unknownProvince: f.province ? 0 : state.scopeRows.filter(r => !r.province).length, province: f.province, orgCard, stations: stationsOf(state.scopeRows, metric), ctx});
    renderMapAha(insight);
  } else {
    $('map-aha').hidden = true;
  }
  view.innerHTML = html;
  market.mount(view, marketView());
  view.dataset.mode = mode;
  $('panel').dataset.mode = mode === 'sub' ? 'area' : mode;      // the sheet of a phone treats the two alike
  const key = `${mode}:${id}:${$('province').value}:${$('org').value}`;
  $('sheet-back').hidden = state.panel.mode === 'overview';
  // A new subject opens the phone sheet at its resting height (short for an item or an area).
  if (key !== renderPanel.lastKey) { $('panel').scrollTop = 0; setSheet(restSheet()); state.readerPitch = false; state.readerMovedAt = 0; }
  renderPanel.lastKey = key;
}

function renderMapAha(insight) {
  const el = $('map-aha');
  if (!insight.areas.length) { el.hidden = true; return; }
  const mode = focusMode(), rent = state.metric === 'rent';
  el.hidden = $('panel').classList.contains('is-open');
  const crumb = `<p class="map-aha-crumb">${esc(breadcrumbText(buildBreadcrumb({province: insight.home || $('province').value})))}</p>`;
  const w = words(insight.areas);
  const home = provinceByCode(insight.home)?.th || '';
  const names = insight.areas.map(a => esc(a.name)).join(' · ');
  const action = mode === 'auto' ? '<button type="button" class="btn" data-action="clear-focus">ดูทุกพื้นที่</button>'
    : mode === 'explicit' ? '<button type="button" class="btn" data-action="clear-focus">ดูทุกพื้นที่</button>'
      : '<button type="button" class="btn primary" data-action="explore-top">โฟกัส</button>';
  if (mode === 'explicit') {
    el.innerHTML = `<div>${crumb}<h2>โฟกัส ${num(insight.areas.length)} ${esc(w)}</h2><p>${num(insight.count)} แห่ง</p></div>${action}`;
    return;
  }
  if (rent) {
    const top = insight.areas[0];
    el.innerHTML = `<div>${crumb}<h2>ค่าเช่ากลางสูงสุดใน${esc(home)}: ${esc(top.name)} <span class="nowrap">${esc(`฿${num(Math.round(top.value))}`)}</span> <span class="nowrap">· ${num(top.rentN)} ราคา</span></h2><p>${insight.areas.map(a => `${esc(a.name)} <span class="nowrap">฿${num(Math.round(a.value))} (${num(a.rentN)} ราคา)</span>`).join(' · ')} · <span class="nowrap">/ตร.ม./เดือน</span></p></div>${action}`;
    return;
  }
  el.innerHTML = `<div>${crumb}<h2><span class="nowrap">${pct(insight.value, insight.homeValue ?? insight.homePlacedValue)}</span> ของสำนักงานใน${esc(home)} อยู่ใน <span class="nowrap">${num(insight.areas.length)} ${esc(w)}นี้</span></h2><p>${names}</p></div>${action}`;
}

function pushHistory() {
  state.history.push({...state.panel, area: state.selectedArea, sub: state.selectedSub, building: state.buildingSel, province: $('province').value});
  if (state.history.length > 20) state.history.shift();
}

function goBack() {
  // Every level change is a browser history entry (citymeter-shell): go up the way the browser's button does.
  if (state.panel.mode !== 'building' && nav.canGoBack()) { nav.back(); return; }
  const previous = state.history.pop();
  if (!previous && state.selectedSub) { selectArea(state.selectedArea); return; }
  if (!previous) { state.selectedArea = ''; state.panel = overviewPanel(); update({fit: true}); return; }
  // Leaving or reaching a building or station view always moves the camera.
  const fromView = twoPoint() || state.panel.mode === 'station';
  const fit = fromView || ['station', 'building', 'office'].includes(previous.mode) || previous.area !== state.selectedArea || previous.province !== $('province').value;
  if (previous.province !== $('province').value) $('province').value = previous.province || '';
  state.selectedArea = previous.area || '';
  state.selectedSub = previous.sub || '';
  if (previous.mode === 'building') state.buildingSel = previous.building || null;
  state.panel = {mode: previous.mode, id: previous.id};
  update({fit});
}

/** A selection in another province moves the จังหวัด filter with it (the scope stays one coherent province). */
function alignProvince(code) {
  const current = $('province').value;
  if (current && code && current !== code) $('province').value = code;
}

function selectArea(id, {fromMap = false} = {}) {
  const area = areaById(id);
  if (!area) return;
  if (state.panel.mode !== 'area' || state.panel.id !== id) pushHistory();
  alignProvince(area.province);
  state.selectedArea = id;
  state.selectedSub = '';
  state.focusAreaIds = [];
  state.panel = {mode: 'area', id};
  update();
  if (!fromMap) openMobilePanel();
  if (state.loaded) fitRecord(area, {maxZoom: 16});
}

/**
 * Open a rail station of CityMETER · Transit: the offices within STATION_RADIUS_M (straight line) of its reference
 * point, framed with the radius on the map. A station in another province moves the จังหวัด filter with it.
 */
function selectStation(id) {
  const s = stationById(id);
  if (!s) return;
  if (waitFor([], () => selectStation(id), [[s.lon, s.lat]])) return;
  if (state.panel.mode !== 'station' || state.panel.id !== id) pushHistory();
  if (state.provincesGeo?.features?.length) { state.locateProvince ||= provinceLocator(state.provincesGeo); alignProvince(state.locateProvince([s.lon, s.lat])); }
  state.selectedArea = '';
  state.focusAreaIds = [];
  state.panel = {mode: 'station', id};
  update();
  openMobilePanel({frame: false});
  if (state.loaded) { fitStation(s); state.lastPreset = cameraPreset(); }
  announce(`สถานี${s.name}`);
}

/** The station's radius on the map (detail preset; plan while the phone sheet covers the map). */
function fitStation(s = stationById(state.panel.id), {instant = false} = {}) {
  if (!s || !state.map) return;
  const r = STATION_RADIUS_M + 150, dLat = r / 110574, dLon = r / (111320 * Math.cos((s.lat * Math.PI) / 180));
  const bounds = new maplibregl.LngLatBounds([s.lon - dLon, s.lat - dLat], [s.lon + dLon, s.lat + dLat]);
  const preset = sheetOpen() ? 'plan' : cameraPreset();
  const pitched = preset !== 'plan' && !mobilePortrait();
  fitPitched(state.map, bounds, {preset, padding: pitched ? pitchedPadding() : cameraPadding(), maxZoom: 17, minZoom: 12, animate: animate() && !instant});
}

function officePopup(r) {
  const wrap = document.createElement('div');
  wrap.className = 'popup-card';
  const meta = [state.data.groups[r.group]?.th, r.floors ? `${num(r.floors)} ชั้น` : '', r.rent ? `${rentText(r.rent)}/ตร.ม./เดือน` : '', r.orgs[0]?.org.short].filter(Boolean).join(' · ');
  wrap.innerHTML = `<div class="popup-identity">${cueMarkup(r.series)}<div><h3>${esc(r.name || 'ไม่มีชื่อ')}</h3>${subLine(r, 'popup-branch', 'p')}</div></div>
    <p class="popup-meta">${esc(meta)}</p>`;
  return wrap;
}

/**
 * Open an office. An office with a point is looked at like a building: the building its point falls in — or, while
 * that is unknown, a 90 m box round the point — in two-point perspective, zoomed to fit, from every way in (pin,
 * building, list, table, search, URL). An office without a point frames its district.
 */
function selectOffice(id, {fly = true, showPopup = false, fromPin = false} = {}) {
  const r = rowById(id);
  if (!r) return;
  if (waitFor([r], () => selectOffice(id, {fly, showPopup, fromPin}))) return;
  if (state.officeReach?.id !== id) state.officeReach = null;
  // Hotel 0.3.2 rule: a record with a point always opens the 2-point view of a 3D building mass.
  if (hasPoint(r)) ensure3d();
  if (state.panel.mode !== 'office') pushHistory();
  // An office outside the filters (a comparison-set row reads every row): clear the filters to keep it in scope.
  const outside = !state.scopeRows.includes(r);
  if (outside) { for (const k of FIELDS) $(k).value = ''; state.selectedArea = ''; }
  state.panel = {mode: 'office', id};
  state.selectedId = id;
  if (outside) update();
  else {
    ensureFrames();
    renderPanel();
    syncList();
    saveURL();
    if (state.loaded) { updatePins(); updateSpatialLayers(); state.pins?.select(id); }
  }
  state.popup?.remove(); state.popup = null;
  if (!fromPin || mobilePortrait()) openMobilePanel({frame: false});
  if (state.loaded) {
    state.framed = null;
    if (hasPoint(r)) {
      frameFocus();
      if (showPopup && !mobilePortrait()) {
        state.popup = new maplibregl.Popup({maxWidth: '280px', offset: 14, closeButton: true}).setLngLat([r.longitude, r.latitude]).setDOMContent(officePopup(r)).addTo(state.map);
      }
    } else if (fly) {
      // No point: frame the district (or province) the row is counted in.
      const record = r.area ? areaById(r.area) : r.province ? provinceRecord(r.province) : null;
      if (record) fitRecord(record, {maxZoom: 15});
    }
    state.lastPreset = cameraPreset();
  }
  announce(`เลือก ${r.name || ''}`);
}

/**
 * Where the tallest drawn piece of a building gets its height (D35, 2026-12-13): 'cm' (a CityMETER Building V4
 * building), 'osm-cm' (an OpenStreetMap building whose own height is OpenMapTiles' default, given the CityMETER Building
 * V4 height of the same building) or 'osm'. The panel names it with the height.
 */
function heightFromOf(refs = []) {
  const ids = new Set(refs), mine = (state.massing?.buildings() || []).filter(p => ids.has(p.id));
  const top = mine.reduce((a, p) => ((Number(p.height) || 0) > (Number(a?.height) || 0) ? p : a), null);
  return !top ? '' : top.source === 'cm' ? 'cm' : top.heightSource === 'cm' ? 'osm-cm' : 'osm';
}

/** A building the map draws, opened from a click (or from an office panel): the offices whose points fall in it. */
function selectBuilding(key) {
  const b = state.join?.buildings.get(key);
  const rows = buildingRows(key);
  if (!b || !rows.length) return;
  ensure3d();
  if (state.panel.mode !== 'building' || state.panel.id !== key) pushHistory();
  state.buildingSel = {key, kind: b.kind, footprint: b, rows, height: b.height, heightFrom: heightFromOf(b.refs)};
  state.panel = {mode: 'building', id: key};
  state.selectedId = '';
  state.pins?.select('');
  state.popup?.remove(); state.popup = null;
  renderPanel();
  syncList();
  saveURL();
  if (state.loaded) { updatePins(); updateSpatialLayers(); }
  openMobilePanel({frame: false});
  state.framed = null;
  if (state.loaded) { frameFocus(); state.lastPreset = cameraPreset(); }
  announce(`อาคาร · สำนักงาน ${num(rows.length)} แห่ง`);
}

/* ---------- spatial join (points × drawn buildings) ---------- */

/**
 * Join the scope's points to the focus-tier footprints on the map — OpenStreetMap, or CityMETER Building V4 inside a
 * CityMETER unit (keys `osm:` / `cm:`). Recomputed only when either side changes.
 */
function refreshJoin() {
  if (!state.loaded) return false;
  const pieces = state.massing?.buildings() || [];
  const key = `${state.massing?.version ?? 0}|${state.scopeKey}`;
  if (key === refreshJoin.key && state.join) return false;
  refreshJoin.key = key;
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const b of pieces) { const [bw, bs, be, bn] = b.bbox; if (bw < w) w = bw; if (be > e) e = be; if (bs < s) s = bs; if (bn > n) n = bn; }
  const within = x => x.longitude >= w && x.longitude <= e && x.latitude >= s && x.latitude <= n;
  const rows = pieces.length ? state.scopeRows.filter(r => hasPoint(r) && within(r)) : [];
  state.join = joinBuildings(pieces, rows, []);
  return true;
}

/** The offices whose points fall in a drawn building (display only — never an area count). */
function buildingRows(key) {
  return state.join?.byBuilding.get(key) || [];
}


/** Office panel: the drawn building its point falls in and how many other offices' points fall in it. */
function officeBuilding(id) {
  const key = state.join?.byRow.get(id);
  if (!key) return null;
  return {key, others: Math.max(0, buildingRows(key).filter(r => r.id !== id).length)};
}

/** What the open panel shows from the join — re-render only when this changes. */
function panelSpatialSig() {
  const {mode, id} = state.panel;
  if (mode === 'office') { const b = officeBuilding(id); return b ? `${b.key}|${b.others}` : ''; }
  return '';
}

/**
 * How far round an office's pin the building camera looks for a building (the Hotel 0.3.2 rule “… 2-point perspective
 * ของ 3d building mass ทุกกรณี”): the massing region of an office (± m), widened once for that office when nothing is
 * drawn within the first reach.
 */
const OFFICE_REACH_M = 300, OFFICE_REACH_FAR_M = 800;
/** Refits of one frame: the building may arrive in steps (the nearest drawn, then the one holding the pin, a wider
 *  reach) and the ground may move once when its DEM tile arrives; never after the user has moved the map. */
const MAX_REFITS = 3;
const officeReach = id => (state.officeReach?.id === id ? state.officeReach.m : OFFICE_REACH_M);

/** The drawn building nearest a pin that falls in none (js/shell/building-join.js#nearestBuilding), per join and pieces. */
function nearestOf(r) {
  const pieces = state.massing?.buildings() || [], join = state.join, key = `${r.id}|${officeReach(r.id)}`;
  if (nearestOf.key !== key || nearestOf.join !== join || nearestOf.pieces !== pieces) {
    Object.assign(nearestOf, {key, join, pieces});
    nearestOf.value = join ? nearestBuilding(pieces, [r.longitude, r.latitude], {keyOfPiece: join.keyOfPiece, maxM: officeReach(r.id)}) : null;
  }
  return nearestOf.value;
}

/**
 * The building being looked at: the open building; else the building the open office's point falls in, else the drawn
 * building nearest its pin (`near`: the camera's building, named “อาคารใกล้หมุด”, never a join).
 * {id, key, refs, anchor: [lon, lat], near} — key/refs are null/[] while no building is known (tiles still loading, or
 * nothing drawn within the reach); null without a point.
 */
function focusTarget() {
  const {mode, id} = state.panel, j = state.join;
  const of = key => ({key: key || null, refs: key ? j?.buildings.get(key)?.refs || [] : []});
  if (mode === 'building') {
    const b = state.buildingSel;
    if (!b) return null;
    const [w, s, e, n] = b.footprint.bbox;
    return {id: `building:${b.key}`, ...of(b.key), anchor: [(w + e) / 2, (s + n) / 2], near: false};
  }
  if (mode === 'office') {
    const r = rowById(id);
    if (!hasPoint(r)) return null;
    const inside = j?.byRow.get(r.id) || null;
    const near = inside ? null : nearestOf(r)?.key || null;
    return {id: `office:${r.id}`, ...of(inside || near), anchor: [r.longitude, r.latitude], near: Boolean(near)};
  }
  return null;
}

/** Focus buildings drawn in the data colour: the building being looked at (every piece of it). */
function highlightIds() {
  return focusTarget()?.refs || [];
}

/**
 * Drawn shape of the building being looked at: x-ray features, outer rings with heights, and fit points — the
 * pieces as the focus tier draws them at building zoom (≥ 18), not as drawn at the zoom the camera starts from.
 */
function focusShape(target = focusTarget()) {
  const features = target?.refs.length ? state.massing?.featuresOf(target.refs) || [] : [];
  const rings = features.flatMap(f => outerRings(f).map(ring => ({ring, height: Number(f.properties.height) || 3})));
  // On terrain each piece stands on the ground as drawn (pieceGrounds: its roof on the ground at its centroid, its
  // walls down to the lowest ground under it, as the x-ray draws it): its fit points carry that ground (4th value,
  // js/shell/camera.js#fitBuilding) — the base at the low ground, the roof at the centroid's.
  const map = state.map, terrain = Boolean(map?.terrain) && state.view3d;
  const pinGround = terrain && target ? groundAt(map, target.anchor) : 0;
  let points = features.flatMap(f => {
    const pts = state.massing?.fitPointsOf([f.id], 18) || [];
    if (!terrain) return pts;
    const {g, low} = pieceGrounds(f, pinGround);
    return pts.map(q => [q[0], q[1], q[2], q[2] ? g : low]);
  });
  if (!points.length) points = rings.flatMap(({ring, height}) => ring.flatMap(([lng, lat]) => [[lng, lat, 0], [lng, lat, height]]));
  // The building nearest the pin is framed with the pin, so the office's symbol stays in view beside it.
  if (points.length && target?.near) points = [...points, terrain ? [target.anchor[0], target.anchor[1], 0, pinGround] : [target.anchor[0], target.anchor[1], 0]];
  if (!points.length && target) {
    // Not known yet: a 90 m box round the point (12 m tall), framed the same way.
    const [lon, lat] = target.anchor, dLat = 45 / 110574, dLng = 45 / (111320 * Math.cos((lat * Math.PI) / 180));
    points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [[lon + a * dLng, lat + b * dLat, 0], [lon + a * dLng, lat + b * dLat, 12]]);
  }
  return {features, rings, points, key: features.length ? features.map(f => f.id).sort((a, b) => a - b).join(',') : 'point'};
}

/** Theme colours of the x-ray: LDS map.activeLayer faces, map.selectedStroke edges (context, not a data scale). */
const xrayColors = () => ({fill: cssVar('--map-active-layer', '#347DA8'), stroke: cssVar('--map-selected-stroke', '#176B82')});

/**
 * Highlight, eye-view scene and x-ray of the building being looked at (after every join or selection change).
 * Owner 2026-10-29: prevent other 3D buildings from obscuring the building in focus — the building is drawn over every
 * other building (js/shell/venue-xray.js) and the focus buildings standing in front of it turn see-through
 * (js/massing.js#setScene, SCENE.eye).
 */
function syncFocusBuilding() {
  if (!state.loaded) return;
  const shape = focusShape();
  const eye = state.view3d && twoPoint() && shape.features.length > 0;
  state.massing?.setScene(eye ? 'eye' : 'default', eye ? shape.rings : []);
  // On terrain every piece stands on the ground at its centroid, as MapLibre lifts fill-extrusions; the x-ray is drawn
  // over the ground, so its walls go down to the lowest ground under the piece (0.3.2: a fixed 10 m into the slope
  // showed below the ground on a hillside), never deeper.
  const grounds = shape.features.map(f => (state.view3d ? pieceGrounds(f) : {g: 0, low: 0}));
  const key = `${state.view3d}|${shape.key}|${state.massing?.version ?? 0}|${theme()}|${grounds.map(x => `${x.g.toFixed(1)}/${x.low.toFixed(1)}`).join(',')}`;
  if (key !== syncFocusBuilding.key) {
    syncFocusBuilding.key = key;
    state.xray?.update(state.view3d ? shape.features.map((f, i) => {
      const base = Number(f.properties.base) || 0, top = Number(f.properties.height) || 3, {g, low} = grounds[i];
      return {type: 'Feature', geometry: f.geometry, properties: {display_height_m: top + g, display_base_m: base > 0 ? base + g : low}};
    }) : [], {colors: xrayColors()});
  }
  state.xray?.setEnabled(state.view3d);
}
/**
 * Ground of a drawn piece on terrain (0 without): `g` at its centroid — where MapLibre lifts a fill-extrusion, so its
 * roof is at height + g — and `low`, the lowest ground under its outline's vertices, where its walls meet the slope.
 * A sample whose DEM tile has not arrived (0 while the other samples are not) is left out; `fallback` stands in for a
 * missing centroid sample.
 */
function pieceGrounds(f, fallback = 0) {
  const map = state.map;
  if (!map?.terrain) return {g: 0, low: 0};
  const g = groundAt(map, centroidOf(f)) || fallback;
  const ring = outerRings(f)[0] || [];
  let low = g;
  for (let i = 0; i < ring.length - 1; i++) { const e = groundAt(map, ring[i]); if (e && e < low) low = e; }
  return {g, low};
}

/** Vertex mean of a feature's first outer ring ([lon, lat]): where MapLibre samples the ground of a fill-extrusion. */
function centroidOf(f) {
  const ring = outerRings(f)[0] || [];
  const n = Math.max(1, ring.length - 1);
  let x = 0, y = 0;
  for (let i = 0; i < n; i++) { x += ring[i]?.[0] || 0; y += ring[i]?.[1] || 0; }
  return [x / n, y / n];
}

/**
 * The free part of the map in container pixels: below the toolbar, above whatever covers the bottom (Aha card,
 * legend, chart tray, table, open phone sheet), left of the zoom control.
 */
function visibleBox() {
  const el = $('map'), r = el.getBoundingClientRect();
  const W = el.clientWidth, H = el.clientHeight;
  const shown = x => x && !x.hidden && x.offsetHeight > 0 && getComputedStyle(x).display !== 'none';
  let top = document.querySelector('.map-toolbar').getBoundingClientRect().bottom - r.top + 10;
  let bottom = H - 10;
  for (const x of [$('insights'), $('results'), $('map-legend'), $('map-aha')]) if (shown(x)) bottom = Math.min(bottom, x.getBoundingClientRect().top - r.top - 10);
  if (sheetOpen()) bottom = Math.min(bottom, window.innerHeight - $('panel').offsetHeight - r.top - 10);
  let right = W - 12;
  // The map controls hold the top-right corner only: they bound the box on the right only where they reach into it
  // (a phone keeps the compass alone, beside the toolbar — 0.3.5).
  const nav = el.querySelector('.maplibregl-ctrl-top-right');
  if (nav?.offsetWidth && nav.getBoundingClientRect().bottom - r.top > top) right = Math.min(right, nav.getBoundingClientRect().left - r.left - 8);
  const left = 12;
  if (bottom - top < 140) top = Math.max(4, bottom - 140); // very short screens borrow the toolbar strip
  return {left, top, right: Math.max(left + 120, right), bottom: Math.max(top + 120, bottom)};
}

/**
 * Building camera (owner 2026-10-29 19:47, the CityMETER · Shopping centers venue camera): the eye camera turns
 * corner-on to the building — the diagonal where the drawn focus buildings hide least of it, then the one nearest
 * the current bearing — and every footprint and roof vertex fills the free part of the map. While the building is
 * not known a 90 m box round the point is framed the same way; the camera turns to the building when it arrives
 * (at most twice, never after the user has moved the map). 3D off: the same box, flat. Returns false when the
 * open panel has nothing to frame.
 */
function frameFocus({instant = false} = {}) {
  const map = state.map;
  if (!map || !state.loaded || !twoPoint()) return false;
  const target = focusTarget();
  const shape = focusShape(target);
  if (!target || !shape.points.length) return false;
  const box = visibleBox();
  state.userCamera = false;
  // The ground the frame was computed on (0 off terrain or before its DEM tile arrives): onGroundChange refits when it moves.
  state.framed = {id: target.id, key: shape.key, refits: state.framed?.id === target.id ? state.framed.refits : 0, ground: groundAt(map, target.anchor), box};
  if (!state.view3d) {
    const [q0] = shape.points;
    const b = shape.points.reduce((acc, q) => acc.extend([q[0], q[1]]), new maplibregl.LngLatBounds([q0[0], q0[1]], [q0[0], q0[1]]));
    const W = map.getContainer().clientWidth, H = map.getContainer().clientHeight;
    fitPitched(map, b, {preset: 'plan', padding: {top: box.top, left: box.left, right: W - box.right, bottom: H - box.bottom}, maxZoom: shape.rings.length ? BUILDING_MAX_ZOOM : 18, minZoom: 14, animate: animate() && !instant});
    return true;
  }
  const known = shape.rings.length > 0;
  const obstacles = known ? state.massing?.obstaclesNear(target.anchor, 400, target.refs) || [] : [];
  const bearing = known ? twoPointBearing(shape.rings.map(t => t.ring), map.getBearing(), obstacles) : map.getBearing();
  // The other corners, opposite first (downhill of a building on a slope), when MapLibre lifts the camera out of the terrain.
  const alternates = known ? [180, 90, -90].map(d => bearing + d) : [];
  fitBuilding(map, shape.points, {box, bearing, alternates, maxZoom: known ? (target.near ? BUILDING_MAX_ZOOM - 1 : BUILDING_MAX_ZOOM) : 18, animate: animate() && !instant});
  return true;
}

/**
 * The ground changed under the building being looked at (terrain on or off, its DEM tiles arrived): the x-ray moves
 * with it, and the building camera frames it again on the ground as drawn — unless the user moved the map (the
 * refits of refitOnNewBuilding count here too).
 */
function onGroundChange() {
  if (!state.loaded) return;
  syncFocusBuilding();
  const target = twoPoint() ? focusTarget() : null;
  if (!target || !state.framed || state.framed.id !== target.id || state.userCamera || state.framed.refits >= MAX_REFITS) return;
  if (Math.abs(groundAt(state.map, target.anchor) - (state.framed.ground || 0)) < 3) return; // the frame still holds
  state.framed.refits++;
  frameFocus();
}

/**
 * The free box changed after the building was framed — the legend re-rendered for the new zoom (an area's ramp gives
 * way to the office's keys; found in Hotel 0.3.2, where a building filled 86 % of the box instead of 94 %), a tray or a sheet: frame
 * it again in the box it now has, unless the user moved the map (the refits count here too).
 */
function refitOnNewBox() {
  const target = twoPoint() ? focusTarget() : null;
  const framed = state.framed;
  if (!target || !framed?.box || framed.id !== target.id || state.userCamera || framed.refits >= MAX_REFITS) return;
  const b = visibleBox(), f = framed.box;
  if (Math.max(Math.abs(b.top - f.top), Math.abs(b.bottom - f.bottom), Math.abs(b.left - f.left), Math.abs(b.right - f.right)) < 8) return;
  framed.refits++;
  frameFocus();
}

/** The building arrived (or changed) after the target was framed: turn to it, unless the user moved the map. */
function refitOnNewBuilding() {
  const target = focusTarget();
  if (!target || !state.framed || state.framed.id !== target.id || state.userCamera || state.framed.refits >= MAX_REFITS) return;
  if (focusShape(target).key === state.framed.key) return;
  state.framed.refits++;
  frameFocus();
}

function applyJoin() {
  refreshJoin();
  const n = state.massing?.setHighlight(highlightIds()) || 0;
  state.blueBuildings = (state.lit?.features() || []).length > 0 || n > 0;
  document.querySelector('.map-panel')?.classList.toggle('has-open-building', state.blueBuildings);
  const label = $('legend-building-label');
  if (label) label.textContent = currentBuilding() ? 'อาคารที่เปิด' : focusTarget()?.near ? 'อาคารใกล้หมุด' : 'อาคารของสำนักงาน';
  if (panelSpatialSig() !== state.renderedSig) renderPanel();
  syncFocusBuilding();
  refitOnNewBuilding();
  widenOfficeReach();
}

/**
 * Nothing drawn within the first reach of the open office's pin (a gap in the building data): look once more, farther
 * (OFFICE_REACH_FAR_M), so the camera still turns to a building — only after a massing result of the office's own first
 * region, once per office.
 */
function widenOfficeReach() {
  if (state.panel.mode !== 'office' || state.officeReach?.id === state.panel.id) return;
  if (state.massingReadFor !== `office:${state.panel.id}:${OFFICE_REACH_M}`) return; // not yet read round this pin
  const t = focusTarget();
  if (!t || t.key) return;
  state.officeReach = {id: state.panel.id, m: OFFICE_REACH_FAR_M};
  updateSpatialLayers();
}

/** Focus the top districts of the current scope (auto mode; URL stays clean). */
function exploreTop() { state.autoFocus = true; state.focusAreaIds = []; update({fit: true}); closeMobilePanel(); }
/** Show every district with detail (no quiet context) — ?areas=all. */
function clearFocus() { state.autoFocus = false; state.focusAreaIds = []; update({fit: true}); }

function selectProvince(code) {
  const c = provinceCodeFrom(code);
  if (!c) return;
  $('province').value = c;
  state.selectedArea = '';
  state.focusAreaIds = [];
  state.panel = overviewPanel();
  state.history = [];
  update({fit: true});
  announce(`จังหวัด${provinceByCode(c)?.th || c}`);
}

function resetToOverview({fit = true} = {}) {
  state.focusAreaIds = [];
  state.selectedArea = '';
  state.panel = overviewPanel();
  state.history = [];
  update({fit});
}

function clearFilter(key) {
  if (key === 'all') { $('filters').reset(); resetToOverview(); return; }
  if (FIELDS.includes(key)) $(key).value = '';
  update({fit: key !== 'search'});
}

function filterOrg(id) {
  if (![...$('org').options].some(o => o.value === id)) return;
  $('org').value = id;
  state.selectedArea = '';
  state.focusAreaIds = [];
  state.panel = overviewPanel();
  state.history = [];
  update({fit: true});
  openMobilePanel();
  $('panel').scrollTop = 0;
}

/** A category or evidence bar in a panel: filter to it, staying in the open district or station. */
function filterBy(field, id) {
  if (![...$(field).options].some(o => o.value === id)) return;
  $(field).value = id;
  state.focusAreaIds = [];
  state.history = [];
  const keep = ['area', 'sub', 'station'].includes(state.panel.mode);
  if (!keep) state.panel = overviewPanel();
  update({fit: !keep});
}

/**
 * The measure (สำนักงาน | ค่าเช่า): the map, legend, labels, Aha, ranks and the district chart switch together. An
 * explicit focus is kept; the automatic focus follows the new measure and the overview frames it.
 */
function setMetric(value) {
  const next = value === 'rent' ? 'rent' : 'count';
  if (next === state.metric) { syncMetricSwitch(); return; }
  state.metric = next;
  update({fit: state.panel.mode === 'overview' && focusMode() !== 'explicit'});
  announce(next === 'rent' ? 'วัดด้วยค่าเช่าที่ประกาศ (บาทต่อตารางเมตรต่อเดือน)' : 'วัดด้วยจำนวนสำนักงาน (แห่ง)');
}
function syncMetricSwitch() {
  for (const b of document.querySelectorAll('[data-metric]')) {
    const on = b.dataset.metric === state.metric;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  }
}

function onPanelAction(event) {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const {action, id, value} = target.dataset;
  switch (action) {
    case 'select-area': selectArea(id); break;
    case 'select-office': selectOffice(id); break;
    case 'select-building': selectBuilding(id); break;
    case 'select-station': selectStation(id); break;
    case 'select-province': selectProvince(id); break;
    case 'filter-org': filterOrg(value); break;
    case 'filter-group': filterBy('group', value); break;
    case 'filter-ev': filterBy('ev', value); break;
    case 'set-metric': setMetric(value); break;
    case 'back': goBack(); break;
    case 'explore-top': exploreTop(); break;
    case 'clear-focus': clearFocus(); break;
    // An empty selection under the filters: keep the filters, leave the district, fit to where they match.
    case 'leave-area': resetToOverview(); announce('แสดงทุกพื้นที่ตามตัวกรอง'); break;
    case 'open-charts': if (value) { state.view = value; saveURL(); } openInsights(true); closeMobilePanel(); break;
    case 'open-table': $('results').hidden = false; if (renderTable.stale) renderTable(); closeMobilePanel(); $('toggle-table').focus({preventScroll: true}); break;
    case 'clear-filter': clearFilter(id); break;
    case 'crumb-country': $('province').value = ''; resetToOverview(); break;
    case 'crumb-province': { const c = provinceCodeFrom(id); if (c) $('province').value = c; resetToOverview(); break; }
    case 'crumb-area': selectArea(id); break;
    case 'select-sub': case 'crumb-sub': selectSub(id); break;
    case 'crumb-expand': { const ol = target.closest('.crumbs'); ol.classList.add('is-expanded'); target.setAttribute('aria-expanded', 'true'); ol.querySelector('.crumb:not(.crumb-more)')?.focus({preventScroll: true}); break; }
    default: break;
  }
}

/* ---------- legend ---------- */
/** Hillshade in the theme's basemap tones (foundation colours, never data colours). */
function terrainColors() {
  const dark = theme() === 'dark';
  return dark
    ? {shadow: cssVar('--basemap-sky') || '#0D1418', highlight: cssVar('--basemap-label-quiet') || '#8D9D99', accent: cssVar('--basemap-sky') || '#0D1418', dark}
    : {shadow: cssVar('--basemap-label') || '#5F635A', highlight: cssVar('--basemap-halo') || '#F6F7F3', accent: cssVar('--basemap-label-quiet') || '#7B877D', dark};
}

/** Symbol key: one office symbol at the SIZE_KEY_ZOOM size (every office is drawn at one size). */
const SIZE_KEY_ZOOM = 13;
function sizeKeyHTML() {
  const d = Math.max(4, Math.round(2 * pinRadius(null, SIZE_KEY_ZOOM)));
  return `<span class="size-step"><i class="size-dot" style="--d:${d}px" aria-hidden="true"></i><span>1 แห่ง</span></span>`;
}

/** Map status: pin + number in view (owner 2026-11-01: icons instead of long text); the sentence is the title. */
function renderMapStatus(stats) {
  const el = $('map-status');
  const text = `สำนักงานในจอ ${num(stats.focusInView)} แห่ง${stats.contextRows ? ` · นอกโฟกัส ${num(stats.contextRows)} แห่ง` : ''}`;
  el.innerHTML = `<i class="pictogram pic-maps" aria-hidden="true"></i><span class="data-number">${num(stats.focusInView)}</span> ในจอ`;
  el.title = text;
  el.setAttribute('aria-label', text);
}
/** Below district zoom (the province frames' window), whether or not a จังหวัด is selected. */
const belowAreaZoom = () => Boolean(state.provinceLayers) && (state.map?.getZoom?.() ?? 12) < PROVINCE_FILL_MAX_ZOOM;
/** The province frames carry the reading: below district zoom with no จังหวัด filter (else: province view). */
const provinceZoom = () => belowAreaZoom() && !$('province').value;
function renderLegend() {
  const u = unit(), sub = state.showAreas ? state.subLevel : null, atProvince = !sub && provinceZoom(), steps = $('legend-steps');
  const m = sub ? sub.model : atProvince ? state.provinceModel : state.areaModel;
  $('legend-title').textContent = atProvince ? `จังหวัด · ${u.label}` : `เขต/อำเภอ · ${u.label}`;
  // All 41 LDS samples with value ticks (owner standing rule), plus the measured-zero swatch when zero occurs and, on
  // the rent measure, the no-data hatch (areas with fewer than RENT_MIN_N dated asking rents).
  const rent = u.id === 'rent';
  const noData = rent && m?.noDataCount ? `<span class="legend-step ramp-nodata" title="มีสำนักงานแต่ราคาประกาศไม่ถึง ${RENT_MIN_N} รายการ"><i class="legend-nodata" aria-hidden="true"></i>&lt;${RENT_MIN_N} ราคา</span>` : '';
  steps.innerHTML = m?.ramp?.levels.length
    ? rampLegendHTML(m.ramp, {zero: m.zeroCount > 0, zeroTitle: `0 ${u.one} ในตัวกรองนี้`}) + noData
    : `<span class="hint">${rent ? `ยังไม่มีพื้นที่ที่มีราคาประกาศครบ ${RENT_MIN_N} รายการ` : `ไม่มี${esc(u.subject)}ในตัวกรองนี้`}</span>${noData}`;
  // The open district is read by its subdistricts: their word, their scale, and the hatch where one is not known.
  const key = sub && subs.key(sub, u.label, namesAbove());
  if (key) { $('legend-title').textContent = key.name; steps.insertAdjacentHTML('beforeend', key.hatch); }
  spaceTicks(steps);
  $('legend-areas').title = rent
    ? `ค่ากลางค่าเช่าเริ่มต้นที่ประกาศ บาท/ตร.ม./เดือน ต่อ${atProvince ? 'จังหวัด' : 'เขต/อำเภอ'} · สีเข้ม = สูง · ลายทแยง = ราคาไม่ถึง ${RENT_MIN_N} รายการ`
    : atProvince ? 'สำนักงานรวมต่อจังหวัด · สีเข้ม = มาก · ซูมเข้าเพื่อดูรายเขต/อำเภอ' : 'สำนักงานรวมต่อเขต/อำเภอ · สีเข้ม = มาก';
  $('legend-pin-label').innerHTML = sizeKeyHTML();
  const terrainItem = $('legend-terrain');
  if (terrainItem) terrainItem.hidden = !state.terrainActive;
  // Which outlines the focus buildings come from (owner 2026-11-01, point 3): CityMETER Building V4 inside CityMETER units.
  const buildingItem = document.querySelector('.legend-building-item'), src = state.buildingSources || {};
  if (buildingItem) buildingItem.title = `อาคารที่เปิดดูอยู่ · ขอบอาคาร ${src.cm && src.osm ? 'CityMETER Building V4 และ OpenStreetMap' : src.cm ? 'CityMETER Building V4' : 'OpenStreetMap'}`;
  const panel = document.querySelector('.map-panel');
  panel.dataset.metric = state.metric;
  panel.classList.toggle('is-3d', state.view3d);
  panel.classList.toggle('has-open-building', Boolean(state.blueBuildings));
  panel.classList.toggle('is-province-zoom', atProvince);
  if (key) $('legend-areas').title = key.title;
}

/* ---------- charts ---------- */
let chartDispose = null;
function drawChart() {
  if (!state.data) return;
  chartDispose?.(); chartDispose = null;
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-selected', String(b.dataset.view === state.view));
  $('chart').setAttribute('aria-labelledby', 'tab-' + state.view);
  const u = unit();
  const narrowed = state.selectedArea || state.panel.mode === 'station' || state.focusIds.length;
  $('chart-scope').textContent = `${num(state.scopeRows.length)} แห่งในตัวกรอง${narrowed ? ' · ทุกพื้นที่' : ''}`;
  if ($('insight-content').hidden) return;
  chartDispose = renderInsightChart({elementId: 'chart', view: state.view, rows: state.scopeRows, index: state.index, groups: state.data.groups, theme: theme(),
    selectedAreaId: state.selectedArea, selectedOrg: $('org').value, unit: u, national: !$('province').value},
  selection => { if (selection.type === 'area') selectArea(selection.id, {fromMap: true}); else if (selection.type === 'org') filterOrg(selection.id); });
}

function openInsights(open) {
  $('insight-content').hidden = !open;
  $('insights').classList.toggle('is-collapsed', !open);
  $('toggle-insights').setAttribute('aria-expanded', String(open));
  $('toggle-insights').textContent = open ? 'ย่อกราฟ' : 'เปิดกราฟ';
  requestAnimationFrame(() => { syncBottomPanel(); drawChart(); });
}

function syncBottomPanel() {
  const tray = $('insights');
  if (!tray) return;
  document.documentElement.style.setProperty('--bottom-panel-height', `${tray.getBoundingClientRect().height}px`);
  state.pins?.layout();
  state.labels?.layout();
}

/* ---------- table ---------- */
function areaCell(r) {
  const a = r.area ? areaById(r.area) : null;
  const province = provinceByCode(r.province)?.th || '';
  if (a) return `${esc(areaWord(a.province))}${esc(a.name)}<small>${esc(province)}</small>`;
  return province ? esc(province) : '<span class="hint">ไม่ระบุ</span>';
}

function renderTable() {
  if ($('results').hidden && renderTable.done) { renderTable.stale = true; return; }
  renderTable.done = true; renderTable.stale = false;
  const pageSize = 25, start = state.page * pageSize;
  const list = detailRows();
  if (!renderTable.sorted || renderTable.source !== list) { renderTable.sorted = [...list].sort(listOrder); renderTable.source = list; }
  const rs = renderTable.sorted.slice(start, start + pageSize);
  $('result-rows').innerHTML = rs.map(r => `<tr>
      <td><button type="button" class="row-name brand-row" data-id="${esc(r.id)}">${cueMarkup(r.series, {className: 'row-cue'})}<span>${esc(r.name || 'ไม่มีชื่อ')}</span></button><small>${esc(state.data.groups[r.group]?.th || '')}</small></td>
      <td class="num">${r.floors ? `<span class="data-number">${num(r.floors)}</span>` : '<span class="hint">ไม่ทราบ</span>'}</td>
      <td>${r.rent ? `<span class="data-number">${esc(rentText(r.rent))}</span>${r.rent.on ? '' : '<small>ไม่ระบุเดือน</small>'}` : r.legacyPrice ? `<span class="data-number">${esc(rentText(r.legacyPrice))}</span><small>ที่บันทึก (เดิม)</small>` : '<span class="hint">ไม่มีราคาประกาศ</span>'}</td>
      <td>${r.orgs.length ? esc(r.orgs[0].org.short) + (r.orgs.length > 1 ? `<small>+${num(r.orgs.length - 1)} องค์กร</small>` : '') : '<span class="hint">ไม่ระบุ</span>'}</td>
      <td>${areaCell(r)}</td>
      <td>${r.rail ? `${esc(r.rail.station.name)}<small class="data-number">${esc(meters(r.rail.m))}</small>` : '<span class="hint">ไม่มีในรัศมี 2 กม.</span>'}</td></tr>`).join('') ||
    '<tr><td colspan="6">ไม่พบสำนักงานตามตัวกรอง</td></tr>';
  $('page-label').textContent = list.length ? `${num(start + 1)}–${num(Math.min(start + pageSize, list.length))} / ${num(list.length)}` : '0 แห่ง';
  $('prev-page').disabled = state.page === 0;
  $('next-page').disabled = start + pageSize >= list.length;
  for (const b of $('result-rows').querySelectorAll('[data-id]')) b.onclick = () => { selectOffice(b.dataset.id); $('panel').scrollTop = 0; };
}

/* ---------- map ---------- */
function cameraPadding() {
  const height = $('map').clientHeight, panel = $('insights').getBoundingClientRect().height;
  const edge = Math.min(48, Math.max(12, (height - panel) / 6));
  const mapTop = $('map').getBoundingClientRect().top, toolbar = document.querySelector('.map-toolbar').getBoundingClientRect();
  const aha = $('map-aha'), legend = $('map-legend');
  const chromeTop = !aha.hidden && aha.offsetHeight ? aha.getBoundingClientRect().top : legend.offsetHeight ? legend.getBoundingClientRect().top : null;
  let bottom = chromeTop != null ? height - (chromeTop - mapTop) + 12 : panel + edge;
  if (mobilePortrait() && $('panel').classList.contains('is-open')) bottom = Math.max(bottom, Math.round($('panel').getBoundingClientRect().height) - (window.innerHeight - height - mapTop) + 8);
  return {top: Math.max(edge, toolbar.bottom - mapTop + 12), left: edge, right: edge, bottom: Math.min(height * 0.7, bottom)};
}

/** Padding for pitched fits: the legend is ignored (foreshortening already lifts the content). */
function pitchedPadding() {
  const mapTop = $('map').getBoundingClientRect().top, toolbar = document.querySelector('.map-toolbar').getBoundingClientRect();
  return {top: Math.round(toolbar.bottom - mapTop + 12), bottom: Math.round($('insights').getBoundingClientRect().height + 40), left: 24, right: 24};
}

function vertices(features) {
  const out = [];
  const walk = v => { if (typeof v[0] === 'number') out.push(v); else v.forEach(walk); };
  for (const f of features) walk(f.geometry.coordinates);
  return out;
}
/** Containment points of a record: its outline when loaded, else its bbox corners (the index has every bbox). */
function recordPoints(record) {
  if (record?.feature) return vertices([record.feature]);
  const b = recordBounds(record);
  return b ? [[b[0][0], b[0][1]], [b[1][0], b[0][1]], [b[1][0], b[1][1]], [b[0][0], b[1][1]]] : [];
}
/** LngLatBounds around [[w, s], [e, n]] boxes, or null. */
function boundsOf(boxes) {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const b of boxes) if (b) { w = Math.min(w, b[0][0]); s = Math.min(s, b[0][1]); e = Math.max(e, b[1][0]); n = Math.max(n, b[1][1]); }
  return Number.isFinite(w) ? new maplibregl.LngLatBounds([w, s], [e, n]) : null;
}
const countryBox = () => {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const p of state.index.provinces) if (p.bbox) { w = Math.min(w, p.bbox[0]); s = Math.min(s, p.bbox[1]); e = Math.max(e, p.bbox[2]); n = Math.max(n, p.bbox[3]); }
  return Number.isFinite(w) ? [[w, s], [e, n]] : [[97.34, 5.61], [105.64, 20.47]];
};

/** Frame one district or province (plan while the mobile sheet covers the map; 3D preset when it closes). */
function fitRecord(record, {maxZoom = 16, instant = false} = {}) {
  const bounds = boundsOf([recordBounds(record)]);
  if (!bounds) return;
  const wide = bounds.getNorth() - bounds.getSouth() > 0.3 || bounds.getEast() - bounds.getWest() > 0.3;
  const preset = sheetOpen() || wide ? 'plan' : cameraPreset();
  const pitched = preset !== 'plan' && !mobilePortrait();
  fitArea(state.map, bounds, {preset, padding: pitched ? pitchedPadding() : cameraPadding(), key: pitched ? $('map-legend') : null, feature: record.feature, maxZoom, minZoom: 5, animate: animate() && !instant, points: recordPoints(record), shift: mobilePortrait() ? -0.08 : null});
}

function fitCountry({instant = false} = {}) {
  fitPitched(state.map, boundsOf([countryBox()]), {preset: 'plan', padding: cameraPadding(), maxZoom: 7, minZoom: 4, animate: animate() && !instant});
}

function fitMap({instant = false} = {}) {
  if (!state.loaded) return;
  // A building or an office with a point: the building camera (two-point, zoomed to fit) — before the district it
  // was opened from. A station frames its radius; an office without a point its district.
  if (frameFocus({instant})) return;
  if (state.panel.mode === 'station') { fitStation(stationById(state.panel.id), {instant}); return; }
  if (state.panel.mode === 'office') {
    const r = rowById(state.panel.id), record = r?.area ? areaById(r.area) : r?.province ? provinceRecord(r.province) : null;
    if (record) { fitRecord(record, {maxZoom: 15, instant}); return; }
  }
  const area = openRecord();
  if (area) { fitRecord(area, {instant}); return; }
  // A spread Aha (no district stands out) frames the leading province's districts that hold rows.
  const spread = !state.focusIds.length && state.autoFocus && state.insight?.spread ? state.insight.homeAreaIds : [];
  const focus = (state.focusIds.length ? state.focusIds : spread).map(areaById).filter(Boolean);
  const province = $('province').value ? provinceRecord($('province').value) : null;
  if (!focus.length && !province) { fitCountry({instant}); return; }
  const b = boundsOf((focus.length ? focus : [province]).map(recordBounds));
  if (!b) return;
  const wide = b.getNorth() - b.getSouth() > 0.3 || b.getEast() - b.getWest() > 0.3;
  const preset = wide ? 'plan' : cameraPreset();
  const pitched = preset !== 'plan' && !mobilePortrait();
  const target = fitPitched(state.map, b, {preset, padding: pitched ? pitchedPadding() : cameraPadding(), maxZoom: 15, minZoom: 4.5, apply: false,
    points: focus.length ? focus.flatMap(recordPoints) : null, shift: mobilePortrait() && !wide ? -0.12 : null});
  if (!target) return;
  // A province is fitted whole: its เขต/อำเภอ are drawn at every zoom (province view), so no zoom floor is needed.
  if (animate() && !instant) state.map.easeTo({...target, duration: 650}); else state.map.jumpTo(target);
}

/**
 * Labels: the selection and the focus first (from AREA_MIN_ZOOM), then — once the map is close enough to read
 * them — the other districts of the scope with the most of the measure as quiet chips (bounded: fewer on a phone).
 * Each chip carries the value and a swatch of its ramp colour (the legend link).
 */
function areaLabelItems() {
  const m = state.areaModel;
  if (!m) return [];
  const u = unit(), zoom = state.map?.getZoom?.() ?? 12;
  // Below district zoom only the province view labels districts (its focus / selection; quiet chips need zoom ≥ 9).
  if (zoom < AREA_MIN_ZOOM && !$('province').value) return [];
  const focus = new Set(state.selectedArea ? [state.selectedArea] : state.focusIds);
  const quietOK = zoom >= 9;
  const rent = u.id === 'rent';
  // The chips of the subdistricts stand for their district (js/sublevel.js).
  const pool = m.areas.filter(a => (rent ? a.value != null : a.value > 0) && !(state.subLevel && a.id === state.selectedArea));
  const byRank = (a, b) => b.value - a.value || b.count - a.count;
  // Navigating (a district, station, building or office is open): the frames on screen keep their label first,
  // so the neighbouring เขต/อำเภอ is one click away (refreshed on moveend).
  const navigating = Boolean(state.selectedArea) || ['building', 'office', 'station'].includes(state.panel.mode);
  const near = navigating && quietOK ? pool.filter(a => !focus.has(a.id) && state.labelView.has(a.id)).sort(byRank).slice(0, mobilePortrait() ? 4 : 16) : [];
  const nearIds = new Set(near.map(a => a.id));
  const quietLimit = !quietOK ? 0 : focus.size ? (mobilePortrait() ? 0 : 12) : (mobilePortrait() ? 10 : 30);
  const others = quietLimit ? pool.filter(a => !focus.has(a.id) && !nearIds.has(a.id)).sort(byRank).slice(0, quietLimit) : [];
  const ordered = [...pool.filter(a => focus.has(a.id)), ...near, ...others];
  return ordered.map(a => ({id: a.id, name: a.name, value: rent ? `฿${num(Math.round(a.value))}` : num(a.value), state: a.state, quiet: focus.size > 0 && !focus.has(a.id),
    selected: a.id === state.selectedArea, center: navigating && state.labelView.has(a.id) ? state.labelView.get(a.id) : a.label, swatch: a.fill || '',
    title: rent ? `${areaWord(a.province)}${a.name} · ค่ากลางค่าเช่าที่ประกาศ ${num(Math.round(a.value))} ${u.one} · ${num(a.rentN)} ราคา · ${num(a.count)} แห่ง`
      : `${areaWord(a.province)}${a.name} · ${num(a.value)} ${u.one}${a.rentN >= RENT_MIN_N ? ` · ค่าเช่ากลาง ${num(Math.round(a.rentMedian))} บาท/ตร.ม./เดือน · ${num(a.rentN)} ราคา` : ''}`}));
}

/**
 * Frames on screen and a visible anchor for each (after every camera move): its own label point when that is
 * on screen, else the grid point over the free part of the map that lies in the frame and is nearest its label
 * point. A neighbour whose centre is off screen still gets a label where it is visible.
 */
function refreshLabelView() {
  const map = state.map, m = state.areaModel;
  if (!map || !m || !state.index) return;
  state.locateArea ||= areaLocator(state.index);
  const el = map.getContainer(), w = el.clientWidth, h = el.clientHeight, zoom = map.getZoom();
  const top = 56, bottom = Math.min(h * 0.45, labelBottomSpace() + 8), left = 16, right = w - 16;
  // A label never sits on the building being looked at (its chip is ~140 × 30 px round its anchor).
  const avoid = buildingScreenBox();
  const onBuilding = q => avoid && q.x > avoid.minX - 70 && q.x < avoid.maxX + 70 && q.y > avoid.minY - 18 && q.y < avoid.maxY + 18;
  const free = q => q.x >= left && q.x <= right && q.y >= top && q.y <= h - bottom && !onBuilding(q);
  const best = new Map();
  if (zoom >= AREA_MIN_ZOOM) {
    const vb = map.getBounds(), W = vb.getWest(), E = vb.getEast(), S = vb.getSouth(), N = vb.getNorth();
    for (const a of m.areas) {
      if (!a.count || !Array.isArray(a.label)) continue;
      const [x, y] = a.label;
      if (x < W || x > E || y < S || y > N) continue;
      if (free(map.project(a.label))) best.set(a.id, {center: a.label, d: 0});
    }
    const cols = 9, rows = 6;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const sx = left + ((i + 0.5) / cols) * (right - left), sy = top + ((j + 0.5) / rows) * (h - bottom - top);
      if (onBuilding({x: sx, y: sy})) continue;
      const ll = map.unproject([sx, sy]).toArray();
      const id = state.locateArea(ll);
      const a = id && best.get(id)?.d !== 0 ? areaById(id) : null;
      if (!a) continue;
      const lp = Array.isArray(a.label) ? map.project(a.label) : {x: sx, y: sy};
      const d = Math.hypot(lp.x - sx, lp.y - sy);
      if (!best.has(id) || d < best.get(id).d) best.set(id, {center: ll, d});
    }
  }
  const bucket = `${zoom >= AREA_MIN_ZOOM ? 1 : 0}${zoom >= 9 ? 1 : 0}`;
  const key = `${bucket}|${[...best].map(([id, b]) => `${id}:${b.center.map(v => v.toFixed(5)).join(',')}`).sort().join('|')}`;
  if (key === refreshLabelView.key) return;
  refreshLabelView.key = key;
  state.labelView = new Map([...best].map(([id, b]) => [id, b.center]));
  state.labels?.update(state.showAreas ? areaLabelItems() : [], {visible: state.showAreas});
  state.provinceLabels?.layout();
  // The district chips moved: the office names (placed a frame later, reading the chips as blockers) follow.
  state.officeLabels?.layout();
}
/** Screen box of the building being looked at (null when none is known or no building view is open). */
function buildingScreenBox() {
  if (!state.map || !twoPoint()) return null;
  const shape = focusShape();
  return shape.features.length ? screenBounds(state.map, shape.points) : null;
}
function scheduleLabelView() {
  clearTimeout(scheduleLabelView.timer);
  scheduleLabelView.timer = setTimeout(() => { if (state.loaded) { syncMapFocus(); refreshLabelView(); ensureFramesInView(); renderLegend(); } }, 60);
}

/**
 * National scale: the AUTOMATIC focus quiets the map only while one of its districts is on screen. Panned or
 * zoomed to another part of the country, the map fills every loaded frame (the panel keeps the Aha); a
 * user-chosen focus, a selected district or a station never releases.
 */
function mapFocusIds() {
  if (focusMode() !== 'auto' || !state.map || !state.loaded) return state.focusIds;
  const b = state.map.getBounds(), w = b.getWest(), e = b.getEast(), s = b.getSouth(), n = b.getNorth();
  const onScreen = state.focusIds.some(id => { const box = areaById(id)?.bbox; return Array.isArray(box) && !(box[2] < w || box[0] > e || box[3] < s || box[1] > n); });
  return onScreen ? state.focusIds : [];
}
/** After a camera move: re-apply the area layers only when the released/kept focus flips. */
function syncMapFocus() {
  const key = mapFocusIds().join(',');
  if (key !== syncMapFocus.key) updateSpatialLayers();
}

/** Provinces whose building units the massing regions need: the selection's, plus the province under each region. */
function massingProvinces(regions) {
  const codes = new Set(wantedProvinces());
  if (state.panel.mode === 'building') for (const r of state.buildingSel?.rows || []) if (r.province) codes.add(r.province);
  if (state.provincesGeo?.features?.length) {
    state.locateProvince ||= provinceLocator(state.provincesGeo);
    for (const ring of regions) {
      let x = 0, y = 0;
      for (const [lon, lat] of ring) { x += lon; y += lat; }
      const code = ring.length ? state.locateProvince([x / ring.length, y / ring.length]) : '';
      if (code) codes.add(code);
    }
  }
  return [...codes].filter(Boolean);
}

/** A small square (lon/lat ring) around a point: the massing region of an office or a station. */
function squareAround(lon, lat, metres = 250) {
  const dy = metres / 110574, dx = metres / (111320 * Math.cos((lat * Math.PI) / 180));
  return [[lon - dx, lat - dy], [lon + dx, lat - dy], [lon + dx, lat + dy], [lon - dx, lat + dy], [lon - dx, lat - dy]];
}

/**
 * Massing focus regions: around the open building, the open office's point, the open station, else the selected
 * district, else the focus. A building view keeps its building (and a ring of neighbours) in the focus tier.
 */
function massingRegions() {
  if (state.panel.mode === 'building' && state.buildingSel?.footprint?.bbox) {
    const [w, s, e, n] = state.buildingSel.footprint.bbox, lat = (s + n) / 2;
    const half = Math.max((e - w) * 111320 * Math.cos((lat * Math.PI) / 180), (n - s) * 110574) / 2;
    return [squareAround((w + e) / 2, lat, Math.max(300, half + 150))];
  }
  if (state.panel.mode === 'station') {
    const st = stationById(state.panel.id);
    if (st) return [squareAround(st.lon, st.lat, STATION_RADIUS_M + 200)];
  }
  if (state.panel.mode === 'office') {
    const r = rowById(state.panel.id);
    if (hasPoint(r)) return [squareAround(r.longitude, r.latitude, officeReach(r.id))];
    const a = r?.area ? areaById(r.area) : null;
    if (a?.feature) return outerRings(a.feature);
  }
  // The subdistricts of an open district carry its colours: no building stands over them until the reader comes closer (js/sublevel.js).
  if (!state.selectedSub && subs.coloured()) return [];
  const records = state.selectedArea ? [openRecord()] : state.focusIds.map(areaById);
  return records.map(a => a?.feature).filter(Boolean).flatMap(outerRings);
}

function updateSpatialLayers() {
  if (!state.loaded) return;
  state.lit?.update();
  // Terrain mode reads the land at hilly sites — also round a building or office being looked at (Hotel 0.3.0 rule
  // show buildings on the terrain): the building camera and the x-ray stand on the drawn ground (js/shell/camera.js).
  state.terrain?.setEnabled(state.view3d && state.budget.terrain);
  const code = $('province').value, u = unit();
  const pm = state.provinceLayers?.update({rows: provinceScopeRows(), selectedCode: code, visible: true, metric: state.metric}) || null;
  state.provinceModel = pm;
  const focusIds = mapFocusIds();
  syncMapFocus.key = focusIds.join(',');
  state.areaLayers?.update({model: state.areaModel, selectedId: state.selectedArea, focusIds, outlineFocus: true, visible: state.showAreas, provinceCode: code, openId: state.subLevel ? state.selectedArea : ''});
  subs.draw({level: state.subLevel, selected: state.selectedSub, visible: state.showAreas, chips: ['area', 'sub'].includes(state.panel.mode)});
  state.labels?.update(state.showAreas ? areaLabelItems() : [], {visible: state.showAreas});
  // Province chips after the district chips: they keep clear of them (installAreaLabels `avoid`), so they lay out second.
  state.provinceLabels?.update(pm ? pm.provinces.filter(p => (u.id === 'rent' ? p.value != null : p.value > 0) || (p.code === code && p.value != null)).sort((a, b) => (b.code === code) - (a.code === code) || b.value - a.value)
    .map(p => ({id: p.code, name: p.name, value: u.id === 'rent' ? `฿${num(Math.round(p.value))}` : num(p.value), state: p.state, quiet: Boolean(code) && p.code !== code, selected: p.code === code, center: p.label, swatch: p.fill || '',
      title: u.id === 'rent' ? `${p.name} · ค่ากลางค่าเช่าที่ประกาศ ${num(Math.round(p.value))} ${u.one} · ${num(p.rentN)} ราคา · ${num(p.count)} แห่ง` : `${p.name} · ${num(p.value)} ${u.one}`})) : [], {visible: true});
  renderLegend();
  const st = state.panel.mode === 'station' ? stationById(state.panel.id) : null;
  state.stations?.select(st ? st.id : '', STATION_RADIUS_M);
  const target = twoPoint() ? focusTarget() : null;
  const anchorPoints = target ? [target.anchor] : st ? [[st.lon, st.lat]]
    : (state.selectedArea ? [openRecord()] : state.focusIds.map(areaById)).filter(Boolean).map(r => r.label).filter(Array.isArray);
  const anchors = anchorPoints.length ? anchorPoints : [state.map.getCenter().toArray()];
  const regions = massingRegions();
  // The buildings of a CityMETER unit replace OSM there; wait for the provinces' unit files (small) so the focus is
  // shaped once, from the right source. A file that fails leaves the area on OSM.
  const codes = massingProvinces(regions);
  state.buildingUnits?.ensureMany(codes);
  if (!state.buildingUnits || codes.every(c => state.buildingUnits.settled(c))) {
    const zones = state.buildingUnits?.zonesFor(regions) || [];
    // Which office region this request reads (widenOfficeReach acts only on a result of the office's own region).
    const r = state.panel.mode === 'office' ? rowById(state.panel.id) : null;
    state.massingFor = hasPoint(r) ? `office:${r.id}:${officeReach(r.id)}` : '';
    state.massing?.update({regions, hosts: litRings(), anchors, zones, venues: venuePoints(), enabled: true, city: state.view3d, zoom: state.map.getZoom(), latitude: state.map.getCenter().lat})?.catch(e => console.warn('Massing', e));
  }
  applyJoin();
  state.pins?.layout();
}

/** Below district zoom: the เขต/อำเภอ of the selected จังหวัด under a point ('' outside it or without a filter). */
function provinceViewArea(point) {
  const code = $('province').value;
  if (!code || !state.showAreas) return '';
  const id = state.areaLayers?.hitTest(point) || '';
  return id && areaById(id)?.province === code ? id : '';
}
/** The province frame under a point (its code, or ''). Quiet frames (opacity 0) still answer the query. */
function provinceAt(point) {
  const layers = ['province-fill'].filter(id => state.map.getLayer(id));
  const f = layers.length ? state.map.queryRenderedFeatures(point, {layers})[0] : null;
  return f ? String(f.id ?? f.properties?.id) : '';
}

/** What a building under the pointer would open (null: nothing → the click falls through): its one office, else the building. */
function buildingTarget(point) {
  const b = state.massing?.hitTest(point);
  if (!b || !state.join) return null;
  const key = state.join.keyOfPiece.get(b.id);
  if (!key) return null;
  const rows = buildingRows(key);
  if (!rows.length) return null;
  return rows.length === 1 ? {kind: 'office', id: rows[0].id} : {kind: 'building', key};
}

/**
 * One click handler, in priority order: focus pin → the building being looked at (x-ray: frame it again) → a focus
 * building (its one office or its list; every way in frames the building) → a station → province (country zoom) →
 * district. A click on another เขต/อำเภอ moves there at any zoom from AREA_MIN_ZOOM; a click inside the selected one
 * changes nothing (pan and tilt freely).
 */
/** The places whose buildings are coloured: those that pass the filters, while none is open. The grey buildings leave them out. */
const litPlaces = v => (focusTarget() ? [] : (state.selectedArea ? state.rows : state.scopeRows).filter(r => r.longitude >= v.west && r.longitude <= v.east && r.latitude >= v.south && r.latitude <= v.north && hasPoint(r)).map(r => ({id: r.id, lon: r.longitude, lat: r.latitude, province: r.province, points: r.site?.points})));
const litRings = () => state.lit?.rings() || [];
function onMapClick(e) {
  const point = e.point;
  const r = state.pins?.hitTest(point);
  if (r) { selectOffice(r.id, {fly: false, showPopup: true, fromPin: true}); return; }
  // The building being looked at is drawn over every other building (x-ray): a tap on it frames it again.
  if (state.xray?.hitTest([point.x, point.y]) && frameFocus()) return;
  if (state.lit?.at(point)) return;                       // a coloured building opens its own place
  const hit = buildingTarget(point);
  if (hit?.kind === 'office') { selectOffice(hit.id, {fly: false, showPopup: true, fromPin: true}); return; }
  if (hit?.kind === 'building') { selectBuilding(hit.key); return; }
  const station = state.stations?.hitTest(point);
  if (station) { selectStation(station); return; }
  // A subdistrict of the open district: a press inside the open one changes nothing.
  const sub = subs.hitTest(point);
  if (sub) { if (sub !== state.selectedSub) selectSub(sub, {fromMap: true}); return; }
  if (belowAreaZoom()) {
    // Province view: a เขต/อำเภอ of the selected จังหวัด; anywhere else a province frame (another จังหวัด).
    const area = provinceViewArea(point);
    if (area) { if (area !== state.selectedArea) selectArea(area, {fromMap: true}); return; }
    const code = provinceAt(point);
    if (code && code !== $('province').value) selectProvince(code);
    return;
  }
  if (!state.showAreas) return;
  const id = state.areaLayers?.hitTest(point) || '';
  if (id && id !== state.selectedArea) selectArea(id, {fromMap: true});
}

/** Pointer feedback (one query per frame): pointer over anything clickable, outline on another district. */
function onMapMove(e) {
  onMapMove.point = e.point;
  if (onMapMove.frame) return;
  onMapMove.frame = requestAnimationFrame(() => {
    onMapMove.frame = 0;
    const map = state.map, p = onMapMove.point;
    if (!map || !state.loaded || !p) return;
    const pinRow = state.pins?.hitTest(p) || null;
    // An office under a fine pointer opens its card (icon chips); leaving it closes the card.
    state.officeLabels?.hover(pinRow);
    let over = Boolean(pinRow) || Boolean(state.xray?.hitTest([p.x, p.y])) || Boolean(buildingTarget(p)) || Boolean(state.stations?.hitTest(p));
    let area = '';
    if (!over && belowAreaZoom()) {
      const inProvince = provinceViewArea(p);
      if (inProvince) area = inProvince === state.selectedArea ? '' : inProvince;
      else { const code = provinceAt(p); over = Boolean(code) && code !== $('province').value; }
    } else if (!over && state.showAreas && map.getZoom() >= AREA_MIN_ZOOM) {
      area = state.areaLayers?.hitTest(p) || '';
      if (area === state.selectedArea) area = '';
    }
    state.areaLayers?.hover(area);
    const sub = over ? '' : subs.hitTest(p);
    over = over || Boolean(area) || (Boolean(sub) && sub !== state.selectedSub);
    map.getCanvas().style.cursor = over ? 'pointer' : '';
  });
}

function installSpatialLayers() {
  const map = state.map;
  state.loaded = true;
  state.parts.follow(state.map);
  // MapLibre 5.6.2 throws in its tile cover when the pitched building camera zooms out through 13–14 (js/shell/maplibre-guard.js).
  guardRetainedTiles(map, maplibregl.getVersion?.());
  // After a programmatic ease on terrain MapLibre 5.6.2 stops clamping the centre to the ground (js/shell/maplibre-guard.js).
  guardElevationFreeze(map, maplibregl.getVersion?.());
  const palette = basemapPalette(theme());
  state.provinceLayers = state.provincesGeo?.features?.length ? installProvinceLayers(map, state.provincesGeo) : null;
  state.areaLayers = installAreaLayers(map, {areas: state.frames.areas()});
  // The subdistricts of the open district over it, under the roads and the district outlines (js/sublevel.js); a press on one is read by onMapClick.
  try { subs.install(map, {container: $('map'), beforeId: firstLineLayerId(map), lineBeforeId: AREA_LAYERS.outline, onPick: code => selectSub(code, {fromMap: true}), onColours: () => updateSpatialLayers()}); }
  catch (e) { console.warn('Subdistricts unavailable', e); }
  // While nothing is open, the places of a close view stand in their buildings (js/shell/lit-places.js); the grey ones leave them out.
  try { state.lit = installLitPlaces(map, {places: litPlaces, fetchJSON, scene: LOOK, beforeId: MASSING_BEFORE, onChange: () => updateSpatialLayers(), onSelect: ({id}) => selectOffice(id, {fly: false, showPopup: true, fromPin: true})}); }
  catch (e) { state.lit = null; console.warn('Place buildings unavailable', e); }
  state.massing = installMassing(map, {
    beforeId: MASSING_BEFORE,
    // The open building is drawn in the data colour (LDS map.activeLayer), read from the theme.
    colors: {quiet: palette.massingQuiet, focus: palette.massingFocus, ground: palette.ground, venue: cssVar('--map-active-layer') || undefined},
    tileUrl: t => (state.tileTemplate ? state.tileTemplate.replace('{z}', t.z).replace('{x}', t.x).replace('{y}', t.y) : ''),
    // CityMETER Building V4 inside CityMETER units (js/shell/building-units.js); credited in the attribution while drawn.
    cmTileUrl, cmAttribution: CM_ATTRIBUTION,
    // A phone shapes the focus buildings round the camera only (js/shell/maplibre-guard.js#mapBudget).
    budget: state.budget.level === 'full' ? null : state.budget,
    onResult: result => {
      state.massingReadFor = state.massingFor; // a result is always the latest request's (stale ones are dropped)
      const status = $('map-status');
      status.dataset.massing = `${result.features || 0}`;
      status.dataset.cmBuildings = `${result.cm?.kept || 0}`;
      state.buildingSources = {osm: result.osm || 0, cm: result.cm?.kept || 0};
      applyJoin();
      renderLegend();
    },
  });
  // The building being looked at, drawn over every other building and over road names (below place labels and pins).
  try { state.xray = installVenueXray(map, {beforeId: VENUE_XRAY_BEFORE, colors: xrayColors()}); }
  catch (e) { state.xray = null; console.warn('Building x-ray unavailable', e); }
  // Rail stations (CityMETER · Transit): quiet, clickable context under the pins.
  try { state.stations = installStationLayer(map, state.data.stations); }
  catch (e) { state.stations = null; console.warn('Station layer unavailable', e); }
  state.pins = installBranchPins(map, $('map'), {
    reservedBottom: bottomSpace,
    onSelect: r => selectOffice(r.id, {fly: false, showPopup: true, fromPin: true}),
    onHover: (r, el) => state.officeLabels?.hover(r, el),
    // Icon + number (owner 2026-11-01: icons instead of long text); the sentence stays in the title.
    onLayout: stats => renderMapStatus(stats),
  });
  // Terrain mode at hilly sites (js/shell/terrain.js): 3D ground + hillshade; the district fill switches off at site scale.
  try {
    state.terrain = installTerrain(map, {beforeId: 'water', colors: terrainColors(), onChange: active => {
      setFillSwitchZoom(map, active ? TERRAIN.minZoom : FILL_MAX_ZOOM);
      subs.fillTo(active ? TERRAIN.minZoom : FILL_MAX_ZOOM);
      state.terrainActive = active;
      renderLegend();
      state.labels?.layout();
      onGroundChange();
    }, onLoaded: onGroundChange, site: () => (twoPoint() ? focusTarget()?.anchor || null : null), pool: state.budget.terrainPool});
    state.terrain.setEnabled(state.view3d && state.budget.terrain);
  } catch (e) { state.terrain = null; console.warn('Terrain unavailable', e); }
  state.officeLabels = installOfficeLabels(map, $('map'), {
    onSelect: r => selectOffice(r.id, {fly: false, showPopup: true, fromPin: true}),
    bounds: () => state.pins?.bounds?.() || {left: 0, top: 0, right: map.getContainer().clientWidth, bottom: map.getContainer().clientHeight, exclusions: []},
    // 0.3.2: in the building view a name never sits on the building being looked at (as the district chips).
    avoid: () => { const b = buildingScreenBox(); return [...subs.boxes(), ...(b ? [{left: b.minX - 4, right: b.maxX + 4, top: b.minY - 4, bottom: b.maxY + 4}] : [])]; },
    radius: (r, zoom) => (zoom >= DETAIL_MIN_ZOOM ? Math.max(4, Math.min(20, pinRadius(r, zoom))) : pinRadius(r, zoom)),
    isPhone: mobilePortrait,
    finePointer: () => matchMedia('(hover: hover) and (pointer: fine)').matches,
    num, priceText,
    groupName: r => state.data.groups[r.group]?.short || state.data.groups[r.group]?.th || '',
    // Place words a label may drop (the map already shows the place): the province in Thai and English.
    placesOf: r => { const p = provinceByCode(r.province); return [p?.th, p?.en, ...(r.province === 'BKK' ? ['กรุงเทพฯ', 'กรุงเทพ', 'Bangkok'] : [])].filter(Boolean); },
  });
  updatePins();
  updateSpatialLayers();
  if (!state.initialCameraDone) {
    state.initialCameraDone = true;
    // A map started again after a lost context returns to where the reader was (a building view is framed anew).
    const resume = state.resumeView; state.resumeView = null;
    const r = state.panel.mode === 'office' ? rowById(state.panel.id) : null;
    // A deep link to an office with a point opens on its building (a 90 m box until the tiles arrive); a station on its radius.
    if (twoPoint()) frameFocus({instant: true});
    else if (resume) state.map.jumpTo(resume);
    else if (state.panel.mode === 'station') fitStation(stationById(state.panel.id), {instant: true});
    else if (r && (r.area || r.province)) fitRecord(r.area ? areaById(r.area) : provinceRecord(r.province), {maxZoom: 15, instant: true});
    else fitMap({instant: true});
    state.lastPreset = cameraPreset();
  }
  scheduleLabelView();
}

/**
 * The attribution (OpenStreetMap / OpenMapTiles / CityMETER) must stay readable: its live height — expanded on
 * load, compact after the first drag — becomes --attrib-height, which keeps the phone dock above it while it is open.
 * Folded to its (i) button (`is-attrib-compact`, 0.3.5) the phone dock drops to the tray and leaves the button its corner.
 */
function trackAttribution(map) {
  const panel = map.getContainer().closest('.map-panel');
  const el = map.getContainer().querySelector('.maplibregl-ctrl-attrib');
  if (!panel || !el) return null;
  const set = () => {
    panel.style.setProperty('--attrib-height', `${Math.ceil(el.getBoundingClientRect().height) + 10}px`);
    panel.classList.toggle('is-attrib-compact', el.classList.contains('maplibregl-compact') && !el.classList.contains('maplibregl-compact-show'));
  };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(set) : null;
  observer?.observe(el);
  if (typeof MutationObserver === 'function') new MutationObserver(set).observe(el, {attributes: true, attributeFilter: ['class']});
  set();
  return observer;
}

/**
 * Ramp tick labels on the ramp's actual width (the phone dock narrows it): a label that would touch the one before it
 * steps aside; the highest value keeps its tick and the one before it steps aside instead (js/scales.js#rampTicks
 * already spaces them for the narrowest ramp; this is the safety net for fonts and widths it cannot know).
 */
function spaceTicks(root) {
  for (const ramp of root?.querySelectorAll('.ramp-ticks') || []) {
    const ticks = [...ramp.querySelectorAll('.ramp-tick')];
    ticks.forEach(t => t.classList.remove('is-crowded'));
    if (ticks.length < 3 || !ramp.offsetWidth) continue;
    const shown = [ticks[0]];
    for (const t of ticks.slice(1)) {
      const last = t === ticks.at(-1);
      while (shown.length > 1 && shown.at(-1).getBoundingClientRect().right + 4 > t.getBoundingClientRect().left) {
        if (!last) break;
        shown.pop().classList.add('is-crowded');
      }
      if (shown.at(-1).getBoundingClientRect().right + 4 > t.getBoundingClientRect().left && !last) { t.classList.add('is-crowded'); continue; }
      shown.push(t);
    }
  }
}

/** The legend's height changes with the measure switch and the ramp (--legend-height); its ticks are spaced again on resize. */
function trackLegend() {
  const panel = document.querySelector('.map-panel'), el = $('map-legend');
  if (!panel || !el) return null;
  const set = () => { panel.style.setProperty('--legend-height', `${Math.ceil(el.offsetParent ? el.getBoundingClientRect().height : 0)}px`); spaceTicks(el); };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(set) : null;
  observer?.observe(el);
  set();
  return observer;
}

/**
 * The parts that bound the free box of the building view (js/app.js#visibleBox) can change size after a frame — the
 * legend re-rendered for the new zoom, the trays, the phone sheet: once the camera is still, frame the building again
 * in the box it now has (refitOnNewBox; never re-entered from a fit's own jumps, never after a user camera move).
 */
function watchFreeBox() {
  if (typeof ResizeObserver !== 'function') return null;
  let timer = 0;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!state.loaded || !state.map) return;
      if (state.map.isMoving()) { state.map.once('moveend', later); return; }
      refitOnNewBox();
    }, 150);
  };
  const observer = new ResizeObserver(later);
  for (const el of [$('map'), $('map-legend'), $('insights'), $('results'), $('map-aha'), $('panel')]) if (el) observer.observe(el);
  return observer;
}

/** Thai labels for the map's own controls. */
const MAP_LOCALE = {
  'Map.Title': 'แผนที่สำนักงาน', 'NavigationControl.ZoomIn': 'ซูมเข้า', 'NavigationControl.ZoomOut': 'ซูมออก',
  'NavigationControl.ResetBearing': 'หมุนกลับทิศเหนือ (ลากเพื่อหมุนหรือเอียง)', 'Popup.Close': 'ปิด', 'AttributionControl.ToggleAttribution': 'แสดงหรือซ่อนที่มาของแผนที่',
};

function initMap() {
  if (!window.maplibregl) throw new Error('Map library is unavailable');
  try {
    state.mapTheme = theme();
    // What this device's map may hold (a phone: a lighter canvas, fewer cached tiles, focus buildings round the camera).
    state.budget = mapBudget();
    state.map = new maplibregl.Map({container: 'map', pixelRatio: budgetPixelRatio(state.budget), maxTileCacheZoomLevels: state.budget.cacheZoomLevels, center: BANGKOK.center, zoom: BANGKOK.zoom, pitch: 0, maxPitch: 85, attributionControl: {compact: true}, locale: MAP_LOCALE, style: buildMapStyle(state.mapTheme)});
    state.map.addControl(new maplibregl.NavigationControl({showCompass: true, visualizePitch: true}), 'top-right');
    state.attribObserver = trackAttribution(state.map);
    state.legendObserver ||= trackLegend();
    document.fonts?.ready?.then(() => spaceTicks($('map-legend')));
    state.freeBoxObserver ||= watchFreeBox();
    state.labels = installAreaLabels(state.map, $('map'), {className: 'neighborhood-label', hostId: 'area-labels', hostLabel: 'เขต/อำเภอบนแผนที่', minZoom: PROVINCE_VIEW_MIN_ZOOM, avoid: SUB_CHIPS, verb: 'กดเพื่อสำรวจพื้นที่', onSelect: id => selectArea(id, {fromMap: true}), reservedBottom: labelBottomSpace, maxLabels: 40});
    state.provinceLabels = installAreaLabels(state.map, $('map'), {className: 'province-label', hostId: 'province-labels', hostLabel: 'จังหวัดบนแผนที่', minZoom: 0, maxZoom: PROVINCE_LABEL_MAX_ZOOM, verb: 'กดเพื่อดูจังหวัด', detailZoomClass: false, onSelect: code => selectProvince(code), reservedBottom: labelBottomSpace, maxLabels: 77, avoid: `.neighborhood-label:not([hidden]), ${SUB_CHIPS}`});
    state.map.on('zoomend', () => { if (state.loaded) renderLegend(); });
    // Coalesced: a camera fit jumps the map many times in one task; labels and frame loading follow the last position.
    state.map.on('moveend', scheduleLabelView);
    state.map.on('mouseout', () => { state.areaLayers?.hover(''); });
    state.map.on('style.load', installSpatialLayers);
    state.map.on('click', onMapClick);
    state.map.on('mousemove', onMapMove);
    // A camera move started by the user (drag, pinch, wheel, keys): a building found later never moves the camera again.
    state.map.on('movestart', e => { if (e.originalEvent) state.userCamera = true; });
    // tiltWhenNear: any new move calls the pending tilt off; a pitch gesture makes the pitch the reader's.
    state.map.on('movestart', () => clearTimeout(state.tiltTimer));
    state.map.on('pitchstart', e => { if (e.originalEvent) state.readerPitch = true; });
    state.map.on('moveend', tiltWhenNear);
    for (const type of ['wheel', 'touchend', 'pointerup', 'dblclick']) state.map.getCanvasContainer().addEventListener(type, () => { state.readerMovedAt = Date.now(); }, {passive: true});
    state.map.on('error', e => { watchBasemap.error(e); console.warn('Map resource', e.error?.message || e); });
    state.map.on('sourcedata', watchBasemap.data);
    // A lost WebGL context leaves an empty map: start a new one in the same place (js/shell/maplibre-guard.js#watchContext).
    state.contextWatch = watchContext(state.map, () => restartMap('context-lost'));
    $('map').dataset.budget = state.budget.level;
    fetch(TILEJSON_URL).then(r => r.json()).then(j => { state.tileTemplate = j.tiles?.[0] || ''; if (state.loaded) updateSpatialLayers(); }).catch(e => { partial('basemap'); console.warn('TileJSON', e); });
  } catch (e) {
    dropMap();
    throw e;
  }
}

/** Take the map down (a failed start, a lost context): observers, labels, layers, then the map itself. */
function dropMap() {
  state.loaded = false; state.initialCameraDone = false;
  for (const cleanup of [() => state.contextWatch?.(), () => state.attribObserver?.disconnect(), () => state.labels?.dispose(), () => state.provinceLabels?.dispose(), disposeSpatial, () => state.map?.remove()]) { try { cleanup(); } catch (err) { console.warn('Map cleanup', err); } }
  state.map = null; state.labels = null; state.provinceLabels = null; state.provinceModel = null; state.contextWatch = null; state.attribObserver = null;
  watchBasemap.reset();
}

/**
 * The basemap's own tiles (roads, water, the buildings of both tiers): when they fail and none has arrived, the page
 * says so (`basemap` in PARTIAL) instead of showing pins on an empty ground; the first tile that arrives takes it back.
 */
const watchBasemap = {
  errors: 0, loaded: false, told: false,
  reset() { this.errors = 0; this.loaded = false; },
  error: e => {
    const w = watchBasemap;
    if (w.loaded || e?.sourceId !== 'openmaptiles') return;
    if (++w.errors >= 3 && !w.told) { w.told = true; partial('basemap'); trouble('basemap-tiles'); }
  },
  data: e => {
    const w = watchBasemap;
    if (w.loaded || e?.sourceId !== 'openmaptiles' || !e.tile || e.tile.state !== 'loaded') return;
    w.loaded = true;
    if (w.told) { w.told = false; window.dispatchEvent(new CustomEvent('citymeter:partial', {detail: {id: 'basemap', resolved: true}})); }
  },
};
/** Tell the launch script the map was in trouble (it keeps the last few for a report and turns the tab lean). */
function trouble(kind, note = '') { window.dispatchEvent(new CustomEvent('citymeter:map-trouble', {detail: {kind, note}})); }

/**
 * A new map in place of one that lost its context (a phone under memory pressure): the launch script marks the tab
 * lean first, so the new map starts with the lighter budget; the camera returns to where it was. Twice at most — a
 * third loss shows the map's own failure card with its button.
 */
function restartMap(reason) {
  if (!state.map) return;
  const view = {center: state.map.getCenter(), zoom: state.map.getZoom(), pitch: state.map.getPitch(), bearing: state.map.getBearing()};
  state.mapRestarts = (state.mapRestarts || 0) + 1;
  trouble(reason, `restart ${state.mapRestarts}`);
  dropMap();
  if (state.mapRestarts > 2) {
    const el = $('map-failure');
    el.hidden = false;
    el.innerHTML = '<p>แผนที่หยุดแสดงผล ข้อมูล ตาราง และกราฟยังใช้งานได้</p><button type="button" class="btn">เปิดแผนที่อีกครั้ง</button>';
    el.querySelector('button').onclick = event => { event.target.disabled = true; state.mapRestarts = 0; startMap(); };
    return;
  }
  state.resumeView = view;
  startMap();
}

async function startMap() {
  const el = $('map-failure');
  // The places in view are framed on their exact points: they come while the map's own code does.
  const near = lookInto();
  try { await loadMapLibrary(); await forParts(near); el.hidden = true; initMap(); }
  catch (e) {
    el.hidden = false;
    el.innerHTML = `<p>โหลดแผนที่ไม่สำเร็จ ข้อมูล ตาราง และกราฟยังใช้งานได้</p><p class="hint">${esc(mapTrouble(e))}</p><button type="button" class="btn">ลองโหลดแผนที่ใหม่</button>`;
    el.querySelector('button').onclick = event => { event.target.disabled = true; startMap(); };
    console.warn(e);
  }
}

/**
 * The building view is 3D (owner 2026-11-02: always show 3D building masses in two-point perspective): an office
 * or a building chosen on the flat map turns the map 3D, as the 3D button does (the caller updates the layers and
 * frames the building). Returns true when it switched.
 */
function ensure3d() {
  if (state.view3d) return false;
  state.view3d = true;
  $('toggle-3d').setAttribute('aria-pressed', 'true');
  renderLegend();
  return true;
}

/**
 * A phone's plan view turns 3D where the buildings are (owner 2026-11-11 20:38: panning across Phuket shows no 3D buildings).
 * Under the open sheet an area or a station is framed flat; the reader who then zoomed to building level saw the
 * buildings from straight above with the 3D button on. Once the map has rested 220 ms after the reader's own move (a
 * move of the page's own that follows a newly opened subject does not count), at
 * the zoom where the focus buildings are drawn (the map budget's, 14 without one), a flat camera takes the 3D preset,
 * as the 3D button does; a tilt the reader's next gesture leaves nearly flat is finished after that gesture. Never
 * against the reader: a pitch set by hand (readerPitch) stands until another subject is opened or the 3D button is
 * pressed.
 */
const TILT_ZOOM = 14, FLAT_PITCH = 20;
function tiltWhenNear(e) {
  clearTimeout(state.tiltTimer);
  if (e?.originalEvent) state.readerMovedAt = Date.now();
  // A wheel zoom and a fling end on a move of the map's own, after the reader's hand has left: the reader's last touch
  // of the map (readerMoved) counts for 2.5 s.
  if (state.readerPitch || Date.now() - (state.readerMovedAt || 0) > 2500) return;
  state.tiltTimer = setTimeout(() => {
    const map = state.map;
    if (!map || state.readerPitch || !state.view3d || !mobilePortrait() || twoPoint() || map.isMoving()) return;
    if (map.getZoom() < (state.budget?.focusZoom || TILT_ZOOM)) return;
    // flat, or left nearly flat by a gesture that cut a camera move short; a building's own frame (twoPoint) is not touched
    if (map.getPitch() >= FLAT_PITCH) return;
    applyPreset(map, cameraPreset(), {animate: animate(), duration: 600});
    state.lastPreset = cameraPreset();
  }, 220);
}

function toggle3d() {
  state.view3d = !state.view3d;
  state.readerPitch = false;
  $('toggle-3d').setAttribute('aria-pressed', String(state.view3d));
  renderLegend();
  updateSpatialLayers();
  if (state.map) {
    // A building being looked at is framed again (two-point in 3D, the same box flat in 2D).
    if (!frameFocus()) applyPreset(state.map, cameraPreset(), {animate: animate()});
    state.lastPreset = cameraPreset();
  }
  saveURL();
}

/* ---------- mobile sheet ---------- */
/**
 * How tall the phone sheet stands (0.7.0, owner 2026-11-11 20:38: too little map space remains visible): 'peek' for a stay, a
 * building, a station or an area — the card's head alone, so the map keeps most of the screen — 'half' for the
 * overview (56 %, as before) and 'full' when the reader opens it. styles.css reads #panel[data-sheet]; the building
 * camera frames again in the strip the sheet leaves (watchFreeBox).
 */
const restSheet = () => (state.panel.mode === 'overview' ? 'half' : 'peek');
function setSheet(next) {
  const panel = $('panel'), grip = $('sheet-grip');
  if (!grip || panel.dataset.sheet === next) return;
  const full = next === 'full', words = full ? 'ย่อแผ่นข้อมูล' : 'ขยายแผ่นข้อมูล';
  panel.dataset.sheet = next;
  grip.setAttribute('aria-expanded', String(full));
  grip.title = words;
  const label = grip.querySelector('.sr-only');
  if (label) label.textContent = words;
  if (!full) panel.scrollTop = 0;
}
const toggleSheet = () => setSheet($('panel').dataset.sheet === 'full' ? restSheet() : 'full');
/** A swipe on the sheet's bar: up opens the sheet whole, down brings it back to its resting height, down again closes it. */
function installSheetSwipe() {
  const bar = $('sheet-bar'), grip = $('sheet-grip');
  if (!bar || !grip) return;
  let startY = null, pointer = null, swipedAt = 0;
  bar.addEventListener('pointerdown', e => { if (!e.target.closest('#sheet-back, #close-mobile-panel')) { startY = e.clientY; pointer = e.pointerId; } });
  const end = e => {
    if (startY === null || e.pointerId !== pointer) return;
    const dy = e.clientY - startY;
    startY = null;
    if (Math.abs(dy) < 28) return; // a tap: the grip's own click
    swipedAt = Date.now();
    if (dy < 0) setSheet('full');
    else if ($('panel').dataset.sheet === 'full') setSheet(restSheet());
    else closeMobilePanel();
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', () => { startY = null; });
  // The click a browser sends after a swipe that ended on the grip is not a second command.
  grip.addEventListener('click', () => { if (Date.now() - swipedAt > 350) toggleSheet(); });
}
/**
 * Open the phone sheet. A building being looked at is framed again in the strip above it (`frame: false` when the
 * caller frames right after, so the camera moves once).
 */
function openMobilePanel({frame = true} = {}) {
  if (!mobilePortrait()) return;
  const wasOpen = $('panel').classList.contains('is-open');
  $('panel').classList.add('is-open');
  $('mobile-panel').setAttribute('aria-expanded', 'true');
  $('map-aha').hidden = true;
  if (frame && !wasOpen && state.loaded && twoPoint()) frameFocus();
}
function closeMobilePanel() {
  const wasOpen = $('panel').classList.contains('is-open');
  $('panel').classList.remove('is-open');
  $('mobile-panel').setAttribute('aria-expanded', 'false');
  if (mobilePortrait()) {
    $('mobile-panel').focus({preventScroll: true});
    if (state.panel.mode === 'overview') renderPanel();
    else if (wasOpen && state.loaded && ['area', 'sub'].includes(state.panel.mode)) { const a = openRecord(); if (a) fitRecord(a); }
    // The building fills the larger map again.
    else if (wasOpen && state.loaded && twoPoint()) frameFocus();
    updateSpatialLayers();
  }
}

/* ---------- data loading ---------- */
function validFeatureCollection(value) {
  if (value?.type !== 'FeatureCollection' || !Array.isArray(value.features)) return false;
  const position = p => Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
  const ring = r => Array.isArray(r) && r.length >= 4 && r.every(position);
  const polygon = p => Array.isArray(p) && p.length > 0 && p.every(ring);
  return value.features.every(f => {
    const g = f?.geometry, id = f?.id ?? f?.properties?.id;
    return f?.type === 'Feature' && (typeof id === 'string' || typeof id === 'number') && (g?.type === 'Polygon' ? polygon(g.coordinates) : g?.type === 'MultiPolygon' && g.coordinates.every(polygon));
  });
}

async function fetchJSON(resource, {timeout = 20000} = {}) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeout);
  try {
    const r = await fetch(resource, {signal: controller.signal, cache: 'no-cache'});
    if (!r.ok) { const e = new Error('โหลดข้อมูลไม่สำเร็จ'); e.status = r.status; throw e; }
    return await r.json();
  } catch (e) { e.resource = resource; e.phase = 'data'; throw e; }
  finally { clearTimeout(timer); }
}

/** Replace a select's options after its first (empty) one. */
function setOptions(id, items) {
  const s = $(id), keep = s.value;
  while (s.options.length > 1) s.remove(1);
  for (const [value, label] of items) { const o = document.createElement('option'); o.value = value; o.textContent = label; s.append(o); }
  s.value = [...s.options].some(o => o.value === keep) ? keep : '';
}

/** Option labels carry their record counts (the dataset is one population: counted once at start). */
function refreshOptionCounts() {
  const groups = new Map(), evidence = new Map(), provinces = new Map(), orgs = new Map(), sizes = new Map();
  let noOrg = 0;
  for (const r of state.data.rows) {
    groups.set(r.groupId, (groups.get(r.groupId) || 0) + 1);
    evidence.set(r.evidenceId, (evidence.get(r.evidenceId) || 0) + 1);
    if (r.province) provinces.set(r.province, (provinces.get(r.province) || 0) + 1);
    if (r.orgs.length) for (const o of r.orgs) orgs.set(o.org.id, (orgs.get(o.org.id) || 0) + 1); else noOrg++;
    if (r.size) sizes.set(r.size, (sizes.get(r.size) || 0) + 1);
  }
  setOptions('group', state.data.groups.map(g => [g.id, `${g.th} (${num(groups.get(g.id) || 0)})`]));
  setOptions('ev', state.data.evidence.map(e => [e.id, `${e.th} (${num(evidence.get(e.id) || 0)})`]));
  setOptions('size', SIZE_BANDS.map(b => [b.id, `${b.th} (${num(sizes.get(b.id) || 0)})`]));
  setOptions('province', [...provinceList()].sort((a, b) => COLLATOR.compare(a.th, b.th)).map(p => [p.code, `${p.th} (${num(provinces.get(p.code) || 0)})`]));
  setOptions('org', [...[...state.data.orgs].filter(o => orgs.get(o.id)).sort((a, b) => (orgs.get(b.id) || 0) - (orgs.get(a.id) || 0) || COLLATOR.compare(a.short, b.short))
    .map(o => [o.id, `${o.short} (${num(orgs.get(o.id) || 0)})`]), ['none', `ไม่ระบุองค์กร (${num(noOrg)})`]]);
  $('category-items').innerHTML = state.data.groups.map(g => `<span>${cueMarkup(g.series)}${esc(g.th)}</span>`).join('');
  // The closed key shows the shapes themselves (owner 2026-11-01: symbols before words).
  $('category-cues').innerHTML = state.data.groups.map(g => cueMarkup(g.series)).join('');
}

function restoreFromURL() {
  const p = nav.read();
  for (const f of FIELDS) if (p.has(f)) { const v = f === 'province' ? provinceCodeFrom(p.get(f)) : p.get(f); if (f === 'search' || [...($(f).options || [])].some(o => o.value === v)) $(f).value = v; }
  if (['areas', 'mix', 'orgs'].includes(p.get('view'))) state.view = p.get('view');
  if (p.get('metric') === 'rent') state.metric = 'rent';
  state.t = p.get('t') && parseTime(p.get('t')) ? p.get('t') : '';
  if (p.get('area') && areaById(p.get('area'))) state.selectedArea = p.get('area');
  // A subdistrict names its district by its code; whether there is one is known once the outlines are read (openLevel).
  const sub = p.get('sub') || '';
  if (/^\d{6}$/.test(sub) && areaById(districtOfCode(sub))) { state.selectedArea = districtOfCode(sub); state.selectedSub = sub; }
  const areas = p.get('areas') || '';
  if (areas === 'all') { state.autoFocus = false; state.focusAreaIds = []; }
  else state.focusAreaIds = [...new Set(areas.split(','))].filter(id => areaById(id)).slice(0, 3);
  state.view3d = p.get('view3d') !== '0';
  if (state.selectedArea) state.panel = {mode: 'area', id: state.selectedArea};
  if (state.selectedSub) state.panel = {mode: 'sub', id: state.selectedSub};
  const station = stationById(p.get('station'));
  if (station) { state.selectedArea = ''; state.panel = {mode: 'station', id: station.id}; }
  const office = p.get('office') && rowById(p.get('office'));
  if (office) state.panel = {mode: 'office', id: office.id};
}

/** Browser back / forward (citymeter-shell): show the level the restored address names. */
function restoreFromHistory() {
  for (const f of FIELDS) $(f).value = '';
  Object.assign(state, {view: 'areas', metric: 'count', selectedArea: '', selectedSub: '', focusAreaIds: [], autoFocus: true, panel: overviewPanel(), history: [], buildingSel: null, t: ''});
  restoreFromURL();
  if (waitFor(openOf()[0], restoreFromHistory, openOf()[1])) return;
  $('toggle-3d').setAttribute('aria-pressed', String(state.view3d));
  update({fit: true});
}

function wireEvents() {
  let timer;
  for (const f of FIELDS) $(f).addEventListener(f === 'search' ? 'input' : 'change', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.focusAreaIds = [];
      state.history = [];
      if (f === 'province') state.selectedArea = '';
      state.panel = state.selectedArea ? {mode: 'area', id: state.selectedArea} : overviewPanel();
      update({fit: true});
    }, f === 'search' ? 450 : 0);
  });
  $('filters').addEventListener('reset', () => setTimeout(resetToOverview, 0));
  // Measure switch (radio group): click, or arrow keys between the two options.
  const metrics = [...document.querySelectorAll('[data-metric]')];
  metrics.forEach((b, i) => {
    b.onclick = () => setMetric(b.dataset.metric);
    b.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const next = metrics[(i + 1) % metrics.length];
      next.focus(); setMetric(next.dataset.metric);
    });
  });
  $('panel-view').addEventListener('click', onPanelAction);
  $('filter-chips').addEventListener('click', onPanelAction);
  $('map-aha').addEventListener('click', onPanelAction);
  $('crumbs').addEventListener('click', onPanelAction);

  const tabs = [...document.querySelectorAll('[data-view]')];
  tabs.forEach((b, i) => {
    b.onclick = () => { state.view = b.dataset.view; drawChart(); saveURL(); };
    b.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[j].focus(); tabs[j].click();
    });
  });

  $('fit-map').onclick = () => { if (state.map) fitMap(); };
  // ทั้งประเทศ = the whole country with every district filled: no province filter, no focus (?areas=all).
  $('country-map').onclick = () => {
    $('province').value = '';
    state.autoFocus = false; state.focusAreaIds = []; state.selectedArea = '';
    state.panel = overviewPanel(); state.history = [];
    update({fit: true});
    announce('ทั้งประเทศ · ทุกพื้นที่');
  };
  $('toggle-3d').onclick = toggle3d;
  $('toggle-neighborhoods').onclick = () => { state.showAreas = !state.showAreas; $('toggle-neighborhoods').setAttribute('aria-pressed', String(state.showAreas)); updateSpatialLayers(); };
  $('mobile-panel').onclick = () => { $('panel').classList.contains('is-open') ? closeMobilePanel() : openMobilePanel(); };
  $('close-mobile-panel').onclick = closeMobilePanel;
  $('sheet-back').onclick = goBack;
  installSheetSwipe();
  document.querySelector('.skip').onclick = () => { openMobilePanel(); $('dataset-title').focus(); };
  $('toggle-insights').onclick = () => openInsights($('insight-content').hidden);
  if (typeof ResizeObserver === 'function') new ResizeObserver(syncBottomPanel).observe($('insights')); else window.addEventListener('resize', syncBottomPanel);
  $('open-table').onclick = () => { $('results').hidden = false; if (renderTable.stale) renderTable(); closeMobilePanel(); $('toggle-table').focus(); };
  $('toggle-table').onclick = () => { $('results').hidden = true; $('open-table').focus(); };
  $('prev-page').onclick = () => { state.page--; renderTable(); };
  $('next-page').onclick = () => { state.page++; renderTable(); };
  $('theme').onchange = applyTheme;
  const colorMedia = matchMedia('(prefers-color-scheme: dark)');
  const onColorChange = () => { if ($('theme').value === 'auto') applyTheme(); };
  if (colorMedia.addEventListener) colorMedia.addEventListener('change', onColorChange); else colorMedia.addListener(onColorChange);
  matchMedia('(max-width: 760px) and (orientation: portrait)').addEventListener?.('change', () => { if (!mobilePortrait()) $('panel').classList.remove('is-open'); renderPanel(); });
}

/**
 * A part of the data that did not load is said on the page (citymeter-shell 0.6.0, js/shell/launch.js
 * `citymeter:partial`): what is missing and what that does to the result on screen, with a reload that keeps the
 * address. The words live here, by file: [Thai name, Thai effect, English name, English effect].
 */
const PARTIAL = {
  'data/provinces.geojson': ['กรอบจังหวัด', 'แผนที่ไม่แสดงขอบจังหวัด', 'Province outlines', 'The map shows no province outlines'],
  'parts': ['จุดละเอียดและแหล่งข้อมูลของบางจังหวัด', 'จุดของจังหวัดนั้นอาจคลาดได้ราวหนึ่งกิโลเมตร ชื่อและจำนวนยังใช้ได้', 'Exact points and sources of some provinces', 'Points there may be off by about a kilometre; names and counts still hold'],
  'frames': ['เส้นขอบเขต/อำเภอ', 'บางจังหวัดไม่แสดงเส้นขอบเขต/อำเภอบนแผนที่', 'District outlines', 'Some provinces show no district outlines on the map'],
  'subareas': ['ขอบเขตแขวง/ตำบล', 'หน้านี้แสดงได้ถึงระดับเขต/อำเภอ ตัวเลขของเขต/อำเภอยังครบ', 'Subdistrict outlines', 'The page goes down to districts only; the figures of a district are complete'],
  'units': ['รูปอาคารของ CityMETER', 'อาคารบางจังหวัดแสดงจากแผนที่ฐานแทนชุดอาคารของ CityMETER', 'CityMETER building shapes', 'Buildings in some provinces come from the basemap instead of the CityMETER set'],
  'data/office-logos.json': ['โลโก้อาคาร', 'สำนักงานแสดงด้วยชื่ออย่างเดียว ไม่มีโลโก้', 'Building logos', 'Offices are shown by name only, without logos'],
  'basemap': ['แผนที่ฐาน', 'ถนน แหล่งน้ำ และอาคารพื้นหลังอาจไม่แสดง ข้อมูลในแผงและตารางยังใช้ได้', 'Basemap', 'Roads, water and background buildings may be missing; the panel and the table still work'],
};
function partial(key) {
  const words = PARTIAL[key];
  if (!words || typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('citymeter:partial', {detail: {id: key, label: words[0], effect: words[1], labelEn: words[2], effectEn: words[3]}}));
}

async function init() {
  try {
    const [rowsJSON, indexJSON, provincesJSON, logosJSON] = await Promise.all([
      fetchJSON('data/offices.json', {timeout: 30000}),
      fetchJSON('data/area-index.json', {timeout: 30000}),
      fetchJSON('data/provinces.geojson', {timeout: 30000}).catch(e => { partial('data/provinces.geojson'); console.warn('Province frames unavailable', e); return null; }),
      // Building logos (0.6.0): optional; without them every office reads by its name alone.
      fetchJSON('data/office-logos.json', {timeout: 30000}).catch(e => { partial('data/office-logos.json'); console.warn('Building logos unavailable', e); return null; }),
    ]);
    setOfficeLogos(decodeOfficeLogos(logosJSON));
    if (!Array.isArray(indexJSON?.provinces) || !indexJSON.provinces.length || !Array.isArray(indexJSON?.areas?.id)) {
      const e = new Error('Invalid area index'); e.resource = 'data/area-index.json'; e.phase = 'data-schema'; throw e;
    }
    setProvinces(indexJSON.provinces);
    state.index = buildAreaIndex(indexJSON);
    state.provincesGeo = validFeatureCollection(provincesJSON) ? provincesJSON : {type: 'FeatureCollection', features: []};
    state.raw = rowsJSON;
    state.parts = openParts(state.raw, {fetchJSON, onChange: onParts, onError: e => { partial('parts'); console.warn('Part of the register unavailable', e?.message || e); }});
    state.data = decodeDataset(rowsJSON, state.index);
    registerDataNames({index: state.index, raw: rowsJSON});
    state.stationById = new Map(state.data.stations.map(s => [s.id, s]));
    if (state.data.dropped) console.warn('Rows outside the area index', state.data.dropped);
    state.rowById = new Map(state.data.rows.map(r => [r.id, r]));
    state.frames = createFrameStore({index: state.index, fetchJSON, version: RELEASE, onLoad: onFramesLoaded,
      onError: (code, e) => { partial('frames'); console.warn('Province outlines unavailable', code, e); $('map-status').dataset.framesError = code; }});
    // Buildings per area (owner 2026-11-01, point 3): which อปท./เขต draw CityMETER Building V4 (js/shell/building-units.js).
    state.buildingUnits = createBuildingUnitStore({fetchJSON, version: RELEASE, onLoad: () => { if (state.loaded) updateSpatialLayers(); },
      onError: (code, e) => { partial('units'); console.warn('Building units unavailable', code, e); if (state.loaded) updateSpatialLayers(); }});
    state.buildingUnits.loadIndex();

    refreshOptionCounts();
    restoreFromURL();
    $('toggle-3d').setAttribute('aria-pressed', String(state.view3d));
    try { $('theme').value = localStorage.getItem(THEME_KEY) || 'auto'; } catch {}
    applyTheme();
    wireEvents();
    // A name typed opens what it names (js/shell/finder.js; the names of this page: js/find.js).
    state.finder = installFinder({register: FIND, context: () => ({data: state.data, index: state.index}), rows: text => filterRows(state.data.rows, {...values(), search: text}).length, unit: 'แห่ง'});
    // A neighbourhood of this kind lies over the view: every shop it counts is on the map, whatever the page put in focus by itself.
    watchZone(() => { update(); });
    // A link to a place opens on its exact point: its part is waited for a moment, never longer.
    if (openOf().some(x => x.length)) await forParts(state.parts.need(partsOf(...openOf())));
    // A link to a district or a subdistrict waits a moment for the outlines of its province, so the page opens on it.
    if (state.selectedArea) await Promise.race([subs.ensure(state.selectedArea), new Promise(resolve => setTimeout(resolve, OUTLINES_WAIT_MS))]);
    onOutlines.ready = true;
    update();
    if (state.panel.mode !== 'overview') openMobilePanel();
    state.started = true;
    window.dispatchEvent(new CustomEvent('citymeter:ready'));
    startMap();
  } catch (e) {
    window.dispatchEvent(new CustomEvent('citymeter:load-error', {detail: {message: 'โหลดข้อมูลสำนักงานไม่สำเร็จ กรุณาลองอีกครั้ง', resource: e.resource, status: e.status, phase: e.phase || 'startup', diagnostic: e.message}}));
    console.error(e);
  }
}

// Developer hook for live tuning in a browser console (not an API; may change without notice).
window.__citymeter = {state, get map() { return state.map; }, update, fitMap, updateSpatialLayers, applyPreset: (name, opts) => state.map && applyPreset(state.map, name, opts), fitPitched: (b, opts) => state.map && fitPitched(state.map, b, opts), cameraPadding, visibleBox, focusTarget: () => focusTarget(), focusShape: () => focusShape(), frameFocus, selectOffice, selectStation, selectBuilding, buildingRows, setMetric, buildMapStyle};

init();
