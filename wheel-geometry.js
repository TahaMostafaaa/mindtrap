// wheel-geometry.js — Pure-JS geometry for the Mind Wheel.
// Extracted from wheel.jsx so the rule engine can run in Node (tests) without
// pulling in SVG/React components. Loadable in browser (window globals) and
// Node (ESM exports).

const SECTORS = [
  { id: 'logic',    name: 'Logic',    center: -90, sub: 'Reason' },
  { id: 'illusion', name: 'Illusion', center:   0, sub: 'Mirage' },
  { id: 'fear',     name: 'Fear',     center:  90, sub: 'Dread'  },
  { id: 'memory',   name: 'Memory',   center: 180, sub: 'Echo'   },
];

const CELLS_PER_SECTOR = 6;
const LEVELS = 6;
const SECTOR_DEG = 90;
const CELL_DEG = SECTOR_DEG / CELLS_PER_SECTOR;

// Geometry — chosen to match the reference image proportions
const VB = 1254;
const CX = VB / 2, CY = VB / 2;
const CORE_R = 145;     // outer Mind Core edge
const OUTER_R = 480;    // outer edge of playable cells (inner edge of decorative band)
const BAND_R = 575;     // outer edge of decorative band (inner edge of frame)
const FRAME_R = 600;    // outer edge of gold frame
const FRAME_THICK = 14;
const RING_STEP = (OUTER_R - CORE_R) / LEVELS;

function pt(r, deg) {
  const rad = deg * Math.PI / 180;
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
}

function annularSector(r1, r2, a1, a2) {
  const [x1, y1] = pt(r1, a1);
  const [x2, y2] = pt(r2, a1);
  const [x3, y3] = pt(r2, a2);
  const [x4, y4] = pt(r1, a2);
  const large = (a2 - a1) > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)}
          L ${x2.toFixed(2)} ${y2.toFixed(2)}
          A ${r2} ${r2} 0 ${large} 1 ${x3.toFixed(2)} ${y3.toFixed(2)}
          L ${x4.toFixed(2)} ${y4.toFixed(2)}
          A ${r1} ${r1} 0 ${large} 0 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

function buildCells() {
  const cells = [];
  for (const s of SECTORS) {
    const start = s.center - SECTOR_DEG / 2;
    for (let lvl = 0; lvl < LEVELS; lvl++) {
      const r1 = CORE_R + lvl * RING_STEP;
      const r2 = CORE_R + (lvl + 1) * RING_STEP;
      for (let i = 0; i < CELLS_PER_SECTOR; i++) {
        const a1 = start + i * CELL_DEG;
        const a2 = a1 + CELL_DEG;
        const mid_r = (r1 + r2) / 2;
        const mid_a = (a1 + a2) / 2;
        const [mx, my] = pt(mid_r, mid_a);
        cells.push({
          id: `${s.id}-${lvl}-${i}`,
          sector: s.id, level: lvl, angular: i,
          path: annularSector(r1, r2, a1, a2),
          cx: mx, cy: my,
          r1, r2, a1, a2,
        });
      }
    }
  }
  return cells;
}
const ALL_CELLS = buildCells();
const CELL_BY_ID = Object.fromEntries(ALL_CELLS.map(c => [c.id, c]));

function neighborsOf(cellId) {
  const c = CELL_BY_ID[cellId];
  if (!c) return [];
  const out = [];
  for (const dl of [-1, 0, 1]) for (const da of [-1, 0, 1]) {
    if (dl === 0 && da === 0) continue;
    const nl = c.level + dl;
    const na = c.angular + da;
    if (nl < 0 || nl >= LEVELS) continue;
    if (na < 0 || na >= CELLS_PER_SECTOR) continue;
    out.push(`${c.sector}-${nl}-${na}`);
  }
  return out;
}

function changeMoodTarget(cellId, direction) {
  const c = CELL_BY_ID[cellId];
  if (!c) return null;
  const order = ['logic', 'illusion', 'fear', 'memory'];
  const idx = order.indexOf(c.sector);
  const next = direction === 'cw' ? order[(idx + 1) % 4] : order[(idx + 3) % 4];
  return `${next}-${c.level}-${c.angular}`;
}

const __G_GEO = typeof window !== 'undefined' ? window : globalThis;
Object.assign(__G_GEO, {
  SECTORS, CELLS_PER_SECTOR, LEVELS, SECTOR_DEG, CELL_DEG,
  VB, CX, CY, CORE_R, OUTER_R, BAND_R, FRAME_R, FRAME_THICK, RING_STEP,
  pt, annularSector, buildCells, ALL_CELLS, CELL_BY_ID, neighborsOf, changeMoodTarget,
});

export {
  SECTORS, CELLS_PER_SECTOR, LEVELS, SECTOR_DEG, CELL_DEG,
  VB, CX, CY, CORE_R, OUTER_R, BAND_R, FRAME_R, FRAME_THICK, RING_STEP,
  pt, annularSector, buildCells, ALL_CELLS, CELL_BY_ID, neighborsOf, changeMoodTarget,
};
