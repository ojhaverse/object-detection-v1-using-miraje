import { useEffect, useRef } from 'react'
import { renderAnnotated } from '../lib/draw.js'
import { IconDownload, IconUpload } from './Icons.jsx'
import Loader from './Loader.jsx'

export default function ImageStage({ img, response, loadingLabel, onReset, fileName }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (img && canvasRef.current) renderAnnotated(canvasRef.current, img, response)
  }, [img, response])

  function download() {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const base = (fileName || 'photo').replace(/\.[^.]+$/, '')
      a.href = url
      a.download = `${base}-see-ai-${response?.task || 'original'}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }

  return (
    <>
      <div className="stage photo-stage">
        <canvas ref={canvasRef} />
        {loadingLabel && <Loader label={loadingLabel} />}
      </div>
      <div className="dock">
        <span className="file-name" title={fileName}>{fileName}</span>
        <div className="dock-actions">
          <button className="btn ghost" onClick={onReset} disabled={!!loadingLabel}>
            <IconUpload /> New photo
          </button>
          <button className="btn primary" onClick={download} disabled={!response || !!loadingLabel}>
            <IconDownload /> Download annotated
          </button>
        </div>
      </div>
    </>
  )
}
