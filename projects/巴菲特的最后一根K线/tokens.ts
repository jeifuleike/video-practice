import { accents, fonts, inks, surfaces } from '../../styles/desk-dossier/tokens';

export const colors = {
  background: surfaces.indexCard,
  paper: surfaces.paperStart,
  paperShade: surfaces.paperEnd,
  ink: inks.paper,
  light: inks.onDark,
  mutedInk: '#726353',
  mutedLight: '#BDB3A0',
  grid: 'rgba(79, 63, 45, 0.16)',
  gold: accents.foilGold,
  gain: '#AD593A',
  loss: '#397C6C',
  card: '#26211C',
} as const;

export const type = {
  sans: fonts.sans,
  mono: fonts.mono,
} as const;

export const redBlack = {
  background: 'radial-gradient(ellipse at 33% 29%, #3F1526, #1E101A 48%, #110B14 85%)',
  text: '#FFF0E8',
  note: '#DEC1C5',
  rail: '#695362',
  line: '#FFE3C6',
  down: '#FA5B62',
  accent: '#FFAE82',
  face: '#21151F',
  tops: ['#713137', '#442631'],
  stroke: '#76323C',
  ground: ['#45202D', '#291520'],
  rim: '#321723',
} as const;
