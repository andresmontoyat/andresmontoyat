// Pixel-art props the seasons put on the page, in the site's pixel style. One character per pixel,
// '.' is empty, every other character is a key into the palette.

export const SANTA_HAT = Object.freeze({
  palette: { R: '#dc2626', D: '#991b1b', W: '#f8fafc', G: '#cbd5e1' },
  rows: [
    '..................WW..',
    '.................WWWW.',
    '..............RRRWWWW.',
    '...........RRRRRRDWW..',
    '.........RRRRRRRRD....',
    '........RRRRRRRRRD....',
    '.......RRRRRRRRRRD....',
    '......RRRRRRRRRRRDD...',
    '.....RRRRRRRRRRRRDD...',
    '....RRRRRRRRRRRRRDD...',
    '...RRRRRRRRRRRRRRDDD..',
    '..WWWWWWWWWWWWWWWWWW..',
    '.WWWWWWWWWWWWWWWWWWWW.',
    '.WWWWWWWWWWWWWWWWWWWW.',
    '.GGWWWWWWWWWWWWWWWWGG.',
    '..GGGGGGGGGGGGGGGGGG..',
  ],
})

export const PARTY_HAT = Object.freeze({
  palette: { Y: '#facc15', P: '#f472b6', B: '#00E5A8', W: '#fde68a' },
  rows: [
    '......YY......',
    '.....YYYY.....',
    '......YY......',
    '......PP......',
    '.....PPPP.....',
    '.....PBBP.....',
    '....PPPPPP....',
    '....BBPPBB....',
    '...PPPPPPPP...',
    '...PPBBPPPP...',
    '..PPPPPPPBBP..',
    '..BBPPPPPPPP..',
    '.PPPPPPBBPPPP.',
    '.PPPPPPPPPPPP.',
    'PPPPBBPPPPPPPP',
    'WWWWWWWWWWWWWW',
  ],
})

// Glowing eyes and mouth are part of the body; the pupils that follow the cursor are drawn on top.
const PUMPKIN_FACE = new Set([
  '4,6', '5,6', '6,6', '5,5', '9,6', '10,6', '11,6', '10,5',
  '4,9', '5,9', '7,9', '8,9', '10,9', '11,9', '5,10', '6,10', '7,10', '8,10', '9,10', '10,10',
])
const PUMPKIN_STEM = new Set(['8,0', '9,0', '7,1', '8,1'])

function pumpkinCell(x, y) {
  if (PUMPKIN_STEM.has(`${x},${y}`)) return 'G'
  if (y < 2) return '.'
  const inside = ((x + 0.5 - 8) / 7.8) ** 2 + ((y + 0.5 - 7.5) / 5.6) ** 2 <= 1
  if (!inside) return '.'
  if (PUMPKIN_FACE.has(`${x},${y}`)) return 'Y'
  return x === 4 || x === 11 ? 'D' : 'O'
}

export const PUMPKIN = Object.freeze({
  palette: { G: '#4d7c0f', O: '#f97316', D: '#c2410c', Y: '#fde047' },
  rows: Array.from({ length: 13 }, (_, y) => Array.from({ length: 16 }, (__, x) => pumpkinCell(x, y)).join('')),
  pupils: [{ x: 5.1, y: 6.1 }, { x: 10.1, y: 6.1 }],
})

// Three striped candles; their flames are drawn on top so they can flicker and blow out.
export const CANDLES = Object.freeze({
  palette: { K: '#1f2937', P: '#f472b6', B: '#00E5A8', Y: '#facc15', W: '#f8fafc' },
  rows: [
    '...........',
    '...........',
    '.K...K...K.',
    'PPP.BBB.YYY',
    'WWW.WWW.WWW',
    'PPP.BBB.YYY',
    'WWW.WWW.WWW',
    'PPP.BBB.YYY',
  ],
  flames: [0.5, 4.5, 8.5],
})

// Each row as horizontal runs of one colour, so a sprite is a handful of rects instead of one per pixel.
export function runsOf(rows) {
  return rows.flatMap((row, y) => {
    const runs = []
    Array.from(row).forEach((c, x) => {
      const last = runs[runs.length - 1]
      if (c === '.') return
      if (last && last.c === c && last.x + last.w === x) last.w += 1
      else runs.push({ x, y, w: 1, c })
    })
    return runs
  })
}
