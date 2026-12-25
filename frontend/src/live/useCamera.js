import { useCallback, useEffect, useRef, useState } from 'react'

// Friendly messages for the errors browsers raise from getUserMedia.
function cameraError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
      return 'Camera permission was blocked. Allow camera access from the icon in the address bar, then try again.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera found. Check it is connected, then press refresh.'
    case 'NotReadableError':
      return 'The camera is busy. Close other apps using it (Zoom, Teams, OBS, Camera) and try again.'
    default:
      return `Could not start the camera: ${err?.message || err}`
  }
}

/** Opens the chosen camera while `active` is true and lists available cameras. */
export function useCamera({ active, deviceId }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [devices, setDevices] = useState([])
  const [activeId, setActiveId] = useState('')
  const [status, setStatus] = useState('off') // off | starting | live | error
  const [error, setError] = useState('')

  const listCameras = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return []
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput')
    setDevices(cams)
    return cams
  }, [])

  useEffect(() => {
    const stop = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      if (videoRef.current) videoRef.current.srcObject = null
    }
    if (!active) {
      stop()
      setStatus('off')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error')
      setError('This browser cannot open cameras. Use Chrome or Edge at http://localhost:5173.')
      return
    }
    let cancelled = false
    setStatus('starting')
    setError('')
    navigator.mediaDevices
      .getUserMedia({
        video: { ...(deviceId ? { deviceId: { exact: deviceId } } : {}), width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      .then(async (stream) => {
        if (cancelled) return stream.getTracks().forEach((t) => t.stop())
        streamRef.current = stream
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          await video.play().catch(() => {})
        }
        setActiveId(stream.getVideoTracks()[0]?.getSettings().deviceId || '')
        setStatus('live')
        listCameras().catch(() => {}) // labels appear only after permission
      })
      .catch((err) => {
        if (cancelled) return
        setStatus('error')
        setError(cameraError(err))
        listCameras().catch(() => {})
      })
    return () => {
      cancelled = true
      stop()
    }
  }, [active, deviceId, listCameras])

  // Notice cameras being plugged in / unplugged (e.g. a Sony ZV-E10 over USB).
  useEffect(() => {
    const md = navigator.mediaDevices
    if (!md?.addEventListener) return
    const onChange = () => listCameras().catch(() => {})
    md.addEventListener('devicechange', onChange)
    listCameras().catch(() => {})
    return () => md.removeEventListener('devicechange', onChange)
  }, [listCameras])

  return { videoRef, devices, activeId, status, error, refresh: listCameras }
}
