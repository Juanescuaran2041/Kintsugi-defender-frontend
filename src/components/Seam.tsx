/** La costura de oro del kintsugi: marca solo lo reparado. */
export function Seam({ className = 'h-3 w-full', repaired = true }: { className?: string; repaired?: boolean }) {
  return (
    <svg
      className={`fill-none ${repaired ? 'stroke-gold' : 'stroke-line'} ${className}`}
      viewBox="0 0 72 16"
      preserveAspectRatio="none"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M0 9 14 7l7 4 11-8 8 9 12-3 6 2 14-3" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
