import type { Container, Graphics } from 'pixi.js'
import { tripDistance } from './lesson-lab'

type Pixi = typeof import('pixi.js')
type Paint = (variant: number, amount: number, progress: number) => void

export const physicsSceneSize = { width: 640, height: 340 }

const navy = 0x233c50
const teal = 0x176653
const mint = 0x95e7c5
const gold = 0xd88535
const cream = 0xfff9ee
const slate = 0x697d84
const numberFormat = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 })

function segment(graphics: Graphics, x1: number, y1: number, x2: number, y2: number, color: number, width = 2) {
  graphics.moveTo(x1, y1).lineTo(x2, y2).stroke({ color, width, cap: 'round' })
}

function caption(pixi: Pixi, value: string, options: { size?: number, color?: number, align?: number } = {}) {
  const label = new pixi.Text({
    text: value,
    resolution: 2,
    style: { fontFamily: 'Arial, sans-serif', fontSize: options.size ?? 21, fontWeight: 'bold', fill: options.color ?? navy }
  })
  label.anchor.set(options.align ?? 0.5, 0.5)
  return label
}

function sign(pixi: Pixi, value: string, color: number, background: number, size = 22) {
  const view = new pixi.Container()
  const label = caption(pixi, value, { size, color })
  const panel = new pixi.Graphics()
  view.addChild(panel, label)

  function setText(text: string) {
    label.text = text
    const width = label.width + 29
    const height = size + 14
    panel.clear().roundRect(-width / 2, -height / 2, width, height, 9).fill(background)
  }

  setText(value)
  return { view, setText }
}

function makeSky(pixi: Pixi, height: number) {
  const sky = new pixi.Graphics()
  const bands = [0xc9e5e9, 0xd4eaec, 0xddecdf, 0xe9eedc, 0xf2ecdb, 0xf9eedd]
  for (const [index, color] of bands.entries()) {
    sky.rect(0, index * height / bands.length, 640, height / bands.length + 1).fill(color)
  }
  sky.circle(498, 57, 39).fill({ color: 0xfff4dc, alpha: 0.55 })
    .circle(498, 57, 27).fill(0xfff7e3)
    .ellipse(184, 67, 59, 9).ellipse(216, 63, 36, 12).fill({ color: 0xffffff, alpha: 0.4 })
    .ellipse(565, 82, 60, 9).ellipse(585, 74, 35, 10).fill({ color: 0xffffff, alpha: 0.34 })
  return sky
}

function makeCity(pixi: Pixi) {
  const skyline = new pixi.Graphics()
  const facades = [0x8ca6ae, 0xb1c0b7, 0xa2b2b4, 0xb9b7a4, 0x99b2b4]
  const heights = [56, 76, 51, 105, 62, 89, 48, 71]
  for (let index = -4; index < 16; index++) {
    const x = 29 + index * 81
    const height = heights[(index + 8) % heights.length]!
    const y = 196 - height
    const color = facades[(index + 5) % facades.length]!
    skyline.rect(x - 9, y - 15, 51, height + 15).fill({ color: 0xaabcbb, alpha: 0.42 })
      .roundRect(x + 13, y, 68, height, 4).fill(color)
      .rect(x + 12, y + 1, 70, 4).fill({ color: 0xf7efdd, alpha: 0.66 })
      .rect(x + 65, y + 6, 15, height - 6).fill({ color: 0x627e82, alpha: 0.2 })
    for (let top = y + 14; top < 181; top += 15) {
      for (const left of [x + 22, x + 38, x + 54]) {
        skyline.roundRect(left, top, 8, 8, 2).fill({ color: 0xeef0db, alpha: 0.78 })
      }
    }
  }
  const trees = new pixi.Graphics()
  for (let index = -2; index < 13; index++) {
    const x = index * 92 + 24
    trees.roundRect(x - 29, 181, 75, 15, 7).fill(0x8ca495)
      .roundRect(x + 4, 162, 4, 34, 2).fill(0x80938d)
      .ellipse(x + 6, 157, 18, 23).fill(0x729790)
      .ellipse(x + 1, 153, 12, 17).fill(0x8bad99)
  }
  return { skyline, trees }
}

function road(pixi: Pixi) {
  const surface = new pixi.Graphics()
    .rect(-460, 196, 1600, 13).fill(0xd2c9b6)
    .rect(-460, 208, 1600, 43).fill(0x697983)
    .rect(-460, 208, 1600, 3).fill(0xf4e3c3)
    .rect(-460, 247, 1600, 4).fill(0x556674)
  for (let x = -445; x < 1100; x += 57) {
    surface.roundRect(x, 236, 34, 3, 1).fill({ color: 0xffefd1, alpha: 0.82 })
    surface.rect(x, 198, 1, 8).fill({ color: 0x9b998f, alpha: 0.44 })
  }
  return surface
}

function person(g: Graphics, x: number, torso: number) {
  g.roundRect(x - 9, 43, 18, 19, 6).fill(torso)
    .circle(x + 1, 40, 7).fill(0xf3c59e)
    .moveTo(x - 5, 40).lineTo(x - 5, 36).quadraticCurveTo(x - 1, 29, x + 7, 35).lineTo(x + 7, 39).closePath()
    .fill(0x263746)
}

function tire(pixi: Pixi, x: number, y: number, radius: number) {
  const wheel = new pixi.Graphics().circle(0, 0, radius).fill(0x263846)
    .circle(0, 0, radius * 0.64).fill(0x93a3a7)
    .circle(0, 0, radius * 0.23).fill(0x3b505b)
  for (let index = 0; index < 5; index++) {
    const angle = index * 2 * Math.PI / 5
    wheel.circle(Math.cos(angle) * radius * 0.43, Math.sin(angle) * radius * 0.43, 1.4).fill(0x526b76)
  }
  wheel.position.set(x, y)
  return wheel
}

function makeBus(pixi: Pixi) {
  const view = new pixi.Container()
  const bus = new pixi.Graphics()
    .ellipse(104, 92, 101, 9).fill({ color: 0x233846, alpha: 0.25 })
    .roundRect(7, 65, 196, 20, 8).fill(0x8b3f38)
    .moveTo(7, 31).quadraticCurveTo(8, 19, 23, 17).lineTo(159, 17)
    .quadraticCurveTo(182, 17, 192, 30).lineTo(202, 51).lineTo(202, 74)
    .quadraticCurveTo(200, 82, 192, 82).lineTo(14, 82)
    .quadraticCurveTo(7, 78, 7, 71).closePath().fill(0xe27b58)
    .moveTo(8, 65).lineTo(201, 65).lineTo(201, 75).lineTo(195, 82).lineTo(13, 82).lineTo(8, 77)
    .closePath().fill(0xbe5749)
    .roundRect(22, 14, 140, 7, 3).fill(0xf3ab76)
    .roundRect(15, 29, 164, 33, 5).fill(0x385766)
    .moveTo(157, 31).lineTo(178, 31).quadraticCurveTo(186, 35, 194, 49).lineTo(194, 58)
    .lineTo(157, 58).closePath().fill(0x456676)
  for (const x of [17, 55, 94, 132]) {
    bus.roundRect(x, 32, 34, 26, 3).fill(0x9ec5c1)
      .poly([x + 3, 32, x + 25, 32, x + 12, 58, x + 2, 58]).fill({ color: 0xe5f0e2, alpha: 0.42 })
  }
  person(bus, 70, 0x267b65)
  person(bus, 174, 0xbc7533)
  bus.rect(110, 31, 2, 38).rect(131, 31, 2, 38).fill({ color: 0x724039, alpha: 0.78 })
    .roundRect(114, 50, 4, 4, 1).fill(cream)
    .roundRect(196, 58, 8, 8, 2).fill(0xffefb9)
    .roundRect(6, 59, 6, 8, 2).fill(0x96413a)
    .roundRect(14, 70, 182, 3, 1).fill({ color: 0xf8bb86, alpha: 0.8 })
    .moveTo(196, 32).lineTo(202, 29).lineTo(207, 29).stroke({ color: navy, width: 2 })
    .circle(207, 29, 3).fill(navy)
  const wheels = [tire(pixi, 47, 81, 13), tire(pixi, 164, 81, 13)]
  view.addChild(bus, ...wheels)
  return { view, wheels }
}

function lampPost(pixi: Pixi) {
  return new pixi.Graphics().ellipse(0, 203, 16, 3).fill({ color: navy, alpha: 0.18 })
    .roundRect(-3, 100, 6, 104, 2).fill(0x52646c)
    .moveTo(0, 128).lineTo(0, 99).quadraticCurveTo(0, 88, 14, 88).lineTo(23, 88)
    .stroke({ color: 0x52646c, width: 5, cap: 'round' })
    .ellipse(22, 91, 12, 5).fill(0x415b68)
    .ellipse(22, 95, 9, 3).fill(0xffd17f)
}

function motionScene(pixi: Pixi, view: Container): Paint {
  const city = makeCity(pixi)
  const street = road(pixi)
  const bus = makeBus(pixi)
  const lamp = lampPost(pixi)
  const guides = new pixi.Graphics()
  const rider = sign(pixi, 'Пассажир', 0x164737, 0xb9ecd4)
  const reference = sign(pixi, 'Водитель', 0x604123, 0xffdfa9)
  const camera = sign(pixi, 'Вид из автобуса', cream, navy, 20)
  const measure = caption(pixi, 'Расстояние между людьми постоянно', { size: 22 })
  const from = caption(pixi, 'Старт', { size: 19, align: 0 })
  const to = caption(pixi, '40 м', { size: 19, align: 1 })
  const trackStart = 103
  const trackLength = 399
  const lampWorldX = 327
  const fixedBusX = 222
  let mode = -1

  view.addChild(makeSky(pixi, 200), city.skyline, city.trees, street, lamp, bus.view, guides,
    rider.view, reference.view, camera.view, measure, from, to)
  camera.view.position.set(126, 30)
  from.position.set(trackStart, 311)
  to.position.set(trackStart + trackLength, 311)

  return (variant, _amount, progress) => {
    const outside = variant === 1
    const distance = trackLength * progress
    const busStart = trackStart - 70
    const cameraOffset = outside ? 0 : busStart + distance - fixedBusX
    const lampX = lampWorldX - cameraOffset
    const riderX = busStart + distance - cameraOffset + 70
    const referenceX = outside ? lampX : riderX + 104
    if (variant !== mode) {
      camera.setText(outside ? 'Вид с тротуара' : 'Вид из автобуса')
      reference.setText(outside ? 'Фонарь' : 'Водитель')
      measure.visible = !outside
      from.visible = to.visible = outside
      mode = variant
    }

    city.skyline.x = -cameraOffset * 0.53
    city.trees.x = -cameraOffset * 0.83
    street.x = -cameraOffset
    lamp.x = lampX
    bus.view.position.set(riderX - 70, 135)
    for (const wheel of bus.wheels) wheel.rotation = distance / 13

    rider.view.position.set(Math.max(79, Math.min(560, riderX)), 116)
    const referenceLabelX = Math.max(67, Math.min(572, referenceX))
    // The two tags occupy different rows when the passenger is directly beside the reference.
    const referenceY = outside ? (Math.abs(riderX - referenceX) < 149 ? 60 : 116) : 76
    reference.view.position.set(referenceLabelX, referenceY)
    guides.clear()
    guides.rect(0, 251, 640, 89).fill(0xf8efdd)
    const passengerY = 176
    const referenceTargetY = outside ? 93 : 176
    segment(guides, rider.view.x, 132, riderX, passengerY, teal, 2)
    segment(guides, referenceLabelX, referenceY + 18, outside ? referenceX + 20 : referenceX, referenceTargetY, gold, 2)
    guides.circle(riderX, passengerY, 10).stroke({ color: mint, width: 2.5 })
    if (outside) {
      guides.circle(referenceX + 20, referenceTargetY, 10).stroke({ color: gold, width: 2.5 })
      segment(guides, trackStart, 283, trackStart + trackLength, 283, 0xa6b2a5, 3)
      for (const x of [trackStart, lampWorldX, trackStart + trackLength]) segment(guides, x, 279, x, 287, slate, 2)
      segment(guides, trackStart, 283, riderX, 283, teal, 5)
      guides.circle(riderX, 283, 8).fill(teal).stroke({ color: cream, width: 2 })
    } else {
      guides.circle(referenceX, referenceTargetY, 10).stroke({ color: gold, width: 2.5 })
      segment(guides, riderX, 280, referenceX, 280, teal, 2)
      segment(guides, riderX, 273, riderX, 286, teal, 2)
      segment(guides, referenceX, 273, referenceX, 286, teal, 2)
      measure.position.set(320, 309)
    }
  }
}

function makeCyclist(pixi: Pixi) {
  const view = new pixi.Container()
  const rear = tire(pixi, 0, 0, 13)
  const front = tire(pixi, 39, 0, 13)
  const frame = new pixi.Graphics()
    .moveTo(0, 0).lineTo(13, -18).lineTo(20, 0).lineTo(0, 0).moveTo(20, 0).lineTo(30, -18)
    .lineTo(13, -18).moveTo(39, 0).lineTo(30, -18).lineTo(32, -23)
    .stroke({ color: 0xb64f3d, width: 3.5, cap: 'round', join: 'round' })
    .moveTo(11, -23).lineTo(20, -23).moveTo(33, -24).lineTo(38, -24)
    .stroke({ color: navy, width: 3.2, cap: 'round' })
    .moveTo(15, -25).lineTo(22, -14).lineTo(20, -2)
    .stroke({ color: navy, width: 5, cap: 'round', join: 'round' })
    .moveTo(16, -24).lineTo(23, -39).lineTo(33, -36).lineTo(35, -25)
    .stroke({ color: 0x228064, width: 6, cap: 'round', join: 'round' })
    .circle(27, -46, 5.7).fill(0xf3be92)
    .arc(26, -46, 6, Math.PI, 2 * Math.PI).lineTo(33, -46).lineTo(20, -46).closePath().fill(0xb6513e)
  view.addChild(rear, front, frame)
  return { view, wheels: [rear, front] }
}

function speedScene(pixi: Pixi, view: Container): Paint {
  const landscape = new pixi.Graphics()
    .moveTo(0, 112).quadraticCurveTo(68, 59, 151, 85).quadraticCurveTo(231, 127, 308, 96)
    .quadraticCurveTo(404, 54, 479, 84).quadraticCurveTo(550, 117, 640, 78)
    .lineTo(640, 158).lineTo(0, 158).closePath().fill(0xb4cbb4)
    .moveTo(0, 134).quadraticCurveTo(97, 101, 175, 121).quadraticCurveTo(259, 145, 364, 116)
    .quadraticCurveTo(482, 88, 640, 125).lineTo(640, 170).lineTo(0, 170).closePath().fill(0x88b1a0)
    .rect(0, 145, 640, 23).fill(0x687d86)
    .rect(0, 145, 640, 2).fill(cream)
    .rect(0, 168, 640, 172).fill(0xfff7e9)
  for (let x = 16; x <= 640; x += 53) landscape.roundRect(x, 155, 28, 2.5, 1).fill(0xf5e7c5)

  const shelter = new pixi.Graphics().roundRect(-22, 83, 44, 57, 4).fill(0xb5d1d2)
    .roundRect(-17, 89, 34, 33, 3).fill(0xdeeddf)
    .rect(-21, 126, 42, 5).fill(0xa66d43)
    .roundRect(-27, 81, 54, 7, 3).fill(0xc47748)
    .rect(-20, 90, 3, 53).rect(17, 90, 3, 53).fill(0x5a7883)
  shelter.x = 319
  const cyclist = makeCyclist(pixi)
  const status = sign(pixi, 'Велосипедист едет', cream, navy, 22)
  const bars = new pixi.Graphics()
  const pauseLabel = caption(pixi, 'Место остановки', { size: 19, color: 0x794720 })
  pauseLabel.position.set(319, 69)
  const distanceTitle = caption(pixi, 'Путь', { align: 0 })
  const timeTitle = caption(pixi, 'Время', { align: 0 })
  const distanceValue = caption(pixi, '0 км', { color: teal, align: 1, size: 24 })
  const timeValue = caption(pixi, '0 мин', { color: 0x875128, align: 1, size: 24 })
  const stopBandLabel = caption(pixi, 'Остановка', { size: 18, color: 0x794720 })
  const start = 29
  const end = 611
  let lastStatus = ''

  distanceTitle.position.set(start, 196)
  distanceValue.position.set(end, 196)
  timeTitle.position.set(start, 260)
  timeValue.position.set(end, 260)
  view.addChild(makeSky(pixi, 155), landscape, shelter, pauseLabel, cyclist.view, status.view,
    bars, distanceTitle, distanceValue, timeTitle, timeValue, stopBandLabel)
  status.view.position.set(320, 28)

  return (_variant, stop, progress) => {
    const totalTime = 30 + stop
    const elapsed = totalTime * progress
    const distance = tripDistance(elapsed, stop)
    const resting = stop > 0 && elapsed >= 15 && elapsed < 15 + stop
    const phase = progress >= 1 ? 'Поездка завершена' : resting ? 'Велосипедист стоит' : 'Велосипедист едет'
    if (phase !== lastStatus) {
      status.setText(phase)
      lastStatus = phase
    }

    cyclist.view.position.set(68 + distance / 9 * 468, 138)
    for (const wheel of cyclist.wheels) wheel.rotation = distance * 4.8
    shelter.visible = pauseLabel.visible = stop > 0
    const distanceText = `${numberFormat.format(distance)} км / 9 км`
    const timeText = `${numberFormat.format(elapsed)} / ${totalTime} мин`
    if (distanceValue.text !== distanceText) distanceValue.text = distanceText
    if (timeValue.text !== timeText) timeValue.text = timeText

    const width = end - start
    const middle = start + width / 2
    const timeNow = start + width * progress
    const pathNow = start + width * distance / 9
    bars.clear()
    segment(bars, start, 222, end, 222, 0xd5dac8, 8)
    segment(bars, start, 222, pathNow, 222, teal, 8)
    if (stop) bars.circle(middle, 222, 7).fill(0xffcf8a).stroke({ color: 0x865436, width: 2 })
    bars.circle(pathNow, 222, 7).fill(resting ? gold : teal).stroke({ color: cream, width: 2 })
    segment(bars, start, 284, end, 284, 0xe4d6bd, 8)
    segment(bars, start, 284, timeNow, 284, gold, 8)
    bars.circle(timeNow, 284, 7).fill(gold).stroke({ color: cream, width: 2 })
    stopBandLabel.visible = stop > 0
    if (stop) {
      const pauseStart = start + width * 15 / totalTime
      const pauseEnd = start + width * (15 + stop) / totalTime
      segment(bars, pauseStart, 300, pauseEnd, 300, 0xc68958, 2)
      segment(bars, pauseStart, 297, pauseStart, 304, 0xc68958, 2)
      segment(bars, pauseEnd, 297, pauseEnd, 304, 0xc68958, 2)
      stopBandLabel.position.set((pauseStart + pauseEnd) / 2, 320)
    }
  }
}

export function createPhysicsScene(pixi: Pixi, lesson: string): { view: Container, paint: Paint } {
  const view = new pixi.Container()
  const paint = lesson === 'speed' ? speedScene(pixi, view) : motionScene(pixi, view)
  return { view, paint }
}
