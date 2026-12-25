import { useEffect, useState } from 'react'
import { analyzeImage } from '../lib/api.js'
import UploadZone from '../components/UploadZone.jsx'
import ImageStage from '../components/ImageStage.jsx'
import FeatureBar, { FEATURES } from '../components/FeatureBar.jsx'
import ResultPanel from '../components/results/ResultPanel.jsx'

export default function PhotoView({ file, setFile, engineReady }) {
  const [img, setImg] = useState(null)
  const [results, setResults] = useState({}) // feature id -> backend response
  const [active, setActive] = useState(null)
  const [loading, setLoading] = useState(null)
  const [error, setError] = useState('')

  // Decode the chosen photo so the canvas can draw it; reset results for a new photo.
  useEffect(() => {
    setResults({})
    setActive(null)
    setError('')
    if (!file) return setImg(null)
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => setImg(image)
    image.onerror = () => {
      setError('The browser could not open this image.')
      setFile(null)
    }
    image.src = url
    return () => {
      image.onload = image.onerror = null // ignore a load we've abandoned
      setTimeout(() => URL.revokeObjectURL(url), 5000)
    }
  }, [file, setFile])

  // Paste an image from the clipboard (Ctrl+V) anywhere in Photo mode.
  useEffect(() => {
    const onPaste = (e) => {
      const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'))
      const f = item?.getAsFile()
      if (f) setFile(new File([f], f.name || 'pasted.png', { type: f.type }))
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [setFile])

  async function run(task) {
    if (!file) return
    setActive(task)
    setError('')
    if (results[task]) return // already computed for this photo
    setLoading(task)
    try {
      const data = await analyzeImage(file, task)
      setResults((r) => ({ ...r, [task]: data }))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(null)
    }
  }

  const response = active ? results[active] : null
  const loadingLabel = loading ? `Running ${FEATURES.find((f) => f.id === loading)?.label}…` : ''

  return (
    <div className="workspace">
      <section className="main-col">
        {img ? (
          <ImageStage img={img} response={response} loadingLabel={loadingLabel} fileName={file?.name} onReset={() => setFile(null)} />
        ) : (
          <div className="stage">
            <UploadZone onImage={setFile} onError={setError} />
          </div>
        )}
      </section>

      <aside className="side">
        <FeatureBar active={active} loading={loading} done={results} disabled={!img || !engineReady} onRun={run} />

        {error && (
          <div className="alert" role="alert">
            <span>{error}</span>
            <button className="link" onClick={() => setError('')}>Dismiss</button>
          </div>
        )}
        {!img && !error && (
          <div className="card">
            <p className="empty">Drop, browse or paste (Ctrl+V) a photo, then choose what to analyse.</p>
          </div>
        )}
        {img && !response && !loading && !error && (
          <div className="card">
            <p className="empty">Choose one of the four analyses above.</p>
          </div>
        )}
        {response && <ResultPanel response={response} />}
      </aside>
    </div>
  )
}
