export default function Loader({ label }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <div className="scanline" />
      <div className="loader-chip">
        <span className="spinner" />
        {label}
      </div>
    </div>
  )
}
