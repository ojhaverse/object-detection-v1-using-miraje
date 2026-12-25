// Drawing helpers shared by Live and Photo modes.
// The model gives boxes as [x1, y1, x2, y2] and polygons as flat [x, y, x, y, ...] lists,
// both on a 0..1000 scale relative to the image width/height.

export const PALETTE = ['#ff7a1a', '#3ec6ff', '#b47cff', '#4ee39a', '#ffd23f', '#ff5c8a', '#5ee0d6', '#c3e94c', '#ff9f6b', '#7aa2ff']

// Same object name -> same colour everywhere (live overlay, cards, downloads).
export function colorForName(name = '') {
  let h = 0
  for (const ch of String(name).toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}

export function withAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/** Maps 0..1000 model coordinates onto a W×H canvas, optionally mirrored horizontally. */
export function makeScaler(W, H, mirror = false, scale = 1000) {
  return {
    x: (v) => ((mirror ? scale - v : v) / scale) * W,
    y: (v) => (v / scale) * H,
    rect([x1, y1, x2, y2]) {
      const a = this.x(x1)
      const b = this.x(x2)
      return { x: Math.min(a, b), y: this.y(y1), w: Math.abs(b - a), h: this.y(y2) - this.y(y1) }
    },
  }
}

export function drawTag(ctx, text, x, y, color, unit, minTop = 0) {
  const fontSize = Math.round(12.5 * unit)
  ctx.font = `600 ${fontSize}px "Inter Variable", system-ui, sans-serif`
  const padX = 7 * unit
  const h = fontSize + 9 * unit
  const w = ctx.measureText(text).width + padX * 2
  const tx = Math.min(Math.max(0, x), ctx.canvas.width - w)
  const ty = Math.max(minTop, y - h - 3 * unit < 0 ? y + 3 * unit : y - h - 3 * unit)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(tx, ty, w, h, 4 * unit)
  ctx.fill()
  ctx.fillStyle = '#0d0d0e'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, tx + padX, ty + h / 2 + 0.5 * unit)
}

/** HUD-style box: faint full outline, bold corner brackets. */
export function drawBracketBox(ctx, r, color, unit, alpha = 1) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = withAlpha(color, 0.45)
  ctx.lineWidth = 1.2 * unit
  ctx.strokeRect(r.x, r.y, r.w, r.h)
  ctx.fillStyle = withAlpha(color, 0.07)
  ctx.fillRect(r.x, r.y, r.w, r.h)
  const c = Math.max(8 * unit, Math.min(r.w, r.h) * 0.22)
  ctx.strokeStyle = color
  ctx.lineWidth = 3 * unit
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(r.x, r.y + c); ctx.lineTo(r.x, r.y); ctx.lineTo(r.x + c, r.y)
  ctx.moveTo(r.x + r.w - c, r.y); ctx.lineTo(r.x + r.w, r.y); ctx.lineTo(r.x + r.w, r.y + c)
  ctx.moveTo(r.x + r.w, r.y + r.h - c); ctx.lineTo(r.x + r.w, r.y + r.h); ctx.lineTo(r.x + r.w - c, r.y + r.h)
  ctx.moveTo(r.x + c, r.y + r.h); ctx.lineTo(r.x, r.y + r.h); ctx.lineTo(r.x, r.y + r.h - c)
  ctx.stroke()
  ctx.restore()
}

/** Filled outline(s) for one object. Several rings = pieces and holes; even-odd handles both. */
export function drawPolygons(ctx, rings, s, color, unit, alpha = 1) {
  if (!rings?.length) return
  const list = Array.isArray(rings[0]) ? rings : [rings]
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.beginPath()
  for (const ring of list) {
    if (ring.length < 6) continue
    ctx.moveTo(s.x(ring[0]), s.y(ring[1]))
    for (let i = 2; i < ring.length; i += 2) ctx.lineTo(s.x(ring[i]), s.y(ring[i + 1]))
    ctx.closePath()
  }
  ctx.fillStyle = withAlpha(color, 0.32)
  ctx.fill('evenodd')
  ctx.strokeStyle = color
  ctx.lineWidth = 2 * unit
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()
}

export const pct = (score) => (typeof score === 'number' ? ` ${Math.round(score * 100)}%` : '')

/**
 * Draw one model result (detect / segment / ocr / scene) onto ctx.
 * opts: { W, H, unit, mirror, minScore }
 */
export function drawResult(ctx, task, result, { W, H, unit = 1, mirror = false, minScore = 0, minTop = 0 }) {
  const s = makeScaler(W, H, mirror)
  const keep = (o) => typeof o.score !== 'number' || o.score >= minScore
  const objects = (result?.objects || []).filter(keep)

  if (task === 'segment') {
    objects.forEach((o) => drawPolygons(ctx, o.mask, s, colorForName(o.name), unit))
  }
  if (task === 'detect' || task === 'segment' || task === 'scene') {
    objects.forEach((o) => o.bbox && task !== 'segment' && drawBracketBox(ctx, s.rect(o.bbox), colorForName(o.name), unit))
    objects.forEach((o) => {
      if (!o.bbox) return
      const r = s.rect(o.bbox)
      const text = task === 'scene' ? `#${o.id} ${o.name}` : `${o.name}${pct(o.score)}`
      drawTag(ctx, text, r.x, r.y, colorForName(o.name), unit, minTop)
    })
  }
  if (task === 'ocr') {
    ;(result?.text || []).filter(keep).forEach((t) => {
      if (!t.bbox) return
      const r = s.rect(t.bbox)
      drawBracketBox(ctx, r, '#ff7a1a', unit)
      drawTag(ctx, t.string, r.x, r.y, "#ff7a1a", unit, minTop)
    })
  }
}

/** Photo mode: render photo + annotations at full resolution (used for display and download). */
export function renderAnnotated(canvas, img, response) {
  const W = img.naturalWidth
  const H = img.naturalHeight
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, W, H)
  if (!response) return
  const unit = Math.max(1, Math.max(W, H) / 800)
  drawResult(ctx, response.task, response.result, { W, H, unit })
}
