export interface SubjectRouteLesson {
  path: string
  number: number
  title: string
  topic: string
  minutes: number
  state: 'current' | 'done' | 'review' | 'upcoming' | 'placeholder'
}

export interface RoutePoint { x: number, y: number }

export interface SubjectRoutePoint extends SubjectRouteLesson, RoutePoint {
  beginsSection: boolean
}

export interface SubjectRouteLayout {
  width: number
  height: number
  points: SubjectRoutePoint[]
  start: RoutePoint
  finish: RoutePoint
}

export interface RouteClip extends RoutePoint {
  width: number
  height: number
}

const bandWidth = 1188
const columnStride = 1320
const rowStride = 550
const columnStagger = 36

// The points in each band trace one distinct winding section, from left to right overall.
const routeBands = [
  [
    { x: 159, y: 300 }, { x: 382, y: 226 }, { x: 151, y: 110 }, { x: 370, y: 60 },
    { x: 590, y: 173 }, { x: 800, y: 100 }, { x: 1007, y: 221 }, { x: 794, y: 345 }
  ],
  [
    { x: 154, y: 154 }, { x: 357, y: 69 }, { x: 569, y: 158 }, { x: 350, y: 295 },
    { x: 600, y: 340 }, { x: 826, y: 268 }, { x: 1031, y: 129 }, { x: 1008, y: 368 }
  ],
  [
    { x: 155, y: 279 }, { x: 367, y: 333 }, { x: 577, y: 234 }, { x: 365, y: 110 },
    { x: 597, y: 66 }, { x: 808, y: 154 }, { x: 1024, y: 84 }, { x: 991, y: 336 }
  ]
] as const

export function createSubjectRouteLayout(title: string, entries: readonly SubjectRouteLesson[]): SubjectRouteLayout {
  const hash = Array.from(title).reduce(
    (value, character) => Math.imul(value ^ character.charCodeAt(0), 16777619) >>> 0,
    2166136261
  )
  const seed = (hash ^ (hash >>> 1)) >>> 0
  const bandSize = routeBands[0].length
  const columns = entries.length > 2 * bandSize ? 2 : 1
  const width = bandWidth + (columns - 1) * columnStride
  const points = entries.map((entry, index) => {
    const band = Math.floor(index / bandSize)
    const row = Math.floor(band / columns)
    const mirrored = (row + Math.floor(seed / routeBands.length)) % 2 === 1
    const position = band % columns
    const column = mirrored ? columns - 1 - position : position
    const pattern = routeBands[(seed + band) % routeBands.length]!
    const point = pattern[index % bandSize]!
    return {
      ...entry,
      x: column * columnStride + (mirrored ? bandWidth - point.x : point.x),
      y: row * rowStride + column * columnStagger + point.y,
      beginsSection: entries[index - 1]?.topic !== entry.topic
    }
  })

  const first = points[0]
  const last = points.at(-1)
  const second = points[1]
  const beforeLast = points.at(-2)
  const startDirection = first && second && second.x < first.x ? -1 : 1
  const start = first
    ? { x: first.x - 87 * startDirection, y: first.y - 52 }
    : { x: width / 2, y: 190 }
  const lastColumnLeft = last ? Math.floor(last.x / columnStride) * columnStride : 0
  const finishDelta = last && beforeLast ? last.x - beforeLast.x : 105 * startDirection
  const finishDirection = last && Math.abs(finishDelta) < 80
    ? (last.x - lastColumnLeft < bandWidth / 2 ? -1 : 1)
    : Math.sign(finishDelta)
  const finish = last
    ? {
        x: Math.min(lastColumnLeft + bandWidth - 104, Math.max(lastColumnLeft + 104, last.x + 105 * finishDirection)),
        y: Math.max(25, last.y - 58)
      }
    : start
  const height = Math.max(380, Math.max(start.y, finish.y, ...points.map(point => point.y)) + 150)
  return { width, height, points, start, finish }
}

interface RouteCurve {
  firstHandle: RoutePoint
  secondHandle: RoutePoint
  to: RoutePoint
}

function curvedSection(from: RoutePoint, to: RoutePoint): RouteCurve {
  const dx = to.x - from.x
  const dy = to.y - from.y
  return {
    firstHandle: { x: from.x + dx * 0.58, y: from.y + dy * 0.06 },
    secondHandle: { x: to.x - dx * 0.58, y: to.y - dy * 0.06 },
    to
  }
}

export function routeCurves(from: RoutePoint, to: RoutePoint): RouteCurve[] {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const fromColumn = Math.floor(from.x / columnStride)
  const toColumn = Math.floor(to.x / columnStride)
  const columnLeft = toColumn * columnStride

  if (fromColumn !== toColumn) {
    const gapLeft = Math.min(fromColumn, toColumn) * columnStride + bandWidth
    const gapRight = gapLeft + columnStride - bandWidth
    const exit = { x: dx > 0 ? gapLeft : gapRight, y: from.y }
    const entry = { x: dx > 0 ? gapRight : gapLeft, y: to.y }
    return [
      curvedSection(from, exit),
      curvedSection(exit, entry),
      curvedSection(entry, to)
    ]
  }

  if (Math.floor(to.y / rowStride) > Math.floor(from.y / rowStride)) {
    const outside = columnLeft + (to.x - columnLeft > bandWidth / 2 ? bandWidth - 66 : 66)
    const turn = Math.min(60, dy * 0.18)
    const exit = { x: outside, y: from.y + turn }
    const entry = { x: outside, y: to.y - turn }
    return [
      {
        firstHandle: { x: from.x + (outside - from.x) * 0.6, y: from.y },
        secondHandle: { x: outside, y: from.y },
        to: exit
      },
      curvedSection(exit, entry),
      {
        firstHandle: { x: outside, y: to.y },
        secondHandle: { x: to.x + (outside - to.x) * 0.6, y: to.y },
        to
      }
    ]
  }

  if (dy > 190 && Math.abs(dx) < 130) {
    const side = from.x + to.x - 2 * columnLeft >= bandWidth ? 1 : -1
    const bend = side * Math.min(112, dy * 0.32)
    return [{
      firstHandle: { x: from.x + bend, y: from.y },
      secondHandle: { x: to.x + bend * 0.75, y: to.y - dy * 0.16 },
      to
    }]
  }
  return [curvedSection(from, to)]
}

export function routeArea(points: readonly RoutePoint[], width: number, height: number): RouteClip {
  if (!points.length) return { x: 0, y: 0, width, height }
  const left = Math.max(0, Math.min(...points.map(point => point.x)) - 102)
  const right = Math.min(width, Math.max(...points.map(point => point.x)) + 102)
  const top = Math.max(0, Math.min(...points.map(point => point.y)) - 52)
  const bottom = Math.min(height, Math.max(...points.map(point => point.y)) + 145)
  return { x: left, y: top, width: right - left, height: bottom - top }
}
