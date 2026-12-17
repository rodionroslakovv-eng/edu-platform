<script setup lang="ts">
import type { Application, Graphics } from 'pixi.js'

const props = defineProps<{ variant: 'signup' | 'path' }>()
const host = useTemplateRef<HTMLElement>('motion')
let app: Application | undefined
let observer: IntersectionObserver | undefined
let preference: MediaQueryList | undefined
let disposed = false

const width = 420
const height = 240
const duration = 4200
const points = [[58, 182], [126, 132], [211, 150], [285, 94], [359, 56]] as const

function drawPath(ink: Graphics) {
  ink.roundRect(54, 32, 320, 176, 18).stroke({ color: '#5a61a4', width: 1, alpha: 0.2 })
  for (let x = 74; x < 370; x += 22) {
    ink.moveTo(x, 42).lineTo(x, 198).stroke({ color: '#6a70aa', width: 1, alpha: 0.1 })
  }
  for (let y = 56; y < 198; y += 22) {
    ink.moveTo(66, y).lineTo(362, y).stroke({ color: '#6a70aa', width: 1, alpha: 0.1 })
  }
  ink.moveTo(58, 182)
  for (const [x, y] of points.slice(1)) ink.lineTo(x, y)
  ink.stroke({ color: '#5559a6', width: 2, alpha: 0.52 })
  for (const [x, y] of points) {
    ink.circle(x, y, 10).fill({ color: '#eeedf9', alpha: 0.94 })
    ink.circle(x, y, 10).stroke({ color: '#6a70aa', width: 1, alpha: 0.62 })
    ink.circle(x, y, 2.4).fill('#666baa')
  }
}

function drawSignup(ink: Graphics) {
  for (const radius of [40, 70, 99]) {
    ink.circle(265, 121, radius).stroke({ color: '#884d58', width: 1, alpha: 0.29 })
  }
  ink.moveTo(265, 14).lineTo(265, 225).moveTo(154, 121).lineTo(378, 121)
    .stroke({ color: '#884d58', width: 1, alpha: 0.2 })
  ink.moveTo(265, 51).lineTo(319, 157).lineTo(220, 176).lineTo(265, 51)
    .stroke({ color: '#943f49', width: 1.25, alpha: 0.45 })
  for (const [x, y] of [[265, 51], [319, 157], [220, 176], [364, 121]] as const) {
    ink.circle(x, y, 4).fill('#f9e1ce').stroke({ color: '#884d58', width: 1, alpha: 0.66 })
  }
}

function placeDot(dot: Graphics, time: number) {
  if (props.variant === 'signup') {
    const angle = -Math.PI / 2 + time * Math.PI * 0.75
    dot.position.set(265 + 70 * Math.cos(angle), 121 + 70 * Math.sin(angle))
    return
  }
  const position = time * (points.length - 1)
  const index = Math.min(Math.floor(position), points.length - 2)
  const [fromX, fromY] = points[index]!
  const [toX, toY] = points[index + 1]!
  const part = position - index
  dot.position.set(fromX + (toX - fromX) * part, fromY + (toY - fromY) * part)
}

function stopForReducedMotion() {
  if (preference?.matches) app?.stop()
}

async function mountArtwork() {
  try {
    const { Application, Graphics } = await import('pixi.js')
    if (disposed || !host.value) return
    const instance = new Application()
    await instance.init({
      width,
      height,
      preference: 'canvas',
      backgroundAlpha: 0,
      autoStart: false,
      autoDensity: true,
      resolution: Math.min(2, window.devicePixelRatio)
    })
    if (disposed || !host.value) {
      instance.destroy({ removeView: true }, { children: true })
      return
    }

    app = instance
    const ink = new Graphics()
    const dot = new Graphics()
      .circle(0, 0, 8).fill({ color: '#e7755d', alpha: 0.16 })
      .circle(0, 0, 3.6).fill('#b64a3f')
    if (props.variant === 'path') drawPath(ink)
    else drawSignup(ink)
    placeDot(dot, 0)
    instance.stage.addChild(ink, dot)
    instance.canvas.dataset.pixiBackdrop = props.variant
    host.value.append(instance.canvas)
    instance.render()

    if (!preference?.matches) {
      let elapsed = 0
      instance.ticker.maxFPS = 30
      instance.ticker.add((ticker) => {
        elapsed = Math.min(duration, elapsed + ticker.deltaMS)
        const linearTime = elapsed / duration
        placeDot(dot, linearTime * linearTime * (3 - 2 * linearTime))
        if (elapsed === duration) {
          instance.render()
          instance.stop()
        }
      })
      instance.start()
    }
  } catch {
    app?.destroy({ removeView: true }, { children: true })
    app = undefined
  }
}

onMounted(() => {
  preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  preference.addEventListener('change', stopForReducedMotion)
  if (!host.value) return

  observer = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting)) return
    observer?.disconnect()
    void mountArtwork()
  })
  observer.observe(host.value)
})

onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  preference?.removeEventListener('change', stopForReducedMotion)
  app?.destroy({ removeView: true }, { children: true })
})
</script>

<template>
  <div
    ref="motion"
    class="femo-motion-backdrop"
    :data-variant="variant"
    aria-hidden="true"
  />
</template>

<style scoped>
.femo-motion-backdrop {
  position: absolute;
  z-index: 0;
  inset: 0 0 0 auto;
  display: grid;
  width: min(66%, 430px);
  place-items: center;
  opacity: var(--motion-opacity, .85);
  pointer-events: none;
}

.femo-motion-backdrop[data-variant="signup"] {
  inset: 0 0 auto auto;
  width: min(78%, 420px);
  aspect-ratio: 7 / 4;
}

.femo-motion-backdrop :deep(canvas) {
  display: block;
  width: 100% !important;
  height: auto !important;
}

@media (max-width: 570px) {
  .femo-motion-backdrop {
    width: min(51%, 230px);
    opacity: calc(var(--motion-opacity, .85) * .65);
  }
}
</style>
