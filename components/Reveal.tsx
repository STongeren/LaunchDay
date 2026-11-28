"use client";
import { useEffect, useRef } from "react";

/**
 * Subtle scroll reveal (opacity + 12px), once. Content is never left hidden:
 * anything already in the viewport shows at once, reduced motion shows the final state,
 * and a safety timer reveals everything else if the observer never fires.
 */
export default function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => el.classList.add("in");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { show(); return; }
    if (el.getBoundingClientRect().top < innerHeight * 0.95) { show(); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { show(); io.disconnect(); }
    }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    const safety = setTimeout(show, 2500);
    return () => { io.disconnect(); clearTimeout(safety); };
  }, []);
  return <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}
