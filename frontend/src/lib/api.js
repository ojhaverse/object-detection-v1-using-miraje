// Talks to the local FastAPI backend (proxied by Vite). Nothing leaves this computer.

export async function getHealth() {
  const res = await fetch('/api/health')
  if (!res.ok) throw new Error(`Backend answered ${res.status}`)
  return res.json()
}

export async function analyzeImage(file, task) {
  const body = new FormData()
  body.append('task', task)
  body.append('file', file, file.name || 'photo.jpg')

  let res
  try {
    res = await fetch('/api/analyze', { method: 'POST', body })
  } catch {
    throw new Error('Cannot reach the backend. Is the Python server running on port 8000?')
  }
  let data = null
  try {
    data = await res.json()
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    const detail = data?.detail
    throw new Error(typeof detail === 'string' ? detail : `Request failed (${res.status})`)
  }
  return data
}
