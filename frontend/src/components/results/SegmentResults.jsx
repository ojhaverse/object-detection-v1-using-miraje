import { colorForName } from '../../lib/draw.js'
import { Card, Confidence, Empty } from './common.jsx'

// Shoelace area of a flat [x, y, ...] ring on the 0..1000 grid, as a % of the image.
function ringArea(ring) {
  let a = 0
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + 2) % ring.length
    a += ring[i] * ring[j + 1] - ring[j] * ring[i + 1]
  }
  return Math.abs(a) / 2
}

function coverage(mask) {
  if (!mask?.length) return null
  const rings = Array.isArray(mask[0]) ? mask : [mask]
  // Approximate: sums every ring, so holes are counted as area too.
  const total = rings.reduce((sum, r) => sum + ringArea(r), 0)
  return Math.min(100, (total / 1e6) * 100)
}

export default function SegmentResults({ result }) {
  const objects = result.objects || []
  return (
    <Card title="Segmented objects" aside={`${objects.length} masks`}>
      {objects.length === 0 ? (
        <Empty>No objects were segmented in this photo.</Empty>
      ) : (
        <ul className="rows">
          {objects.map((o, i) => {
            const rings = o.mask ? (Array.isArray(o.mask[0]) ? o.mask.length : 1) : 0
            const cov = coverage(o.mask)
            return (
              <li key={`${o.id}-${i}`} className="row">
                <span className="swatch" style={{ background: colorForName(o.name) }} />
                <span className="row-main">
                  <strong>{o.name}</strong>
                  <small>
                    {rings} outline{rings === 1 ? '' : 's'}
                    {cov != null && ` · ~${cov.toFixed(cov < 1 ? 1 : 0)}% of image`}
                  </small>
                </span>
                <Confidence score={o.score} />
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
