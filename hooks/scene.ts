// @ts-nocheck
// Pixel-art winter cabin. The scene is a 160 x 90 grid scaled up 10x with crisp edges.
// `percent` (0-100) is how full the context is; it sets how deep the snow lies.

const W = 160
const H = 90

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

// Collects rectangles per color and writes one path per color.
class Pix {
  private m = new Map<string, string>()

  r(x: number, y: number, w: number, h: number, c: string) {
    if (w <= 0 || h <= 0) {
      return
    }
    this.m.set(c, (this.m.get(c) ?? '') + `M${x} ${y}h${w}v${h}h${-w}z`)
  }

  svg() {
    let out = ''
    this.m.forEach((d, c) => {
      out += `<path fill="${c}" d="${d}"/>`
    })
    return out
  }
}

function sprite(p: Pix, x: number, y: number, rows: string[], pal: Record<string, string>) {
  rows.forEach((row, i) => {
    let j = 0
    while (j < row.length) {
      const ch = row[j]
      let e = j
      while (e + 1 < row.length && row[e + 1] === ch) {
        e++
      }
      if (ch !== '.' && pal[ch]) {
        p.r(x + j, y + i, e - j + 1, 1, pal[ch])
      }
      j = e + 1
    }
  })
}

const SNOW = '#f3f7ff'

// Half-width of a pine row, shared by the tree and its lights.
function pineGeom(h: number) {
  const n = Math.max(2, Math.round(h / 7))
  const maxHalf = Math.max(2, Math.round(h * 0.3))
  const tierH = h / n
  return (i: number) => {
    const t = Math.min(n - 1, Math.floor(i / tierH))
    const start = Math.round(t * tierH)
    const tr = Math.max(1, Math.round((t + 1) * tierH) - start)
    const k = i - start
    const halfMax = Math.round(maxHalf * (0.45 + (0.55 * (t + 1)) / n))
    return { half: Math.max(0, Math.round(((k + 1) * halfMax) / tr)), k, tr, t }
  }
}

function pine(p: Pix, x: number, base: number, h: number, body: string, light: string, snow: string) {
  const g = pineGeom(h)
  p.r(x - 1, base, 2, 2, '#3b2418')
  for (let i = 0; i < h; i++) {
    const { half, k, tr, t } = g(i)
    const y = base - h + i
    p.r(x - half, y, half + 1, 1, light)
    p.r(x + 1, y, half, 1, body)
    if (k === 0 && t > 0) {
      p.r(x - half, y, 2 * half + 1, 1, snow)
    }
    if (k === tr - 1) {
      for (let j = -half; j <= half; j += 3) {
        p.r(x + j, y, 1, 1, snow)
      }
      p.r(x + half, y, 1, 1, snow)
    }
  }
  p.r(x, base - h - 1, 1, 1, snow)
}

const BULB_COLORS = ['#ff4d4d', '#ffd24a', '#59c8ff', '#6dff8c', '#ff8fd0']

function bulbs(b: Pix[], x: number, base: number, h: number, seed: number) {
  const g = pineGeom(h)
  let c = seed
  for (let i = 3; i < h - 1; i += 3) {
    const { half } = g(i)
    if (half < 1) {
      continue
    }
    const side = i % 6 === 0 ? -1 : 1
    const dx = Math.round(half * 0.6) * side
    b[c % 3].r(x + dx, base - h + i, 1, 1, BULB_COLORS[c % BULB_COLORS.length])
    c++
  }
}

function ridge(pts: [number, number][], x: number) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    if (x >= x0 && x <= x1) {
      return Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0))
    }
  }
  return pts[pts.length - 1][1]
}

function mountains(p: Pix, pts: [number, number][], body: string, cap: string, capLine: number) {
  for (let x = 0; x < W; x++) {
    const top = ridge(pts, x)
    p.r(x, top, 1, H - top, body)
    if (top < capLine) {
      p.r(x, top, 1, 2, cap)
      if ((x + top) % 2 === 0) {
        p.r(x, top + 2, 1, 1, cap)
      }
    }
  }
}

function sky(p: Pix) {
  const bands = ['#0b0a22', '#110e2e', '#17123a', '#1e1745', '#271c50', '#31215a', '#3e2764', '#4d2d6c', '#5f3472', '#753c76', '#8f4578', '#aa5176', '#c46074', '#dc7a6e', '#ee9a6c']
  bands.forEach((c, i) => {
    const y = i * 5
    p.r(0, y, W, i === bands.length - 1 ? H - y : 5, c)
  })
}

function stars(groups: Pix[]) {
  const r = rng(11)
  for (let i = 0; i < 80; i++) {
    const x = 1 + Math.floor(r() * (W - 2))
    const y = 1 + Math.floor(r() * 38)
    if (Math.abs(x - 30) < 9 && Math.abs(y - 14) < 9) {
      continue
    }
    const g = groups[i % 3]
    if (i % 10 === 0) {
      g.r(x - 1, y, 3, 1, '#fff6dc')
      g.r(x, y - 1, 1, 3, '#fff6dc')
    } else {
      g.r(x, y, 1, 1, i % 4 === 0 ? '#ffe9b0' : '#d8e0ff')
    }
  }
}

function moon(p: Pix) {
  for (let dy = -7; dy <= 7; dy++) {
    for (let dx = -7; dx <= 7; dx++) {
      const outer = dx * dx + dy * dy <= 5.6 * 5.6
      const inner = (dx - 2.5) * (dx - 2.5) + (dy + 1.5) * (dy + 1.5) <= 4.8 * 4.8
      if (outer && !inner) {
        p.r(30 + dx, 14 + dy, 1, 1, dx < -3 ? '#fff8dc' : '#f1e7bd')
      }
    }
  }
}

function smoke(): string {
  let out = ''
  for (let i = 0; i < 7; i++) {
    const s = i % 2 === 0 ? 3 : 2
    out += `<g class="sm" style="animation-delay:${-i * 1}s"><rect x="${120 + (i % 3)}" y="${40 - i * 3}" width="${s}" height="${s}" fill="#d9dcf0" opacity="0.4"/></g>`
  }
  return out
}

function flakes(): string {
  const r = rng(77)
  const classes = ['fa', 'fb', 'fc', 'fd', 'fe']
  let out = ''
  classes.forEach((cls, gi) => {
    const p = new Pix()
    const count = gi < 2 ? 18 : 22
    for (let i = 0; i < count; i++) {
      const x = Math.floor(r() * W)
      const y = Math.floor(r() * H)
      const big = gi < 2 ? i % 3 === 0 : i % 7 === 0
      p.r(x, y, big ? 2 : 1, big ? 2 : 1, big ? '#ffffff' : '#dfe8ff')
    }
    const d = p.svg()
    out += `<g class="${cls}">${d}<g transform="translate(0,-${H})">${d}</g></g>`
  })
  return out
}

const mirror = (rows: string[]) => rows.map(r => [...r].reverse().join(''))

// An animal that walks on the snow: a body and two leg frames that swap.
function critter(cls: string, rows: string[], legsA: string[], legsB: string[], pal: Record<string, string>, top: number, delay: number) {
  const body = new Pix()
  sprite(body, 0, 0, rows, pal)
  const a = new Pix()
  sprite(a, 0, rows.length, legsA, pal)
  const b = new Pix()
  sprite(b, 0, rows.length, legsB, pal)
  const h = rows.length + legsA.length

  return `<g transform="translate(0,${top - h + 1})"><g class="${cls}" style="animation-delay:${delay}s">${body.svg()}<g class="f1">${a.svg()}</g><g class="f2">${b.svg()}</g></g></g>`
}

function animals(top: number): string {
  const deerPal = { a: '#d8c9a0', b: '#9a6a42', l: '#d8b88a', k: '#2a1a12' }
  const deer = ['........a.a.', '.........aa.', '........bbbk', '........bbb.', '.bbbbbb.bb..', 'bbbbbbbbb...', 'bllllllbb...', 'bbbbbbbb....']
  const deerA = ['b.b...b.b...', 'b.b...b.b...', 'b.b...b.b...']
  const deerB = ['.bb....bb...', 'b..b..b..b..', 'b..b..b..b..']
  const foxPal = { o: '#e8742c', w: '#f3f7ff', k: '#2a1a12' }
  const fox = ['........o.o.', 'ww.....oooook', 'wwoooooooooo', '.ooooooooo..']
  const foxA = ['.k.k...k.k..', '.k.k...k.k..']
  const foxB = ['..kk...kk...', 'k..k..k..k..']
  const rabPal = { w: '#f3f7ff', k: '#2a1a12', p: '#f2b6c6' }
  const rab = ['.w.w.', '.wpw.', '.www.', 'wwwwk']
  const rabA = ['w.w.w']
  const rabB = ['w...w']

  return (
    critter('dr', deer, deerA, deerB, deerPal, top, -25) +
    critter('fx', mirror(fox), mirror(foxA), mirror(foxB), foxPal, top, -10) +
    critter('rb', rab, rabA, rabB, rabPal, top, -5)
  )
}

function sky_animals(): string {
  const bird = new Pix()
  const up = new Pix()
  const down = new Pix()
  sprite(bird, 0, 0, ['.r.', 'rrr'], { r: '#d8453c' })
  sprite(up, 0, 2, ['r...r', '.rrr.'], { r: '#b83a33' })
  sprite(down, 0, 2, ['..k..'], { k: '#222' })
  bird.r(1, 0, 1, 1, '#ffd25a')
  const sleigh = new Pix()
  sprite(
    sleigh,
    0,
    0,
    ['b.b...b.b.........rr....', 'bbbb..bbbb......rrrrrr..', 'bbbbyybbbb.....rrwwrrrr.', '.b.b..b.b..yyyyyyyyyyyy.'],
    { b: '#8a5a38', r: '#d8453c', y: '#ffd25a', w: '#f3f7ff' },
  )
  sleigh.r(0, 0, 1, 1, '#d8c9a0')
  sleigh.r(2, 0, 1, 1, '#d8c9a0')
  sleigh.r(6, 0, 1, 1, '#d8c9a0')
  sleigh.r(8, 0, 1, 1, '#d8c9a0')
  sleigh.r(3, 1, 1, 1, '#e8453c')

  return (
    `<g transform="translate(0,22)"><g class="bd" style="animation-delay:-2s">${bird.svg()}<g class="f1">${up.svg()}</g><g class="f2">${down.svg()}</g></g></g>` +
    `<g transform="translate(0,13)"><g class="sl" style="animation-delay:-3s">${sleigh.svg()}</g></g>`
  )
}

// Close-up pieces in front of everything: fir branches with ornaments in the top corners,
// holly bushes, a sled of presents, a mug of cocoa, a big candy cane and snowballs.
function foreground(): string {
  const p = new Pix()
  const orn = ['#e8453c', '#ffd25a', '#59c8ff', '#e8453c', '#ff8fd0']

  const branch = (m: boolean) => {
    const X = (x: number, w = 1) => (m ? W - x - w : x)
    for (let i = 0; i <= 38; i++) {
      const y = 2 + Math.round(i * 0.3) + Math.round(Math.sin(i / 4))
      const len = 3 + ((i * 7) % 3)
      p.r(X(i), y, 1, 2, '#3b2418')
      p.r(X(i), y + 2, 1, len, i % 2 ? '#0c3a32' : '#16594a')
      p.r(X(i), y - 2, 1, 2, '#16594a')
      if (i % 3 === 0) {
        p.r(X(i), y - 3, 1, 1, SNOW)
      }
      if (i % 4 === 1) {
        p.r(X(i), y + 2 + len, 1, 1, SNOW)
      }
    }
    ;[8, 17, 28, 36].forEach((i, k) => {
      const y = 2 + Math.round(i * 0.3) + Math.round(Math.sin(i / 4))
      p.r(X(i), y + 2, 1, 3, '#d8c9a0')
      p.r(X(i - 1, 3), y + 5, 3, 3, orn[(k + (m ? 2 : 0)) % orn.length])
      p.r(X(i - 1, 1), y + 5, 1, 1, '#ffffff')
    })
    p.r(X(23, 2), 9 + Math.round(23 * 0.3) - 2, 2, 3, '#7a4a2a')
    p.r(X(23, 2), 9 + Math.round(23 * 0.3) - 2, 2, 1, '#a2714a')
  }
  branch(false)
  branch(true)

  const r = rng(61)
  const bush = (x0: number, w: number) => {
    for (let yy = 0; yy < 10; yy++) {
      const hw = Math.round((w / 2) * Math.sqrt(1 - Math.pow((9 - yy) / 10, 2)))
      p.r(x0 + Math.round(w / 2) - hw, 80 + yy, 2 * hw, 1, yy % 3 === 0 ? '#1f6b44' : '#14472f')
      if (yy < 2) {
        p.r(x0 + Math.round(w / 2) - hw + 2, 80 + yy, Math.max(0, 2 * hw - 4), 1, SNOW)
      }
    }
    for (let k = 0; k < Math.round(w / 2); k++) {
      p.r(x0 + 2 + Math.floor(r() * (w - 4)), 82 + Math.floor(r() * 6), 1, 1, '#e8453c')
    }
  }
  bush(0, 19)
  bush(150, 10)

  // Sled with presents
  p.r(128, 88, 23, 1, '#9a6a42')
  p.r(127, 86, 1, 3, '#9a6a42')
  p.r(126, 85, 1, 2, '#9a6a42')
  p.r(130, 85, 19, 2, '#b8332f')
  p.r(130, 87, 19, 1, '#7a2020')
  p.r(132, 87, 1, 1, '#9a6a42')
  p.r(146, 87, 1, 1, '#9a6a42')
  sprite(p, 133, 79, ['..yy..', '.y..y.', 'bbyybb', 'bbyybb', 'yyyyyy', 'bbyybb'], { y: '#ffd25a', b: '#3b82c4' })
  sprite(p, 140, 81, ['.ww.', 'rwwr', 'wwww', 'rwwr'], { w: '#f3f7ff', r: '#e8453c' })
  sprite(p, 144, 82, ['.pp.', 'pyyp', 'pyyp'], { p: '#8a56c8', y: '#ffd25a' })

  // Cocoa mug and steam
  p.r(44, 83, 6, 6, '#f3f7ff')
  p.r(44, 88, 6, 1, '#c6d6f2')
  p.r(45, 83, 4, 1, '#5a3420')
  p.r(50, 84, 2, 1, '#f3f7ff')
  p.r(51, 85, 1, 2, '#f3f7ff')
  p.r(50, 87, 1, 1, '#f3f7ff')
  p.r(45, 82, 2, 1, '#ffffff')
  p.r(47, 82, 1, 1, '#ffffff')
  p.r(45, 85, 4, 1, '#e8453c')
  const steam = [0, 1, 2]
    .map(k => `<g class="st" style="animation-delay:${-k}s"><rect x="${45 + k * 2}" y="80" width="1" height="2" fill="#e8eefc" opacity="0.6"/></g>`)
    .join('')

  // Big candy cane
  sprite(p, 72, 68, ['.rwwr.', 'rw..wr', 'rw..rw', 'rw...w'], { r: '#e8453c', w: '#f3f7ff' })
  for (let y = 72; y < 90; y++) {
    p.r(72, y, 2, 1, Math.floor((y - 72) / 2) % 2 === 0 ? '#e8453c' : '#f3f7ff')
  }

  // Snowballs
  for (const x of [8, 36, 60, 90, 108, 122, 154]) {
    p.r(x, 88, 3, 2, SNOW)
    p.r(x + 1, 87, 1, 1, SNOW)
    p.r(x, 89, 3, 1, '#c6d6f2')
  }

  return p.svg() + steam
}

// A skier and a snowboarder who now and then come down the far slopes.
function slopeRiders(): string {
  const pal = { r: '#e8453c', f: '#f2c8a0', b: '#2f6aa8', k: '#24202e', p: '#cfd8ee', y: '#ffd25a' }
  const skier = new Pix()
  sprite(skier, 0, 0, ['.rr...', '.ff...', 'pbbb..', '.bb.p.', '.kk...', '.k.k..', 'yyyyyy'], pal)
  const boardPal = { g: '#3aa05a', f: '#f2c8a0', o: '#f08a2c', k: '#24202e', m: '#ff5ab8' }
  const board = new Pix()
  sprite(board, 0, 0, mirror(['.gg..', '.ff..', 'oooo.', '.oo..', '.kk..', '.k.k.', 'mmmmm']).map(r => r), boardPal)

  return `<g class="ski" style="animation-delay:-2s">${skier.svg()}</g><g class="sb" style="animation-delay:-20s">${board.svg()}</g>`
}

function topLights(): string {
  const wire = new Pix()
  const b = [new Pix(), new Pix(), new Pix()]
  const strands = [
    { shift: 0, y0: 1, sag: 5 },
    { shift: 20, y0: 8, sag: 4 },
  ]
  let c = 0
  strands.forEach(({ shift, y0, sag }) => {
    for (let x = 0; x < W; x++) {
      const t = (((x + shift) % 40) + 40) % 40 / 40
      const y = y0 + Math.round(sag * Math.sin(Math.PI * t))
      wire.r(x, y, 1, 1, '#1d1626')
      if ((x + shift) % 5 === 2) {
        wire.r(x, y + 1, 1, 1, '#1d1626')
        const col = BULB_COLORS[c % BULB_COLORS.length]
        b[c % 3].r(x, y + 2, 2, 2, col)
        b[c % 3].r(x, y + 2, 1, 1, '#ffffff')
        c++
      }
    }
  })
  for (let x = 0; x < W; x += 40) {
    wire.r(x - 1, 0, 3, 2, '#2f8a4e')
    wire.r(x, 1, 1, 1, '#e8453c')
  }

  return wire.svg() + `<g class="bl">${b[0].svg()}</g><g class="bl" style="animation-delay:-0.8s">${b[1].svg()}</g><g class="bl" style="animation-delay:-1.6s">${b[2].svg()}</g>`
}

function groundSnow(percent: number): { svg: string; top: number } {
  const p = Math.max(0, Math.min(100, percent)) / 100
  const rise = Math.round(26 * (1 - Math.pow(1 - p, 2.4)))
  const top = 80 - rise
  const tops: number[] = []
  for (let x = 0; x < W; x++) {
    tops.push(top + Math.round(Math.sin(x / 9) * 1.2 + Math.sin(x / 3.3 + 1) * 0.7))
  }
  const g = new Pix()
  let x = 0
  while (x < W) {
    const y = tops[x]
    let e = x
    while (e + 1 < W && tops[e + 1] === y) {
      e++
    }
    g.r(x, y, e - x + 1, H - y, '#dfe8fb')
    g.r(x, y, e - x + 1, 1, '#ffffff')
    x = e + 1
  }
  const r = rng(5)
  const minTop = Math.min(...tops)
  for (let yy = minTop + 3; yy < H; yy += 4) {
    let cx = Math.floor(r() * 6)
    while (cx < W) {
      const len = 2 + Math.floor(r() * 5)
      let ok = true
      for (let k = 0; k < len && cx + k < W; k++) {
        if (tops[cx + k] >= yy) {
          ok = false
        }
      }
      if (ok) {
        g.r(cx, yy, Math.min(len, W - cx), 1, '#c3d1ef')
      }
      cx += len + 1 + Math.floor(r() * 8)
    }
  }
  g.r(0, 86, W, 4, '#b3c4e8')

  return { svg: g.svg(), top }
}

export function buildScene(percent: number): string {
  const back = new Pix()
  sky(back)
  const starGroups = [new Pix(), new Pix(), new Pix()]
  stars(starGroups)
  moon(back)

  mountains(back, [[0, 52], [12, 38], [24, 46], [38, 31], [52, 45], [62, 40], [78, 52], [92, 37], [108, 47], [122, 34], [138, 46], [160, 41]], '#3a2f66', '#dcd9f2', 44)
  mountains(back, [[0, 60], [15, 51], [30, 58], [46, 49], [63, 60], [80, 53], [98, 61], [115, 50], [132, 59], [160, 52]], '#2a2358', '#b9b8de', 56)

  // Far forest strip
  const r = rng(21)
  for (let x = -2; x < W + 2; x += 3 + Math.floor(r() * 2)) {
    pine(back, x, 66, 7 + Math.floor(r() * 5), '#1d2552', '#262f63', '#8f9ccf')
  }
  back.r(0, 66, W, 24, '#6d7fb5')
  const hl = rng(3)
  for (let i = 0; i < 40; i++) {
    back.r(Math.floor(hl() * W), 67 + Math.floor(hl() * 12), 2 + Math.floor(hl() * 4), 1, '#8798ca')
  }

  // Mid forest, with a clearing around the cabin
  const mid = new Pix()
  const lit = [new Pix(), new Pix(), new Pix()]
  const mr = rng(42)
  let mc = 0
  for (let x = 1; x < W; x += 5 + Math.floor(mr() * 4)) {
    if (x > 66 && x < 134) {
      continue
    }
    const h = 14 + Math.floor(mr() * 10)
    const base = 73 + Math.floor(mr() * 5)
    pine(mid, x, base, h, '#122c45', '#1a4160', '#b9c7e6')
    if (mc++ % 3 === 0) {
      bulbs(lit, x, base, h, mc)
    }
  }
  for (const x of [96, 132]) {
    pine(mid, x, 75, 17, '#122c45', '#1a4160', '#b9c7e6')
  }

  // Near forest framing both sides
  const near = new Pix()
  const trees: [number, number, number][] = [
    [4, 82, 46], [17, 84, 38], [30, 83, 52], [43, 82, 36], [56, 84, 28],
    [148, 83, 44], [157, 84, 52], [138, 83, 30],
  ]
  trees.forEach(([x, base, h], i) => {
    pine(near, x, base, h, '#0c3a32', '#16594a', '#eef3ff')
    if (i % 2 === 0) {
      bulbs(lit, x, base, h, i + 2)
    }
  })

  // The cabin
  const cab = new Pix()
  const CX = 114
  const half = (rr: number) => 1 + Math.round((rr * 17) / 13)
  cab.r(121, 42, 4, 15, '#6b5a5a')
  cab.r(121, 42, 1, 15, '#85726f')
  cab.r(120, 41, 6, 1, '#d8e0f4')
  cab.r(121, 45, 4, 1, '#54443f')
  cab.r(121, 49, 4, 1, '#54443f')
  cab.r(121, 53, 4, 1, '#54443f')
  for (let rr = 0; rr < 14; rr++) {
    const y = 50 + rr
    const hw = half(rr)
    cab.r(CX - hw, y, 2 * hw + 1, 1, rr % 2 === 0 ? '#4a2724' : '#5c312b')
    const inner = hw - 2
    if (inner >= 0 && rr <= 10) {
      cab.r(CX - inner, y, 2 * inner + 1, 1, SNOW)
    } else if (rr > 10) {
      for (let j = -hw; j <= hw; j += 3) {
        cab.r(CX + j, y, 1, 1, SNOW)
      }
    }
  }
  cab.r(CX - half(13) - 1, 62, 1, 2, '#f3f7ff')
  cab.r(CX + half(13) + 1, 62, 1, 2, '#f3f7ff')
  const logs = ['#5e3b25', '#a2714a', '#8a5a38', '#7c4d2e']
  for (let i = 0; i < 16; i++) {
    cab.r(100, 64 + i, 28, 1, logs[i % 4])
  }
  cab.r(100, 64, 28, 1, '#3b2418')
  for (let i = 1; i < 16; i += 4) {
    cab.r(100, 64 + i, 1, 2, '#4a2e1c')
    cab.r(127, 64 + i, 1, 2, '#4a2e1c')
  }
  const glow = new Pix()
  for (const wx of [103, 119]) {
    cab.r(wx, 68, 7, 7, '#3b2418')
    cab.r(wx + 1, 69, 5, 5, '#ffc94d')
    cab.r(wx + 3, 69, 1, 5, '#3b2418')
    cab.r(wx + 1, 71, 5, 1, '#3b2418')
    cab.r(wx - 1, 75, 9, 1, SNOW)
    cab.r(wx, 67, 7, 1, SNOW)
    glow.r(wx + 1, 69, 2, 2, '#ffeaa6')
    glow.r(wx + 4, 69, 2, 2, '#ffeaa6')
    glow.r(wx + 1, 72, 2, 2, '#ffeaa6')
    glow.r(wx + 4, 72, 2, 2, '#ffeaa6')
  }
  cab.r(111, 69, 7, 11, '#3b2418')
  cab.r(112, 70, 5, 10, '#8c2f2f')
  cab.r(114, 70, 1, 10, '#6e2323')
  cab.r(116, 75, 1, 1, '#ffd25a')
  cab.r(110, 68, 9, 1, '#5e3b25')
  cab.r(110, 67, 9, 1, SNOW)
  sprite(cab, 112, 70, ['.ggg.', 'g.r.g', 'g...g', 'g...g', '.grg.'], { g: '#2f8a4e', r: '#e8453c' })

  // Roof and tree lights
  const eave = [new Pix(), new Pix(), new Pix()]
  for (let rr = 1; rr < 14; rr += 2) {
    const hw = half(rr)
    const c = BULB_COLORS[(rr >> 1) % BULB_COLORS.length]
    eave[(rr >> 1) % 3].r(CX - hw, 50 + rr, 1, 1, c)
    eave[(rr >> 1) % 3].r(CX + hw, 50 + rr, 1, 1, c)
  }
  for (let x = 102; x <= 126; x += 3) {
    eave[(x / 3) % 3].r(x, 64, 1, 1, BULB_COLORS[(x / 3) % BULB_COLORS.length])
  }

  // Props: Christmas tree, presents, candy canes, snowman, lantern
  const props = new Pix()
  pine(props, 82, 79, 30, '#145a38', '#1f7a4d', SNOW)
  bulbs(lit, 82, 79, 30, 1)
  sprite(props, 80, 44, ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'], { y: '#ffd95a' })
  sprite(props, 88, 74, ['..yy..', '.y..y.', 'bbyybb', 'bbyybb', 'yyyyyy', 'bbyybb'], { y: '#ffd25a', b: '#e8453c' })
  sprite(props, 94, 76, ['..ww..', '.w..w.', 'bbwwbb', 'wwwwww', 'bbwwbb'], { w: '#f3f7ff', b: '#3b82c4' })
  sprite(props, 74, 76, ['.yy.', 'y..y', 'ppyp', 'yyyy', 'ppyp'], { y: '#ffd25a', p: '#8a56c8' })
  sprite(props, 98, 73, ['.wr.', 'r..w', 'w..r', 'r...', 'w...', 'r...', 'w...', 'r...'], { w: '#f3f7ff', r: '#e8453c' })
  sprite(props, 69, 73, ['.wr.', 'r..w', 'w..r', 'r...', 'w...', 'r...', 'w...', 'r...'], { w: '#f3f7ff', r: '#e8453c' })
  sprite(
    props,
    138,
    66,
    ['..kkkkk..', '..kkkkk..', '.kkkkkkk.', '..wwwww..', '.wkwwwkw.', '.wwwowww.', '..rrrrr..', '..wwwwrr.', '.wwwwwww.', 'wwwwkwwww', 'wwwwwwwww', 'wwwwkwwww', 'wwwwwwwww', '.wwwwwww.'],
    { k: '#24202e', w: '#f3f7ff', o: '#f08a2c', r: '#d8453c' },
  )
  props.r(134, 74, 4, 1, '#6b4a30')
  props.r(147, 74, 4, 1, '#6b4a30')
  props.r(131, 66, 1, 14, '#4a2e1c')
  props.r(130, 62, 3, 4, '#ffd25a')
  props.r(129, 61, 5, 1, '#4a2e1c')
  props.r(129, 66, 5, 1, '#4a2e1c')
  props.r(129, 60, 5, 1, SNOW)

  // More winter scenery: a second snowman, a tiny one, an igloo, a fence, icicles
  sprite(
    props,
    55,
    66,
    ['..rrrrr..', '..rrrrr..', '.rrrrrrr.', '..wwwww..', '.wkwwwkw.', '.wwwowww.', '..ggggg..', '..wwwwgg.', '.wwwwwww.', 'wwwwkwwww', 'wwwwwwwww', 'wwwwkwwww', 'wwwwwwwww', '.wwwwwww.'],
    { r: '#2f6aa8', k: '#24202e', w: '#f3f7ff', o: '#f08a2c', g: '#3aa05a' },
  )
  props.r(52, 74, 3, 1, '#6b4a30')
  props.r(64, 74, 3, 1, '#6b4a30')
  sprite(props, 150, 72, ['.kkk.', '.www.', 'wkwkw'.replace('kwk', 'www'), 'wwwww', 'wwkww', 'wwwww', '.www.'].slice(0, 7), { k: '#24202e', w: '#f3f7ff' })
  props.r(153, 75, 1, 1, '#f08a2c')
  const IGX = 28
  for (let yy = 0; yy < 8; yy++) {
    const hw = Math.round(Math.sqrt(64 - yy * yy))
    for (let xx = -hw; xx <= hw; xx++) {
      props.r(IGX + xx, 79 - yy, 1, 1, (Math.floor((xx + 20) / 3) + yy) % 2 === 0 ? '#e6efff' : '#c6d6f2')
    }
  }
  props.r(IGX - 2, 76, 5, 4, '#1c2540')
  props.r(IGX - 1, 75, 3, 1, '#1c2540')
  props.r(IGX - 1, 77, 3, 3, '#ffb347')
  for (let x = 40; x <= 50; x += 5) {
    props.r(x, 73, 2, 7, '#6b4a30')
    props.r(x, 72, 2, 1, SNOW)
  }
  props.r(40, 75, 12, 1, '#8a5a38')
  props.r(40, 78, 12, 1, '#8a5a38')
  props.r(40, 74, 12, 1, SNOW)
  for (let x = 101; x <= 126; x += 3) {
    props.r(x, 65, 1, (x % 2) + 1, '#bfe3ff')
  }

  const dark = new Pix()
  const ground = groundSnow(percent)
  const wrap = (cls: string, delay: number, p: Pix) => `<g class="${cls}" style="animation-delay:${delay}s">${p.svg()}</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">
<style>
.tw{animation:tw 3.2s steps(1,end) infinite}
.bl{animation:bl 2.4s steps(1,end) infinite}
.gl{animation:gl 3.6s steps(1,end) infinite}
.sm{animation:sm 7s steps(14,end) infinite}
.fa{animation:fa 16s steps(90,end) infinite}
.fb{animation:fb 20s steps(90,end) infinite}
.fc{animation:fc 25s steps(90,end) infinite}
.fd{animation:fd 32s steps(90,end) infinite}
.fe{animation:fe 40s steps(90,end) infinite}
.f1{animation:f1 0.9s steps(1,end) infinite}
.f2{animation:f2 0.9s steps(1,end) infinite}
.dr{animation:dr 100s steps(190,end) infinite}
.fx{animation:fx 70s steps(190,end) infinite}
.rb{animation:rb 48s steps(83,end) infinite}
.bd{animation:bd 40s steps(100,end) infinite}
.sl{animation:sl 120s steps(110,end) infinite}
.ski{animation:ski 45s steps(17,end) infinite}
.sb{animation:sb 60s steps(17,end) infinite}
@keyframes ski{0%{transform:translate(43px,43px);opacity:1}25%{transform:translate(60px,54px);opacity:1}26%{transform:translate(60px,54px);opacity:0}100%{transform:translate(60px,54px);opacity:0}}
@keyframes sb{0%{transform:translate(112px,44px);opacity:1}20%{transform:translate(95px,55px);opacity:1}21%{transform:translate(95px,55px);opacity:0}100%{transform:translate(95px,55px);opacity:0}}
.st{animation:st 3s steps(6,end) infinite}
@keyframes st{0%{transform:translate(0px,0px);opacity:0}20%{opacity:1}100%{transform:translate(2px,-8px);opacity:0}}
@keyframes f1{0%{opacity:1}50%{opacity:0}}
@keyframes f2{0%{opacity:0}50%{opacity:1}}
@keyframes dr{0%{transform:translate(-15px,0px)}45%{transform:translate(175px,0px)}100%{transform:translate(175px,0px)}}
@keyframes fx{0%{transform:translate(175px,0px)}35%{transform:translate(-15px,0px)}100%{transform:translate(-15px,0px)}}
@keyframes rb{0%{transform:translate(-10px,0px)}30%{transform:translate(175px,0px)}100%{transform:translate(175px,0px)}}
@keyframes bd{0%{transform:translate(-10px,0px)}12%{transform:translate(170px,-4px)}100%{transform:translate(170px,-4px)}}
@keyframes sl{0%{transform:translate(-30px,0px)}8%{transform:translate(190px,0px)}100%{transform:translate(190px,0px)}}
@keyframes tw{0%{opacity:1}50%{opacity:0.25}}
@keyframes bl{0%{opacity:1}50%{opacity:0.3}}
@keyframes gl{0%{opacity:0.9}35%{opacity:0.4}60%{opacity:0.8}80%{opacity:0.5}}
@keyframes sm{0%{transform:translate(0px,0px);opacity:0}15%{opacity:1}100%{transform:translate(9px,-26px);opacity:0}}
@keyframes fa{from{transform:translate(0px,0px)}to{transform:translate(8px,90px)}}
@keyframes fb{from{transform:translate(0px,0px)}to{transform:translate(-6px,90px)}}
@keyframes fc{from{transform:translate(0px,0px)}to{transform:translate(5px,90px)}}
@keyframes fd{from{transform:translate(0px,0px)}to{transform:translate(-9px,90px)}}
@keyframes fe{from{transform:translate(0px,0px)}to{transform:translate(3px,90px)}}
</style>
${back.svg()}
${slopeRiders()}
${wrap('tw', 0, starGroups[0])}${wrap('tw', -1.1, starGroups[1])}${wrap('tw', -2.2, starGroups[2])}
${mid.svg()}
${near.svg()}
${cab.svg()}
${wrap('gl', 0, glow)}
${wrap('bl', 0, eave[0])}${wrap('bl', -0.8, eave[1])}${wrap('bl', -1.6, eave[2])}
${props.svg()}
${wrap('bl', 0, lit[0])}${wrap('bl', -0.8, lit[1])}${wrap('bl', -1.6, lit[2])}
${dark.svg()}
${sky_animals()}
${ground.svg}
${animals(ground.top)}
${foreground()}
${smoke()}
${topLights()}
${flakes()}
</svg>`
}
