import { useEffect, useMemo, useRef, useState } from 'react'
import { useCamera } from './useCamera.js'
import { useLiveVision } from './useLiveVision.js'
import { Tracker } from './tracker.js'
import { colorForName, drawBracketBox, drawResult, drawTag, makeScaler, pct } from '../lib/draw.js'
import { IconArrow, IconBox, IconDownload, IconMirror, IconPlay, IconRefresh, IconShape, IconStop, IconText, IconCamera } from '../components/Icons.jsx'

const LIVE_MODES = [
  { id: 'detect', label: 'Objects', Icon: IconBox },
  { id: 'segment', label: 'Outlines', Icon: IconShape },
  { id: 'ocr', label: 'Text', Icon: IconText },
]

export default function LiveView({ engineReady, onAnalyse }) {
  const [running, setRunning] = useState(false)
  const [task, setTask] = useState('detect')
  const [minScore, setMinScore] = useState(0.3)
  const [mirror, setMirror] = useState(true)
  const [deviceId, setDeviceId] = useState('')
  const [aspect, setAspect] = useState(16 / 9)
  const [seen, setSeen] = useState({}) // name -> most seen at once this session

  const cam = useCamera({ active: running, deviceId })
  const vision = useLiveVision(cam.videoRef, { running: running && cam.status === 'live', task })

  const canvasRef = useRef(null)
  const tracker = useRef(new Tracker())
  const view = useRef({}) // latest values for the animation loop
  view.current = { task, latest: vision.latest, minScore, mirror }

  // Feed each new result into the tracker and the session log.
  useEffect(() => {
    const r = vision.latest
    if (!r) return
    const objects = r.result?.objects || []
    if (r.task === 'detect') tracker.current.update(objects)
    if (objects.length) {
      const counts = {}
      objects.forEach((o) => (counts[o.name] = (counts[o.name] || 0) + 1))
      setSeen((prev) => {
        const next = { ...prev }
        for (const [n, c] of Object.entries(counts)) next[n] = Math.max(next[n] || 0, c)
        return next
      })
    }
  }, [vision.latest])

  useEffect(() => tracker.current.reset(), [task, running])

  function drawOverlay(ctx, W, H, unit, minTop = 0) {
    const { task, latest, minScore, mirror } = view.current
    if (task === 'detect') {
      const s = makeScaler(W, H, mirror)
      for (const t of tracker.current.tracks) {
        if (typeof t.score === 'number' && t.score < minScore) continue
        const color = colorForName(t.name)
        const r = s.rect(t.box)
        drawBracketBox(ctx, r, color, unit, t.alpha)
        ctx.save()
        ctx.globalAlpha = Math.max(0, Math.min(1, t.alpha))
        drawTag(ctx, `${t.name}${pct(t.score)}`, r.x, r.y, color, unit, minTop)
        ctx.restore()
      }
    } else if (latest?.task === task) {
      drawResult(ctx, task, latest.result, { W, H, unit, mirror, minScore, minTop })
    }
  }

  // 60 fps drawing loop: boxes glide even though results arrive about once a second.
  useEffect(() => {
    if (!running) return
    let raf
    let last = performance.now()
    const loop = (now) => {
      const canvas = canvasRef.current
      if (canvas) {
        const dpr = window.devicePixelRatio || 1
        const W = Math.round(canvas.clientWidth * dpr)
        const H = Math.round(canvas.clientHeight * dpr)
        if (canvas.width !== W || canvas.height !== H) {
          canvas.width = W
          canvas.height = H
        }
        const ctx = canvas.getContext('2d')
        ctx.clearRect(0, 0, W, H)
        tracker.current.step(now - last)
        drawOverlay(ctx, W, H, dpr, 46 * dpr) // keep labels clear of the HUD pills
      }
      last = now
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running])

  function grabFrame({ annotated }) {
    const v = cam.videoRef.current
    if (!v?.videoWidth) return null
    const W = v.videoWidth
    const H = v.videoHeight
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')
    if (annotated && mirror) {
      ctx.translate(W, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(v, 0, 0)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
    } else ctx.drawImage(v, 0, 0)
    if (annotated) drawOverlay(ctx, W, H, Math.max(1, Math.max(W, H) / 800))
    return c
  }

  function saveSnapshot() {
    grabFrame({ annotated: true })?.toBlob((blob) => {
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `see-ai-live-${new Date().toISOString().replace(/[:.]/g, '-')}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    }, 'image/png')
  }

  function analyseFrame() {
    grabFrame({ annotated: false })?.toBlob(
      (blob) => blob && onAnalyse(new File([blob], `live-frame-${Date.now()}.jpg`, { type: 'image/jpeg' })),
      'image/jpeg',
      0.95,
    )
  }

  // What's on screen right now, grouped by name.
  const inView = useMemo(() => {
    const r = vision.latest?.result
    const items = (task === 'ocr' ? r?.text : r?.objects) || []
    if (task === 'ocr') return items.filter((t) => (t.score ?? 1) >= minScore).map((t) => ({ name: t.string, count: 1, score: t.score }))
    const groups = new Map()
    for (const o of items) {
      if ((o.score ?? 1) < minScore) continue
      const g = groups.get(o.name) || { name: o.name, count: 0, score: 0 }
      g.count += 1
      g.score = Math.max(g.score, o.score ?? 0)
      groups.set(o.name, g)
    }
    return [...groups.values()].sort((a, b) => b.score - a.score)
  }, [vision.latest, task, minScore])

  const live = running && cam.status === 'live'
  const waitingFirst = live && !vision.latest
  const s = vision.stats
  const seenList = Object.entries(seen).sort((a, b) => b[1] - a[1])

  return (
    <div className="workspace">
      <section className="main-col">
        <div className="stage">
          <div className="viewport" style={{ '--ar': aspect }} data-hidden={!running || cam.status === 'error'}>
            <video
              ref={cam.videoRef}
              muted
              playsInline
              className={mirror ? 'mirrored' : ''}
              onLoadedMetadata={(e) => e.target.videoWidth && setAspect(e.target.videoWidth / e.target.videoHeight)}
              onResize={(e) => e.target.videoWidth && setAspect(e.target.videoWidth / e.target.videoHeight)}
            />
            <canvas ref={canvasRef} className="overlay" />
            {live && (
              <>
                <div className="hud-tl">
                  <span className="pill live-pill"><i /> LIVE</span>
                  <span className="pill">{LIVE_MODES.find((m) => m.id === task)?.label}</span>
                </div>
                <div className="hud-tr mono">
                  <span>{s.rate ? s.rate.toFixed(1) : '–'} upd/s</span>
                  <span>{s.latency ? (s.latency / 1000).toFixed(2) : '–'} s</span>
                </div>
              </>
            )}
            {waitingFirst && <div className="scan" />}
          </div>

          {!running && (
            <div className="stage-empty">
              <div className="ring">
                <IconCamera width={34} height={34} />
              </div>
              <h2>Real-time vision</h2>
              <p>Point your camera at anything. SEE AI labels what it sees, live, entirely on this device.</p>
              <button className="btn primary lg" onClick={() => setRunning(true)} disabled={!engineReady}>
                <IconPlay /> Start live view
              </button>
              {!engineReady && <small className="muted">Waiting for the vision engine to come online…</small>}
            </div>
          )}
          {running && cam.status === 'starting' && <div className="stage-msg">Opening camera…</div>}
          {running && cam.status === 'error' && (
            <div className="stage-msg error">
              <p>{cam.error}</p>
              <button className="btn" onClick={() => setRunning(false)}>Close</button>
            </div>
          )}
        </div>

        <div className="dock">
          {running ? (
            <button className="btn danger" onClick={() => setRunning(false)}>
              <IconStop /> Stop
            </button>
          ) : (
            <button className="btn primary" onClick={() => setRunning(true)} disabled={!engineReady}>
              <IconPlay /> Start
            </button>
          )}

          <div className="segmented" role="radiogroup" aria-label="Live feature">
            {LIVE_MODES.map(({ id, label, Icon }) => (
              <button key={id} role="radio" aria-checked={task === id} className={task === id ? 'on' : ''} onClick={() => setTask(id)}>
                <Icon /> {label}
              </button>
            ))}
          </div>

          <label className="field grow">
            <span>Camera</span>
            <span className="select-row">
              <select value={deviceId || cam.activeId} onChange={(e) => setDeviceId(e.target.value)}>
                {cam.devices.length === 0 && <option value="">Default camera</option>}
                {cam.devices.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Camera ${i + 1}`}
                  </option>
                ))}
              </select>
              <button className="icon-btn" onClick={() => cam.refresh()} title="Look for newly connected cameras" aria-label="Refresh cameras">
                <IconRefresh />
              </button>
            </span>
          </label>

          <label className="field slider">
            <span>
              Min confidence <b className="mono">{Math.round(minScore * 100)}%</b>
            </span>
            <input type="range" min="0" max="0.9" step="0.05" value={minScore} onChange={(e) => setMinScore(+e.target.value)} />
          </label>

          <div className="dock-actions">
            <button className={`icon-btn ${mirror ? 'on' : ''}`} onClick={() => setMirror(!mirror)} title="Mirror preview" aria-label="Mirror preview">
              <IconMirror />
            </button>
            <button className="icon-btn" onClick={saveSnapshot} disabled={!live} title="Save annotated snapshot" aria-label="Save annotated snapshot">
              <IconDownload />
            </button>
            <button className="btn ghost" onClick={analyseFrame} disabled={!live} title="Freeze this frame and open it in Photo mode for full analysis">
              Deep analyse <IconArrow />
            </button>
          </div>
        </div>
      </section>

      <aside className="side">
        <div className="stats">
          <div>
            <span className="stat-num mono">{live ? inView.reduce((n, g) => n + g.count, 0) : '–'}</span>
            <span className="stat-label">{task === 'ocr' ? 'Text lines' : 'In view'}</span>
          </div>
          <div>
            <span className="stat-num mono">{live && s.rate ? s.rate.toFixed(1) : '–'}</span>
            <span className="stat-label">Updates / s</span>
          </div>
          <div>
            <span className="stat-num mono">{live && s.inference ? (s.inference / 1000).toFixed(1) : '–'}</span>
            <span className="stat-label">Seconds / frame</span>
          </div>
        </div>

        {vision.error && running && <div className="alert">{vision.error}</div>}

        <div className="card">
          <header className="card-head">
            <h3>{task === 'ocr' ? 'Reading now' : 'In view now'}</h3>
          </header>
          {!live ? (
            <p className="empty">Start the live view to see detections here.</p>
          ) : waitingFirst ? (
            <p className="empty">Looking…</p>
          ) : inView.length === 0 ? (
            <p className="empty">{task === 'ocr' ? 'No readable text in view.' : 'Nothing above the confidence threshold.'}</p>
          ) : (
            <ul className="rows">
              {inView.map((g, i) => (
                <li key={`${g.name}-${i}`} className="row">
                  <span className="swatch" style={{ background: task === 'ocr' ? '#ff7a1a' : colorForName(g.name) }} />
                  <span className={`row-main ${task === 'ocr' ? 'mono' : ''}`}>
                    <strong>{g.name}</strong>
                    {g.count > 1 && <small>×{g.count}</small>}
                  </span>
                  {typeof g.score === 'number' && (
                    <span className="conf">
                      <span className="conf-bar">
                        <span style={{ width: `${Math.round(g.score * 100)}%` }} />
                      </span>
                      <span className="conf-num mono">{Math.round(g.score * 100)}%</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <header className="card-head">
            <h3>Seen this session</h3>
            {seenList.length > 0 && (
              <button className="link" onClick={() => setSeen({})}>
                Clear
              </button>
            )}
          </header>
          {seenList.length === 0 ? (
            <p className="empty">Objects you show the camera will be collected here.</p>
          ) : (
            <div className="chips">
              {seenList.map(([name, n]) => (
                <span key={name} className="chip">
                  <i style={{ background: colorForName(name) }} /> {name}
                  {n > 1 && <em>×{n}</em>}
                </span>
              ))}
            </div>
          )}
        </div>

        <p className="footnote">Every frame is processed on this device. Nothing is uploaded.</p>
      </aside>
    </div>
  )
}
