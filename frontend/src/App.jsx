import { useEffect, useState } from 'react'
import { getHealth } from './lib/api.js'
import TopBar from './components/TopBar.jsx'
import LiveView from './live/LiveView.jsx'
import PhotoView from './photo/PhotoView.jsx'

export default function App() {
  const [mode, setMode] = useState('live')
  const [health, setHealth] = useState(undefined) // undefined = checking, null = offline
  const [photo, setPhoto] = useState(null)

  // Poll the backend until the vision engine reports ready.
  useEffect(() => {
    let timer
    let stopped = false
    const check = async () => {
      try {
        const h = await getHealth()
        if (stopped) return
        setHealth(h)
        if (!h.ok && !h.error) timer = setTimeout(check, 2000)
      } catch {
        if (stopped) return
        setHealth(null)
        timer = setTimeout(check, 3000)
      }
    }
    check()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [])

  const engineReady = !!health?.ok

  return (
    <div className="app">
      <TopBar mode={mode} onMode={setMode} health={health} />
      <main>
        {mode === 'live' ? (
          <LiveView
            engineReady={engineReady}
            onAnalyse={(file) => {
              setPhoto(file)
              setMode('photo')
            }}
          />
        ) : (
          <PhotoView file={photo} setFile={setPhoto} engineReady={engineReady} />
        )}
      </main>
    </div>
  )
}
