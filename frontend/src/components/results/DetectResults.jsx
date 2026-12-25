import { colorForName } from '../../lib/draw.js'
import { Card, Confidence, Empty, human } from './common.jsx'

export default function DetectResults({ result }) {
  const objects = result.objects || []
  return (
    <Card title="Detected objects" aside={`${objects.length} found`}>
      {objects.length === 0 ? (
        <Empty>No objects found above the confidence threshold.</Empty>
      ) : (
        <ul className="rows">
          {objects.map((o, i) => (
            <li key={`${o.id}-${i}`} className="row">
              <span className="swatch" style={{ background: colorForName(o.name) }} />
              <span className="row-main">
                <strong>{o.name}</strong>
                {o.position && <small>{human(o.position)}</small>}
              </span>
              <Confidence score={o.score} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
