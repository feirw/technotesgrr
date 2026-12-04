/** Πρωτότυπα 8-bit sprites του technotesgr. Κάθε χαρακτήρας είναι ένα χρώμα της παλέτας. */

export const PIXEL = 1;

export const PALETTE = {
  '.': '',
  k: '#2d1c48',
  p: '#ff97b2',
  m: '#f07f97',
  d: '#e06d88',
  c: '#fff5f8',
  w: '#ffffff',
  y: '#f2c14e',
  o: '#c8922a',
  s: '#8ecae6',
  n: '#3a2658',
  e: '#c9846a',
} as const;

export type PaletteKey = keyof typeof PALETTE;

export type Sprite = {
  name: string;
  rows: string[];
};

function sprite(name: string, art: string): Sprite {
  const rows = art
    .trim()
    .split('\n')
    .map((row) => row.trim());
  const width = rows[0]?.length ?? 0;
  if (!width || rows.some((row) => row.length !== width)) {
    throw new Error(`Sprite ${name} has uneven rows`);
  }
  for (const row of rows) {
    for (const cell of row) {
      if (!(cell in PALETTE)) throw new Error(`Sprite ${name} has unknown color "${cell}"`);
    }
  }
  return { name, rows };
}

/** Η Νότα: μικρό ροζ σημειωματάριο με πόδια. Όχι χαρακτήρας τρίτου. */
export const MASCOT = sprite(
  'mascot',
  `
................
....kkkkkk......
...kppppppk.....
...kpwwpwwk.....
...kpkpkkpk.....
...kppppppk.....
....kddddk......
.....kkkk.......
....kpppdk......
...kppppppk.....
...kpcppcpk.....
...kppppppk.....
....kkkkkk......
....k....k......
...kk....kk.....
................
`
);

export const MASCOT_STEP = sprite(
  'mascot-step',
  `
................
....kkkkkk......
...kppppppk.....
...kpwwpwwk.....
...kpkpkkpk.....
...kppppppk.....
....kddddk......
.....kkkk.......
....kpppdk......
...kppppppk.....
...kpcppcpk.....
...kppppppk.....
....kkkkkk......
.....k..k.......
....kk..kk......
................
`
);

export const COIN = sprite(
  'coin',
  `
..yyyy..
.yyyyyy.
.yyookyy
.yyookyy
.yyyyyy.
..yyyy..
........
........
`
);

export const STAR = sprite(
  'star',
  `
...y...
..yyy..
.yyyyy.
yyyyyyy
.yyyyy.
..y.y..
.y...y.
.......
`
);

export const BRICK = sprite(
  'brick',
  `
kkkkkkkk
kpppmppk
kpppmppk
kkkkkkkk
kmppkppp
kmppkppp
kkkkkkkk
kkkkkkkk
`
);

export const PIPE = sprite(
  'pipe',
  `
kkkkkkkk
kmmmmmmk
kddddddk
kkkkkkkk
.kmmmmk.
.kddddk.
.kmmmmk.
.kddddk.
.kmmmmk.
.kddddk.
.kmmmmk.
.kkkkkk.
`
);

export const CLOUD = sprite(
  'cloud',
  `
....wwww....
..wwwwwwww..
.wwwwwwwwww.
wwwwwwwwwwww
.wwwwwwwwww.
............
`
);

export const GROUND = sprite(
  'ground',
  `
dddddddd
pppppppp
pdpdpdpd
pppppppp
pdpdpdpd
pppppppp
kkkkkkkk
kkkkkkkk
`
);

const DIGIT_ART: Record<string, string> = {
  '0': `
.kkk.
k...k
k..kk
k.k.k
kk..k
k...k
.kkk.
`,
  '1': `
..k..
.kk..
..k..
..k..
..k..
..k..
.kkk.
`,
  '2': `
.kkk.
k...k
....k
..kkk
.k...
k....
kkkkk
`,
  '3': `
.kkk.
k...k
....k
..kk.
....k
k...k
.kkk.
`,
  '4': `
...k.
..kk.
.k.k.
k..k.
kkkkk
...k.
...k.
`,
  '5': `
kkkkk
k....
kkkk.
....k
....k
k...k
.kkk.
`,
  '6': `
.kkk.
k....
k....
kkkk.
k...k
k...k
.kkk.
`,
  '7': `
kkkkk
....k
...k.
..k..
.k...
.k...
.k...
`,
  '8': `
.kkk.
k...k
k...k
.kkk.
k...k
k...k
.kkk.
`,
  '9': `
.kkk.
k...k
k...k
.kkkk
....k
....k
.kkk.
`,
  '/': `
....k
...k.
...k.
..k..
.k...
.k...
k....
`,
  '%': `
k...k
k..k.
...k.
..k..
.k...
.k..k
k...k
`,
};

export const DIGITS: Record<string, Sprite> = Object.fromEntries(
  Object.entries(DIGIT_ART).map(([char, art]) => [char, sprite(`digit-${char}`, art)])
);

export const EMAIL_BANNER = {
  width: 96,
  height: 40,
  frames: 6,
} as const;
