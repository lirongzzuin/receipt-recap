/**
 * Platform icons for the 취향영수증 app.
 *
 * Legal notes:
 * - YouTube, Netflix: SVG paths sourced from Simple Icons (simpleicons.org),
 *   licensed CC0 1.0 Universal (public domain). The trademarks belong to their
 *   respective owners; this app uses them for editorial / provider-identification
 *   purposes only.
 * - Melon, Genie, TVING, Watcha: Original SVG artwork created for this project.
 *   Brand colors used are publicly documented in each company's press kit.
 */

interface Props {
  provider: string
  size?: number
  className?: string
}

// ─── YouTube ──────────────────────────────────────────────────────────────────
// Source: Simple Icons (CC0 1.0) — simpleicons.org/icons/youtube
function YouTubeIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="YouTube">
      <path
        d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
        fill="#FF0000"
      />
    </svg>
  )
}

// ─── Netflix ──────────────────────────────────────────────────────────────────
// Source: Simple Icons (CC0 1.0) — simpleicons.org/icons/netflix
function NetflixIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Netflix">
      <path
        d="m5.398 0 8.348 23.602c2.346.059 4.856.398 4.856.398L10.113 0H5.398zm8.489 0v9.172l4.715 13.33V0h-4.715zM5.398 1.5V24c1.873-.225 2.81-.312 4.715-.398V14.83L5.398 1.5z"
        fill="#E50914"
      />
    </svg>
  )
}

// ─── Melon ────────────────────────────────────────────────────────────────────
// Original artwork. Color: Melon brand green #00CD3C (public press kit).
// Design: Green circle with a white music note representing music streaming.
function MelonIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Melon">
      <circle cx="12" cy="12" r="12" fill="#00CD3C" />
      {/* Eighth note: filled notehead ellipse + vertical stem + top flag */}
      <ellipse cx="9.2" cy="16.2" rx="2.8" ry="2.0" transform="rotate(-15 9.2 16.2)" fill="white" />
      <rect x="11.7" y="7.5" width="1.4" height="9" fill="white" rx="0.7" />
      <path d="M13.1 7.5 C15.5 6.8 17.5 7.5 18 9" stroke="white" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </svg>
  )
}

// ─── Genie ────────────────────────────────────────────────────────────────────
// Original artwork. Color: Genie Music brand blue #00AEEF (public press kit).
// Design: Blue rounded rect with white headphones — represents music streaming.
function GenieIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Genie">
      <rect width="24" height="24" rx="7" fill="#00AEEF" />
      {/* Headphones: arc + two earcups */}
      <path
        d="M12 5.5C8.41 5.5 5.5 8.41 5.5 12v1.5H7V12a5 5 0 0 1 10 0v1.5h1.5V12c0-3.59-2.91-6.5-6.5-6.5z"
        fill="white"
      />
      <rect x="5" y="13" width="2.5" height="4" rx="1.25" fill="white" />
      <rect x="16.5" y="13" width="2.5" height="4" rx="1.25" fill="white" />
    </svg>
  )
}

// ─── TVING ────────────────────────────────────────────────────────────────────
// Original artwork. Color: TVING brand red #E50914 (public press kit).
// Design: Red rounded rect with white play triangle — represents OTT streaming.
function TVingIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="TVING">
      <rect width="24" height="24" rx="6" fill="#E50914" />
      {/* Play button triangle */}
      <path d="M9.5 7.5L17 12L9.5 16.5V7.5Z" fill="white" />
    </svg>
  )
}

// ─── Watcha ───────────────────────────────────────────────────────────────────
// Original artwork. Color: Watcha brand pink #FF0558 (public press kit).
// Design: Pink circle with white 'W' letterform — represents the brand initial.
function WatchaIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Watcha">
      <circle cx="12" cy="12" r="12" fill="#FF0558" />
      {/* Stylized W: five points, symmetric */}
      <path
        d="M5 8 L7.5 16 L10 11 L12 15 L14 11 L16.5 16 L19 8 H17 L14.5 14 L12 9.5 L9.5 14 L7 8 Z"
        fill="white"
      />
    </svg>
  )
}

// ─── Icon map ─────────────────────────────────────────────────────────────────
const ICON_MAP: Record<string, (props: { size: number }) => JSX.Element> = {
  youtube: YouTubeIcon,
  netflix: NetflixIcon,
  melon:   MelonIcon,
  genie:   GenieIcon,
  tving:   TVingIcon,
  watcha:  WatchaIcon,
}

export default function ProviderIcon({ provider, size = 24, className }: Props) {
  const Icon = ICON_MAP[provider]
  if (!Icon) return null
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={size} />
    </span>
  )
}
