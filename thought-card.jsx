// thought-card.jsx — Ornate Thought Card component
// Renders a beautiful card matching the MindTrap board aesthetic.
// Layered: SVG art (frame, texture, emblem) + HTML text on top.

function ThoughtCardArt({ mood, width = 260, height = 380 }) {
  const moodId = mood;
  // Stable seeds per mood for noise patterns
  const seed = { logic: 3, illusion: 7, fear: 11, memory: 17 }[moodId] || 5;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height}
         style={{display: 'block'}}
         preserveAspectRatio="none">
      <defs>
        <linearGradient id={`card-gold-${moodId}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f4d889" />
          <stop offset="50%" stopColor="#c9a44a" />
          <stop offset="100%" stopColor="#7d6428" />
        </linearGradient>
        <filter id={`card-noise-${moodId}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="3" seed={seed} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.45 0" />
        </filter>
        <filter id={`card-cracks-${moodId}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={seed + 1} />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.12 0" />
        </filter>
        <radialGradient id={`card-vignette-${moodId}`} cx="50%" cy="50%" r="65%">
          <stop offset="40%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.5" />
        </radialGradient>
        <radialGradient id={`card-glow-${moodId}`} cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor={`var(--mood-${moodId}-glow)`} stopOpacity="0.35" />
          <stop offset="100%" stopColor={`var(--mood-${moodId}-glow)`} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sector colored base */}
      <rect width={width} height={height} fill={`var(--mood-${moodId}-bg)`} />
      {/* Cracked stone texture */}
      <rect width={width} height={height} filter={`url(#card-noise-${moodId})`} opacity="0.55" />
      <rect width={width} height={height} filter={`url(#card-cracks-${moodId})`} opacity="0.4" />
      {/* Central glow */}
      <rect width={width} height={height} fill={`url(#card-glow-${moodId})`} />
      {/* Vignette */}
      <rect width={width} height={height} fill={`url(#card-vignette-${moodId})`} />

      {/* Decorative backdrop motif behind the emblem */}
      <CardBackdropMotif mood={moodId} width={width} height={height} />

      {/* Central emblem */}
      <g transform={`translate(${width/2} ${height * 0.36})`}>
        <CardEmblem mood={moodId} />
      </g>

      {/* Ornate gold frame */}
      <CardFrame width={width} height={height} moodId={moodId} />

      {/* Decorative top and bottom banners (where text goes) */}
      <CardBanner side="top" width={width} height={height} moodId={moodId} />
      <CardBanner side="bottom" width={width} height={height} moodId={moodId} />
    </svg>
  );
}

function CardFrame({ width, height, moodId }) {
  const pad = 5;
  const goldId = `card-gold-${moodId}`;
  return (
    <g>
      {/* Outer gold rectangle */}
      <rect x={pad} y={pad} width={width - pad*2} height={height - pad*2}
            fill="none" stroke={`url(#${goldId})`} strokeWidth="2" />
      <rect x={pad+3} y={pad+3} width={width - (pad+3)*2} height={height - (pad+3)*2}
            fill="none" stroke="rgba(201,164,74,0.35)" strokeWidth="0.5" />

      {/* Corner ornaments — diamond gems */}
      {[
        [pad+2, pad+2], [width-pad-2, pad+2],
        [pad+2, height-pad-2], [width-pad-2, height-pad-2]
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <polygon points="0,-6 4,0 0,6 -4,0" fill={`url(#${goldId})`} stroke="#3a2d10" strokeWidth="0.4" />
          <polygon points="0,-3 2,0 0,3 -2,0" fill="#e6c275" opacity="0.9" />
        </g>
      ))}

      {/* Mid-edge ornaments — small fleur on each side */}
      {[
        [width/2, pad+2, 0],
        [width-pad-2, height/2, 90],
        [width/2, height-pad-2, 180],
        [pad+2, height/2, 270],
      ].map(([x, y, rot], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
          <polygon points="0,0 3,-3 0,-7 -3,-3" fill={`url(#${goldId})`} stroke="#3a2d10" strokeWidth="0.3" />
        </g>
      ))}
    </g>
  );
}

function CardBanner({ side, width, height, moodId }) {
  const isTop = side === 'top';
  const y = isTop ? 14 : height - 60;
  const bannerH = isTop ? 38 : 46;
  return (
    <g>
      {/* Banner background — semi-transparent gold-tinted dark */}
      <rect x={16} y={y} width={width - 32} height={bannerH}
            fill="rgba(7,5,12,0.65)" />
      {/* Top + bottom hairlines */}
      <line x1={16} y1={y} x2={width-16} y2={y}
            stroke={`url(#card-gold-${moodId})`} strokeWidth="0.6" opacity="0.7" />
      <line x1={16} y1={y+bannerH} x2={width-16} y2={y+bannerH}
            stroke={`url(#card-gold-${moodId})`} strokeWidth="0.6" opacity="0.7" />
    </g>
  );
}

function CardBackdropMotif({ mood, width, height }) {
  const cx = width / 2;
  const cy = height * 0.36;
  const color = `var(--mood-${mood}-glow)`;
  if (mood === 'logic') {
    return (
      <g opacity="0.35" stroke={color} fill="none" strokeWidth="0.6">
        <circle cx={cx} cy={cy} r="60" />
        <circle cx={cx} cy={cy} r="48" />
        <circle cx={cx} cy={cy} r="36" />
        <line x1={cx-66} y1={cy} x2={cx+66} y2={cy} opacity="0.5" />
        <line x1={cx} y1={cy-66} x2={cx} y2={cy+66} opacity="0.5" />
        {[0,1,2,3,4,5,6,7].map(i => {
          const a = i * 45 * Math.PI / 180;
          const r1 = 60, r2 = 66;
          return <line key={i}
                       x1={cx + r1*Math.cos(a)} y1={cy + r1*Math.sin(a)}
                       x2={cx + r2*Math.cos(a)} y2={cy + r2*Math.sin(a)}
                       opacity="0.6" strokeWidth="0.8" />;
        })}
      </g>
    );
  }
  if (mood === 'illusion') {
    return (
      <g opacity="0.45" stroke={color} fill="none" strokeWidth="0.7">
        {[0, 1, 2, 3].map(i => {
          const a = i * 90;
          return (
            <g key={i} transform={`translate(${cx} ${cy}) rotate(${a})`}>
              <path d="M 0 0 C 20 -10, 40 -10, 50 10 C 55 30, 35 40, 20 30 C 8 22, 16 12, 28 14" />
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r="6" opacity="0.5" />
      </g>
    );
  }
  if (mood === 'fear') {
    return (
      <g opacity="0.4" stroke={color} fill="none" strokeWidth="0.7" strokeLinecap="round">
        {[0, 60, 120, 180, 240, 300].map((deg, i) => {
          const a = deg * Math.PI / 180;
          const r1 = 22, r2 = 65;
          const x1 = cx + r1 * Math.cos(a);
          const y1 = cy + r1 * Math.sin(a);
          const x2 = cx + r2 * Math.cos(a);
          const y2 = cy + r2 * Math.sin(a);
          // Jagged path
          const midR = (r1 + r2) / 2;
          const mid_x = cx + midR * Math.cos(a) + 6 * Math.cos(a + Math.PI/2);
          const mid_y = cy + midR * Math.sin(a) + 6 * Math.sin(a + Math.PI/2);
          return <path key={i} d={`M ${x1} ${y1} L ${mid_x} ${mid_y} L ${x2} ${y2}`} />;
        })}
      </g>
    );
  }
  if (mood === 'memory') {
    return (
      <g opacity="0.4" stroke={color} fill="none" strokeWidth="0.7" strokeLinecap="round">
        {[0, 60, 120, 180, 240, 300].map((deg, i) => {
          const a = deg * Math.PI / 180;
          return (
            <g key={i} transform={`translate(${cx} ${cy}) rotate(${deg})`}>
              <path d="M 0 -20 C 8 -32, 12 -50, 6 -64 M -4 -56 C -10 -52, -12 -48, -8 -46" />
              <ellipse cx="6" cy="-64" rx="3" ry="1.4" fill={color} stroke="none" opacity="0.8" transform="rotate(40 6 -64)" />
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r="6" opacity="0.6" />
      </g>
    );
  }
  return null;
}

function CardEmblem({ mood }) {
  const color = `var(--mood-${mood}-glow)`;
  const filter = `drop-shadow(0 0 12px var(--mood-${mood}-glow))`;
  const common = {
    stroke: color, fill: 'none', strokeWidth: 3.4,
    strokeLinecap: 'round', strokeLinejoin: 'round',
    style: { filter },
  };
  if (mood === 'logic') {
    return <g transform="scale(0.65)" {...common}><BrainPath /></g>;
  }
  if (mood === 'illusion') {
    return <g transform="scale(1.8)" {...common}><EyeIcon color={color} /></g>;
  }
  if (mood === 'fear') {
    return <g transform="scale(1.8)" {...common}><SkullFlameIcon color={color} /></g>;
  }
  if (mood === 'memory') {
    return <g transform="scale(1.8)" {...common}><TreeIcon color={color} /></g>;
  }
  return null;
}

// ── Full Card component ───────────────────────────────────
// Use display state: 'normal' | 'unplayable' | 'large'
function ThoughtCard({ cardId, onClick, unplayable = false, size = 'normal', costOverride = null }) {
  const card = CARDS_BY_ID[cardId];
  if (!card) return null;
  const sizing = {
    sm:     { w: 168, h: 248, nameSize: 14, textSize: 9.5, costSize: 12, idSize: 8 },
    normal: { w: 220, h: 320, nameSize: 18, textSize: 11.5, costSize: 14, idSize: 9 },
    lg:     { w: 280, h: 408, nameSize: 24, textSize: 14, costSize: 18, idSize: 10 },
  }[size] || { w: 220, h: 320, nameSize: 18, textSize: 11.5, costSize: 14, idSize: 9 };
  const cost = costOverride !== null ? costOverride : card.cost;

  return (
    <div
      className={`thought-card ${unplayable ? 'unplayable' : ''} ${onClick ? 'clickable' : ''}`}
      style={{
        '--mood-color': `var(--mood-${card.mood}-glow)`,
        '--card-w': `${sizing.w}px`,
        '--card-h': `${sizing.h}px`,
        width: sizing.w, height: sizing.h,
      }}
      onClick={onClick}
    >
      <ThoughtCardArt mood={card.mood} width={sizing.w} height={sizing.h} />
      <div className="tc-content">
        <div className="tc-top">
          <span className="tc-id">{card.id}</span>
          <span className="tc-mood" style={{color: `var(--mood-${card.mood}-text)`}}>
            {card.mood.toUpperCase()}
          </span>
        </div>
        <div className="tc-bottom">
          <div className="tc-name" style={{fontSize: sizing.nameSize}}>{card.name}</div>
          <div className="tc-effect" style={{fontSize: sizing.textSize}}>{card.text}</div>
          <div className="tc-foot">
            <CostGem cost={cost} discounted={costOverride !== null && costOverride < card.cost} size={sizing.costSize} />
            <span className="tc-tag" style={{fontSize: sizing.idSize}}>{card.short}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function CostGem({ cost, discounted = false, size = 14 }) {
  // Hexagonal gem with cost number
  const s = size * 1.4;
  return (
    <div className="cost-gem" style={{width: s, height: s, fontSize: size}}>
      <svg viewBox="0 0 28 28" width={s} height={s} style={{position:'absolute', inset: 0}}>
        <defs>
          <linearGradient id="gem-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f4d889" />
            <stop offset="100%" stopColor="#7d6428" />
          </linearGradient>
        </defs>
        <polygon points="14,2 26,9 26,21 14,28 2,21 2,9" fill="rgba(7,5,12,0.85)" stroke="url(#gem-gold)" strokeWidth="1.4" />
        <polygon points="14,5 23,10 23,20 14,25 5,20 5,10" fill="none" stroke="rgba(201,164,74,0.4)" strokeWidth="0.5" />
      </svg>
      <span className="cost-num" style={discounted ? {color: 'var(--mood-illusion-glow)'} : {}}>{cost}</span>
    </div>
  );
}

Object.assign(window, { ThoughtCard, ThoughtCardArt, CardEmblem, CostGem });
