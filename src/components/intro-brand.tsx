import { useEffect, useState } from "react";
import { TAGLINE_ICON_PATHS } from "@/lib/tagline-icons";
import { RastrozLogo } from "@/components/rastroz-brand";

import {
  BRAND_TAGLINES,
  BRAND_TAGLINE_INTERVAL_MS,
  brandTaglineIndexAt,
} from "@/lib/brand-tagline";

export function IntroBrand() {
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let started = 0;

    const stop = () => {
      if (timer !== undefined) window.clearInterval(timer);
      timer = undefined;
      setPhraseIndex(0);
    };
    const sync = () => {
      if (motion.matches || document.hidden) {
        stop();
        return;
      }
      if (timer !== undefined) return;
      started = performance.now();
      timer = window.setInterval(() => {
        setPhraseIndex(brandTaglineIndexAt(performance.now() - started));
      }, BRAND_TAGLINE_INTERVAL_MS);
    };

    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      if (timer !== undefined) window.clearInterval(timer);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  const icon = TAGLINE_ICON_PATHS[phraseIndex] ?? TAGLINE_ICON_PATHS[0];
  return (
    <div className="intro-brand-lockup">
      <div className="intro-brand-row">
        <RastrozLogo />
        <span key={phraseIndex} className="intro-brand-symbol" aria-hidden="true"><svg viewBox={icon.viewBox}>{icon.parts.map((part, i) => <path key={i} d={part.d} className={part.tone === "green" ? "tagline-icon-green" : "tagline-icon-blue"} />)}</svg></span>
      </div>
      <span className="intro-brand-tagline" aria-hidden="true">
        <span key={phraseIndex}>{BRAND_TAGLINES[phraseIndex]}</span>
      </span>
      <span className="sr-only">Every Solana trade. Every top wallet. Proven on-chain.</span>
    </div>
  );
}
