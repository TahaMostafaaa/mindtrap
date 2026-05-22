// app.jsx — root composition + Tweaks (mood palettes)

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "paletteName": "Ornate"
}/*EDITMODE-END*/;

// Each palette is a full set of mood tokens
const PALETTES = {
  'Ornate': {
    logic:    { base: '#3a6db8', bg: '#14223f', glow: '#7ec0ff', text: '#9ec8ff' },
    illusion: { base: '#6b32a8', bg: '#2a1146', glow: '#c79aff', text: '#c79aff' },
    fear:     { base: '#a83232', bg: '#3a0e10', glow: '#ff8a72', text: '#ff8a72' },
    memory:   { base: '#2f7a3d', bg: '#0e2618', glow: '#8be0a0', text: '#8be0a0' },
  },
  'Luminous': {
    logic:    { base: '#5d8fff', bg: '#1a2a55', glow: '#a8c8ff', text: '#b8d0ff' },
    illusion: { base: '#a070ff', bg: '#34195a', glow: '#dabaff', text: '#e0c5ff' },
    fear:     { base: '#ff6b5b', bg: '#4a1410', glow: '#ffa890', text: '#ffb8a0' },
    memory:   { base: '#5fc285', bg: '#143020', glow: '#a8efbb', text: '#b8f0c8' },
  },
  'Arcane': {
    logic:    { base: '#5a7090', bg: '#1a2330', glow: '#a0b8d0', text: '#b8c8e0' },
    illusion: { base: '#8a5fb0', bg: '#2a1638', glow: '#c0a0d8', text: '#d0b0e0' },
    fear:     { base: '#a85050', bg: '#321010', glow: '#d89890', text: '#e0a8a0' },
    memory:   { base: '#4a8c6b', bg: '#152820', glow: '#a8c8b8', text: '#b8d0c0' },
  },
  'Ember': {
    logic:    { base: '#5a4d8a', bg: '#1c1830', glow: '#b0a0e0', text: '#c0b0e8' },
    illusion: { base: '#8a4090', bg: '#28122a', glow: '#d090d8', text: '#d8a0e0' },
    fear:     { base: '#b85a30', bg: '#3a1408', glow: '#ffaa60', text: '#ffba70' },
    memory:   { base: '#5a8a4a', bg: '#1a2a14', glow: '#aad898', text: '#b8e0a8' },
  },
};

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  React.useEffect(() => {
    const pal = PALETTES[t.paletteName] || PALETTES.Ornate;
    const root = document.documentElement.style;
    for (const id of ['logic', 'illusion', 'fear', 'memory']) {
      root.setProperty(`--mood-${id}`, pal[id].base);
      root.setProperty(`--mood-${id}-bg`, pal[id].bg);
      root.setProperty(`--mood-${id}-glow`, pal[id].glow);
      root.setProperty(`--mood-${id}-text`, pal[id].text);
    }
  }, [t.paletteName]);

  return (
    <React.Fragment>
      <div className="backdrop"></div>
      <div className="vignette"></div>
      <div className="page">
        <TopBar />
        <Hero />
        <Moods />
        {/* The Play section is its own page now — see Play.html. */}
        <Footer />
      </div>
      <TweaksPanel title="Tweaks · MindTrap">
        <TweakSection label="Board Palette" />
        <TweakSelect
          label="Mood colors"
          value={t.paletteName}
          options={Object.keys(PALETTES)}
          onChange={(v) => setTweak('paletteName', v)}
        />
        <div style={{
          fontFamily: 'ui-sans-serif, system-ui',
          fontSize: 10.5, color: 'rgba(41,38,27,.55)',
          lineHeight: 1.5, marginTop: 2,
        }}>
          Live-updates the Wheel, glyphs, tokens, and labels.
        </div>
      </TweaksPanel>
    </React.Fragment>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
