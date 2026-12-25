import { useEffect, useRef, useState } from 'react'

const FRAME_WIDTH = 640 // the model works at ~512px internally, so bigger frames only cost time

/**
 * Streams camera frames to the backend over a WebSocket and returns the newest result.
 * Only one frame is in flight at a time: the next one is grabbed the moment an answer
 * arrives, so results are always about what the camera sees *now*, never a backlog.
 */
export function useLiveVision(videoRef, { running, task }) {
  const [latest, setLatest] = useState(null)
  const [stats, setStats] = useState({ rate: 0, latency: 0, inference: 0 })
  const [error, setError] = useState('')
  const [connected, setConnected] = useState(false)
  const wsRef = useRef(null)
  const taskRef = useRef(task)

  // Switch feature without reconnecting.
  useEffect(() => {
    taskRef.current = task
    setLatest(null)
    const ws = wsRef.current
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ task }))
  }, [task])

  useEffect(() => {
    if (!running) return
    let closed = false
    let retry = 0
    let sentAt = 0
    let lastAt = 0
    let rate = 0
    const grab = document.createElement('canvas')

    async function sendFrame() {
      const ws = wsRef.current
      const video = videoRef.current
      if (closed || !ws || ws.readyState !== WebSocket.OPEN) return
      if (!video?.videoWidth) {
        setTimeout(sendFrame, 150)
        return
      }
      const scale = Math.min(1, FRAME_WIDTH / video.videoWidth)
      grab.width = Math.round(video.videoWidth * scale)
      grab.height = Math.round(video.videoHeight * scale)
      grab.getContext('2d').drawImage(video, 0, 0, grab.width, grab.height)
      const blob = await new Promise((r) => grab.toBlob(r, 'image/jpeg', 0.85))
      if (closed || !blob || ws.readyState !== WebSocket.OPEN) return
      sentAt = performance.now()
      ws.send(await blob.arrayBuffer())
    }

    function connect() {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(`${proto}://${location.host}/api/live`)
      wsRef.current = ws
      ws.onopen = () => {
        setConnected(true)
        setError('')
        ws.send(JSON.stringify({ task: taskRef.current }))
        sendFrame()
      }
      ws.onmessage = (ev) => {
        let msg
        try {
          msg = JSON.parse(ev.data)
        } catch {
          return
        }
        if (msg.type === 'result') {
          const now = performance.now()
          if (lastAt) rate = rate ? rate * 0.7 + (1000 / (now - lastAt)) * 0.3 : 1000 / (now - lastAt)
          lastAt = now
          setStats({ rate, latency: now - sentAt, inference: msg.inference_ms })
          if (msg.task === taskRef.current) setLatest({ ...msg, at: now })
          setError('')
          sendFrame()
        } else if (msg.type === 'error') {
          setError(msg.message)
          setTimeout(sendFrame, 800)
        }
      }
      ws.onclose = () => {
        setConnected(false)
        if (closed) return
        setError('Lost connection to the vision engine. Reconnecting…')
        retry = setTimeout(connect, 1500)
      }
    }

    connect()
    return () => {
      closed = true
      clearTimeout(retry)
      wsRef.current?.close()
      wsRef.current = null
      setConnected(false)
      setLatest(null)
      setStats({ rate: 0, latency: 0, inference: 0 })
    }
  }, [running, videoRef])

  return { latest, stats, error, connected }
}
