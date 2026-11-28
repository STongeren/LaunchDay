"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function ReceiptPrinter({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const anchor = track.current;
    const sheet = paper.current;
    if (!anchor || !sheet) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastTime = 0;
    let printed = 0;
    let target = 0;
    const update = (time: number) => {
      frame = 0;
      const height = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (height * 0.95 - anchor.getBoundingClientRect().top) / (height * 0.64)));
      target = Math.max(target, 1 - (1 - progress) ** 1.35);

      // Ease toward the furthest scroll position, including after a quick scroll.
      const elapsed = lastTime ? Math.min(time - lastTime, 32) : 16;
      lastTime = time;
      printed = reducedMotion.matches ? 1 : printed + (target - printed) * (1 - Math.exp(-elapsed / 65));
      if (target - printed < 0.0015) printed = Math.max(printed, target);
      sheet.style.setProperty("--paper-offset", `${(printed - 1) * 100}%`);

      if (printed < target) schedule();
      else lastTime = 0;
    };
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update(performance.now());
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reducedMotion.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reducedMotion.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div ref={track} className="receipt-printer-track">
      <div className="receipt-printer">
        <div className="receipt-printer-slot" aria-hidden="true" />
        <div className="receipt-printer-feed">
          <div ref={paper} className="receipt-printer-paper">{children}</div>
        </div>
      </div>
    </div>
  );
}
