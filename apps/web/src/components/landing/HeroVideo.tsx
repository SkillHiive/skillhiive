import { useEffect, useRef, useState } from "react";
import vidWide from "@/assets/sh-1280.mp4";
import vidSmall from "@/assets/sh-640.mp4";
import posterWide from "@/assets/hero-poster-1280.webp";
import posterSmall from "@/assets/hero-poster-640.webp";

/** It plays only when nobody has asked for less motion or less data. */
function shouldPlay(): boolean {
  if (typeof window === "undefined") return false;
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !reduceMotion && connection?.saveData !== true;
}

function isSmall(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(max-width: 768px)").matches === true;
}

/**
 * The background loop, behind a dark shade on both of the pages that use it.
 *
 * The poster paints first and the file is fetched only once the element is near the screen.
 * `autoPlay` quietly overrides `preload="none"`, so an autoplaying video that nobody has scrolled
 * to still downloads in full: this one was on the page twice and both copies came down at once,
 * which is most of what a phone was waiting for.
 *
 * A phone gets the small encode. Behind the shade the difference cannot be seen, and the file is a
 * fifth of the size.
 */
export function HeroVideo({ className }: { className?: string }) {
  const [play] = useState(shouldPlay);
  const [small] = useState(isSmall);
  // Without an observer there is nothing to wait for, so the source is chosen at the start
  // rather than set from inside an effect.
  const [src, setSrc] = useState<string | null>(() =>
    play && typeof IntersectionObserver === "undefined" ? (small ? vidSmall : vidWide) : null,
  );
  const ref = useRef<HTMLVideoElement>(null);

  const poster = small ? posterSmall : posterWide;

  useEffect(() => {
    if (!play) return;
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setSrc(small ? vidSmall : vidWide);
        io.disconnect();
      },
      // A little ahead of the screen, so it has started by the time it is looked at.
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [play, small]);

  useEffect(() => {
    if (src) void ref.current?.play().catch(() => {});
  }, [src]);

  if (!play) return <img className={className} src={poster} alt="" aria-hidden="true" />;

  return (
    <video
      ref={ref}
      className={className}
      src={src ?? undefined}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
    />
  );
}
