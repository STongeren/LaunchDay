/** Endless horizontal strip (pure CSS). Content is rendered twice; the copy is hidden from screen readers. Pauses on hover and under reduced motion. */
export default function Marquee({ children, seconds = 40, className = "" }: { children: React.ReactNode; seconds?: number; className?: string }) {
  return (
    <div className={`marquee ${className}`}>
      <div className="marquee-track" style={{ animationDuration: `${seconds}s` }}>
        <div className="marquee-row">{children}</div>
        <div className="marquee-row" aria-hidden="true">{children}</div>
      </div>
    </div>
  );
}
