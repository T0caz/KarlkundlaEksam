// Nautilus brändi ühised väärtused — kasutavad logo-, pildi- ja Figma-skriptid.
// Põhivärv: kliendi soov "ploomililla" (plum-500). Palett on ehitatud selle ümber:
// tumedad süvamere sinised (abyss), ploomililla skaala (plum) ja bioluminestsents-roheline aktsent (glow).

export const palette = {
  abyss: {
    950: '#04050D',
    900: '#080B1D',
    800: '#0E1330',
    700: '#161C44',
    600: '#222A5E',
    500: '#36407F',
  },
  plum: {
    50: '#F6EEFB',
    100: '#EBDDF7',
    200: '#DCC2F0',
    300: '#C9A0E6',
    400: '#B47DD8',
    500: '#9B5BC4', // ploomililla — brändi põhivärv
    600: '#7E40A6',
    700: '#622F83',
    800: '#45205D',
    900: '#2A1238',
  },
  glow: {
    300: '#93F8D5',
    400: '#3CF0B1', // bioluminestsents-roheline aktsent
    500: '#19C98D',
    600: '#0F9A6B',
  },
  ocean: {
    400: '#4FB8F0',
    500: '#2A8FD6',
    700: '#123B6E',
  },
  coral: { 400: '#FF8A9B' }, // vead / hoiatused
  text: {
    primary: '#ECEAF7',
    muted: '#B4B6D8',
    subtle: '#8C91BD',
    onLight: '#0E1330',
  },
  white: '#FFFFFF',
  black: '#000000',
};

export const fonts = {
  display: 'Unbounded', // pealkirjad, logo
  body: 'Manrope', // sisu tekst
  mono: 'JetBrains Mono', // andmed: sügavus, koordinaadid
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
