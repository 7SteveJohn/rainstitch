export const FIELD = { width: 1600, height: 1000 };
export const FONT = 'Georgia, "Times New Roman", serif';
export const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const WATER_CAPACITY = 6;
export const LAST_DAY = 16;
export const SEASONS = [
  { name: 'SPRING', start: 1, end: 4, light: '#9ad18b', tint: 'rgba(126, 190, 126, .12)' },
  { name: 'SUMMER', start: 5, end: 8, light: '#ff9b82', tint: 'rgba(255, 132, 116, .13)' },
  { name: 'AUTUMN', start: 9, end: 12, light: '#eab45e', tint: 'rgba(231, 166, 76, .15)' },
  { name: 'WINTER', start: 13, end: 16, light: '#9dd9ef', tint: 'rgba(133, 199, 227, .15)' },
];

export const CROPS = [
  { id: 'buttonbean', name: 'Buttonbean', short: 'B', color: '#ffd064', leaf: '#83c997', root: '#be9bd7', pod: '#f4bd48' },
  { id: 'bellroot', name: 'Bellroot', short: 'L', color: '#d8b3eb', leaf: '#82d2b0', root: '#a68bc8', pod: '#eecb67' },
  { id: 'ribbonleaf', name: 'Ribbonleaf', short: 'R', color: '#8fe0d5', leaf: '#88d6ad', root: '#bd9adb', pod: '#efc65e' },
];

// The four starter rows are a little living sampler: one ready stitch per row, with empty beds
// opening up as those first crops are harvested. All further crops come from planted seed.
export const STARTER_ROWS = [
  ['buttonbean', 'bellroot', 'ribbonleaf'],
  ['buttonbean', 'bellroot', 'buttonbean'],
  ['buttonbean', 'buttonbean', 'ribbonleaf'],
  ['bellroot', 'buttonbean', 'buttonbean'],
];

export const RECIPES = [
  { id: 'blr', name: 'Moth Loop', crops: ['buttonbean', 'bellroot', 'ribbonleaf'] },
  { id: 'blb', name: 'Bell & Button', crops: ['buttonbean', 'bellroot', 'buttonbean'] },
  { id: 'bbr', name: 'Golden Bobbin', crops: ['buttonbean', 'buttonbean', 'ribbonleaf'] },
  { id: 'lbr', name: 'Rose Button', crops: ['bellroot', 'buttonbean', 'ribbonleaf'] },
  { id: 'bbb', name: 'Buttonbean Waltz', crops: ['buttonbean', 'buttonbean', 'buttonbean'] },
  { id: 'bll', name: 'Rooted Loop', crops: ['buttonbean', 'bellroot', 'bellroot'] },
  { id: 'rbl', name: 'Moonlit Bell', crops: ['ribbonleaf', 'buttonbean', 'bellroot'] },
  { id: 'rbb', name: 'Root Button', crops: ['ribbonleaf', 'buttonbean', 'buttonbean'] },
  { id: 'lbl', name: 'Bellwake', crops: ['bellroot', 'buttonbean', 'bellroot'] },
  { id: 'llb', name: 'Lavender Shuttle', crops: ['bellroot', 'bellroot', 'buttonbean'] },
  { id: 'rrl', name: 'Ribbon Gate', crops: ['ribbonleaf', 'ribbonleaf', 'bellroot'] },
  { id: 'lbb', name: 'Root Button', crops: ['bellroot', 'buttonbean', 'buttonbean'] },
];

export const BED_LAYOUT = Array.from({ length: 12 }, (_, id) => ({
  id,
  col: id % 3,
  row: Math.floor(id / 3),
  x: 405 + (id % 3) * 300,
  y: 270 + Math.floor(id / 3) * 165,
}));

export const BED_NEIGHBORS = BED_LAYOUT.map((bed) => BED_LAYOUT
  .filter((other) => Math.abs(bed.col - other.col) + Math.abs(bed.row - other.row) === 1)
  .map((other) => other.id));

export const PALETTE = {
  sky: '#101b35', ink: '#18233e', inkSoft: '#263452', cream: '#fff1d1', paper: '#f6e7c5',
  paperShade: '#dfcca5', coral: '#f27d72', coralDark: '#a94f58', mint: '#93dfbc', lavender: '#b9a0d8',
  gold: '#f4c45b', cyan: '#78e5ed', white: '#fff9e9', muted: '#b7c2d1', panel: '#172440',
};
