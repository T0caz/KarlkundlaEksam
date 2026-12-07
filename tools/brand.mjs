// Nautilus brand values (v2) — shared by the logo, image and Figma scripts.
// Põhivärv: kliendi soov "ploomililla" (plum-500). Palett on ehitatud selle ümber:
// tumedad süvamere sinised (abyss), ploomililla skaala (plum) ja bioluminestsents-roheline aktsent (glow).

export const palette = {
  // "ink" — violet-black ocean at depth (backgrounds). Key name kept as `abyss` for older scripts.
  abyss: {
    950: '#070509',
    900: '#0B0812',
    800: '#120D1B',
    700: '#1B1428',
    600: '#2A2038',
    500: '#3E3150',
  },
  // Plum-lilac — the client's preferred colour ("ploomililla"); plum-500 is the brand core
  plum: {
    50: '#F5EEF8',
    100: '#E9DDF1',
    200: '#D7C1E7',
    300: '#C29FDB',
    400: '#B085D2',
    500: '#A066C4',
    600: '#8549AB',
    700: '#67358A',
    800: '#4A2464',
    900: '#2C1540',
  },
  // Signal orange — ROV / life-jacket orange, used sparingly for live data and sonar pings.
  // Key name kept as `glow` for older scripts.
  glow: {
    300: '#FFA184',
    400: '#FF6B3D',
    500: '#E8522A',
    600: '#B83E1E',
  },
  ocean: { 400: '#7FA7C9', 500: '#4F7CA3', 700: '#22364F' },
  coral: { 400: '#FF7D8E' },
  text: {
    primary: '#EDE6DF', // bone
    muted: '#BCB2BD',
    subtle: '#918699',
    onLight: '#120D1B',
  },
  white: '#FFFFFF',
  black: '#000000',
};
palette.signal = palette.glow;
palette.ink = palette.abyss;
palette.bone = palette.text.primary;

export const fonts = {
  display: 'Big Shoulders Display', // condensed headlines, numbers
  serif: 'Newsreader', // body text and italic accents
  mono: 'IBM Plex Mono', // instrument data: depth, coordinates, catalogue numbers
};

// WCAG kontrastsuhe
function lum(hex) {
  const c = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const f = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
export function contrast(a, b) {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// Lihtne seemnega juhuarvude generaator (sama seeme = sama pilt)
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
