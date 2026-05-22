// wheel.jsx — Pure SVG Mind Wheel (matches the reference art)
// No raster image — every element is drawn with paths/gradients/filters.
//
// Geometry constants (SECTORS, CELLS_PER_SECTOR, LEVELS, ALL_CELLS,
// CELL_BY_ID, neighborsOf, changeMoodTarget, pt, annularSector, etc.)
// are loaded from wheel-geometry.js into window globals before this
// file is processed by Babel.

// ─────────────────────────────────────────────────────────────
// EMBLEMS / GLYPHS (also used on cards)
// ─────────────────────────────────────────────────────────────
function BrainPath() {
  return (
    <g>
      <path d="M 0 -50 C -20 -55, -45 -45, -55 -25 C -65 -5, -60 15, -50 25 C -55 35, -45 50, -25 50 C -10 50, 0 40, 0 30 L 0 -50 Z" />
      <path d="M 0 -50 C 20 -55, 45 -45, 55 -25 C 65 -5, 60 15, 50 25 C 55 35, 45 50, 25 50 C 10 50, 0 40, 0 30" />
      <path d="M -30 -30 C -20 -25, -15 -10, -25 0 C -35 10, -30 25, -20 30" opacity="0.7" />
      <path d="M 30 -30 C 20 -25, 15 -10, 25 0 C 35 10, 30 25, 20 30" opacity="0.7" />
      <path d="M -45 -10 C -35 -5, -30 5, -38 15" opacity="0.5" />
      <path d="M 45 -10 C 35 -5, 30 5, 38 15" opacity="0.5" />
      <path d="M 0 30 L 0 55 M -8 50 L 8 50" opacity="0.6" />
    </g>
  );
}
function EyeIcon({ color }) {
  return (
    <g stroke={color} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M -22 0 Q 0 -16 22 0 Q 0 16 -22 0 Z" />
      <circle cx="0" cy="0" r="7" />
      <circle cx="0" cy="0" r="3" fill={color} stroke="none" />
    </g>
  );
}
function SkullFlameIcon({ color }) {
  return (
    <g stroke={color} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M -15 -2 C -15 -16, 15 -16, 15 -2 L 15 8 L 10 8 L 10 14 L -10 14 L -10 8 L -15 8 Z" />
      <circle cx="-6" cy="-2" r="2.5" fill={color} stroke="none" />
      <circle cx="6" cy="-2" r="2.5" fill={color} stroke="none" />
      <path d="M -3 6 L 0 9 L 3 6" />
      <path d="M -14 -14 C -18 -22, -14 -28, -10 -22" />
      <path d="M 14 -14 C 18 -22, 14 -28, 10 -22" />
      <path d="M 0 -16 C -2 -24, 2 -28, 4 -22" />
    </g>
  );
}
function TreeIcon({ color }) {
  return (
    <g stroke={color} fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M 0 14 L 0 -4" />
      <circle cx="0" cy="-10" r="14" opacity="0.6" />
      <path d="M 0 -4 C -8 -8, -14 -12, -16 -18" />
      <path d="M 0 -4 C 8 -8, 14 -12, 16 -18" />
      <path d="M 0 -4 C -4 -10, -6 -14, -4 -22" />
      <path d="M 0 -4 C 4 -10, 6 -14, 4 -22" />
      <path d="M 0 -4 C 0 -10, 0 -16, 0 -22" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────
// PAINTED MOTIFS — drawn in the outer decorative band of each sector
// ─────────────────────────────────────────────────────────────

// LOGIC — alchemical / scientific schematics
function LogicMotifs() {
  // Place 3 diagram groups in the upper decorative band
  // Band center angle = -90° (top), arc spans approximately ±45° in the band
  const bandMidR = (OUTER_R + BAND_R) / 2;  // ~530
  // 3 positions along the top arc
  const positions = [
    { angle: -135, scale: 0.9 },  // upper-left
    { angle: -90,  scale: 0   },  // top center hidden behind label
    { angle: -45,  scale: 0.9 },  // upper-right
  ];
  // Additional small diagrams between them
  const extras = [
    { angle: -115, scale: 0.55 },
    { angle: -65,  scale: 0.55 },
  ];

  return (
    <g className="logic-motifs" pointerEvents="none">
      {positions.filter(p => p.scale > 0).map((p, i) => {
        const [x, y] = pt(bandMidR, p.angle);
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${p.scale})`}>
            {i === 0 && <LogicOrrery />}
            {i === 1 && <LogicHexagram />}
          </g>
        );
      })}
      {extras.map((p, i) => {
        const [x, y] = pt(bandMidR, p.angle);
        return (
          <g key={`x${i}`} transform={`translate(${x} ${y}) scale(${p.scale})`}>
            <LogicSmallDiagram seed={i} />
          </g>
        );
      })}
      {/* Connecting filament lines (schematic look) */}
      <LogicConnectors />
    </g>
  );
}

function LogicOrrery() {
  return (
    <g stroke="var(--mood-logic-glow)" fill="none" strokeWidth="1.2"
       style={{filter: 'drop-shadow(0 0 4px var(--mood-logic-glow))', opacity: 0.85}}>
      <circle cx="0" cy="0" r="42" opacity="0.6" />
      <circle cx="0" cy="0" r="32" opacity="0.7" strokeDasharray="2 2" />
      <circle cx="0" cy="0" r="22" opacity="0.8" />
      <circle cx="0" cy="0" r="10" opacity="0.9" />
      {/* planets */}
      <circle cx="28" cy="-15" r="3.5" fill="currentColor" stroke="none" />
      <circle cx="-18" cy="20" r="2.5" fill="currentColor" stroke="none" />
      <circle cx="0" cy="-32" r="2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="6" r="1.5" fill="currentColor" stroke="none" />
      {/* center sun */}
      <circle cx="0" cy="0" r="4" fill="currentColor" stroke="none" />
      {/* outer compass marks */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map(a => {
        const rad = a * Math.PI / 180;
        const x1 = 42 * Math.cos(rad), y1 = 42 * Math.sin(rad);
        const x2 = 48 * Math.cos(rad), y2 = 48 * Math.sin(rad);
        return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} opacity="0.8" />;
      })}
      {/* axis lines */}
      <line x1="-48" y1="0" x2="48" y2="0" opacity="0.4" strokeWidth="0.6" />
      <line x1="0" y1="-48" x2="0" y2="48" opacity="0.4" strokeWidth="0.6" />
    </g>
  );
}

function LogicHexagram() {
  return (
    <g stroke="var(--mood-logic-glow)" fill="none" strokeWidth="1.2"
       style={{filter: 'drop-shadow(0 0 4px var(--mood-logic-glow))', opacity: 0.85}}>
      <circle cx="0" cy="0" r="40" opacity="0.6" />
      <circle cx="0" cy="0" r="32" opacity="0.4" strokeDasharray="2 3" />
      {/* hexagram: two triangles */}
      <polygon points="0,-30 26,15 -26,15" />
      <polygon points="0,30 26,-15 -26,-15" opacity="0.8" />
      <circle cx="0" cy="0" r="8" opacity="0.7" />
      <circle cx="0" cy="0" r="2" fill="currentColor" stroke="none" />
      {/* corner gems */}
      <circle cx="0" cy="-30" r="2" fill="currentColor" stroke="none" />
      <circle cx="26" cy="15" r="2" fill="currentColor" stroke="none" />
      <circle cx="-26" cy="15" r="2" fill="currentColor" stroke="none" />
    </g>
  );
}

function LogicSmallDiagram({ seed }) {
  if (seed === 0) {
    return (
      <g stroke="var(--mood-logic-glow)" fill="none" strokeWidth="1.2"
         style={{filter: 'drop-shadow(0 0 3px var(--mood-logic-glow))', opacity: 0.78}}>
        <circle cx="0" cy="0" r="22" />
        <circle cx="0" cy="0" r="14" opacity="0.6" />
        <path d="M -22 0 L 22 0 M 0 -22 L 0 22 M -15 -15 L 15 15 M -15 15 L 15 -15" opacity="0.5" />
        <circle cx="0" cy="0" r="2" fill="currentColor" stroke="none" />
        <circle cx="11" cy="-7" r="1.5" fill="currentColor" stroke="none" />
      </g>
    );
  }
  return (
    <g stroke="var(--mood-logic-glow)" fill="none" strokeWidth="1.2"
       style={{filter: 'drop-shadow(0 0 3px var(--mood-logic-glow))', opacity: 0.78}}>
      <circle cx="0" cy="0" r="20" />
      {/* clock-face marks */}
      {[0,30,60,90,120,150,180,210,240,270,300,330].map(a => {
        const rad = a * Math.PI / 180;
        return <line key={a} x1={18 * Math.cos(rad)} y1={18 * Math.sin(rad)}
                     x2={22 * Math.cos(rad)} y2={22 * Math.sin(rad)} opacity="0.7" />;
      })}
      <line x1="0" y1="0" x2="14" y2="-8" opacity="0.8" />
      <line x1="0" y1="0" x2="-8" y2="10" opacity="0.6" />
      <circle cx="0" cy="0" r="1.5" fill="currentColor" stroke="none" />
    </g>
  );
}

function LogicConnectors() {
  // Thin connecting filaments between motifs
  const r = (OUTER_R + BAND_R) / 2;
  return (
    <g stroke="var(--mood-logic-glow)" fill="none" strokeWidth="0.5"
       opacity="0.4" strokeDasharray="3 4">
      <path d={`M ${pt(r, -135)[0]} ${pt(r, -135)[1]} A ${r} ${r} 0 0 1 ${pt(r, -45)[0]} ${pt(r, -45)[1]}`} />
    </g>
  );
}

// ILLUSION — smoke wisps & spirals (right outer band)
function IllusionMotifs() {
  const bandMidR = (OUTER_R + BAND_R) / 2;
  const positions = [
    { angle: -45, flip: false },
    { angle:   0, flip: false, hidden: true }, // hidden by label
    { angle:  45, flip: true },
  ];
  return (
    <g pointerEvents="none">
      {positions.filter(p => !p.hidden).map((p, i) => {
        const [x, y] = pt(bandMidR, p.angle);
        // Rotate so the wisp curls inward
        const rot = p.angle + 90 + (p.flip ? 180 : 0);
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
            <IllusionWisp />
          </g>
        );
      })}
      {/* Smaller wisps in between */}
      <g transform={`translate(${pt(bandMidR, -22)[0]} ${pt(bandMidR, -22)[1]}) rotate(68)`}>
        <IllusionWisp small />
      </g>
      <g transform={`translate(${pt(bandMidR, 22)[0]} ${pt(bandMidR, 22)[1]}) rotate(112) scale(-1, 1)`}>
        <IllusionWisp small />
      </g>
    </g>
  );
}

function IllusionWisp({ small = false }) {
  const s = small ? 0.5 : 0.95;
  return (
    <g transform={`scale(${s})`} stroke="var(--mood-illusion-glow)" fill="none" strokeWidth="1.5"
       strokeLinecap="round" strokeLinejoin="round"
       style={{filter: 'drop-shadow(0 0 5px var(--mood-illusion-glow))', opacity: 0.82}}>
      {/* Main coil */}
      <path d="M 0 0
               C 8 -18, 30 -22, 38 -8
               C 44 4, 32 14, 22 8
               C 14 4, 18 -8, 26 -8" />
      {/* Outer flourish */}
      <path d="M 38 -8
               C 50 -20, 48 -42, 30 -42
               C 16 -42, 12 -28, 22 -28" opacity="0.75" />
      {/* Lower wisp */}
      <path d="M 0 0
               C -10 12, -20 30, -8 38
               C 4 44, 16 32, 8 20" opacity="0.75" />
      {/* Far tendril */}
      <path d="M -8 38 C -22 50, -38 38, -30 22" opacity="0.5" />
      {/* Inner spiral */}
      <path d="M 22 8 C 20 14, 16 14, 14 10 C 12 6, 16 4, 18 6" opacity="0.6" />
      {/* Dots / particles */}
      <circle cx="38" cy="-8" r="1.5" fill="currentColor" stroke="none" opacity="0.9" />
      <circle cx="-8" cy="38" r="1.2" fill="currentColor" stroke="none" opacity="0.7" />
      <circle cx="30" cy="-42" r="1" fill="currentColor" stroke="none" opacity="0.6" />
    </g>
  );
}

// FEAR — lava cracks rising from bottom edge
function FearMotifs() {
  // Generate branching crack patterns
  // Bottom of frame at y = CY + BAND_R = 627 + 575 = 1202
  // Cracks rise toward inner playable boundary at y = CY + OUTER_R = 1107
  // Distribute 5 crack systems across the bottom sector
  const crackAngles = [-30, -15, 0, 15, 30].map(a => a + 90); // around bottom (90°)
  return (
    <g pointerEvents="none" stroke="var(--mood-fear-glow)" fill="none"
       strokeLinecap="round" strokeLinejoin="round"
       style={{filter: 'drop-shadow(0 0 5px var(--mood-fear-glow))', opacity: 0.85}}>
      {crackAngles.map((angleDeg, i) => {
        const startR = BAND_R - 4;
        const endR = OUTER_R + 4;
        const baseAngle = angleDeg * Math.PI / 180;
        const [sx, sy] = pt(startR, angleDeg);
        // Build a jagged radial path with branches
        return <FearCrack key={i} startX={sx} startY={sy} angle={angleDeg} length={startR - endR} seed={i} />;
      })}
    </g>
  );
}

function FearCrack({ startX, startY, angle, length, seed }) {
  // Build a jagged path going from start point inward toward center
  // We "walk" inward in 6-8 segments with lateral wobble
  const segments = 7;
  const segLen = length / segments;
  const points = [{ x: startX, y: startY }];
  // Direction unit vector pointing toward center
  const aRad = angle * Math.PI / 180;
  // inward direction is OPPOSITE of (cos a, sin a)
  const inX = -Math.cos(aRad);
  const inY = -Math.sin(aRad);
  // perpendicular for lateral wobble
  const pX = -Math.sin(aRad);
  const pY = Math.cos(aRad);

  let cx = startX, cy = startY;
  const rng = (i) => Math.sin(seed * 13.37 + i * 7.31) * 0.5;
  for (let i = 1; i <= segments; i++) {
    cx += inX * segLen + pX * rng(i) * segLen * 0.7;
    cy += inY * segLen + pY * rng(i) * segLen * 0.7;
    points.push({ x: cx, y: cy });
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
  }

  // Add 2-3 branch cracks
  const branches = [];
  for (let b = 0; b < 3; b++) {
    const idx = 1 + Math.floor((b + 0.5) * segments / 3);
    if (idx >= points.length) continue;
    const start = points[idx];
    const bDir = b % 2 === 0 ? 1 : -1;
    const bLen = segLen * (1 + rng(b + 10) * 0.5);
    const bx = start.x + inX * bLen * 0.4 + pX * bDir * bLen * 0.8;
    const by = start.y + inY * bLen * 0.4 + pY * bDir * bLen * 0.8;
    branches.push({ x1: start.x, y1: start.y, x2: bx, y2: by, glow: b === 0 });
  }

  return (
    <g>
      <path d={d} strokeWidth="1.6" opacity="0.9" />
      {/* secondary glow */}
      <path d={d} strokeWidth="0.6" opacity="0.5" />
      {branches.map((b, i) => (
        <g key={i}>
          <line x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2} strokeWidth="1.2" opacity="0.75" />
          {b.glow && <circle cx={b.x2} cy={b.y2} r="2" fill="currentColor" stroke="none" opacity="0.8" />}
        </g>
      ))}
      {/* glowing tip */}
      <circle cx={points[points.length-1].x} cy={points[points.length-1].y} r="2.5"
              fill="currentColor" stroke="none" opacity="0.95" />
    </g>
  );
}

// MEMORY — vines & leaves (left outer band)
function MemoryMotifs() {
  const bandMidR = (OUTER_R + BAND_R) / 2;
  const positions = [
    { angle: 135, mirror: false },
    { angle: 180, hidden: true },  // hidden by label
    { angle: 225, mirror: true },
  ];
  return (
    <g pointerEvents="none">
      {positions.filter(p => !p.hidden).map((p, i) => {
        const [x, y] = pt(bandMidR, p.angle);
        const rot = p.angle - 90;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${rot}) ${p.mirror ? 'scale(1,-1)' : ''}`}>
            <MemoryVine />
          </g>
        );
      })}
      <g transform={`translate(${pt(bandMidR, 158)[0]} ${pt(bandMidR, 158)[1]}) rotate(68) scale(0.6)`}>
        <MemoryVine small />
      </g>
      <g transform={`translate(${pt(bandMidR, 202)[0]} ${pt(bandMidR, 202)[1]}) rotate(112) scale(0.6, -0.6)`}>
        <MemoryVine small />
      </g>
    </g>
  );
}

function MemoryVine({ small = false }) {
  const scale = small ? 1 : 1;
  return (
    <g transform={`scale(${scale})`}
       stroke="var(--mood-memory-glow)" fill="none" strokeWidth="1.4"
       strokeLinecap="round" strokeLinejoin="round"
       style={{filter: 'drop-shadow(0 0 5px var(--mood-memory-glow))', opacity: 0.85}}>
      {/* Main twisting vine */}
      <path d="M 0 0
               C -8 -10, -22 -18, -28 -32
               C -32 -42, -22 -50, -12 -42
               C -4 -34, -8 -26, -16 -28" />
      {/* Lower branch */}
      <path d="M 0 0
               C 4 14, -8 26, -16 32
               C -22 36, -24 30, -18 22" opacity="0.85" />
      {/* Tendril 1 */}
      <path d="M -16 -28 C -22 -22, -28 -18, -22 -12 C -16 -8, -12 -14, -16 -18" opacity="0.7" />
      {/* Tendril 2 */}
      <path d="M -18 22 C -26 26, -32 24, -28 16" opacity="0.7" />
      {/* Leaves — almond shapes */}
      <Leaf x={-26} y={-32} rot={-30} size={1} />
      <Leaf x={-12} y={-42} rot={20} size={0.9} />
      <Leaf x={-8} y={-22} rot={70} size={0.7} />
      <Leaf x={-16} y={32} rot={-60} size={0.9} />
      <Leaf x={-26} y={16} rot={200} size={0.8} />
      <Leaf x={-22} y={-12} rot={150} size={0.6} />
      {/* Berries / buds */}
      <circle cx="-22" cy="-22" r="1.3" fill="currentColor" stroke="none" opacity="0.85" />
      <circle cx="-12" cy="-38" r="1.5" fill="currentColor" stroke="none" opacity="0.9" />
    </g>
  );
}

function Leaf({ x, y, rot, size }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${size})`}>
      <path d="M 0 0 C -3 -2, -3 -6, 0 -8 C 3 -6, 3 -2, 0 0 Z"
            fill="currentColor" stroke="none" opacity="0.55" />
      <path d="M 0 0 C -3 -2, -3 -6, 0 -8 C 3 -6, 3 -2, 0 0 Z" fill="none" strokeWidth="0.7" />
      <line x1="0" y1="0" x2="0" y2="-8" strokeWidth="0.5" opacity="0.6" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────
// GOLD CELL LATTICE
// ─────────────────────────────────────────────────────────────
function GoldLattice() {
  const rings = [];
  for (let i = 0; i <= LEVELS; i++) {
    const r = CORE_R + i * RING_STEP;
    const isBoundary = i === 0 || i === LEVELS;
    rings.push(
      <circle key={`r${i}`} cx={CX} cy={CY} r={r} fill="none"
              stroke={isBoundary ? 'url(#gold-grad)' : 'url(#gold-grad-mid)'}
              strokeWidth={isBoundary ? 2.5 : 1.2} />
    );
  }
  // Radial spokes
  const spokes = [];
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i <= CELLS_PER_SECTOR; i++) {
      const a = -90 + s * 90 - SECTOR_DEG/2 + i * CELL_DEG;
      const [x1, y1] = pt(CORE_R, a);
      const [x2, y2] = pt(OUTER_R, a);
      const isBoundary = i === 0; // sector edge (also next sector's i=CELLS edge, but skip duplicates)
      spokes.push(
        <line key={`spk${s}-${i}`} x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={isBoundary ? 'url(#gold-grad)' : 'url(#gold-grad-mid)'}
              strokeWidth={isBoundary ? 2.5 : 1.2} />
      );
    }
  }
  // Tiny gems at intersections (just at sector boundaries + every other ring)
  const gems = [];
  for (let s = 0; s < 4; s++) {
    const a = -90 + s * 90 - SECTOR_DEG / 2;
    for (let i = 0; i <= LEVELS; i++) {
      const r = CORE_R + i * RING_STEP;
      const [x, y] = pt(r, a);
      gems.push(<MiniGem key={`gm-${s}-${i}`} x={x} y={y} size={3.5} />);
    }
  }
  return <g>{rings}{spokes}{gems}</g>;
}

function MiniGem({ x, y, size = 3, color = '#e6c275' }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <polygon points={`0,-${size} ${size*0.65},0 0,${size} -${size*0.65},0`}
               fill="url(#gold-grad)" stroke="#3a2d10" strokeWidth="0.3" />
      <polygon points={`0,-${size*0.5} ${size*0.32},0 0,${size*0.5} -${size*0.32},0`}
               fill="#f4d889" opacity="0.9" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────
// ORNATE FRAME WITH GEMS
// ─────────────────────────────────────────────────────────────
function OrnateFrame() {
  return (
    <g>
      {/* Outer thick gold ring */}
      <circle cx={CX} cy={CY} r={FRAME_R - FRAME_THICK/2} fill="none"
              stroke="url(#gold-grad)" strokeWidth={FRAME_THICK} />
      {/* Inner highlight */}
      <circle cx={CX} cy={CY} r={FRAME_R - FRAME_THICK + 1} fill="none"
              stroke="rgba(255, 235, 180, 0.4)" strokeWidth="1" />
      {/* Outer highlight */}
      <circle cx={CX} cy={CY} r={FRAME_R - 1} fill="none"
              stroke="rgba(100, 75, 30, 0.7)" strokeWidth="1" />
      {/* Inner band hairline (between band and cells) */}
      <circle cx={CX} cy={CY} r={OUTER_R} fill="none"
              stroke="url(#gold-grad)" strokeWidth="2.4" />
      <circle cx={CX} cy={CY} r={OUTER_R + 2} fill="none"
              stroke="rgba(201,164,74,0.4)" strokeWidth="0.5" />

      {/* Frame band radial dividers (only at sector boundaries) */}
      {[45, 135, 225, 315].map(a => {
        const angle = a - 90;
        const [x1, y1] = pt(OUTER_R, angle);
        const [x2, y2] = pt(FRAME_R - FRAME_THICK, angle);
        return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2}
                     stroke="url(#gold-grad)" strokeWidth="2.5" />;
      })}

      {/* Large gems at the 4 cardinal points of frame */}
      <FrameGem angle={-90} radius={FRAME_R - FRAME_THICK/2} size={11} color="#9fdeff" />
      <FrameGem angle={0}   radius={FRAME_R - FRAME_THICK/2} size={11} color="#c79aff" />
      <FrameGem angle={90}  radius={FRAME_R - FRAME_THICK/2} size={11} color="#ff8a72" />
      <FrameGem angle={180} radius={FRAME_R - FRAME_THICK/2} size={11} color="#8be0a0" />
      {/* Corner gems at sector boundaries on outer frame */}
      {[-45, 45, 135, 225].map(a => (
        <FrameGem key={`fg-${a}`} angle={a} radius={FRAME_R - FRAME_THICK/2} size={9}
                  color={a === 45 ? '#a8c0e0' : a === -45 ? '#a8c0e0' : a === 135 ? '#a8c0e0' : '#a8c0e0'} />
      ))}
      {/* Inner gems (on the inner band boundary at sector edges) */}
      {[-45, 45, 135, 225].map(a => (
        <FrameGem key={`ig-${a}`} angle={a} radius={OUTER_R} size={7} color="#a8c0e0" />
      ))}
      {/* Inner gems at cardinal (between mind core and outer)  */}
      <FrameGem angle={-90} radius={OUTER_R} size={6} color="#a8c0e0" />
      <FrameGem angle={0}   radius={OUTER_R} size={6} color="#a8c0e0" />
      <FrameGem angle={90}  radius={OUTER_R} size={6} color="#a8c0e0" />
      <FrameGem angle={180} radius={OUTER_R} size={6} color="#a8c0e0" />
    </g>
  );
}

function FrameGem({ angle, radius, size, color }) {
  const [x, y] = pt(radius, angle);
  const rot = angle + 90;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <polygon points={`0,-${size+2} ${size*0.75},0 0,${size+2} -${size*0.75},0`}
               fill="url(#gold-grad)" stroke="#3a2d10" strokeWidth="0.6" />
      <polygon points={`0,-${size*0.65} ${size*0.4},0 0,${size*0.65} -${size*0.4},0`}
               fill={color} opacity="0.95" />
      <polygon points={`0,-${size*0.65} ${size*0.4},0 0,0`}
               fill="#fff" opacity="0.45" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────
// MIND CORE
// ─────────────────────────────────────────────────────────────
function MindCore({ animated = true }) {
  return (
    <g pointerEvents="none">
      {/* outer purple aura */}
      <circle cx={CX} cy={CY} r={CORE_R} fill="url(#core-radial)" />
      {/* gold outer rim */}
      <circle cx={CX} cy={CY} r={CORE_R - 2} fill="none" stroke="url(#gold-grad)" strokeWidth="3" />
      <circle cx={CX} cy={CY} r={CORE_R - 6} fill="none" stroke="rgba(201,164,74,0.45)" strokeWidth="0.7" />
      {/* inner glow */}
      <circle cx={CX} cy={CY} r="60" fill="url(#core-inner-glow)" className={animated ? 'core-glow' : ''} />
      {/* Brain */}
      <g transform={`translate(${CX} ${CY - 8}) scale(0.5)`}
         stroke="#dca6ff" fill="none" strokeWidth="2.2"
         strokeLinecap="round" strokeLinejoin="round"
         style={{filter: 'drop-shadow(0 0 8px #c79aff)', opacity: 0.98}}>
        <BrainPath />
      </g>
      {/* "MIND CORE" label */}
      <text x={CX} y={CY + 70} textAnchor="middle"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '14px',
              letterSpacing: '0.36em',
              textTransform: 'uppercase',
              fill: '#c79aff',
              opacity: 0.9,
              fontWeight: 500,
            }}>
        Mind Core
      </text>
    </g>
  );
}

// ─────────────────────────────────────────────────────────────
// LABELS (on the frame band, with emblems below)
// ─────────────────────────────────────────────────────────────
function MoodLabels({ currentSector }) {
  return (
    <g pointerEvents="none">
      {SECTORS.map(s => {
        const center = s.center;
        // Position label inside the decorative band
        const labelR = (OUTER_R + BAND_R) / 2;
        const [lx, ly] = pt(labelR, center);
        // Side labels rotate to read along their edge
        let rotation = 0;
        if (s.id === 'illusion') rotation = 90;
        if (s.id === 'memory') rotation = -90;

        return (
          <g key={s.id} transform={`rotate(${rotation} ${lx} ${ly})`}>
            <text x={lx} y={ly - 10} textAnchor="middle"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '34px',
                    letterSpacing: '0.20em',
                    textTransform: 'uppercase',
                    fill: `var(--mood-${s.id}-text)`,
                    fontWeight: 500,
                    filter: `drop-shadow(0 0 8px var(--mood-${s.id}-text))`,
                  }}>
              {s.name.toUpperCase()}
            </text>
            {/* Emblem below the label */}
            <g transform={`translate(${lx} ${ly + 26})`}>
              <MoodLabelEmblem mood={s.id} />
            </g>
          </g>
        );
      })}
    </g>
  );
}

function MoodLabelEmblem({ mood }) {
  const color = `var(--mood-${mood}-text)`;
  const filter = `drop-shadow(0 0 6px var(--mood-${mood}-text))`;
  if (mood === 'logic') {
    return (
      <g transform="scale(0.18)" stroke={color} fill="none" strokeWidth="3.4"
         strokeLinecap="round" strokeLinejoin="round"
         style={{filter, opacity: 0.95}}>
        <BrainPath />
      </g>
    );
  }
  if (mood === 'illusion') {
    return (
      <g transform="scale(0.6)" style={{filter, opacity: 0.95}}>
        <EyeIcon color={color} />
      </g>
    );
  }
  if (mood === 'fear') {
    return (
      <g transform="scale(0.6)" style={{filter, opacity: 0.95}}>
        <SkullFlameIcon color={color} />
      </g>
    );
  }
  if (mood === 'memory') {
    return (
      <g transform="scale(0.6)" style={{filter, opacity: 0.95}}>
        <TreeIcon color={color} />
      </g>
    );
  }
  return null;
}

// ─────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────
function MindWheel({
  size = 800,
  interactive = false,
  showLabels = true,
  playerPos = null,
  currentMood = null,
  adjacent = [],
  traps = [],
  onCellClick = null,
  spinning = false,
  markers = null,
  pulseColor = null,
}) {
  // Sector backgrounds (cells fill area)
  const sectorBg = SECTORS.map(s => {
    const a1 = s.center - SECTOR_DEG/2;
    const a2 = s.center + SECTOR_DEG/2;
    return (
      <g key={s.id}>
        {/* Base sector color */}
        <path d={annularSector(CORE_R, OUTER_R, a1, a2)} fill={`var(--mood-${s.id}-bg)`} />
        {/* Bright sector glow on top half (toward center) */}
        <path d={annularSector(CORE_R, OUTER_R, a1, a2)} fill={`url(#sect-glow-${s.id})`} opacity="0.6" />
        {/* Cracked stone texture */}
        <path d={annularSector(CORE_R, OUTER_R, a1, a2)} fill={`url(#cracked-${s.id})`} opacity="0.55" />
        {/* Subtle vignette darker at outer edge */}
        <path d={annularSector(CORE_R, OUTER_R, a1, a2)} fill={`url(#sect-vignette)`} opacity="0.5" />
      </g>
    );
  });

  // Decorative band backgrounds (outer)
  const bandBg = SECTORS.map(s => {
    const a1 = s.center - SECTOR_DEG/2;
    const a2 = s.center + SECTOR_DEG/2;
    return (
      <g key={`band-${s.id}`}>
        <path d={annularSector(OUTER_R, BAND_R, a1, a2)} fill={`var(--mood-${s.id}-bg-deep)`} />
        <path d={annularSector(OUTER_R, BAND_R, a1, a2)} fill={`url(#cracked-${s.id})`} opacity="0.4" />
      </g>
    );
  });

  return (
    <div className={`mind-wheel-stage ${spinning ? 'spinning' : ''}`}
         style={{ width: size, height: size, maxWidth: '100%', position: 'relative', aspectRatio: '1/1' }}>
      <svg viewBox={`0 0 ${VB} ${VB}`}
           style={{display: 'block', width: '100%', height: '100%', overflow: 'visible'}}
           className={spinning ? 'mind-wheel-svg-spinning' : ''}>
        <defs>
          {/* Gold gradient */}
          <linearGradient id="gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f4d889" />
            <stop offset="50%" stopColor="#c9a44a" />
            <stop offset="100%" stopColor="#7d6428" />
          </linearGradient>
          <linearGradient id="gold-grad-mid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d4af65" />
            <stop offset="100%" stopColor="#8a6e28" />
          </linearGradient>

          {/* Cracked stone textures (one per sector for variety, all using same noise) */}
          <filter id="cracked-noise" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="3" />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0" />
          </filter>
          <filter id="cracked-noise-2" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.038" numOctaves="2" seed="7" />
            <feColorMatrix values="0 0 0 0 0.7  0 0 0 0 0.6  0 0 0 0 0.4  0 0 0 0.18 0" />
          </filter>
          {SECTORS.map(s => (
            <pattern key={s.id} id={`cracked-${s.id}`} patternUnits="userSpaceOnUse" width="1254" height="1254">
              <rect width="1254" height="1254" filter="url(#cracked-noise)" />
              <rect width="1254" height="1254" filter="url(#cracked-noise-2)" opacity="0.6" />
            </pattern>
          ))}

          {/* Sector glow gradients (bright toward center, dark outward) */}
          <radialGradient id="sect-glow-logic" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#5b8fd8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0a1428" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sect-glow-illusion" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a06bd0" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1c0a30" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sect-glow-fear" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#d05050" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#280808" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sect-glow-memory" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#4ca070" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0a1c10" stopOpacity="0" />
          </radialGradient>

          {/* Outer vignette */}
          <radialGradient id="sect-vignette" cx="50%" cy="50%" r="50%">
            <stop offset="50%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.4" />
          </radialGradient>

          {/* Core */}
          <radialGradient id="core-radial" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6b3aa8" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#3a1a5a" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#1a0a30" stopOpacity="0.95" />
          </radialGradient>
          <radialGradient id="core-inner-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#dca6ff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#dca6ff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer dark background ring (between BAND_R and FRAME_R inner) */}
        <circle cx={CX} cy={CY} r={FRAME_R - FRAME_THICK} fill="#06040c" />

        {/* Decorative outer band per sector */}
        {bandBg}

        {/* Playable cell area sector backgrounds */}
        {sectorBg}

        {/* Painted motifs on the decorative band */}
        <LogicMotifs />
        <IllusionMotifs />
        <FearMotifs />
        <MemoryMotifs />

        {/* Gold cell lattice */}
        <GoldLattice />

        {/* Interactive cell overlays */}
        <g className="cells">
          {ALL_CELLS.map(c => {
            const isAdjacent = adjacent.includes(c.id);
            const cls = [
              'cell',
              `sector-${c.sector}`,
              interactive ? 'interactive' : '',
              isAdjacent ? 'adjacent' : '',
            ].filter(Boolean).join(' ');
            return (
              <path
                key={c.id}
                d={c.path}
                className={cls}
                style={{ '--mood-color': `var(--mood-${c.sector}-glow)` }}
                onClick={interactive && onCellClick ? () => onCellClick(c.id, c) : undefined}
              />
            );
          })}
        </g>

        {/* Mind Core (above cells, below frame so the gold rim shows) */}
        <MindCore animated={!spinning} />

        {/* Ornate frame on top */}
        <OrnateFrame />

        {/* Mood labels + emblems (on the frame band) */}
        {showLabels && <MoodLabels currentSector={currentMood} />}

        {/* Traps */}
        {traps.map(tid => {
          const c = CELL_BY_ID[tid];
          if (!c) return null;
          return (
            <g key={`trap-${tid}`} pointerEvents="none">
              <circle cx={c.cx} cy={c.cy} r="11" fill="rgba(7,5,12,0.85)" stroke="#e6c275" strokeWidth="1.6" />
              <line x1={c.cx - 6} y1={c.cy - 6} x2={c.cx + 6} y2={c.cy + 6} stroke="#e6c275" strokeWidth="1.6" />
              <line x1={c.cx - 6} y1={c.cy + 6} x2={c.cx + 6} y2={c.cy - 6} stroke="#e6c275" strokeWidth="1.6" />
            </g>
          );
        })}

        {/* Single player marker (free wheel) */}
        {playerPos && CELL_BY_ID[playerPos] && (
          <g pointerEvents="none">
            <circle cx={CELL_BY_ID[playerPos].cx} cy={CELL_BY_ID[playerPos].cy}
              r="20" fill="none" stroke="#e6c275" strokeWidth="1.6" opacity="0.55"
              style={{animation: 'haloPulse 2.4s ease-in-out infinite'}} />
            <circle cx={CELL_BY_ID[playerPos].cx} cy={CELL_BY_ID[playerPos].cy}
              r="12" fill="#e6c275" stroke="#fff" strokeWidth="1.4"
              style={{filter: 'drop-shadow(0 0 14px #e6c275)'}} />
          </g>
        )}

        {/* Multi-player markers */}
        {markers && markers.map((m, i) => {
          const c = CELL_BY_ID[m.cellId];
          if (!c) return null;
          return (
            <g key={`marker-${i}`} pointerEvents="none">
              {m.isCurrent && (
                <circle cx={c.cx} cy={c.cy} r="22" fill="none" stroke={m.color}
                        strokeWidth="1.3" opacity="0.7"
                        style={{ animation: 'haloPulse 2.4s ease-in-out infinite' }} />
              )}
              <circle cx={c.cx} cy={c.cy} r={m.isCurrent ? 14 : 11} fill={m.color}
                stroke="#fff" strokeWidth={m.isCurrent ? 1.4 : 0.8}
                opacity={m.isCurrent ? 1 : 0.9}
                style={{
                  filter: m.isCurrent ? `drop-shadow(0 0 18px ${m.color})` : `drop-shadow(0 0 8px ${m.color})`,
                  transition: 'cx 0.6s cubic-bezier(0.6,0.02,0.32,1.16), cy 0.6s cubic-bezier(0.6,0.02,0.32,1.16)',
                }} />
              <text x={c.cx} y={c.cy + 4} textAnchor="middle" fontSize="12"
                    fontFamily="var(--font-mono)" fill="#0a0612" fontWeight="700" pointerEvents="none">
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// Geometry globals (SECTORS, CELLS_PER_SECTOR, LEVELS, ALL_CELLS,
// CELL_BY_ID, neighborsOf, changeMoodTarget) come from wheel-geometry.js.
Object.assign(window, {
  MindWheel,
  BrainPath, EyeIcon, SkullFlameIcon, TreeIcon,
});
