// Keeps live boxes smooth between model updates.
// Each detection is matched to an existing "track" of the same name (by overlap / distance);
// the drawn box then glides towards the new position instead of jumping, new objects fade
// in, and objects that disappear fade out after being missed twice in a row.

function iou(a, b) {
  const ix = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]))
  const iy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))
  const inter = ix * iy
  const union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
  return union > 0 ? inter / union : 0
}

function centreDistance(a, b) {
  return Math.hypot((a[0] + a[2] - b[0] - b[2]) / 2, (a[1] + a[3] - b[1] - b[3]) / 2)
}

export class Tracker {
  tracks = []
  nextId = 1

  reset() {
    this.tracks = []
  }

  update(objects) {
    const free = new Set(this.tracks.filter((t) => !t.dying))
    for (const o of objects) {
      if (!o.bbox) continue
      let best = null
      let bestScore = 0
      for (const t of free) {
        if (t.name !== o.name) continue
        const d = centreDistance(t.target, o.bbox)
        const score = iou(t.target, o.bbox) + (d < 300 ? 0.05 * (1 - d / 300) : 0)
        if (score > bestScore) {
          best = t
          bestScore = score
        }
      }
      if (best) {
        free.delete(best)
        Object.assign(best, { target: [...o.bbox], score: o.score, misses: 0 })
      } else {
        this.tracks.push({ id: this.nextId++, name: o.name, box: [...o.bbox], target: [...o.bbox], score: o.score, alpha: 0, misses: 0, dying: false })
      }
    }
    for (const t of free) {
      t.misses += 1
      if (t.misses >= 2) t.dying = true
    }
  }

  /** Advance animations by dt milliseconds. */
  step(dt) {
    const k = 1 - Math.exp(-dt / 160)
    const fade = 1 - Math.exp(-dt / 140)
    for (const t of this.tracks) {
      for (let i = 0; i < 4; i++) t.box[i] += (t.target[i] - t.box[i]) * k
      const goal = t.dying ? 0 : t.misses ? 0.5 : 1
      t.alpha += (goal - t.alpha) * fade
    }
    this.tracks = this.tracks.filter((t) => !(t.dying && t.alpha < 0.02))
  }
}
