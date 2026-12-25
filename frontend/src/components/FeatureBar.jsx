import { IconBox, IconScene, IconShape, IconText } from './Icons.jsx'

export const FEATURES = [
  { id: 'detect', label: 'Objects', hint: 'Names & confidence', Icon: IconBox },
  { id: 'ocr', label: 'Text', hint: 'Read visible text', Icon: IconText },
  { id: 'segment', label: 'Outlines', hint: 'Shapes & masks', Icon: IconShape },
  { id: 'scene', label: 'Scene', hint: 'Setting & relations', Icon: IconScene },
]

export default function FeatureBar({ active, loading, done, disabled, onRun }) {
  return (
    <div className="features">
      {FEATURES.map(({ id, label, hint, Icon }) => (
        <button key={id} className={`feature ${active === id ? 'on' : ''}`} disabled={disabled || !!loading} onClick={() => onRun(id)}>
          <span className="feature-icon">
            <Icon />
          </span>
          <span className="feature-text">
            <strong>{label}</strong>
            <small>{loading === id ? 'Analysing…' : hint}</small>
          </span>
          {done[id] && <span className="feature-done" title="Result ready" />}
        </button>
      ))}
    </div>
  )
}
