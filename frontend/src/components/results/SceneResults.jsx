import { colorForName } from '../../lib/draw.js'
import { Card, Empty, human } from './common.jsx'

function Chips({ data }) {
  const entries = Object.entries(data || {})
  if (!entries.length) return null
  return (
    <div className="chips">
      {entries.map(([k, v]) => (
        <span key={k} className="chip">
          <em>{human(k)}</em> {human(typeof v === 'object' ? JSON.stringify(v) : v)}
        </span>
      ))}
    </div>
  )
}

export default function SceneResults({ result }) {
  const objects = result.objects || []
  const regions = result.regions || []
  const relations = result.relations || []
  const events = result.events || []

  // Relations refer to objects/regions by id; build a lookup to show names.
  const names = new Map()
  objects.forEach((o) => names.set(o.id, o.name))
  regions.forEach((r) => names.set(r.id, r.name))
  const nameOf = (id) => (names.has(id) ? `${names.get(id)} #${id}` : `#${id}`)

  // The model's reasoning is a "|"-separated trace; drop the language tag.
  const notes = (result.reasoning || '')
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('lang:'))

  return (
    <>
      <Card title="Scene">
        {result.scene && Object.keys(result.scene).length ? <Chips data={result.scene} /> : <Empty>No scene attributes returned.</Empty>}
      </Card>

      {notes.length > 0 && (
        <Card title="Description">
          <ul className="notes">
            {notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Spatial relationships" aside={`${relations.length}`}>
        {relations.length === 0 ? (
          <Empty>No relationships between objects were found in this photo.</Empty>
        ) : (
          <ul className="rows">
            {relations.map((r, i) => (
              <li key={i} className="row relation">
                <span className="rel-node">{nameOf(r.subject)}</span>
                <span className="rel-pred">{human(r.predicate)}</span>
                <span className="rel-node">{nameOf(r.object)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {(objects.length > 0 || regions.length > 0) && (
        <Card title="Things in the scene" aside={`${objects.length + regions.length}`}>
          <ul className="rows">
            {objects.map((o) => (
              <li key={`o${o.id}`} className="row stacked">
                <span className="row-main">
                  <span className="swatch" style={{ background: colorForName(o.name) }} />
                  <strong>
                    #{o.id} {o.name}
                  </strong>
                  {o.position && <small>{human(o.position)}</small>}
                </span>
                <Chips data={o.description} />
              </li>
            ))}
            {regions.map((r) => (
              <li key={`r${r.id}`} className="row stacked">
                <span className="row-main">
                  <span className="swatch hollow" />
                  <strong>
                    #{r.id} {r.name}
                  </strong>
                  <small>region{typeof r.count === 'number' ? ` · ${r.count}` : ''}</small>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {events.length > 0 && (
        <Card title="Events" aside={`${events.length}`}>
          <ul className="rows">
            {events.map((e, i) => (
              <li key={i} className="row stacked">
                <Chips
                  data={Object.fromEntries(
                    Object.entries(e).map(([k, v]) => [k, typeof v === 'number' && names.has(v) ? nameOf(v) : v]),
                  )}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}
