/** Πρωτότυπα pixel sprites του Planner 2027. Κάθε χαρακτήρας είναι ένα χρώμα της παλέτας. */

export const PLANNER_PALETTE: Record<string, string> = {
  '.': '',
  k: '#3b2550',
  w: '#ffffff',
  c: '#ffd6e2',
  p: '#feabab',
  q: '#fda8a9',
  m: '#ec4899',
  s: '#bfe0ff',
  y: '#f6c445',
  o: '#d89b1d',
  r: '#f0457f',
  n: '#2d1c48',
};

/** Παλέτα για το «Χρυσό γατάκι». */
export const GOLDEN_SWAP: Record<string, string> = {
  w: '#ffe9a8',
  c: '#f6c445',
};

export type PlannerSprite = { name: string; width: number; height: number; rows: string[] };

function sprite(name: string, art: string): PlannerSprite {
  const rows = art
    .trim()
    .split('\n')
    .map((r) => r.trim());
  const width = rows[0]?.length ?? 0;
  if (!width || rows.some((r) => r.length !== width))
    throw new Error(`Sprite ${name} has uneven rows`);
  for (const row of rows) {
    for (const cell of row) {
      if (!(cell in PLANNER_PALETTE)) throw new Error(`Sprite ${name} has unknown color "${cell}"`);
    }
  }
  return { name, width, height: rows.length, rows };
}

const CAT_TOP = `
....................
....................
...kk.........kk....
...kpk.......kpk....
...kppk.....kppk....
...kwwwkkkkkwwwk....
..kwwwwwwwwwwwwwk...
..kwwwwwwwwwwwwwk...`;

const CAT_BOTTOM = `
..kwpwwwwkwwwwpwk...
..kwwwwwkwkwwwwwk...
...kwwwwwwwwwwwk....
....kkwwwwwwwkk..kk.
...kwwwwwwwwwwwk.kwk
..kwwwcwwwwwcwwwkkwk
..kwwwcwwwwwcwwwkwk.
..kwwwcwwwwwcwwwkk..
..kwwkkwwwwwkkwwk...
...kkk.kkkkk.kkk....`;

/** Το pixel γατάκι του planner, με ανοιχτά και κλειστά μάτια. */
export const CAT = sprite(
  'cat',
  `${CAT_TOP}
..kwwkkwwwwwkkwwk...
..kwwkkwwwwwkkwwk...${CAT_BOTTOM}`
);

export const CAT_BLINK = sprite(
  'cat-blink',
  `${CAT_TOP}
..kwwwwwwwwwwwwwk...
..kwwkkwwwwwkkwwk...${CAT_BOTTOM}`
);

const EMPTY_ROW = '....................';

function overlay(name: string, rowsByIndex: Record<number, string>): PlannerSprite {
  const rows = Array.from({ length: 20 }, (_, i) => rowsByIndex[i] ?? EMPTY_ROW);
  return sprite(name, rows.join('\n'));
}

export const ACCESSORIES = {
  bow: overlay('bow', {
    2: 'mm.mm...............',
    3: 'mmkmm...............',
    4: 'mm.mm...............',
  }),
  glasses: overlay('glasses', {
    7: '....kkkk...kkkk.....',
    8: '....k..kkkkk..k.....',
    9: '....k..k...k..k.....',
    10: '....kkkk...kkkk.....',
  }),
  scarf: overlay('scarf', {
    12: '...mmpmmpmmpmmpm....',
    13: '....mpmmpmmpmmp.....',
    14: '.............pm.....',
    15: '.............mp.....',
    16: '.............pm.....',
  }),
  balloon: overlay('balloon', {
    0: '...............rr.rr',
    1: '...............rrrrr',
    2: '................rrr.',
    3: '.................r..',
    4: '.................k..',
    5: '.................k..',
    6: '.................k..',
    7: '.................k..',
    8: '.................k..',
    9: '.................k..',
    10: '.................k..',
    11: '.................k..',
  }),
  gradcap: overlay('gradcap', {
    0: '.....nnnnnnnnnn.....',
    1: '...nnnnnnnnnnnnnn...',
    2: '.....nnnnnnnnnn.y...',
    3: '.....nnnnnnnnnn.y...',
    4: '................yy..',
  }),
  crown: overlay('crown', {
    1: '......y..y..y.......',
    2: '......yy.yy.yy......',
    3: '......yyyyyyyy......',
    4: '......oyoryoyo......',
  }),
} as const;

export const HEART = sprite(
  'heart',
  `
.mm.mm.
mmmmmmm
mmmmmmm
.mmmmm.
..mmm..
...m...`
);

export const STAR = sprite(
  'star',
  `
..y..
..y..
yyyyy
.yyy.
.y.y.`
);

export const SPARKLE = sprite(
  'sparkle',
  `
..w..
.wsw.
wsssw
.wsw.
..w..`
);

/** Μικρό ημερολόγιο για κουμπιά και κενές καταστάσεις. */
export const CALENDAR = sprite(
  'calendar',
  `
.k..k..k..k.
kmmmmmmmmmmk
kmmmmmmmmmmk
kwwwwwwwwwwk
kwpwwpwwpwwk
kwwwwwwwwwwk
kwpwwmwwpwwk
kwwwwwwwwwwk
kwpwwpwwpwwk
kkkkkkkkkkkk`
);
