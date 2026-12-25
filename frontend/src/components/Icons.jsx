// Small inline SVG icons (no icon library needed).
const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export const Logo = ({ size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
    <path d="M4 11V6.5A2.5 2.5 0 0 1 6.5 4H11M21 4h4.5A2.5 2.5 0 0 1 28 6.5V11M28 21v4.5a2.5 2.5 0 0 1-2.5 2.5H21M11 28H6.5A2.5 2.5 0 0 1 4 25.5V21" stroke="#ff7a1a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <circle cx="16" cy="16" r="6" fill="#ff7a1a" />
    <circle cx="16" cy="16" r="2.2" fill="#0c0c0d" />
  </svg>
)

export const IconLive = (p) => (<svg {...base} {...p}><circle cx="12" cy="12" r="3" /><path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7" /></svg>)
export const IconPhoto = (p) => (<svg {...base} {...p}><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="m21 16-5-5-8 8" /></svg>)
export const IconPlay = (p) => (<svg {...base} {...p}><path d="M7 5v14l12-7z" fill="currentColor" /></svg>)
export const IconStop = (p) => (<svg {...base} {...p}><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /></svg>)
export const IconDownload = (p) => (<svg {...base} {...p}><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" /></svg>)
export const IconMirror = (p) => (<svg {...base} {...p}><path d="M12 3v18M8 7 4 12l4 5V7ZM16 7l4 5-4 5V7Z" /></svg>)
export const IconRefresh = (p) => (<svg {...base} {...p}><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" /></svg>)
export const IconBox = (p) => (<svg {...base} {...p}><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><rect x="8" y="8" width="8" height="8" rx="1.5" /></svg>)
export const IconShape = (p) => (<svg {...base} {...p}><path d="M5 15c0-5 3-10 8-10s6 4 6 7-2 7-7 7-7-1-7-4Z" /><path d="M9 13c1.5 1 4 1 5.5-.5" /></svg>)
export const IconText = (p) => (<svg {...base} {...p}><path d="M4 7V5h16v2M12 5v14M9 19h6" /></svg>)
export const IconScene = (p) => (<svg {...base} {...p}><path d="m3 18 5-6 4 4 3-3 6 5" /><circle cx="16" cy="7" r="2" /><rect x="2.5" y="3.5" width="19" height="17" rx="3" /></svg>)
export const IconUpload = (p) => (<svg {...base} {...p}><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>)
export const IconArrow = (p) => (<svg {...base} {...p}><path d="M5 12h14m-5-5 5 5-5 5" /></svg>)
export const IconCamera = (p) => (<svg {...base} {...p}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>)
