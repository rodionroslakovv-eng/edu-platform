import type { Container, Graphics } from 'pixi.js'
import type { SubjectSlug } from '#shared/learning'
import { lessonCaption } from './lesson-caption'

export const lessonVisualSize = { width: 640, height: 340 }

type Pixi = typeof import('pixi.js')
type SceneSubject = Exclude<SubjectSlug, 'physics'>
type WriteLabel = (id: string, value: string, x: number, y: number, size: number, color: number, alpha?: number) => void

const colors = {
  paper: 0xfffcf6,
  ink: 0x26344a,
  muted: 0x4c5d72,
  violet: 0x5c439c,
  amber: 0xffbf63,
  amberInk: 0x935310,
  teal: 0x086d67,
  coral: 0xe96766
}

const palettes: Record<SceneSubject, [number, number]> = {
  algebra: [0xfffbff, 0xe4dafb],
  geometry: [0xfffcf1, 0xf6e4c6],
  chemistry: [0xcff2f1, 0xdce8f8],
  biology: [0xecf7d9, 0xcbe5c5]
}

function line(graphics: Graphics, fromX: number, fromY: number, toX: number, toY: number, color: number, width = 2, alpha = 1) {
  graphics.moveTo(fromX, fromY).lineTo(toX, toY).stroke({ color, width, alpha, cap: 'round' })
}

function dot(graphics: Graphics, x: number, y: number, radius: number, color: number, alpha = 1) {
  graphics.circle(x, y, radius).fill({ color, alpha })
}

function arrow(graphics: Graphics, fromX: number, toX: number, y: number, color: number, alpha = 1) {
  line(graphics, fromX, y, toX, y, color, 5, alpha)
  graphics.moveTo(toX - 12, y - 8).lineTo(toX, y).lineTo(toX - 12, y + 8)
    .stroke({ color, alpha, width: 4, join: 'round', cap: 'round' })
}

function tile(graphics: Graphics, x: number, y: number, width: number, height: number, color: number, alpha = 1) {
  graphics.roundRect(x, y + 5, width, height, 13).fill({ color: colors.ink, alpha: 0.14 * alpha })
  graphics.roundRect(x, y, width, height, 13).fill({ color, alpha })
}

function ease(position: number) {
  const t = Math.min(1, Math.max(0, position))
  return t * t * (3 - 2 * t)
}

function drawAlgebra(graphics: Graphics, write: WriteLabel, powers: boolean, variant: number, amount: number, progress: number) {
  const groups = powers
    ? Array.from({ length: amount + variant }, () => 1)
    : (variant ? Array.from({ length: amount }, () => 2) : [2, amount])
  const total = groups.reduce((sum, group) => sum + group, 0)
  const cell = 42
  const innerGap = 7
  const groupGap = 35
  const rowWidth = total * cell + (total - groups.length) * innerGap + (groups.length - 1) * groupGap
  const exponent = '¹²³⁴⁵'[amount - 1]
  const expression = powers
    ? (variant ? `−3${exponent}` : `(−3)${exponent}`)
    : (variant ? `(x²)${exponent}` : `x² · x${exponent}`)
  const heading = powers ? 'Разложим степень на множители' : 'Раскроем группы одинаковых множителей'

  write('caption', heading, 320, 44, 20, colors.violet)
  write('equation', expression, 320, 95, 41, colors.ink)
  line(graphics, 32, 127, 608, 127, colors.violet, 1, 0.23)
  let left = (640 - rowWidth) / 2
  let index = 0
  for (const [groupIndex, count] of groups.entries()) {
    const groupWidth = count * cell + (count - 1) * innerGap
    const outer = powers && Boolean(variant) && groupIndex === 0
    const negative = powers && (!variant || outer)
    if (!powers) {
      graphics.roundRect(left - 9, 151, groupWidth + 18, 101, 13).fill({ color: colors.violet, alpha: 0.09 })
      graphics.moveTo(left - 5, 162).lineTo(left - 5, 153).lineTo(left + groupWidth + 5, 153).lineTo(left + groupWidth + 5, 162)
        .stroke({ color: colors.violet, width: 2, alpha: 0.54, cap: 'round', join: 'round' })
      write(`group-${groupIndex}`, `${count}×`, left + groupWidth / 2, 238, 16, colors.violet)
    }
    for (let part = 0; part < count; part++) {
      const x = left + part * (cell + innerGap)
      const reveal = ease(progress * (total + 1) - index)
      graphics.roundRect(x, 175, cell, 46, 10).fill({ color: colors.violet, alpha: 0.10 })
      if (reveal > 0) {
        const y = 175 - 11 * Math.sin(reveal * Math.PI)
        tile(graphics, x, y, cell, 46, negative ? colors.amber : colors.violet, reveal)
        write(`tile-${index}`, powers ? (outer ? '−1' : negative ? '−3' : '3') : 'x', x + cell / 2, y + 23, 23, negative ? 0x4f300d : colors.paper, reveal)
      }
      index++
    }
    if (groupIndex + 1 < groups.length) {
      write(`join-${groupIndex}`, '·', left + groupWidth + groupGap / 2, 197, 26, colors.violet, 0.7)
    }
    left += groupWidth + groupGap
  }

  const result = powers
    ? `Результат: ${variant ? '−' + 3 ** amount : String((-3) ** amount).replace('-', '−')}`
    : `${total} множителей x`
  tile(graphics, 181, 274, 278, 42, 0xf9f3ff, 0.95)
  write('result', result, 320, 296, 22, colors.violet, 0.35 + 0.65 * ease((progress - 0.72) * 4))
}

function sector(graphics: Graphics, x: number, y: number, radius: number, start: number, end: number, color: number, alpha: number) {
  graphics.moveTo(x, y).arc(x, y, radius, start, end).closePath().fill({ color, alpha })
  graphics.arc(x, y, radius, start, end).stroke({ color, alpha: 0.9, width: 4, cap: 'round' })
}

function drawProtractor(graphics: Graphics, crossing: boolean) {
  const x = 320
  const y = crossing ? 154 : 266
  const radius = crossing ? 127 : 205
  for (let col = 16; col < 640; col += 24) {
    for (let row = 14; row < 340; row += 24) dot(graphics, col, row, 1.1, colors.amberInk, 0.16)
  }
  if (crossing) {
    graphics.circle(x, y, radius + 18).fill({ color: 0xfffaf0, alpha: 0.74 })
    graphics.circle(x, y, radius).stroke({ color: colors.amberInk, alpha: 0.34, width: 1.5 })
  } else {
    graphics.moveTo(x - radius - 17, y).arc(x, y, radius + 14, -Math.PI, 0).closePath()
      .fill({ color: 0xfffff8, alpha: 0.64 })
    graphics.arc(x, y, radius, -Math.PI, 0).stroke({ color: colors.amberInk, alpha: 0.31, width: 1.5 })
  }
  for (let degree = 0; degree <= (crossing ? 355 : 180); degree += 5) {
    const theta = degree / 180 * Math.PI
    const length = degree % 30 === 0 ? 15 : degree % 10 === 0 ? 9 : 5
    const cosine = Math.cos(theta)
    const sine = Math.sin(theta)
    line(graphics, x + radius * cosine, y - radius * sine, x + (radius - length) * cosine, y - (radius - length) * sine, colors.amberInk, length === 15 ? 2 : 1, length === 15 ? 0.65 : 0.29)
  }
}

function drawAngle(graphics: Graphics, write: WriteLabel, crossing: boolean, variant: number, amount: number, progress: number, labels: boolean) {
  const x = 320
  const y = crossing ? 154 : 266
  const radius = crossing ? 112 : 188
  const measured = crossing ? 90 + (amount - 90) * progress : Math.max(1, amount * progress)
  const theta = measured * Math.PI / 180
  const dx = Math.cos(theta) * radius
  const dy = Math.sin(theta) * radius
  if (crossing) {
    line(graphics, x - radius - 16, y, x + radius + 16, y, colors.amberInk, 4, 0.79)
    line(graphics, x - dx, y + dy, x + dx, y - dy, colors.ink, 4, 0.79)
    sector(graphics, x, y, 55, -theta, 0, 0x0a867a, 0.24)
    const start = variant ? Math.PI - theta : -Math.PI
    const end = variant ? Math.PI : -theta
    sector(graphics, x, y, 68, start, end, 0xd57a1c, 0.25)
    const middle = (start + end) / 2
    const rounded = Math.round(measured)
    write('original', `${rounded}°`, x + 77 * Math.cos(theta / 2), y - 77 * Math.sin(theta / 2), 22, colors.teal)
    write('pair', `${variant ? rounded : 180 - rounded}°`, x + 95 * Math.cos(middle), y + 95 * Math.sin(middle), 20, colors.amberInk)
    write('result', variant ? 'Вертикальные углы равны' : 'Смежные углы дают 180°', 320, 320, 22, colors.ink)
  } else {
    sector(graphics, x, y, 108, -theta, 0, colors.teal, 0.13)
    graphics.arc(x, y, 205, -theta, 0).stroke({ color: colors.teal, width: 5, cap: 'round' })
    line(graphics, x, y, x + radius, y, colors.amberInk, 5)
    line(graphics, x, y, x + dx, y - dy, colors.teal, 5)
    dot(graphics, x + dx, y - dy, 12, colors.teal, 0.17)
    dot(graphics, x + dx, y - dy, 7, colors.teal)
    dot(graphics, x + dx, y - dy, 3, colors.paper)
    if (measured === 90) {
      line(graphics, x, y - 24, x + 24, y - 24, colors.teal, 3)
      line(graphics, x + 24, y - 24, x + 24, y, colors.teal, 3)
    }
    for (let degree = 0; degree <= 180; degree += 30) {
      const angle = degree * Math.PI / 180
      write(`degree-${degree}`, `${degree}°`, x + 241 * Math.cos(angle), y - 238 * Math.sin(angle), 20, degree <= measured ? colors.teal : colors.amberInk)
    }
    if (labels) {
      dot(graphics, x + radius, y, 6, colors.amberInk)
      write('point-k', 'K', x + dx + 23, y - dy + 14, 22, colors.teal)
      write('point-l', 'L', x - 66, y + 21, 22, colors.ink)
      write('point-m', 'M', x + radius, y + 24, 22, colors.amberInk)
    }
    graphics.roundRect(271, 286, 98, 44, 22).fill(colors.teal)
    write('value', `${Math.round(measured)}°`, 320, 307, 26, colors.paper)
  }
  dot(graphics, x, y, 7, colors.ink)
  dot(graphics, x, y, 3, colors.paper)
}

function ball(graphics: Graphics, x: number, y: number, r: number, light: number, shadow: number, alpha = 1) {
  graphics.ellipse(x + r * 0.15, y + r * 0.85, r * 0.95, r * 0.44).fill({ color: 0x183b51, alpha: alpha * 0.16 })
  dot(graphics, x, y, r, shadow, alpha)
  dot(graphics, x - r * 0.10, y - r * 0.11, r * 0.85, light, alpha)
  graphics.ellipse(x - r * 0.31, y - r * 0.39, r * 0.32, r * 0.20).fill({ color: 0xffffff, alpha: alpha * 0.35 })
}

function waterParticle(graphics: Graphics, x: number, y: number, alpha = 1) {
  line(graphics, x - 8, y - 6, x + 8, y - 6, 0x72cbd2, 3, alpha)
  dot(graphics, x, y, 7, 0x168a9d, alpha)
  dot(graphics, x - 8, y - 6, 4, 0xfcfeff, alpha)
  dot(graphics, x + 8, y - 6, 4, 0xfcfeff, alpha)
}

function drawMixture(graphics: Graphics, write: WriteLabel, portions: number, progress: number) {
  const x = 97
  const y = 57
  const w = 446
  const h = 225
  graphics.ellipse(320, 278, 242, 20).fill({ color: 0x3b8697, alpha: 0.15 })
  graphics.roundRect(x, y, w, h, 29).fill({ color: 0xf9ffff, alpha: 0.77 }).stroke({ color: 0x53aabc, width: 3, alpha: 0.82 })
  graphics.moveTo(x + 8, 119).bezierCurveTo(226, 100, 414, 131, x + w - 8, 113)
    .lineTo(x + w - 8, 254).quadraticCurveTo(x + w - 8, 274, x + w - 31, 274)
    .lineTo(x + 31, 274).quadraticCurveTo(x + 8, 274, x + 8, 254).closePath().fill({ color: 0x82d7e7, alpha: 0.47 })
  line(graphics, x + 28, 116, x + 94, 112, 0xffffff, 4, 0.9)
  for (const [bx, by, radius] of [[128, 188, 5], [142, 201, 3], [504, 142, 4], [232, 134, 4]] as const) {
    graphics.circle(bx, by, radius).stroke({ color: 0xffffff, width: 2, alpha: 0.85 })
  }
  line(graphics, x + 17, y + 19, x + 17, 244, 0xffffff, 6, 0.88)
  for (let tick = 0; tick < 4; tick++) line(graphics, x + w - 44, 141 + tick * 24, x + w - 19, 141 + tick * 24, 0x287d8f, 1.4, 0.6)
  const waters = [[147, 155], [220, 154], [299, 157], [376, 158], [464, 153], [179, 213], [255, 223], [332, 215], [414, 218], [482, 223], [143, 246], [379, 252]]
  for (const [index, point] of waters.entries()) {
    waterParticle(graphics, point[0]! + Math.sin(progress * Math.PI * 2 + index) * 5, point[1]! + Math.cos(progress * Math.PI * 2 + index) * 3, 0.78)
  }
  const ends = [[200, 183], [272, 185], [339, 175], [433, 185], [472, 249], [363, 237], [211, 250], [298, 243]]
  const spread = ease(progress)
  for (const [index, point] of ends.slice(0, portions * 2).entries()) {
    const ionX = 298 + index % 4 * 13 + (point[0]! - 298 - index % 4 * 13) * spread
    const ionY = 251 - Math.floor(index / 4) * 13 + (point[1]! - 251 + Math.floor(index / 4) * 13) * spread
    const positive = index % 2 === 0
    ball(graphics, ionX, ionY, 13, positive ? 0xf7ba58 : 0xaa8ce4, positive ? 0xa95b27 : 0x6e4ab1)
    write(`ion-${index}`, positive ? '+' : '−', ionX, ionY - 1, 15, colors.ink)
  }
  write('water', 'H₂O  вода', portions ? 167 : 320, 316, 18, colors.teal)
  if (portions) {
    write('sodium', 'Na⁺  натрий', 323, 316, 18, 0x83490b)
    write('chloride', 'Cl⁻  хлорид', 487, 316, 18, 0x50359a)
  }
}

function drawMolecule(graphics: Graphics, write: WriteLabel, carbonDioxide: boolean, progress: number) {
  const centerX = 320
  const centerY = carbonDioxide ? 175 : 145
  const spread = ease(progress)
  const direction = carbonDioxide ? 0 : (180 - 104.5) / 360 * Math.PI
  const radius = 180 - 67 * spread
  const offsetX = radius * Math.cos(direction)
  const offsetY = radius * Math.sin(direction)
  for (const [index, x] of [centerX - offsetX, centerX + offsetX].entries()) {
    const y = centerY + offsetY
    const alpha = 0.21 + spread * 0.79
    if (carbonDioxide) {
      for (const offset of [-7, 7]) {
        line(graphics, centerX, centerY + offset + 3, x, y + offset + 3, 0x19344b, 7, alpha * 0.27)
        line(graphics, centerX, centerY + offset, x, y + offset, 0x2b627a, 6, alpha)
      }
    } else {
      line(graphics, centerX, centerY + 4, x, y + 4, 0x1e4760, 13, alpha * 0.23)
      line(graphics, centerX, centerY, x, y, 0x4a859c, 11, alpha)
      line(graphics, centerX, centerY - 3, x, y - 3, 0xb6e9f0, 3, alpha * 0.6)
    }
    ball(graphics, x, y, carbonDioxide ? 43 : 32, carbonDioxide ? colors.coral : 0xf5ffff, carbonDioxide ? 0x9e3e49 : 0x87b0cb)
    write(`element-${index}`, carbonDioxide ? 'O' : 'H', x, y, 26, carbonDioxide ? 0xffffff : colors.ink)
  }
  ball(graphics, centerX, centerY, 50, carbonDioxide ? 0x3a5a71 : colors.coral, carbonDioxide ? 0x17354d : 0x9e3e49)
  write('center-element', carbonDioxide ? 'C' : 'O', centerX, centerY, 33, 0xffffff)
  write('molecular-formula', carbonDioxide ? 'CO₂' : 'H₂O', 320, 45, 36, colors.ink)
  write('molecular-count', carbonDioxide ? '1 атом углерода  +  2 атома кислорода' : '2 атома водорода  +  1 атом кислорода', 320, 305, 20, colors.teal)
}

function createPondFish(pixi: Pixi, size: number) {
  const view = new pixi.Container()
  const tail = new pixi.Graphics()
    .moveTo(0, 0).lineTo(-size * 0.58, -size * 0.53).lineTo(-size * 0.5, size * 0.56).closePath().fill(0x285976)
  tail.x = -size * 0.61
  const body = new pixi.Graphics()
  body.ellipse(0, 0, size, size * 0.47).fill(0x477e99)
  body.ellipse(-size * 0.03, size * 0.11, size * 0.88, size * 0.34).fill(0xbee3d5)
  body.moveTo(size * 0.24, size * 0.04).lineTo(-size * 0.47, size * 0.59).lineTo(-size * 0.46, size * 0.08)
    .closePath().fill(0x4b8796)
  dot(body, size * 0.59, -size * 0.15, size * 0.13, 0xf7f1d4)
  dot(body, size * 0.61, -size * 0.16, size * 0.07, colors.ink)
  view.addChild(tail, body)
  return { view, tail }
}

type PondExperiment = { foodSpots: 1 | 2, temperature: number }

function createPondScene(pixi: Pixi, view: Container) {
  const bank = new pixi.Graphics()
  bank.rect(0, 0, 640, 145).fill(0xc4edfa)
  bank.moveTo(0, 85).bezierCurveTo(146, 110, 235, 49, 370, 86)
    .bezierCurveTo(498, 121, 555, 67, 640, 82).lineTo(640, 145).lineTo(0, 145).closePath().fill(0x98c6ad)
  for (let i = 0; i < 32; i++) {
    const x = i * 21
    const height = 20 + 18 * (1 + Math.sin(i * 1.73))
    bank.ellipse(x, 125 - height / 2, 22, height / 2).fill(i % 2 ? 0x639d80 : 0x75af83)
  }
  bank.rect(0, 116, 640, 29).fill(0xa5c777)
  const water = new pixi.Graphics()
    .moveTo(0, 134).bezierCurveTo(177, 152, 413, 104, 640, 137).lineTo(640, 340).lineTo(0, 340).closePath().fill(0x208aa0)
  const shore = new pixi.Graphics()
  shore.moveTo(0, 277).bezierCurveTo(189, 266, 364, 330, 640, 285).lineTo(640, 340).lineTo(0, 340).closePath()
    .fill({ color: 0x627e48, alpha: 0.57 })
  shore.moveTo(0, 135).bezierCurveTo(177, 154, 413, 105, 640, 137).stroke({ color: 0xf0ffd9, width: 4, alpha: 0.8 })
  const halo = new pixi.Graphics().circle(99, 68, 47).fill(0xfff5be)
  const sun = new pixi.Graphics()
  sun.circle(99, 62, 28).fill(0xffdf83).circle(96, 59, 24).fill(0xffedaa)
  const depth = new pixi.Graphics()
  for (let i = 0; i < 14; i++) {
    depth.rect(0, 144 + 14 * i, 640, 14).fill({ color: 0x0b5269, alpha: 0.025 * i })
  }
  for (let i = 0; i < 33; i++) {
    const x = (i * 163) % 640
    const y = 147 + (i * 17) % 45
    line(depth, x, y, x + 9 + i % 16, y, 0xffffff, 2, 0.32)
  }
  const feeders = [0, 1].map(() => {
    const feeder = new pixi.Graphics()
    feeder.roundRect(-29, -7, 58, 13, 6).fill(0x934c22)
    feeder.roundRect(-28, -9, 56, 10, 5).fill(0xffbc63)
    for (let i = 0; i < 8; i++) {
      dot(feeder, (i * 17) % 37 - 18, 14 + i * 5, 3.5, 0xffc564)
    }
    return feeder
  })
  const rays = new pixi.Graphics()
  for (let ray = 0; ray < 4; ray++) {
    const from = 105 + ray * 26
    rays.moveTo(from, 90).lineTo(from + 23, 104).lineTo(from + 152, 289).lineTo(from + 96, 289).closePath().fill(0xfff3bb)
  }
  const plants = [74, 101, 133, 167, 463, 491, 533, 560].map((x, index) => {
    const height = 35 + index % 4 * 12
    const plant = new pixi.Graphics()
    plant.moveTo(0, 0).quadraticCurveTo(5, -22 - height * 0.15, 0, -2 - height)
      .stroke({ color: 0x29694f, width: 5, cap: 'round' })
    for (let i = 1; i < 5; i++) {
      plant.ellipse(i % 2 ? 8 : -5, -height * i / 4, 9, 4).fill(i % 2 ? 0x97ca69 : 0x57af73)
    }
    plant.position.set(x, 291)
    return plant
  })
  const large = createPondFish(pixi, 36)
  const small = createPondFish(pixi, 22)
  const bubbles = Array.from({ length: 7 }, (_, index) =>
    new pixi.Graphics().circle(0, 0, 2 + index % 3).stroke({ color: 0xe2fff7, width: 1.4 }))
  const shade = new pixi.Graphics().rect(0, 0, 640, 340).fill(0x162f48)
  view.addChild(bank, halo, sun, water, depth, shore, rays, ...plants, ...feeders, large.view, small.view, ...bubbles, shade)

  return {
    view,
    paint(variant: number, illumination: number, progress: number, _labels?: boolean, experiment?: PondExperiment) {
      const abiotic = Boolean(variant)
      const light = illumination / 100
      water.alpha = 0.55 + light * 0.27
      water.tint = !experiment ? 0xffffff : experiment.temperature < 17 ? 0xbcdfff : experiment.temperature > 24 ? 0xffe6ad : 0xffffff
      halo.alpha = 0.30 + light * 0.40
      sun.alpha = 0.43 + light * 0.57
      rays.alpha = light * (abiotic ? 0.21 : 0.12)
      shade.alpha = (1 - light) * 0.42

      const phase = progress * Math.PI * 2
      for (const [index, plant] of plants.entries()) {
        plant.rotation = 0.17 * Math.sin(phase + index)
        plant.alpha = abiotic ? 0.5 : 0.92
      }
      const split = experiment?.foodSpots === 2
      feeders[0]!.visible = !!experiment
      feeders[1]!.visible = split
      feeders[0]!.position.set(split ? 216 : 320, split ? 132 : 126)
      feeders[1]!.position.set(424, 124)
      if (experiment) {
        const approach = (1 - Math.cos(phase)) / 2
        large.view.position.set(125 + approach * (split ? 62 : 150), 211 - 27 * approach)
        small.view.position.set(516 - approach * (split ? 71 : 170), 239 - 53 * approach)
        large.view.scale.x = Math.sin(phase) >= 0 ? 1 : -1
        small.view.scale.x = -large.view.scale.x
      } else {
        large.view.position.set(289 + Math.sin(phase) * 98, 194 + Math.cos(phase) * 10)
        small.view.position.set(426 + Math.cos(phase) * 42, 245 + Math.sin(phase) * 10)
        large.view.scale.x = Math.cos(phase) < 0 ? -1 : 1
        small.view.scale.x = Math.sin(phase) > 0 ? -1 : 1
      }
      large.view.alpha = abiotic ? 0.53 : 0.94
      small.view.alpha = abiotic ? 0.53 : 0.85
      large.tail.rotation = 0.32 * Math.sin(phase * 6)
      small.tail.rotation = 0.32 * Math.sin(phase * 6 + 1)
      for (const [index, bubble] of bubbles.entries()) {
        const rise = (progress + index / bubbles.length) % 1
        bubble.position.set(159 + index * 38 + Math.sin(phase + index) * 9, 266 - rise * 111)
        bubble.alpha = 0.52 * Math.sin(rise * Math.PI)
      }
    }
  }
}

function leaf(graphics: Graphics, x: number, y: number, forest: boolean) {
  if (!forest) {
    for (const [index, reach] of [-39, -23, -5, 16, 39].entries()) {
      const length = 56 + index % 3 * 14
      graphics.moveTo(x, y + 34).quadraticCurveTo(x + reach * 0.63, y + 8 - length * 0.26, x + reach, y + 28 - length)
        .quadraticCurveTo(x + reach * 0.39, y - length * 0.22, x + 5, y + 34).closePath()
        .fill(index % 2 ? 0x72a950 : 0x448246)
    }
    return
  }

  graphics.moveTo(x - 33, y + 45)
    .bezierCurveTo(x - 41, y + 10, x - 52, y + 21, x - 47, y + 5)
    .bezierCurveTo(x - 43, y - 5, x - 28, y + 2, x - 43, y - 21)
    .bezierCurveTo(x - 38, y - 31, x - 18, y - 21, x - 24, y - 43)
    .bezierCurveTo(x - 12, y - 64, x + 5, y - 43, x + 9, y - 60)
    .bezierCurveTo(x + 33, y - 41, x + 31, y - 26, x + 24, y - 13)
    .bezierCurveTo(x + 53, y - 27, x + 53, y - 1, x + 34, y + 7)
    .bezierCurveTo(x + 46, y + 23, x + 14, y + 40, x - 33, y + 45).closePath().fill(0x47864c)
  line(graphics, x - 38, y + 49, x + 13, y - 43, 0xb2d486, 3)
  line(graphics, x - 11, y + 1, x - 35, y - 18, 0xb2d486, 2, 0.7)
  line(graphics, x - 18, y + 15, x + 24, y + 6, 0xb2d486, 2, 0.7)
}

function insect(graphics: Graphics, x: number, y: number, forest: boolean) {
  if (forest) {
    for (let part = 0; part < 6; part++) {
      const px = x - 43 + part * 16
      const py = y + 10 * Math.cos(part * 0.85)
      ball(graphics, px, py, part === 5 ? 13 : 11, 0xace082, 0x568a4b)
      if (part % 2 === 0) line(graphics, px, py + 8, px - 4, py + 17, 0x4e7344, 3)
    }
    dot(graphics, x + 41, y - 8, 2.5, colors.ink)
  } else {
    graphics.ellipse(x - 6, y, 36, 13).fill(0x538e52)
    graphics.ellipse(x - 13, y - 4, 30, 7).fill(0x95c770)
    dot(graphics, x + 28, y - 8, 12, 0x65a466)
    dot(graphics, x + 32, y - 11, 3, colors.ink)
    graphics.moveTo(x - 19, y + 4).lineTo(x - 40, y + 26).lineTo(x + 4, y + 25)
      .stroke({ color: 0x3a6942, width: 5, cap: 'round', join: 'round' })
    line(graphics, x + 34, y - 16, x + 46, y - 36, 0x3a6942, 2)
    line(graphics, x + 39, y - 14, x + 60, y - 25, 0x3a6942, 2)
  }
}

function predator(graphics: Graphics, x: number, y: number, forest: boolean) {
  if (forest) {
    graphics.moveTo(x - 24, y + 9).lineTo(x - 52, y + 43).lineTo(x - 19, y + 27).closePath().fill(0x34465b)
    graphics.ellipse(x - 4, y + 12, 33, 24).fill(0xd8ae4f)
    graphics.ellipse(x - 18, y + 9, 23, 15).fill(0x536d60)
    dot(graphics, x + 22, y - 12, 19, 0x283e4d)
    graphics.ellipse(x + 25, y - 5, 13, 8).fill(0xf0f4dd)
    graphics.moveTo(x + 38, y - 13).lineTo(x + 53, y - 9).lineTo(x + 39, y - 6).closePath().fill(0x4e5543)
    dot(graphics, x + 29, y - 16, 2.5, 0xf1f4e0)
    line(graphics, x - 47, y + 39, x + 45, y + 38, 0x917550, 6)
  } else {
    graphics.ellipse(x - 13, y + 14, 37, 24).fill(0x578351)
    graphics.ellipse(x + 27, y + 5, 23, 16).fill(0x659759)
    graphics.ellipse(x + 30, y + 13, 18, 7).fill(0xbbcf87)
    dot(graphics, x + 26, y - 6, 10, 0x7ca959)
    dot(graphics, x + 28, y - 8, 5, 0xe8d68b)
    line(graphics, x + 25, y - 8, x + 32, y - 8, colors.ink, 2)
    graphics.moveTo(x - 24, y + 3).lineTo(x - 47, y + 26).lineTo(x - 5, y + 37)
      .stroke({ color: 0x385e45, width: 8, cap: 'round', join: 'round' })
    line(graphics, x + 22, y + 14, x + 40, y + 32, 0x4f7748, 5)
    line(graphics, x + 40, y + 32, x + 51, y + 33, 0x4f7748, 5)
  }
}

function drawFoodChain(graphics: Graphics, write: WriteLabel, forest: boolean, progress: number) {
  const nodes = [116, 320, 524] as const
  const names = forest ? ['Лист дуба', 'Гусеница', 'Синица'] : ['Трава', 'Кузнечик', 'Лягушка']
  const artists = [leaf, insect, predator]
  const current = Math.floor(progress * 2 + 0.01)
  write('chain-heading', 'Энергия переходит от пищи к тому, кто её ест', 320, 51, 20, colors.teal)
  for (const [index, x] of nodes.entries()) {
    const active = index === current
    tile(graphics, x - 70, 90, 140, 169, active ? 0xfaffed : 0xe9f1d8)
    graphics.roundRect(x - 70, 90, 140, 169, 13).stroke({ color: colors.teal, width: active ? 2.5 : 1, alpha: active ? 0.63 : 0.22 })
    graphics.ellipse(x, 176, 54, 46).fill({ color: 0xa6ce81, alpha: active ? 0.27 : 0.12 })
    artists[index]!(graphics, x, 164, forest)
    write(`organism-${index}`, names[index]!, x, 234, 19, colors.ink)
    const next = nodes[index + 1]
    if (next !== undefined) arrow(graphics, x + 76, next - 77, 165, colors.teal, index <= current ? 0.85 : 0.3)
  }
  const progressX = nodes[0] + (nodes[2] - nodes[0]) * progress
  line(graphics, nodes[0], 295, nodes[2], 295, colors.teal, 3, 0.25)
  line(graphics, nodes[0], 295, progressX, 295, colors.teal, 4, 0.72)
  dot(graphics, progressX, 295, 14, 0xf3c455, 0.44)
  dot(graphics, progressX, 295, 7, 0xc86e1f)
}

export function createSubjectScene(pixi: Pixi, subject: SubjectSlug, lesson: string): {
  view: Container
  paint(variant: number, amount: number, progress: number, labels?: boolean, experiment?: PondExperiment): void
} {
  if (subject === 'physics') throw new Error('Physics uses its own lesson scene')
  const { Container, FillGradient, Graphics } = pixi
  const view = new Container()
  const background = new Graphics()
  const [from, to] = palettes[subject]
  const gradient = new FillGradient({
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [{ offset: 0, color: from }, { offset: 1, color: to }]
  })
  background.rect(0, 0, lessonVisualSize.width, lessonVisualSize.height).fill(gradient)
  view.addChild(background)
  view.once('destroyed', () => gradient.destroy())
  if (subject === 'biology' && lesson === 'ecosystems') return createPondScene(pixi, view)

  const frame = new Graphics()
  const captions = new Container()
  if (subject === 'geometry') drawProtractor(background, lesson === 'adjacent-vertical')
  view.addChild(frame, captions)

  const labels = new Map<string, ReturnType<typeof lessonCaption>>()
  function write(id: string, value: string, x: number, y: number, size: number, color: number, alpha = 1) {
    let label = labels.get(id)
    if (!label) {
      label = lessonCaption(pixi, size)
      captions.addChild(label)
      labels.set(id, label)
    }
    label.updateCaption(value, color)
    label.position.set(x, y)
    label.alpha = alpha
    label.visible = true
  }

  return {
    view,
    paint(variant, amount, progress, showPointNames = false) {
      frame.clear()
      for (const label of labels.values()) label.visible = false
      switch (subject) {
        case 'algebra':
          drawAlgebra(frame, write, lesson === 'powers', variant, amount, progress)
          break
        case 'geometry':
          drawAngle(frame, write, lesson === 'adjacent-vertical', variant, amount, progress, showPointNames)
          break
        case 'chemistry':
          if (lesson === 'atoms-and-molecules') drawMolecule(frame, write, Boolean(variant), progress)
          else drawMixture(frame, write, amount, progress)
          break
        case 'biology':
          drawFoodChain(frame, write, Boolean(variant), progress)
          break
      }
    }
  }
}
