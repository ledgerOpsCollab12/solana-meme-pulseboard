/** Browser-safe vector identity transcribed from the approved Rastroz PDF. */
export function RastrozMark({ className = "" }: { className?: string }) {
  return <svg className={`rastroz-mark ${className}`} viewBox="0 0 80 80" fill="none" aria-hidden="true">
    <path d="M30 8H52C67 8 75 16 75 28C75 38 69 44 59 47L76 70H65L43 41H52C61 41 66 37 66 29C66 21 61 17 52 17H35L15 40L39 70H27L3 40L30 8Z" fill="currentColor"/>
    <path d="M39 23H51L36 40L59 70H48L24 40L39 23Z" fill="currentColor"/>
  </svg>;
}

export function RastrozLogo() {
  return <span className="rastroz-logo" role="img" aria-label="Rastroz"><RastrozMark /><span aria-hidden="true">astroz</span></span>;
}