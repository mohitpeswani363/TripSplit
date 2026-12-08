/** Abstract dotted travel route with pins. Purely decorative. */
export function RouteIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 320" fill="none" className={className} aria-hidden>
      <circle cx="210" cy="160" r="150" stroke="#fff" strokeOpacity="0.05" />
      <circle cx="210" cy="160" r="105" stroke="#fff" strokeOpacity="0.07" />
      <circle cx="210" cy="160" r="60" stroke="#fff" strokeOpacity="0.09" />
      <path
        d="M70 250C120 240 130 170 185 160S260 190 290 120 300 60 320 50"
        stroke="#F29F2E"
        strokeOpacity="0.8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="2 9"
      />
      <g>
        <circle cx="70" cy="250" r="7" fill="#0F1B3D" stroke="#FBF8F1" strokeOpacity="0.7" strokeWidth="2" />
        <circle cx="185" cy="160" r="5" fill="#F29F2E" />
        <circle cx="185" cy="160" r="12" stroke="#F29F2E" strokeOpacity="0.35" />
      </g>
      <g transform="translate(306 18)">
        <path d="M14 0C6.3 0 0 6.1 0 13.7 0 24 14 36 14 36s14-12 14-22.3C28 6.1 21.7 0 14 0Z" fill="#F29F2E" />
        <circle cx="14" cy="13.5" r="5" fill="#0F1B3D" />
      </g>
    </svg>
  )
}
