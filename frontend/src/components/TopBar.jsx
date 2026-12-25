import { IconLive, IconPhoto, Logo } from './Icons.jsx'

export default function TopBar({ mode, onMode, health }) {
  const state = health?.ok ? 'on' : health === undefined ? 'wait' : 'off'
  const label = { on: 'Engine online', wait: 'Starting engine…', off: health?.error ? 'Engine failed to load' : 'Engine offline' }[state]

  return (
    <header className="topbar">
      <div className="brand">
        <Logo />
        <span className="wordmark">
          SEE<b>AI</b>
        </span>
      </div>

      <nav className="modes" aria-label="Mode">
        <button className={mode === 'live' ? 'on' : ''} onClick={() => onMode('live')}>
          <IconLive /> Live
        </button>
        <button className={mode === 'photo' ? 'on' : ''} onClick={() => onMode('photo')}>
          <IconPhoto /> Photo
        </button>
      </nav>

      <div className={`engine ${state}`} title={health?.error || 'All processing happens on this device'}>
        <i />
        <span>{label}</span>
      </div>
    </header>
  )
}
