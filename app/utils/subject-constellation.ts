import type { SubjectSlug } from '#shared/learning'
import type { RoutePoint, SubjectRouteLayout, SubjectRouteLesson } from './subject-route'

const turn = 2 * Math.PI
const margin = 176
const minimumSpacing = 222

function polar(angle: number, radius = 1): RoutePoint {
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) }
}

function distance(a: RoutePoint, b: RoutePoint) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function between(a: RoutePoint, b: RoutePoint, t: number) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

// Keep the vertices on lesson nodes so straight connectors preserve sharp corners.
function polygon(count: number, star: boolean) {
  const sides = star ? 10 : 6
  const vertices = Array.from({ length: sides }, (_, i) =>
    polar(turn * i / sides - (star ? Math.PI / 2 : 2 * Math.PI / 3), star && i % 2 ? 0.54 : 1))
  return vertices.flatMap((point, i) => {
    const steps = Math.round((i + 1) * count / sides) - Math.round(i * count / sides)
    return Array.from({ length: steps }, (_, j) => between(point, vertices[(i + 1) % sides]!, j / steps))
  })
}

// Uniform parameter increments crowd the tips of petals. Sample by distance instead.
function alongCurve(count: number, curve: (t: number) => RoutePoint, inset = 0) {
  const samples = Array.from({ length: 513 }, (_, i) => curve(i / 512))
  let length = 0
  const offsets = samples.map((sample, i) => {
    if (i) length += distance(samples[i - 1]!, sample)
    return length
  })
  let end = 1
  return Array.from({ length: count }, (_, i) => {
    const target = length * (i + inset) / (count + (inset ? 2 * inset - 1 : 0))
    while (end < samples.length - 1 && offsets[end]! < target) end++
    const start = offsets[end - 1]!
    return between(samples[end - 1]!, samples[end]!, (target - start) / (offsets[end]! - start))
  })
}

function outline(subject: SubjectSlug, count: number) {
  switch (subject) {
    case 'geometry':
    case 'chemistry':
      return polygon(count, subject === 'geometry')
    case 'biology':
      return alongCurve(count, t => polar(turn * t - Math.PI / 2, 1 + 0.22 * Math.cos(6 * turn * t)))
    case 'algebra': {
      // Leave the crossing between nodes on both diagonals, even for odd counts.
      const half = Math.ceil(count / 2)
      const loop = (n: number, side: number) => alongCurve(n, (t) => {
        const x = Math.sin(t * Math.PI)
        return { x: side * x, y: x * Math.cos(t * Math.PI) }
      }, 0.75)
      return [...loop(half, -1), ...loop(count - half, 1)]
    }
    case 'physics':
      return Array.from({ length: count }, (_, i) => polar(turn * i / count - Math.PI / 2))
  }
}

export function createConstellation(subject: SubjectSlug, entries: readonly SubjectRouteLesson[]): SubjectRouteLayout {
  const nodes = outline(subject, entries.length)
  let nearest = Infinity
  let left = nodes[0]?.x ?? 0
  let right = left
  let top = nodes[0]?.y ?? 0
  let bottom = top
  for (const [i, point] of nodes.entries()) {
    left = Math.min(left, point.x)
    right = Math.max(right, point.x)
    top = Math.min(top, point.y)
    bottom = Math.max(bottom, point.y)
    // Across a narrow corner or the central crossing the nearest node may be on another edge.
    for (let j = 0; j < i; j++) nearest = Math.min(nearest, distance(point, nodes[j]!))
  }
  const scale = minimumSpacing / nearest
  const width = Math.ceil((right - left) * scale) + 2 * margin
  const height = Math.ceil((bottom - top) * scale) + 2 * margin
  const points = entries.map((entry, i) => ({
    ...entry,
    x: margin + (nodes[i]!.x - left) * scale,
    y: margin + (nodes[i]!.y - top) * scale,
    beginsSection: entry.topic !== entries[i - 1]?.topic
  }))
  const first = points[0]
  const last = points.at(-1)
  const start = first ? { x: first.x, y: first.y } : { x: width / 2, y: height / 2 }
  const finish = last ? { x: last.x, y: last.y } : start
  return { width, height, points, start, finish }
}
