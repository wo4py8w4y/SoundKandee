/**
 * SoundKandee Web Studio — Core Models, ScopedParam Modulation Matrix,
 * Color Engine, Preset Transition Blender & 8 Built-in Presets.
 * Ported directly from SoundKandee Android (Kotlin) to pure browser ES modules.
 */

export const FftWindowType = {
  HANN: { id: 'HANN', label: 'Hann' },
  HAMMING: { id: 'HAMMING', label: 'Hamming' },
  BLACKMAN: { id: 'BLACKMAN', label: 'Blackman' },
  RECTANGULAR: { id: 'RECTANGULAR', label: 'Rect' },
};

export const TempoSyncMode = {
  AUTO_BEAT: { id: 'AUTO_BEAT', label: 'Auto Beat' },
  TAP_TEMPO: { id: 'TAP_TEMPO', label: 'Tap Tempo' },
  MANUAL_BPM: { id: 'MANUAL_BPM', label: 'Manual' },
};

export const BeatDivision = [
  { id: 'DIV_4_BARS', label: '4 Bars', cyclesPerBeat: 0.0625 },
  { id: 'DIV_2_BARS', label: '2 Bars', cyclesPerBeat: 0.125 },
  { id: 'DIV_1_BAR', label: '1 Bar', cyclesPerBeat: 0.25 },
  { id: 'DIV_HALF', label: '1/2', cyclesPerBeat: 0.5 },
  { id: 'DIV_DOTTED_QUARTER', label: '1/4.', cyclesPerBeat: 0.6666667 },
  { id: 'DIV_QUARTER', label: '1/4', cyclesPerBeat: 1.0 },
  { id: 'DIV_EIGHTH', label: '1/8', cyclesPerBeat: 2.0 },
  { id: 'DIV_TRIPLET', label: '1/8T', cyclesPerBeat: 3.0 },
  { id: 'DIV_SIXTEENTH', label: '1/16', cyclesPerBeat: 4.0 },
];

export const BeatDivisionById = Object.fromEntries(BeatDivision.map((d) => [d.id, d]));

export const LfoWaveform = [
  { id: 'SINE', label: 'Sine', shortLabel: 'SIN' },
  { id: 'TRIANGLE', label: 'Triangle', shortLabel: 'TRI' },
  { id: 'SAW_UP', label: 'Saw +', shortLabel: 'SAW+' },
  { id: 'SAW_DOWN', label: 'Saw -', shortLabel: 'SAW-' },
  { id: 'SQUARE', label: 'Square', shortLabel: 'SQR' },
  { id: 'SAMPLE_HOLD', label: 'S&H', shortLabel: 'S&H' },
  { id: 'CHAOS', label: 'Chaos', shortLabel: 'CHAO' },
];

export const ModulationDrivers = [
  { id: 'FIXED', label: 'Fixed', shortLabel: 'FIX' },
  { id: 'SUB_BASS', label: 'Sub-Bass (20-80Hz)', shortLabel: 'SUB' },
  { id: 'BASS', label: 'Bass (80-250Hz)', shortLabel: 'BAS' },
  { id: 'LOW_MID', label: 'Low-Mid (250-800Hz)', shortLabel: 'LMD' },
  { id: 'HIGH_MID', label: 'High-Mid (800-3kHz)', shortLabel: 'HMD' },
  { id: 'TREBLE', label: 'Treble (3-16kHz)', shortLabel: 'TRB' },
  { id: 'OVERALL_RMS', label: 'Overall RMS', shortLabel: 'RMS' },
  { id: 'BEAT_PULSE', label: 'Beat Transient', shortLabel: 'BEAT' },
  { id: 'SPECTRAL_CENTROID', label: 'Spectral Pitch', shortLabel: 'FREQ' },
  { id: 'FILTERED_BAND', label: 'Layer Hz Filter', shortLabel: 'FILT' },
  { id: 'LFO_SINE', label: 'Sine LFO', shortLabel: 'SIN', lfoWave: 'SINE' },
  { id: 'LFO_TRIANGLE', label: 'Triangle LFO', shortLabel: 'TRI', lfoWave: 'TRIANGLE' },
  { id: 'LFO_SAW_UP', label: 'Sawtooth Up LFO', shortLabel: 'SAW+', lfoWave: 'SAW_UP' },
  { id: 'LFO_SAW_DOWN', label: 'Sawtooth Down LFO', shortLabel: 'SAW-', lfoWave: 'SAW_DOWN' },
  { id: 'LFO_SQUARE', label: 'Square Gate LFO', shortLabel: 'SQR', lfoWave: 'SQUARE' },
  { id: 'LFO_SAMPLE_HOLD', label: 'S&H Random LFO', shortLabel: 'S&H', lfoWave: 'SAMPLE_HOLD' },
  { id: 'CHAOS_DRIFT', label: 'Chaos Drift', shortLabel: 'CHAO', lfoWave: 'CHAOS' },
  { id: 'TEMPO_PULSE', label: 'BPM Beat Pulse', shortLabel: 'BPM' },
  { id: 'TEMPO_SAW', label: 'BPM Beat Ramp', shortLabel: 'RAMP' },
  { id: 'LFO_BUS_1', label: 'Master LFO 1', shortLabel: 'LFO1' },
  { id: 'LFO_BUS_2', label: 'Master LFO 2', shortLabel: 'LFO2' },
  { id: 'LFO_BUS_3', label: 'Master LFO 3', shortLabel: 'LFO3' },
];

export const DriverById = Object.fromEntries(ModulationDrivers.map((d) => [d.id, d]));

export const ResponseCurves = [
  { id: 'LINEAR', label: 'Linear' },
  { id: 'EXPONENTIAL', label: 'Exp' },
  { id: 'LOGARITHMIC', label: 'Log' },
  { id: 'STEP_4', label: 'Quantize' },
  { id: 'GATE', label: 'Gate' },
];

export const LayerBlendModes = [
  { id: 'SCREEN', label: 'Screen', composite: 'screen' },
  { id: 'ADD', label: 'Add / Plus', composite: 'lighter' },
  { id: 'DIFFERENCE', label: 'Difference', composite: 'difference' },
  { id: 'EXCLUSION', label: 'Exclusion', composite: 'exclusion' },
  { id: 'OVERLAY', label: 'Overlay', composite: 'overlay' },
  { id: 'MULTIPLY', label: 'Multiply', composite: 'multiply' },
  { id: 'LIGHTEN', label: 'Lighten', composite: 'lighten' },
  { id: 'NORMAL', label: 'Normal', composite: 'source-over' },
];

export const BlendModeById = Object.fromEntries(LayerBlendModes.map((b) => [b.id, b]));

export const VisualStyleTypes = {
  OSCILLOSCOPE_RIBBON: {
    id: 'OSCILLOSCOPE_RIBBON',
    displayName: 'Oscilloscope Ribbon',
    category: 'Core',
    description: 'Multi-harmonic glowing wave contours & Lissajous trails',
    primaryLabel: 'Harmonic Layers', primaryMin: 1, primaryMax: 8, primaryUnit: '',
    secondaryLabel: 'Wave Amplitude', secondaryMin: 0.1, secondaryMax: 2.5, secondaryUnit: 'x',
    tertiaryLabel: 'Stroke Glow', tertiaryMin: 1, tertiaryMax: 18, tertiaryUnit: 'px',
    defaults: [2, 5, 0.45, 1.35, 3, 9],
  },
  RADIAL_MANDALA: {
    id: 'RADIAL_MANDALA',
    displayName: 'Radial Mandala',
    category: 'Core',
    description: 'N-fold symmetric polar FFT petals & sacred geometry',
    primaryLabel: 'Symmetry Petals', primaryMin: 3, primaryMax: 24, primaryUnit: '',
    secondaryLabel: 'Inner Radius', secondaryMin: 0.05, secondaryMax: 0.7, secondaryUnit: '',
    tertiaryLabel: 'Petal Flare', tertiaryMin: 0.2, tertiaryMax: 2.0, tertiaryUnit: 'x',
    defaults: [6, 12, 0.12, 0.28, 0.5, 1.45],
  },
  NEBULA_FLUID: {
    id: 'NEBULA_FLUID',
    displayName: 'Nebula Plasma',
    category: 'GPU Shader',
    description: 'Audio-warped GLSL shader plasma & luminous aurora clouds',
    primaryLabel: 'Turbulence', primaryMin: 0.5, primaryMax: 6.0, primaryUnit: '',
    secondaryLabel: 'Warp Flow', secondaryMin: 0.2, secondaryMax: 3.0, secondaryUnit: 'x',
    tertiaryLabel: 'Glow Density', tertiaryMin: 0.3, tertiaryMax: 2.2, tertiaryUnit: '',
    defaults: [1.5, 3.8, 0.6, 1.8, 0.6, 1.5],
  },
  TUNNEL_WARP_GRID: {
    id: 'TUNNEL_WARP_GRID',
    displayName: 'Tunnel Warp Grid',
    category: 'Core',
    description: '3D hyperspace wireframe rings rushing with beat velocity',
    primaryLabel: 'Tunnel Rings', primaryMin: 6, primaryMax: 32, primaryUnit: '',
    secondaryLabel: 'Warp Speed', secondaryMin: 0.1, secondaryMax: 4.0, secondaryUnit: 'x',
    tertiaryLabel: 'Twist Angle', tertiaryMin: -180, tertiaryMax: 180, tertiaryUnit: '°',
    defaults: [10, 20, 0.7, 2.4, -45, 45],
  },
  PARTICLE_STARBURST: {
    id: 'PARTICLE_STARBURST',
    displayName: 'Particle Starburst',
    category: 'Core',
    description: 'Beat-reactive orbital sparks & velocity constellations',
    primaryLabel: 'Particle Count', primaryMin: 24, primaryMax: 220, primaryUnit: '',
    secondaryLabel: 'Burst Velocity', secondaryMin: 0.2, secondaryMax: 3.0, secondaryUnit: 'x',
    tertiaryLabel: 'Orbital Pull', tertiaryMin: -2.0, tertiaryMax: 2.0, tertiaryUnit: '',
    defaults: [60, 140, 0.6, 2.1, -0.5, 0.8],
  },
  TERRAIN_HORIZON: {
    id: 'TERRAIN_HORIZON',
    displayName: 'Terrain Horizon',
    category: 'Core',
    description: 'Retro-futuristic scrolling FFT mountain ridges',
    primaryLabel: 'Ridge Rows', primaryMin: 6, primaryMax: 28, primaryUnit: '',
    secondaryLabel: 'Peak Height', secondaryMin: 0.2, secondaryMax: 2.5, secondaryUnit: 'x',
    tertiaryLabel: 'Perspective Tilt', tertiaryMin: 0.2, tertiaryMax: 1.2, tertiaryUnit: '',
    defaults: [10, 18, 0.5, 1.6, 0.35, 0.75],
  },
  HARMONIC_SPIROGRAPH: {
    id: 'HARMONIC_SPIROGRAPH',
    displayName: 'Harmonic Spirograph',
    category: 'Core',
    description: 'Hypotrochoid curves sculpted by dominant frequency ratios',
    primaryLabel: 'Gear Ratio', primaryMin: 2, primaryMax: 14, primaryUnit: '',
    secondaryLabel: 'Lobe Depth', secondaryMin: 0.1, secondaryMax: 1.5, secondaryUnit: '',
    tertiaryLabel: 'Trace Density', tertiaryMin: 80, tertiaryMax: 360, tertiaryUnit: '',
    defaults: [3, 9, 0.35, 1.05, 140, 260],
  },
  LIQUID_BLOBS: {
    id: 'LIQUID_BLOBS',
    displayName: 'Liquid Metaballs',
    category: 'Core',
    description: 'Organic interference blobs morphing with bass pressure',
    primaryLabel: 'Blob Count', primaryMin: 3, primaryMax: 16, primaryUnit: '',
    secondaryLabel: 'Morph Wobble', secondaryMin: 0.1, secondaryMax: 2.2, secondaryUnit: 'x',
    tertiaryLabel: 'Blob Radius', tertiaryMin: 0.2, tertiaryMax: 1.8, tertiaryUnit: 'x',
    defaults: [5, 10, 0.4, 1.4, 0.45, 1.2],
  },
  MILK_WAVE_MATRIX: {
    id: 'MILK_WAVE_MATRIX',
    displayName: 'MilkDrop Wave Matrix',
    category: 'MilkDrop',
    description: 'Classic MilkDrop wave_mode plotter (circular, Lissajous, dot bursts)',
    primaryLabel: 'Wave Mode', primaryMin: 0, primaryMax: 4, primaryUnit: '',
    secondaryLabel: 'Mystery Factor', secondaryMin: 0.2, secondaryMax: 3.0, secondaryUnit: '',
    tertiaryLabel: 'Wave Glow', tertiaryMin: 1, tertiaryMax: 14, tertiaryUnit: 'px',
    defaults: [0, 3, 0.6, 2.2, 2.5, 8.5],
  },
  MILK_VECTOR_FIELD: {
    id: 'MILK_VECTOR_FIELD',
    displayName: 'MilkDrop Vector Flow',
    category: 'MilkDrop',
    description: 'Curl-noise motion trails flowing along bass & treble currents',
    primaryLabel: 'Streamlines', primaryMin: 18, primaryMax: 120, primaryUnit: '',
    secondaryLabel: 'Curl Force', secondaryMin: 0.3, secondaryMax: 3.5, secondaryUnit: 'x',
    tertiaryLabel: 'Trail Length', tertiaryMin: 0.2, tertiaryMax: 1.8, tertiaryUnit: 'x',
    defaults: [48, 96, 0.8, 2.4, 0.5, 1.4],
  },
  MILK_MOTION_SHAPES: {
    id: 'MILK_MOTION_SHAPES',
    displayName: 'MilkDrop Custom Shapes',
    category: 'MilkDrop',
    description: 'Nested beat-pulsing geometric polygons with glowing borders',
    primaryLabel: 'Polygon Sides', primaryMin: 3, primaryMax: 12, primaryUnit: '',
    secondaryLabel: 'Nested Layers', secondaryMin: 1, secondaryMax: 7, secondaryUnit: '',
    tertiaryLabel: 'Morph Twist', tertiaryMin: -120, tertiaryMax: 120, tertiaryUnit: '°',
    defaults: [4, 9, 2, 5, -45, 75],
  },
  MILK_SOLAR_CORONA: {
    id: 'MILK_SOLAR_CORONA',
    displayName: 'MilkDrop Solar Corona',
    category: 'MilkDrop',
    description: 'Radiant frequency flares & plasma arcs erupting from the core',
    primaryLabel: 'Flare Arcs', primaryMin: 8, primaryMax: 48, primaryUnit: '',
    secondaryLabel: 'Corona Reach', secondaryMin: 0.2, secondaryMax: 2.0, secondaryUnit: 'x',
    tertiaryLabel: 'Arc Curvature', tertiaryMin: -2.0, tertiaryMax: 2.0, tertiaryUnit: '',
    defaults: [16, 36, 0.5, 1.6, -1.2, 1.2],
  },
};

export const VisualStyleList = Object.values(VisualStyleTypes);

export const TransformerTypes = {
  KALEIDOSCOPE_MIRROR: {
    id: 'KALEIDOSCOPE_MIRROR', displayName: 'Kaleidoscope Mirror', category: 'Spatial',
    description: 'N-fold rotational wedge mirroring across the composite',
    amountLabel: 'Symmetry Folds', amountMin: 2, amountMax: 24, amountUnit: 'x',
    freqLabel: 'Mirror Angle', freqMin: -180, freqMax: 180, freqUnit: '°',
    driftLabel: 'Wedge Zoom', driftMin: 0.5, driftMax: 2.0, driftUnit: 'x',
    defaults: [4, 10, -30, 30, 0.9, 1.35], primaryDriver: 'LFO_TRIANGLE',
  },
  FEEDBACK_ECHO: {
    id: 'FEEDBACK_ECHO', displayName: 'Feedback Echo Trails', category: 'Echo',
    description: 'Infinite-mirror frame persistence with zoom & spiral drift',
    amountLabel: 'Echo Decay', amountMin: 0.0, amountMax: 0.96, amountUnit: '',
    freqLabel: 'Zoom Drift', freqMin: 0.92, freqMax: 1.08, freqUnit: 'x',
    driftLabel: 'Spiral Drift', driftMin: -8, driftMax: 8, driftUnit: '°',
    defaults: [0.55, 0.85, 0.97, 1.04, -2.5, 3.0], primaryDriver: 'SUB_BASS',
  },
  WAVE_FOLD_WARP: {
    id: 'WAVE_FOLD_WARP', displayName: 'Wave Fold & Phase Warp', category: 'GPU Shader',
    description: 'Trigonometric wavefolding & sinusoidal space distortion',
    amountLabel: 'Warp Amplitude', amountMin: 0, amountMax: 1.5, amountUnit: '',
    freqLabel: 'Wave Frequency', freqMin: 1, freqMax: 24, freqUnit: '',
    driftLabel: 'Phase Speed', driftMin: -4, driftMax: 4, driftUnit: 'x',
    defaults: [0.15, 0.75, 3, 10, 0.5, 2.0], primaryDriver: 'BASS',
  },
  CHROMATIC_SPLIT: {
    id: 'CHROMATIC_SPLIT', displayName: 'Chromatic RGB Split', category: 'GPU Shader',
    description: 'Spectral prism aberration separating R/G/B channels',
    amountLabel: 'Split Distance', amountMin: 0, amountMax: 48, amountUnit: 'px',
    freqLabel: 'Prism Angle', freqMin: 0, freqMax: 360, freqUnit: '°',
    driftLabel: 'Channel Spread', driftMin: 0.2, driftMax: 2.0, driftUnit: 'x',
    defaults: [3, 22, 0, 180, 0.7, 1.5], primaryDriver: 'BEAT_PULSE',
  },
  VORTEX_SWIRL: {
    id: 'VORTEX_SWIRL', displayName: 'Vortex Swirl', category: 'GPU Shader',
    description: 'Polar angular twist orbiting the visual focal point',
    amountLabel: 'Swirl Twist', amountMin: -3.0, amountMax: 3.0, amountUnit: 'rad',
    freqLabel: 'Vortex Radius', freqMin: 0.2, freqMax: 1.6, freqUnit: '',
    driftLabel: 'Orbit Shift', driftMin: 0, driftMax: 0.45, driftUnit: '',
    defaults: [-1.1, 1.4, 0.45, 1.0, 0.0, 0.15], primaryDriver: 'SUB_BASS',
  },
  RIPPLE_INTERFERENCE: {
    id: 'RIPPLE_INTERFERENCE', displayName: 'Ripple Shockwaves', category: 'Hybrid',
    description: 'Concentric beat-triggered refractive interference rings',
    amountLabel: 'Ripple Strength', amountMin: 0, amountMax: 1.5, amountUnit: '',
    freqLabel: 'Ring Density', freqMin: 2, freqMax: 28, freqUnit: '',
    driftLabel: 'Wave Speed', driftMin: 0.2, driftMax: 5.0, driftUnit: 'x',
    defaults: [0.2, 0.95, 6, 16, 0.8, 2.6], primaryDriver: 'BEAT_PULSE',
  },
  BEAT_BLOOM_STROBE: {
    id: 'BEAT_BLOOM_STROBE', displayName: 'Beat Bloom & Strobe', category: 'Hybrid',
    description: 'Transient luminance halo, radial pulse & micro-shake',
    amountLabel: 'Bloom Halo', amountMin: 0, amountMax: 1.2, amountUnit: '',
    freqLabel: 'Micro Shake', freqMin: 0, freqMax: 28, freqUnit: 'px',
    driftLabel: 'Strobe Flash', driftMin: 0, driftMax: 0.8, driftUnit: '',
    defaults: [0.2, 0.85, 0, 10, 0, 0.35], primaryDriver: 'BEAT_PULSE',
  },
  KALEIDO_TILE_MOSAIC: {
    id: 'KALEIDO_TILE_MOSAIC', displayName: 'Tile Mosaic Matrix', category: 'Spatial',
    description: 'Multi-cell grid replication overlapping the canvas',
    amountLabel: 'Grid Tiles', amountMin: 1, amountMax: 6, amountUnit: 'x',
    freqLabel: 'Cell Margin', freqMin: 0, freqMax: 0.25, freqUnit: '',
    driftLabel: 'Alternate Flip', driftMin: 0, driftMax: 1, driftUnit: '',
    defaults: [2, 3, 0.01, 0.06, 0.5, 1], primaryDriver: 'BASS',
  },
  CRT_SCANLINE_WARP: {
    id: 'CRT_SCANLINE_WARP', displayName: 'CRT Scanline & Glow', category: 'GPU Shader',
    description: 'Analog phosphor scanlines & barrel curvature vignette',
    amountLabel: 'Scanline Depth', amountMin: 0, amountMax: 0.9, amountUnit: '',
    freqLabel: 'Line Spacing', freqMin: 3, freqMax: 16, freqUnit: 'px',
    driftLabel: 'Barrel Curve', driftMin: 0, driftMax: 1.0, driftUnit: '',
    defaults: [0.2, 0.5, 4, 8, 0.15, 0.55], primaryDriver: 'BASS',
  },
  MILK_PER_PIXEL_WARP: {
    id: 'MILK_PER_PIXEL_WARP', displayName: 'MilkDrop Liquid Warp', category: 'MilkDrop',
    description: 'Per-pixel sinusoidal warp_scale feedback melting pixels smoothly',
    amountLabel: 'Warp Intensity', amountMin: 0, amountMax: 1.6, amountUnit: '',
    freqLabel: 'Warp Scale', freqMin: 1, freqMax: 14, freqUnit: '',
    driftLabel: 'Flow Speed', driftMin: -3, driftMax: 3, driftUnit: 'x',
    defaults: [0.25, 1.05, 2.5, 8.0, 0.4, 2.0], primaryDriver: 'SUB_BASS',
  },
  MILK_RADIAL_TUNNEL_PULL: {
    id: 'MILK_RADIAL_TUNNEL_PULL', displayName: 'MilkDrop Zoom & ZoomExp', category: 'MilkDrop',
    description: 'Non-linear radial zoom exponent creating hyperspace tunnel pull',
    amountLabel: 'Radial Zoom', amountMin: 0.85, amountMax: 1.18, amountUnit: 'x',
    freqLabel: 'Zoom Exponent', freqMin: 0.3, freqMax: 3.5, freqUnit: '',
    driftLabel: 'Center Pulse', driftMin: -0.3, driftMax: 0.3, driftUnit: '',
    defaults: [0.96, 1.12, 0.8, 2.4, -0.08, 0.14], primaryDriver: 'SUB_BASS',
  },
  MILK_ANAMORPHIC_STRETCH: {
    id: 'MILK_ANAMORPHIC_STRETCH', displayName: 'MilkDrop Stretch & Pan', category: 'MilkDrop',
    description: 'Independent sx/sy anamorphic stretch & dx/dy directional drift',
    amountLabel: 'Stretch X/Y', amountMin: 0.7, amountMax: 1.35, amountUnit: 'x',
    freqLabel: 'Drift Angle', freqMin: 0, freqMax: 360, freqUnit: '°',
    driftLabel: 'Drift Speed', driftMin: 0, driftMax: 0.08, driftUnit: '',
    defaults: [0.88, 1.16, 0, 180, 0.005, 0.035], primaryDriver: 'BASS',
  },
  MILK_ANGULAR_PINWHEEL: {
    id: 'MILK_ANGULAR_PINWHEEL', displayName: 'MilkDrop Pinwheel Twist', category: 'MilkDrop',
    description: 'Classic rot + sin(rad) + cos(ang) pinwheel vortex equations',
    amountLabel: 'Pinwheel Rot', amountMin: -2.5, amountMax: 2.5, amountUnit: 'rad',
    freqLabel: 'Radial Ripples', freqMin: 1, freqMax: 12, freqUnit: '',
    driftLabel: 'Petal Lobes', driftMin: 0, driftMax: 10, driftUnit: '',
    defaults: [-1.2, 1.5, 2, 8, 2, 6], primaryDriver: 'LFO_TRIANGLE',
  },
  MILK_EDGE_SOLARIZE: {
    id: 'MILK_EDGE_SOLARIZE', displayName: 'MilkDrop Solarize Fold', category: 'MilkDrop',
    description: 'Psychedelic trigonometric RGB solarization & electric edge fold',
    amountLabel: 'Solarize Mix', amountMin: 0, amountMax: 1.0, amountUnit: '',
    freqLabel: 'Color Fold Freq', freqMin: 1, freqMax: 8, freqUnit: '',
    driftLabel: 'Phase Shift', driftMin: 0, driftMax: 6.28, driftUnit: '',
    defaults: [0.2, 0.85, 1.5, 5.0, 0, 3.14], primaryDriver: 'BEAT_PULSE',
  },
  MILK_POSTERIZE_QUANTIZE: {
    id: 'MILK_POSTERIZE_QUANTIZE', displayName: 'MilkDrop Contour Bands', category: 'MilkDrop',
    description: 'Quantizes luminance into glowing topographic contour bands',
    amountLabel: 'Band Strength', amountMin: 0, amountMax: 1.0, amountUnit: '',
    freqLabel: 'Color Levels', freqMin: 2, freqMax: 16, freqUnit: '',
    driftLabel: 'Edge Accent', driftMin: 0, driftMax: 1.0, driftUnit: '',
    defaults: [0.25, 0.85, 4, 10, 0.2, 0.8], primaryDriver: 'BASS',
  },
  MILK_MIRROR_QUAD: {
    id: 'MILK_MIRROR_QUAD', displayName: 'MilkDrop 4-Way Mirror', category: 'MilkDrop',
    description: '4-quadrant kaleidoscope mirror with optional color inversion',
    amountLabel: 'Mirror Blend', amountMin: 0, amountMax: 1.0, amountUnit: '',
    freqLabel: 'Quadrant Offset', freqMin: -0.35, freqMax: 0.35, freqUnit: '',
    driftLabel: 'Invert Mix', driftMin: 0, driftMax: 1.0, driftUnit: '',
    defaults: [0.35, 1.0, -0.12, 0.12, 0, 0.4], primaryDriver: 'BASS',
  },
  MILK_POLAR_UNWRAP: {
    id: 'MILK_POLAR_UNWRAP', displayName: 'MilkDrop Polar Unwrap', category: 'MilkDrop',
    description: 'Projects Cartesian coordinates into polar tunnel/spiral space',
    amountLabel: 'Polar Mix', amountMin: 0, amountMax: 1.0, amountUnit: '',
    freqLabel: 'Spiral Arms', freqMin: 1, freqMax: 8, freqUnit: '',
    driftLabel: 'Tunnel Spin', driftMin: -3, driftMax: 3, driftUnit: 'x',
    defaults: [0.2, 0.9, 2, 6, -1.5, 1.5], primaryDriver: 'BASS',
  },
};

export const TransformerList = Object.values(TransformerTypes);

export const Palettes = [
  { id: 'acid_sunset', name: 'Acid Sunset', colors: ['#FF2A85', '#FF7B00', '#FFD166', '#7209B7'] },
  { id: 'bio_abyss', name: 'Bioluminescent Abyss', colors: ['#00F5D4', '#00BBF9', '#3A0CA3', '#72EFDD'] },
  { id: 'uv_prism', name: 'Ultraviolet Prism', colors: ['#9B5DE5', '#F15BB5', '#00F5D4', '#FEE440'] },
  { id: 'infrared', name: 'Infrared Thermal', colors: ['#FF0A54', '#FF758F', '#FFB703', '#FFF3B0'] },
  { id: 'liquid_mercury', name: 'Liquid Mercury', colors: ['#E0FBFC', '#98C1D9', '#5C7AEA', '#EE6C4D'] },
  { id: 'forest_psy', name: 'Forest Psychedelia', colors: ['#06D6A0', '#80ED99', '#D81159', '#5E60CE'] },
  { id: 'cyber_noir', name: 'Cyber Noir', colors: ['#00F0FF', '#FF0055', '#7B2CBF', '#0B132B'] },
  { id: 'solar_flare', name: 'Solar Flare', colors: ['#FF4800', '#FF9E00', '#FFD000', '#8F00FF'] },
  { id: 'pastel_dream', name: 'Pastel Dream', colors: ['#FFAFCC', '#BDE0FE', '#CDB4DB', '#A2D2FF'] },
  { id: 'crt_phosphor', name: 'CRT Phosphor', colors: ['#38FF62', '#00F5D4', '#0096C7', '#B5FF8A'] },
  { id: 'aurora', name: 'Aurora Borealis', colors: ['#2EC4B6', '#80FFDB', '#5390D9', '#C77DFF'] },
  { id: 'vaporwave', name: 'Vaporwave Neon', colors: ['#FF71CE', '#01CDFE', '#05FFA1', '#B967FF'] },
];

export const TransitionCurves = [
  { id: 'SMOOTHSTEP', label: 'Smooth', description: 'Silky ease-in-out optical & shader dissolve' },
  { id: 'EQUAL_POWER', label: 'Eq Power', description: 'Constant-luminance trigonometric cross-fade' },
  { id: 'LINEAR', label: 'Linear', description: 'Uniform straight-line parameter fade' },
  { id: 'BEAT_PUNCH', label: 'Beat Punch', description: 'Fast energetic snap-in with smooth outgoing tail' },
  { id: 'COSINE_DIP', label: 'Dip Fade', description: 'Cinematic obsidian dip at midpoint before blooming' },
];

export const SynthMusicStyles = [
  { id: 'TECHNO_PULSE', label: 'Techno Pulse', defaultBpm: 128 },
  { id: 'PSYCHEDELIC_ARP', label: 'Psychedelic Arp', defaultBpm: 138 },
  { id: 'DUB_BASS', label: 'Dub Sub-Bass', defaultBpm: 112 },
  { id: 'AMBIENT_DRIFT', label: 'Ambient Drift', defaultBpm: 92 },
];

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic LFO math matching LfoMath in TempoAndLfoModels.kt */
export const LfoMath = {
  evaluateNormalized(waveform, totalCycles, dutyCycle = 0.5, seedOffset = 0) {
    const p = ((totalCycles % 1) + 1) % 1;
    const duty = clamp(dutyCycle, 0.1, 0.9);
    let raw = 0.5;
    switch (waveform) {
      case 'SINE':
        raw = 0.5 + 0.5 * Math.sin(2 * Math.PI * p);
        break;
      case 'TRIANGLE':
        raw = p < duty ? p / duty : (1 - p) / (1 - duty);
        break;
      case 'SAW_UP':
        raw = p;
        break;
      case 'SAW_DOWN':
        raw = 1 - p;
        break;
      case 'SQUARE':
        raw = p < duty ? 1 : 0;
        break;
      case 'SAMPLE_HOLD': {
        const step = Math.floor(totalCycles);
        let z = (Math.imul(step, 1597334677) ^ Math.imul(seedOffset + 1, 3812015801)) >>> 0;
        z = Math.imul(z ^ (z >>> 15), 2246822519) >>> 0;
        z = Math.imul(z ^ (z >>> 13), 3266489917) >>> 0;
        z = (z ^ (z >>> 16)) >>> 0;
        raw = z / 4294967295;
        break;
      }
      case 'CHAOS': {
        const t = totalCycles * 2 * Math.PI;
        const n = Math.sin(t * 0.73) * 0.5 + Math.sin(t * 1.37 + 1.3) * 0.3 + Math.sin(t * 2.41 + 2.7) * 0.2;
        raw = n * 0.5 + 0.5;
        break;
      }
      default:
        raw = 0.5 + 0.5 * Math.sin(2 * Math.PI * p);
    }
    return clamp(raw, 0, 1);
  },

  applyDepth(normalizedWave, depth) {
    const d = clamp(depth, 0, 1);
    return clamp(0.5 + (normalizedWave - 0.5) * d, 0, 1);
  },
};

export function createScopedParam(overrides) {
  return {
    id: uid('p'),
    label: 'Param',
    unit: '',
    hardMin: 0,
    hardMax: 1,
    scopeMin: 0.2,
    scopeMax: 0.8,
    driver: 'FIXED',
    curve: 'LINEAR',
    attackMs: 35,
    releaseMs: 180,
    lfoHz: 0.35,
    lfoPhaseDeg: 0,
    lfoTempoSynced: true,
    beatDivision: 'DIV_QUARTER',
    tempoQuantizeHold: false,
    inverted: false,
    locked: false,
    ...overrides,
  };
}

export function createAudioFilter(overrides = {}) {
  return {
    lowCutHz: 20,
    highCutHz: 20000,
    thresholdGate: 0,
    ceilingClamp: 1,
    gain: 1,
    ...overrides,
  };
}

export function defaultLfoBank() {
  return [
    {
      id: 1, name: 'LFO 1', enabled: true, waveform: 'SINE', tempoSynced: true,
      beatDivision: 'DIV_QUARTER', rateHz: 0.5, phaseDeg: 0, depth: 1.0, dutyCycle: 0.5, retriggerOnBeat: false,
    },
    {
      id: 2, name: 'LFO 2', enabled: true, waveform: 'TRIANGLE', tempoSynced: true,
      beatDivision: 'DIV_HALF', rateHz: 0.25, phaseDeg: 90, depth: 1.0, dutyCycle: 0.5, retriggerOnBeat: false,
    },
    {
      id: 3, name: 'LFO 3', enabled: true, waveform: 'SAMPLE_HOLD', tempoSynced: true,
      beatDivision: 'DIV_EIGHTH', rateHz: 1.25, phaseDeg: 0, depth: 0.85, dutyCycle: 0.5, retriggerOnBeat: true,
    },
  ];
}

export function defaultDspSettings() {
  return {
    inputGainDb: 6,
    noiseFloor: 0.02,
    fftWindow: 'HANN',
    beatThreshold: 1.35,
    beatCooldownMs: 140,
    bassTiltDb: 3,
    globalSmoothing: 0.55,
    tempoSync: {
      enabled: true,
      mode: 'AUTO_BEAT',
      manualBpm: 126,
      tapBpm: 126,
      bpmMultiplier: 1.0,
      lockVisualOscillators: true,
      quantizeTransformerChanges: false,
      transformerQuantizeDivision: 'DIV_QUARTER',
    },
  };
}

export function defaultColorEngine(paletteId = 'acid_sunset') {
  return {
    paletteId,
    useCustomPalette: false,
    customColors: ['#00F5D4', '#FF2A85', '#FFB703', '#7B2CBF'],
    locked: false,
    hueShift: createScopedParam({
      id: 'color_hue_shift', label: 'Hue Shift', unit: '°',
      hardMin: 0, hardMax: 360, scopeMin: 0, scopeMax: 90,
      driver: 'SPECTRAL_CENTROID', curve: 'LINEAR',
    }),
    hueDriftSpeed: createScopedParam({
      id: 'color_hue_drift', label: 'Auto Hue Drift', unit: '°/s',
      hardMin: 0, hardMax: 120, scopeMin: 8, scopeMax: 38,
      driver: 'OVERALL_RMS', curve: 'LINEAR',
    }),
    saturation: createScopedParam({
      id: 'color_sat', label: 'Saturation', unit: '',
      hardMin: 0.2, hardMax: 1.5, scopeMin: 0.9, scopeMax: 1.2,
      driver: 'BASS',
    }),
    contrast: createScopedParam({
      id: 'color_contrast', label: 'Luma Boost', unit: 'x',
      hardMin: 0.6, hardMax: 1.8, scopeMin: 0.95, scopeMax: 1.35,
      driver: 'BEAT_PULSE',
    }),
    beatFlash: createScopedParam({
      id: 'color_beat_flash', label: 'Beat Chroma Flash', unit: '',
      hardMin: 0, hardMax: 1.0, scopeMin: 0, scopeMax: 0.45,
      driver: 'BEAT_PULSE', curve: 'EXPONENTIAL',
    }),
  };
}

export function createLayer(styleTypeId, blendMode = 'SCREEN', audioFilter = createAudioFilter(), driverHint = 'BASS', id = uid('l')) {
  const st = VisualStyleTypes[styleTypeId] || VisualStyleTypes.RADIAL_MANDALA;
  const [pMin, pMax, sMin, sMax, tMin, tMax] = st.defaults;
  return {
    id,
    styleType: st.id,
    enabled: true,
    solo: false,
    locked: false,
    blendMode,
    audioFilter: createAudioFilter(audioFilter),
    opacity: createScopedParam({
      id: `${id}_opacity`, label: 'Opacity',
      hardMin: 0, hardMax: 1, scopeMin: 0.55, scopeMax: 0.95, driver: 'FILTERED_BAND',
    }),
    scale: createScopedParam({
      id: `${id}_scale`, label: 'Scale', unit: 'x',
      hardMin: 0.3, hardMax: 2.4, scopeMin: 0.88, scopeMax: 1.22, driver: driverHint,
    }),
    rotationSpeed: createScopedParam({
      id: `${id}_rot`, label: 'Spin Speed', unit: '°/s',
      hardMin: -120, hardMax: 120, scopeMin: -18, scopeMax: 28, driver: 'LFO_SINE', lfoHz: 0.15,
    }),
    offsetX: createScopedParam({
      id: `${id}_ox`, label: 'Center X',
      hardMin: -0.5, hardMax: 0.5, scopeMin: 0, scopeMax: 0, driver: 'FIXED',
    }),
    offsetY: createScopedParam({
      id: `${id}_oy`, label: 'Center Y',
      hardMin: -0.5, hardMax: 0.5, scopeMin: 0, scopeMax: 0, driver: 'FIXED',
    }),
    primaryParam: createScopedParam({
      id: `${id}_p1`, label: st.primaryLabel, unit: st.primaryUnit,
      hardMin: st.primaryMin, hardMax: st.primaryMax, scopeMin: pMin, scopeMax: pMax,
      driver: 'SPECTRAL_CENTROID',
    }),
    secondaryParam: createScopedParam({
      id: `${id}_p2`, label: st.secondaryLabel, unit: st.secondaryUnit,
      hardMin: st.secondaryMin, hardMax: st.secondaryMax, scopeMin: sMin, scopeMax: sMax,
      driver: driverHint,
    }),
    tertiaryParam: createScopedParam({
      id: `${id}_p3`, label: st.tertiaryLabel, unit: st.tertiaryUnit,
      hardMin: st.tertiaryMin, hardMax: st.tertiaryMax, scopeMin: tMin, scopeMax: tMax,
      driver: 'TREBLE',
    }),
  };
}

export function createTransformer(typeId, enabled = true, id = uid('t')) {
  const tx = TransformerTypes[typeId] || TransformerTypes.KALEIDOSCOPE_MIRROR;
  const [aMin, aMax, fMin, fMax, dMin, dMax] = tx.defaults;
  return {
    id,
    type: tx.id,
    enabled,
    locked: false,
    audioFilter: createAudioFilter(),
    amount: createScopedParam({
      id: `${id}_amt`, label: tx.amountLabel, unit: tx.amountUnit,
      hardMin: tx.amountMin, hardMax: tx.amountMax, scopeMin: aMin, scopeMax: aMax,
      driver: tx.primaryDriver,
    }),
    frequency: createScopedParam({
      id: `${id}_freq`, label: tx.freqLabel, unit: tx.freqUnit,
      hardMin: tx.freqMin, hardMax: tx.freqMax, scopeMin: fMin, scopeMax: fMax,
      driver: 'LFO_SINE', lfoHz: 0.22,
    }),
    phaseOrDrift: createScopedParam({
      id: `${id}_drift`, label: tx.driftLabel, unit: tx.driftUnit,
      hardMin: tx.driftMin, hardMax: tx.driftMax, scopeMin: dMin, scopeMax: dMax,
      driver: 'LOW_MID',
    }),
  };
}

export function cloneDeep(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function buildBuiltInPresets() {
  return [
    {
      id: 'hyperspace_mandala',
      name: 'Hyperspace Mandala',
      subtitle: 'Nebula plasma + radial petals + kaleidoscope & feedback echo',
      paletteId: 'acid_sunset',
      isBuiltIn: true,
      colorEngine: defaultColorEngine('acid_sunset'),
      dspSettings: defaultDspSettings(),
      lfoBank: defaultLfoBank(),
      layers: [
        createLayer('NEBULA_FLUID', 'NORMAL', { lowCutHz: 20, highCutHz: 220 }, 'SUB_BASS', 'l_neb'),
        createLayer('RADIAL_MANDALA', 'SCREEN', { lowCutHz: 60, highCutHz: 3500 }, 'BASS', 'l_man'),
        createLayer('OSCILLOSCOPE_RIBBON', 'ADD', { lowCutHz: 400, highCutHz: 14000 }, 'HIGH_MID', 'l_osc'),
      ],
      transformers: [
        createTransformer('KALEIDOSCOPE_MIRROR', true, 't_kal'),
        createTransformer('FEEDBACK_ECHO', true, 't_echo'),
        createTransformer('CHROMATIC_SPLIT', true, 't_rgb'),
        createTransformer('BEAT_BLOOM_STROBE', true, 't_bloom'),
      ],
    },
    {
      id: 'acid_oscilloscope',
      name: 'Acid Oscilloscope',
      subtitle: 'Harmonic ribbons + spirograph + wave fold & vortex swirl',
      paletteId: 'uv_prism',
      isBuiltIn: true,
      colorEngine: defaultColorEngine('uv_prism'),
      dspSettings: defaultDspSettings(),
      lfoBank: defaultLfoBank(),
      layers: [
        createLayer('HARMONIC_SPIROGRAPH', 'SCREEN', { lowCutHz: 40, highCutHz: 900 }, 'BASS', 'l_spi'),
        createLayer('OSCILLOSCOPE_RIBBON', 'ADD', { lowCutHz: 120, highCutHz: 12000 }, 'OVERALL_RMS', 'l_osc2'),
        createLayer('PARTICLE_STARBURST', 'SCREEN', { lowCutHz: 2500, highCutHz: 18000 }, 'TREBLE', 'l_part'),
      ],
      transformers: [
        createTransformer('WAVE_FOLD_WARP', true, 't_wf'),
        createTransformer('VORTEX_SWIRL', true, 't_vor'),
        createTransformer('FEEDBACK_ECHO', true, 't_echo2'),
      ],
    },
    {
      id: 'cyber_tunnel',
      name: 'Cyber Tunnel Overdrive',
      subtitle: '3D warp grid + starburst + chromatic split & CRT scanlines',
      paletteId: 'cyber_noir',
      isBuiltIn: true,
      colorEngine: defaultColorEngine('cyber_noir'),
      dspSettings: defaultDspSettings(),
      lfoBank: defaultLfoBank(),
      layers: [
        createLayer('TUNNEL_WARP_GRID', 'SCREEN', { lowCutHz: 20, highCutHz: 300 }, 'BEAT_PULSE', 'l_tun'),
        createLayer('PARTICLE_STARBURST', 'ADD', { lowCutHz: 1000, highCutHz: 16000 }, 'TREBLE', 'l_star'),
        createLayer('RADIAL_MANDALA', 'DIFFERENCE', { lowCutHz: 120, highCutHz: 2200 }, 'LOW_MID', 'l_man2'),
      ],
      transformers: [
        createTransformer('CHROMATIC_SPLIT', true, 't_rgb2'),
        createTransformer('CRT_SCANLINE_WARP', true, 't_crt'),
        createTransformer('BEAT_BLOOM_STROBE', true, 't_bloom2'),
      ],
    },
    {
      id: 'liquid_prism',
      name: 'Liquid Prism Echo',
      subtitle: 'Metaballs + fluid aurora + ripple shockwaves & tile mosaic',
      paletteId: 'bio_abyss',
      isBuiltIn: true,
      colorEngine: defaultColorEngine('bio_abyss'),
      dspSettings: defaultDspSettings(),
      lfoBank: defaultLfoBank(),
      layers: [
        createLayer('LIQUID_BLOBS', 'SCREEN', { lowCutHz: 20, highCutHz: 400 }, 'SUB_BASS', 'l_blob'),
        createLayer('NEBULA_FLUID', 'OVERLAY', { lowCutHz: 200, highCutHz: 4000 }, 'LOW_MID', 'l_neb2'),
        createLayer('HARMONIC_SPIROGRAPH', 'ADD', { lowCutHz: 1200, highCutHz: 16000 }, 'TREBLE', 'l_spi2'),
      ],
      transformers: [
        createTransformer('RIPPLE_INTERFERENCE', true, 't_rip'),
        createTransformer('KALEIDO_TILE_MOSAIC', true, 't_tile'),
        createTransformer('FEEDBACK_ECHO', true, 't_echo3'),
      ],
    },
    {
      id: 'horizon_fever',
      name: 'Synthwave Horizon',
      subtitle: 'Scrolling terrain ridges + sun mandala + wave fold & CRT glow',
      paletteId: 'vaporwave',
      isBuiltIn: true,
      colorEngine: defaultColorEngine('vaporwave'),
      dspSettings: defaultDspSettings(),
      lfoBank: defaultLfoBank(),
      layers: [
        createLayer('RADIAL_MANDALA', 'SCREEN', { lowCutHz: 20, highCutHz: 250 }, 'BASS', 'l_sun'),
        createLayer('TERRAIN_HORIZON', 'ADD', { lowCutHz: 80, highCutHz: 10000 }, 'OVERALL_RMS', 'l_ter'),
      ],
      transformers: [
        createTransformer('CRT_SCANLINE_WARP', true, 't_crt2'),
        createTransformer('WAVE_FOLD_WARP', true, 't_wf2'),
        createTransformer('CHROMATIC_SPLIT', true, 't_rgb3'),
      ],
    },
    {
      id: 'geiss_warp_reactor',
      name: 'Geiss Warp Reactor',
      subtitle: 'MilkDrop wave matrix + custom shapes + per-pixel liquid warp & zoomexp',
      paletteId: 'uv_prism',
      isBuiltIn: true,
      colorEngine: defaultColorEngine('uv_prism'),
      dspSettings: defaultDspSettings(),
      lfoBank: defaultLfoBank(),
      layers: [
        createLayer('MILK_MOTION_SHAPES', 'SCREEN', { lowCutHz: 20, highCutHz: 240 }, 'SUB_BASS', 'l_mshape'),
        createLayer('MILK_WAVE_MATRIX', 'ADD', { lowCutHz: 120, highCutHz: 12000 }, 'OVERALL_RMS', 'l_mwave'),
      ],
      transformers: [
        createTransformer('FEEDBACK_ECHO', true, 't_mecho'),
        createTransformer('MILK_RADIAL_TUNNEL_PULL', true, 't_mzoom'),
        createTransformer('MILK_PER_PIXEL_WARP', true, 't_mwarp'),
        createTransformer('MILK_EDGE_SOLARIZE', true, 't_msol'),
      ],
    },
    {
      id: 'milkdrop_pinwheel',
      name: 'MilkDrop Acid Pinwheel',
      subtitle: 'Vector flow + solar corona + pinwheel twist + 4-way mirror + echo',
      paletteId: 'aurora',
      isBuiltIn: true,
      colorEngine: defaultColorEngine('aurora'),
      dspSettings: defaultDspSettings(),
      lfoBank: defaultLfoBank(),
      layers: [
        createLayer('MILK_SOLAR_CORONA', 'SCREEN', { lowCutHz: 30, highCutHz: 600 }, 'BASS', 'l_corona'),
        createLayer('MILK_VECTOR_FIELD', 'ADD', { lowCutHz: 400, highCutHz: 16000 }, 'TREBLE', 'l_vec'),
      ],
      transformers: [
        createTransformer('FEEDBACK_ECHO', true, 't_pecho'),
        createTransformer('MILK_ANGULAR_PINWHEEL', true, 't_pin'),
        createTransformer('MILK_MIRROR_QUAD', true, 't_quad'),
        createTransformer('CHROMATIC_SPLIT', true, 't_prgb'),
      ],
    },
    {
      id: 'solaris_polar_matrix',
      name: 'Solaris Polar Matrix',
      subtitle: 'MilkDrop wave matrix + polar unwrap + contour bands + anamorphic stretch',
      paletteId: 'infrared',
      isBuiltIn: true,
      colorEngine: defaultColorEngine('infrared'),
      dspSettings: defaultDspSettings(),
      lfoBank: defaultLfoBank(),
      layers: [
        createLayer('MILK_WAVE_MATRIX', 'SCREEN', { lowCutHz: 40, highCutHz: 4000 }, 'BASS', 'l_swave'),
        createLayer('MILK_MOTION_SHAPES', 'DIFFERENCE', { lowCutHz: 200, highCutHz: 14000 }, 'HIGH_MID', 'l_sshape'),
      ],
      transformers: [
        createTransformer('FEEDBACK_ECHO', true, 't_secho'),
        createTransformer('MILK_POLAR_UNWRAP', true, 't_spol'),
        createTransformer('MILK_ANAMORPHIC_STRETCH', true, 't_sstr'),
        createTransformer('MILK_POSTERIZE_QUANTIZE', true, 't_spost'),
      ],
    },
  ];
}

/** Stateful modulation matrix matching ModulationEvaluator in ScopedParam.kt */
export class ModulationEvaluator {
  constructor() {
    this.smoothedNorms = new Map();
    this.quantizedHoldMap = new Map();
  }

  reset() {
    this.smoothedNorms.clear();
    this.quantizedHoldMap.clear();
  }

  evaluateAudioSlice(frame, filter) {
    const spectrum = frame.linearSpectrum;
    if (!spectrum || spectrum.length === 0) return 0;
    const nyquist = frame.sampleRateHz * 0.5;
    const binHz = nyquist / spectrum.length;
    const lowHz = clamp(Math.min(filter.lowCutHz, filter.highCutHz), 20, 20000);
    const highHz = clamp(Math.max(filter.lowCutHz, filter.highCutHz), 20, 20000);
    const startBin = clamp(Math.floor(lowHz / binHz), 0, spectrum.length - 1);
    const endBin = clamp(Math.floor(highHz / binHz), startBin, spectrum.length - 1);

    let sum = 0;
    let peak = 0;
    let count = 0;
    for (let i = startBin; i <= endBin; i++) {
      const mag = spectrum[i];
      sum += mag;
      if (mag > peak) peak = mag;
      count++;
    }
    const avg = count > 0 ? sum / count : 0;
    const blended = (avg * 0.65 + peak * 0.35) * (filter.gain ?? 1);
    const gate = filter.thresholdGate ?? 0;
    const ceil = filter.ceilingClamp ?? 1;
    if (blended < gate) return 0;
    const denom = Math.max(0.05, ceil - gate);
    return clamp((blended - gate) / denom, 0, 1);
  }

  evaluate(stateKey, param, frame, filterEnergy, timeSec, dtSec, tempo = null, forceTempoQuantize = false) {
    const phaseOffsetCycles = (param.lfoPhaseDeg || 0) / 360.0;
    const useTempoClock = tempo && tempo.enabled && tempo.lockVisualOscillators && param.lfoTempoSynced;
    const divInfo = BeatDivisionById[param.beatDivision] || BeatDivisionById.DIV_QUARTER;

    const localLfoCycles = () => {
      const base = useTempoClock
        ? tempo.totalBeats * divInfo.cyclesPerBeat
        : timeSec * (param.lfoHz || 0.35);
      return base + phaseOffsetCycles;
    };

    let rawNorm = 0.5;
    switch (param.driver) {
      case 'FIXED': rawNorm = 0.5; break;
      case 'SUB_BASS': rawNorm = frame.subBass; break;
      case 'BASS': rawNorm = frame.bass; break;
      case 'LOW_MID': rawNorm = frame.lowMid; break;
      case 'HIGH_MID': rawNorm = frame.highMid; break;
      case 'TREBLE': rawNorm = frame.treble; break;
      case 'OVERALL_RMS': rawNorm = frame.overallRms; break;
      case 'BEAT_PULSE': rawNorm = frame.beatPulse; break;
      case 'SPECTRAL_CENTROID': rawNorm = frame.spectralCentroid; break;
      case 'FILTERED_BAND': rawNorm = filterEnergy; break;
      case 'LFO_SINE':
      case 'LFO_TRIANGLE':
      case 'LFO_SAW_UP':
      case 'LFO_SAW_DOWN':
      case 'LFO_SQUARE':
      case 'LFO_SAMPLE_HOLD':
      case 'CHAOS_DRIFT': {
        const wf = DriverById[param.driver]?.lfoWave || 'SINE';
        rawNorm = LfoMath.evaluateNormalized(wf, localLfoCycles(), 0.5, hashString(param.id || stateKey));
        break;
      }
      case 'TEMPO_PULSE': {
        const cycles = (tempo && tempo.enabled)
          ? tempo.totalBeats * divInfo.cyclesPerBeat
          : timeSec * 2.0 * divInfo.cyclesPerBeat;
        const frac = (((cycles + phaseOffsetCycles) % 1) + 1) % 1;
        rawNorm = Math.pow(1 - frac, 2.2);
        break;
      }
      case 'TEMPO_SAW': {
        const cycles = (tempo && tempo.enabled)
          ? tempo.totalBeats * divInfo.cyclesPerBeat
          : timeSec * 2.0 * divInfo.cyclesPerBeat;
        rawNorm = (((cycles + phaseOffsetCycles) % 1) + 1) % 1;
        break;
      }
      case 'LFO_BUS_1': rawNorm = tempo ? tempo.lfoBusValues[0] : 0.5; break;
      case 'LFO_BUS_2': rawNorm = tempo ? tempo.lfoBusValues[1] : 0.5; break;
      case 'LFO_BUS_3': rawNorm = tempo ? tempo.lfoBusValues[2] : 0.5; break;
      default: rawNorm = 0.5;
    }
    rawNorm = clamp(rawNorm, 0, 1);

    let curved = rawNorm;
    switch (param.curve) {
      case 'EXPONENTIAL': curved = rawNorm * rawNorm; break;
      case 'LOGARITHMIC': curved = Math.pow(rawNorm, 0.55); break;
      case 'STEP_4': curved = Math.round(rawNorm * 4) / 4; break;
      case 'GATE': curved = rawNorm > 0.35 ? 1 : 0; break;
      default: curved = rawNorm;
    }

    const target = param.inverted ? 1 - curved : curved;
    const shouldQuantize = (param.tempoQuantizeHold || forceTempoQuantize) && tempo && tempo.enabled && param.driver !== 'FIXED';

    let smoothed;
    if (param.driver === 'FIXED') {
      smoothed = 0.5;
    } else if (shouldQuantize) {
      const qDivId = param.tempoQuantizeHold ? param.beatDivision : tempo.transformerQuantizeDivision;
      const qDiv = BeatDivisionById[qDivId] || BeatDivisionById.DIV_QUARTER;
      const tickIdx = Math.floor(tempo.totalBeats * qDiv.cyclesPerBeat);
      const held = this.quantizedHoldMap.get(stateKey);
      if (!held || held.tick !== tickIdx) {
        this.quantizedHoldMap.set(stateKey, { tick: tickIdx, val: target });
        smoothed = target;
      } else {
        smoothed = held.val;
      }
      smoothed = clamp(smoothed, 0, 1);
    } else {
      const prev = this.smoothedNorms.has(stateKey) ? this.smoothedNorms.get(stateKey) : target;
      const tauMs = target >= prev ? (param.attackMs || 35) : (param.releaseMs || 180);
      const tauSec = Math.max(0.004, tauMs / 1000);
      const alpha = clamp(1 - Math.exp(-dtSec / tauSec), 0.02, 1);
      smoothed = clamp(prev + (target - prev) * alpha, 0, 1);
    }

    this.smoothedNorms.set(stateKey, smoothed);
    const lo = clamp(Math.min(param.scopeMin, param.scopeMax), param.hardMin, param.hardMax);
    const hi = clamp(Math.max(param.scopeMin, param.scopeMax), param.hardMin, param.hardMax);
    return lo + (hi - lo) * smoothed;
  }
}

/** Color Engine matching ColorEngine.kt */
export const ColorEngine = {
  hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.slice(0, 6), 16);
    return {
      r: ((num >> 16) & 255) / 255,
      g: ((num >> 8) & 255) / 255,
      b: (num & 255) / 255,
      a: 1,
    };
  },

  rgbaCss(c, alphaOverride = null) {
    const a = alphaOverride !== null ? clamp(alphaOverride, 0, 1) : clamp(c.a ?? 1, 0, 1);
    return `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, ${a.toFixed(3)})`;
  },

  activeBaseColors(config) {
    let hexList;
    if (config.useCustomPalette && Array.isArray(config.customColors) && config.customColors.length >= 2) {
      hexList = config.customColors;
    } else {
      const pal = Palettes.find((p) => p.id === config.paletteId) || Palettes[0];
      hexList = pal.colors;
    }
    return hexList.map((h) => this.hexToRgb(h));
  },

  adjustHsv(color, hueShiftDeg, saturationMul, lumaBoost, beatFlash, alpha = 1) {
    const { r, g, b } = color;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const delta = maxC - minC;

    let hue = 0;
    if (delta >= 1e-5) {
      if (maxC === r) hue = 60 * (((g - b) / delta) % 6);
      else if (maxC === g) hue = 60 * ((b - r) / delta + 2);
      else hue = 60 * ((r - g) / delta + 4);
    }
    if (hue < 0) hue += 360;
    const sat = maxC < 1e-5 ? 0 : delta / maxC;
    const val = maxC;

    const newHue = (((hue + hueShiftDeg) % 360) + 360) % 360;
    const newSat = clamp(sat * saturationMul * (1 - beatFlash * 0.35), 0, 1);
    const newVal = clamp(val * lumaBoost + beatFlash * 0.4, 0, 1);

    const c = newVal * newSat;
    const x = c * (1 - Math.abs(((newHue / 60) % 2) - 1));
    const m = newVal - c;

    let rp = 0, gp = 0, bp = 0;
    if (newHue < 60) [rp, gp, bp] = [c, x, 0];
    else if (newHue < 120) [rp, gp, bp] = [x, c, 0];
    else if (newHue < 180) [rp, gp, bp] = [0, c, x];
    else if (newHue < 240) [rp, gp, bp] = [0, x, c];
    else if (newHue < 300) [rp, gp, bp] = [x, 0, c];
    else [rp, gp, bp] = [c, 0, x];

    return {
      r: clamp(rp + m, 0, 1),
      g: clamp(gp + m, 0, 1),
      b: clamp(bp + m, 0, 1),
      a: clamp(alpha, 0, 1),
    };
  },

  transformPalette(colors, hueShiftDeg, saturationMul, lumaBoost, beatFlash) {
    return colors.map((c) => this.adjustHsv(c, hueShiftDeg, saturationMul, lumaBoost, beatFlash, c.a ?? 1));
  },

  samplePalette(palette, t) {
    if (!palette || palette.length === 0) return { r: 0, g: 0.96, b: 0.83, a: 1 };
    if (palette.length === 1) return palette[0];
    const w = ((t % 1) + 1) % 1;
    const scaled = w * (palette.length - 1);
    const idx = clamp(Math.floor(scaled), 0, palette.length - 2);
    const frac = scaled - idx;
    const a = palette[idx];
    const b = palette[idx + 1];
    return {
      r: a.r + (b.r - a.r) * frac,
      g: a.g + (b.g - a.g) * frac,
      b: a.b + (b.b - a.b) * frac,
      a: (a.a ?? 1) + ((b.a ?? 1) - (a.a ?? 1)) * frac,
    };
  },
};

/** Preset Transition Blender matching PresetTransition.kt */
export const PresetTransitionBlender = {
  evaluateGains(rawProgress, curve) {
    const t = clamp(rawProgress, 0, 1);
    switch (curve) {
      case 'LINEAR':
        return { outgoingGain: 1 - t, incomingGain: t, morphT: t };
      case 'EQUAL_POWER': {
        const theta = t * Math.PI * 0.5;
        const s = t * t * (3 - 2 * t);
        return { outgoingGain: Math.cos(theta), incomingGain: Math.sin(theta), morphT: s };
      }
      case 'BEAT_PUNCH': {
        const outG = Math.pow(1 - t, 2.2);
        const inG = 1 - Math.pow(1 - t, 3);
        return { outgoingGain: outG, incomingGain: inG, morphT: inG };
      }
      case 'COSINE_DIP': {
        if (t < 0.5) {
          const u = clamp(t * 2, 0, 1);
          const s = u * u * (3 - 2 * u);
          return { outgoingGain: 1 - s, incomingGain: 0, morphT: 0 };
        }
        const u = clamp((t - 0.5) * 2, 0, 1);
        const s = u * u * (3 - 2 * u);
        return { outgoingGain: 0, incomingGain: s, morphT: 1 };
      }
      case 'SMOOTHSTEP':
      default: {
        const s = t * t * (3 - 2 * t);
        return { outgoingGain: 1 - s, incomingGain: s, morphT: s };
      }
    }
  },

  neutralFor(type, ref) {
    switch (type) {
      case 'MILK_RADIAL_TUNNEL_PULL':
      case 'MILK_ANAMORPHIC_STRETCH':
        return [1, ref[1], 0];
      case 'FEEDBACK_ECHO':
        return [0, 1, 0];
      case 'CRT_SCANLINE_WARP':
        return [0, ref[1], 0];
      case 'BEAT_BLOOM_STROBE':
        return [0, 0, 0];
      case 'KALEIDOSCOPE_MIRROR':
        return [0, ref[1], 1];
      case 'KALEIDO_TILE_MOSAIC':
        return [1, 0, ref[2]];
      default:
        return [0, ref[1], ref[2]];
    }
  },

  interpolateTxMaps(from, to, t) {
    const f = clamp(t, 0, 1);
    if (f <= 0) return from;
    if (f >= 1) return to;
    const out = {};
    const keys = new Set([...Object.keys(from), ...Object.keys(to)]);
    for (const key of keys) {
      const a = from[key];
      const b = to[key];
      if (a && b) {
        out[key] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      } else if (a) {
        const n = this.neutralFor(key, a);
        out[key] = [a[0] + (n[0] - a[0]) * f, a[1] + (n[1] - a[1]) * f, a[2] + (n[2] - a[2]) * f];
      } else if (b) {
        const n = this.neutralFor(key, b);
        out[key] = [n[0] + (b[0] - n[0]) * f, n[1] + (b[1] - n[1]) * f, n[2] + (b[2] - n[2]) * f];
      }
    }
    return out;
  },

  lerpPalettes(from, to, t) {
    const f = clamp(t, 0, 1);
    if (!from || !from.length) return to;
    if (!to || !to.length) return from;
    const count = Math.max(from.length, to.length, 2);
    const out = [];
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const a = ColorEngine.samplePalette(from, u);
      const b = ColorEngine.samplePalette(to, u);
      out.push({
        r: clamp(a.r + (b.r - a.r) * f, 0, 1),
        g: clamp(a.g + (b.g - a.g) * f, 0, 1),
        b: clamp(a.b + (b.b - a.b) * f, 0, 1),
        a: 1,
      });
    }
    return out;
  },
};

/** Mutate unlocked parameters within scopes & randomize preserving locks */
export function mutateState(layers, transformers, colorEngine) {
  const driverIds = ModulationDrivers.map((d) => d.id);
  const curveIds = ResponseCurves.map((c) => c.id);
  const blendIds = LayerBlendModes.map((b) => b.id);

  const mutateParam = (p) => {
    if (p.locked) return p;
    const span = p.hardMax - p.hardMin;
    const jitter = span * 0.14;
    const a = clamp(p.scopeMin + (Math.random() * 2 - 1) * jitter, p.hardMin, p.hardMax);
    const b = clamp(p.scopeMax + (Math.random() * 2 - 1) * jitter, p.hardMin, p.hardMax);
    return {
      ...p,
      scopeMin: Math.min(a, b),
      scopeMax: Math.max(a, b),
      driver: Math.random() < 0.25 ? driverIds[Math.floor(Math.random() * driverIds.length)] : p.driver,
      curve: Math.random() < 0.2 ? curveIds[Math.floor(Math.random() * curveIds.length)] : p.curve,
    };
  };

  const nextLayers = layers.map((l) => (l.locked ? l : {
    ...l,
    blendMode: Math.random() < 0.35 ? blendIds[Math.floor(Math.random() * blendIds.length)] : l.blendMode,
    opacity: mutateParam(l.opacity),
    scale: mutateParam(l.scale),
    rotationSpeed: mutateParam(l.rotationSpeed),
    primaryParam: mutateParam(l.primaryParam),
    secondaryParam: mutateParam(l.secondaryParam),
    tertiaryParam: mutateParam(l.tertiaryParam),
  }));

  const nextTx = transformers.map((t) => (t.locked ? t : {
    ...t,
    enabled: Math.random() < 0.25 ? !t.enabled : t.enabled,
    amount: mutateParam(t.amount),
    frequency: mutateParam(t.frequency),
    phaseOrDrift: mutateParam(t.phaseOrDrift),
  }));

  const nextColor = colorEngine.locked ? colorEngine : {
    ...colorEngine,
    paletteId: Math.random() < 0.45 ? Palettes[Math.floor(Math.random() * Palettes.length)].id : colorEngine.paletteId,
    hueShift: mutateParam(colorEngine.hueShift),
    hueDriftSpeed: mutateParam(colorEngine.hueDriftSpeed),
    beatFlash: mutateParam(colorEngine.beatFlash),
  };

  return { layers: nextLayers, transformers: nextTx, colorEngine: nextColor };
}

export function randomizeState(currentLayers, currentTransformers, colorEngine) {
  const lockedLayers = currentLayers.filter((l) => l.locked);
  const styles = [...VisualStyleList].sort(() => Math.random() - 0.5);
  const blends = ['SCREEN', 'ADD', 'DIFFERENCE', 'EXCLUSION', 'OVERLAY', 'LIGHTEN'];
  const drivers = [
    'SUB_BASS', 'BASS', 'LOW_MID', 'HIGH_MID', 'TREBLE', 'BEAT_PULSE', 'SPECTRAL_CENTROID',
    'LFO_SINE', 'LFO_TRIANGLE', 'LFO_SAW_UP', 'LFO_SAMPLE_HOLD', 'CHAOS_DRIFT', 'LFO_BUS_1', 'LFO_BUS_2',
  ];

  const randScope = (p) => {
    if (p.locked) return p;
    const a = p.hardMin + Math.random() * (p.hardMax - p.hardMin);
    const b = p.hardMin + Math.random() * (p.hardMax - p.hardMin);
    return {
      ...p,
      scopeMin: Math.min(a, b),
      scopeMax: Math.max(a, b),
      driver: drivers[Math.floor(Math.random() * drivers.length)],
      inverted: Math.random() < 0.2,
    };
  };

  const targetCount = Math.max(2 + Math.floor(Math.random() * 3), lockedLayers.length);
  const nextLayers = [...lockedLayers];
  let idx = 0;
  const lowChoices = [20, 60, 180, 500, 1500];
  while (nextLayers.length < targetCount && idx < styles.length) {
    const st = styles[idx++];
    const lowHz = lowChoices[Math.floor(Math.random() * lowChoices.length)];
    const highHz = Math.min(20000, lowHz * (3 + Math.random() * 14));
    const base = createLayer(
      st.id,
      nextLayers.length === 0 ? 'NORMAL' : blends[Math.floor(Math.random() * blends.length)],
      { lowCutHz: lowHz, highCutHz: highHz, gain: 0.9 + Math.random() * 0.7 },
      drivers[Math.floor(Math.random() * drivers.length)],
    );
    const op = randScope(base.opacity);
    op.scopeMin = Math.max(0.35, op.scopeMin);
    op.scopeMax = Math.max(op.scopeMin + 0.15, op.scopeMax);
    nextLayers.push({
      ...base,
      opacity: op,
      scale: randScope(base.scale),
      rotationSpeed: randScope(base.rotationSpeed),
      primaryParam: randScope(base.primaryParam),
      secondaryParam: randScope(base.secondaryParam),
      tertiaryParam: randScope(base.tertiaryParam),
    });
  }

  const lockedTx = currentTransformers.filter((t) => t.locked);
  const lockedTypes = new Set(lockedTx.map((t) => t.type));
  const availTx = TransformerList.filter((t) => !lockedTypes.has(t.id)).sort(() => Math.random() - 0.5);
  const chosenTx = availTx.slice(0, 2 + Math.floor(Math.random() * 3));
  const nextTx = [
    ...lockedTx,
    ...chosenTx.map((txDef) => {
      const node = createTransformer(txDef.id, true);
      return {
        ...node,
        amount: randScope(node.amount),
        frequency: randScope(node.frequency),
        phaseOrDrift: randScope(node.phaseOrDrift),
      };
    }),
  ];

  const nextColor = colorEngine.locked ? colorEngine : {
    ...colorEngine,
    paletteId: Palettes[Math.floor(Math.random() * Palettes.length)].id,
    useCustomPalette: false,
    hueShift: randScope(colorEngine.hueShift),
    hueDriftSpeed: randScope(colorEngine.hueDriftSpeed),
    beatFlash: randScope(colorEngine.beatFlash),
  };

  return { layers: nextLayers, transformers: nextTx, colorEngine: nextColor };
}

export function formatHz(hz) {
  return hz >= 1000 ? `${(hz / 1000).toFixed(1)}k` : `${Math.round(hz)}Hz`;
}

export function hzToNorm(hz) {
  const c = clamp(hz, 20, 20000);
  return clamp(Math.log(c / 20) / Math.log(1000), 0, 1);
}

export function normToHz(norm) {
  return clamp(20 * Math.pow(1000, clamp(norm, 0, 1)), 20, 20000);
}
