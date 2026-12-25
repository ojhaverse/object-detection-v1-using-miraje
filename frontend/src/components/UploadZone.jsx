import { useRef, useState } from 'react'
import { IconUpload } from './Icons.jsx'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'image/gif']

export default function UploadZone({ onImage, onError }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  function take(file) {
    if (!file) return
    if (!ACCEPTED.includes(file.type)) {
      onError(`"${file.name}" isn't a supported image. Use JPG, PNG, WebP, BMP or GIF.`)
      return
    }
    onImage(file)
  }

  return (
    <div
      className={`dropzone ${dragging ? 'dragging' : ''}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        take(e.dataTransfer.files?.[0])
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
    >
      <div className="ring">
        <IconUpload width={30} height={30} />
      </div>
      <h2>Analyse a photo</h2>
      <p>Drop an image here, click to browse, or paste with Ctrl+V</p>
      <span className="btn primary">Choose image</span>
      <small className="muted">JPG · PNG · WebP — processed on this device</small>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(',')}
        hidden
        onChange={(e) => {
          take(e.target.files?.[0])
          e.target.value = ''
        }}
      />
    </div>
  )
}
