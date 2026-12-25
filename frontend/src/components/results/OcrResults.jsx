import { useState } from 'react'
import { Card, Confidence, Empty } from './common.jsx'

export default function OcrResults({ result }) {
  const lines = result.text || []
  const [copied, setCopied] = useState(false)
  const all = lines.map((l) => l.string).join('\n')

  async function copy() {
    try {
      await navigator.clipboard.writeText(all)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard blocked; user can still select the text */
    }
  }

  return (
    <>
      <Card
        title="Extracted text"
        aside={lines.length > 0 && <button className="link" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button>}
      >
        {lines.length === 0 ? (
          <Empty>No readable text found. Latin-script text works best; small or stylised text may be missed.</Empty>
        ) : (
          <pre className="ocr-text">{all}</pre>
        )}
      </Card>
      {lines.length > 0 && (
        <Card title="Text lines" aside={`${lines.length} line${lines.length === 1 ? '' : 's'}`}>
          <ul className="rows">
            {lines.map((l, i) => (
              <li key={i} className="row">
                <span className="row-main mono">{l.string}</span>
                <Confidence score={l.score} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}
