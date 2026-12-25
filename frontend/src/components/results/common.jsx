import { useState } from 'react'

export function Card({ title, aside, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      <header className="card-head">
        <h3>{title}</h3>
        {aside && <span className="card-aside">{aside}</span>}
      </header>
      {children}
    </section>
  )
}

export function Confidence({ score }) {
  if (typeof score !== 'number') return null
  const p = Math.round(score * 100)
  return (
    <span className="conf" title={`Confidence ${p}%`}>
      <span className="conf-bar">
        <span style={{ width: `${p}%` }} />
      </span>
      <span className="conf-num mono">{p}%</span>
    </span>
  )
}

export function Empty({ children }) {
  return <p className="empty">{children}</p>
}

export function RawJson({ data }) {
  const [open, setOpen] = useState(false)
  return (
    <Card title="Raw output" aside={<button className="link" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'}</button>} className="raw">
      {open && <pre>{JSON.stringify(data, null, 2)}</pre>}
    </Card>
  )
}

export const human = (s) => String(s ?? '').replace(/_/g, ' ')
