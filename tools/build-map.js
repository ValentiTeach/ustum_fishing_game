#!/usr/bin/env node
/*
 * Будує піксельні маски для мапи світу й мапи України: js/worldmap.js.
 *   node tools/build-map.js <тека-з-world-atlas>
 * Дані: Natural Earth (суспільне надбання) у форматі TopoJSON з пакета world-atlas (ISC).
 * Маска: 0 — вода, 1 — суходіл, 2 — Україна. Рядки стиснені RLE: «значення + довжина у base36», через кому.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const dir = process.argv[2] || path.join(__dirname, '..', 'node_modules', 'world-atlas');
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

/* ---------- TopoJSON → кільця координат ---------- */
function decodeArcs(topo) {
  const { scale, translate } = topo.transform;
  return topo.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; });
  });
}
function ring(arcs, r) {
  const out = [];
  for (const i of r) {
    const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
    for (let k = 0; k < a.length; k++) if (!(out.length && k === 0)) out.push(a[k]);
  }
  return out;
}
function rings(arcs, g) {
  if (g.type === 'Polygon') return g.arcs.map((r) => ring(arcs, r));
  if (g.type === 'MultiPolygon') return g.arcs.flatMap((p) => p.map((r) => ring(arcs, r)));
  if (g.type === 'GeometryCollection') return g.geometries.flatMap((x) => rings(arcs, x));
  return [];
}

/* ---------- растеризація рядками (парно-непарне правило) ---------- */
function raster(view, layers) {
  const { w, h, lon0, lon1, lat0, lat1 } = view;
  const m = new Uint8Array(w * h);
  for (const { rs, v } of layers) {
    for (let y = 0; y < h; y++) {
      const lat = lat0 - ((y + 0.5) / h) * (lat0 - lat1);
      const xs = [];
      for (const r of rs) for (let i = 0; i < r.length - 1; i++) {
        const [x1, y1] = r[i], [x2, y2] = r[i + 1];
        if ((y1 <= lat) === (y2 <= lat)) continue;
        if (Math.abs(x2 - x1) > 180) continue; // ребро через антимеридіан
        const lon = x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1);
        xs.push(((lon - lon0) / (lon1 - lon0)) * w);
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x < Math.min(w, Math.ceil(xs[k + 1] - 0.5)); x++) m[y * w + x] = v;
      }
    }
  }
  return m;
}
function rle(m, w, h) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    const runs = [];
    let v = m[y * w], n = 0;
    for (let x = 0; x < w; x++) {
      const c = m[y * w + x];
      if (c === v) n++;
      else { runs.push(v + n.toString(36)); v = c; n = 1; }
    }
    runs.push(v + n.toString(36));
    rows.push(runs.join(','));
  }
  return rows.join('|');
}

const land = read('land-50m.json'), countries = read('countries-50m.json');
const landRings = rings(decodeArcs(land), land.objects.land);
const cArcs = decodeArcs(countries);
const ua = countries.objects.countries.geometries.find((g) => String(g.id) === '804');
let uaRings = rings(cArcs, ua);
// Крим — Україна: якщо в наборі даних півострів не віднесено до України, додаємо його обрис
const CRIMEA = [[33.6, 46.15], [32.5, 45.45], [33.55, 44.45], [34.4, 44.42], [35.35, 44.95], [36.65, 45.4], [35.9, 45.55], [35.0, 45.65], [34.6, 46.1], [33.6, 46.15]];
const inUA = (lon, lat) => {
  let inside = false;
  for (const r of uaRings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const crimeaAdded = !inUA(34.1, 45.2);
if (crimeaAdded) uaRings = uaRings.concat([CRIMEA]);

const WORLD = { w: 300, h: 112, lon0: -180, lon1: 180, lat0: 78, lat1: -56.4 };
const UA = { w: 196, h: 92, lon0: 21.6, lon1: 41.2, lat0: 52.9, lat1: 43.7 };
const wm = raster(WORLD, [{ rs: landRings, v: 1 }]);
// Україна на мапі світу — окремим кольором
const uaOnWorld = raster(WORLD, [{ rs: uaRings, v: 2 }]);
for (let i = 0; i < wm.length; i++) if (uaOnWorld[i] === 2) wm[i] = 2;
const um = raster(UA, [{ rs: landRings, v: 1 }]);
const uaZoom = raster(UA, [{ rs: uaRings, v: 2 }]);
for (let i = 0; i < um.length; i++) if (uaZoom[i] === 2) um[i] = 2;

const out = `/* Згенеровано tools/build-map.js з даних Natural Earth (суспільне надбання, через world-atlas, ISC). Не редагувати вручну. */
(function () {
  'use strict';
  const G = window.G;
  G.WMAP = ${JSON.stringify(Object.assign({}, WORLD, { rows: rle(wm, WORLD.w, WORLD.h) }))};
  G.UAMAP = ${JSON.stringify(Object.assign({}, UA, { rows: rle(um, UA.w, UA.h) }))};
})();
`;
fs.writeFileSync(path.join(__dirname, '..', 'js', 'worldmap.js'), out);
console.log('OK js/worldmap.js', (out.length / 1024).toFixed(1) + ' KB', crimeaAdded ? '(Крим додано до обрису України)' : '(Крим уже в обрисі України)');
