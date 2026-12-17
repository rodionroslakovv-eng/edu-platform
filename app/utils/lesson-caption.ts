type Pixi = typeof import('pixi.js')

// Give each label its own CPU-backed texture. Chromium can lose parts of
// individual glyphs when compositing Pixi's pooled text canvases.
export function lessonCaption(pixi: Pixi, size: number, align = 0.5) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const font = `bold ${size * 2}px Arial, sans-serif`
  const source = new pixi.CanvasSource({ resource: canvas, resolution: 2 })
  const texture = new pixi.Texture({ source, dynamic: true })
  const sprite = new pixi.Sprite(texture)
  sprite.anchor.set(align, 0.5)
  sprite.once('destroyed', () => texture.destroy(true))
  let previousText: string
  let previousColor: number

  function update(value: string, color: number) {
    if (value === previousText && color === previousColor) return
    previousText = value
    previousColor = color
    context.font = font
    const width = Math.ceil(context.measureText(value).width) + 4
    const height = size * 3
    source.resize(width / 2, height / 2, 2)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.font = font
    context.textBaseline = 'middle'
    context.fillStyle = `#${color.toString(16).padStart(6, '0')}`
    context.fillText(value, 2, height / 2)
    source.update()
  }

  return Object.assign(sprite, { updateCaption: update })
}
