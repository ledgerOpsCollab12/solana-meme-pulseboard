import { useEffect, useRef, useState } from "react";
import { ArrowDown, RotateCcw, Video, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getToolJourneyPhase, getToolPhaseOffset, WALLET_TOOLS } from "@/lib/tool-journey";
import { createScrollGate, getNextJourneyStage, isJourneyEntry } from "@/lib/scroll-gate";

export function EditorialSolutions({ videoUrls }: { videoUrls: (string | undefined)[] }) {
  const area = useRef<HTMLElement>(null);
  const recordings = useRef<(HTMLVideoElement | null)[]>([]);
  const [phase, setPhase] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(false);
  // Sound is on by default; if the browser forces muted autoplay, the first tap/key turns it back on.
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const forcedMute = useRef(false);
  const applyMuted = (value: boolean) => { mutedRef.current = value; setMuted(value); recordings.current.forEach(v => { if (v) v.muted = value; }); };
  useEffect(() => {
    const unmute = (event: Event) => {
      if (!forcedMute.current || (event.target as HTMLElement | null)?.closest?.(".tool-mute")) return;
      forcedMute.current = false;
      applyMuted(false);
      recordings.current.forEach(v => { if (v && !v.paused) void v.play().catch(() => {}); });
    };
    window.addEventListener("pointerdown", unmute, { capture: true });
    window.addEventListener("touchend", unmute, { capture: true });
    window.addEventListener("keydown", unmute, { capture: true });
    return () => { window.removeEventListener("pointerdown", unmute, true); window.removeEventListener("touchend", unmute, true); window.removeEventListener("keydown", unmute, true); };
  }, []);
  const gate = useRef<ReturnType<typeof createScrollGate> | null>(null);
  useEffect(() => {
    const element = area.current;
    if (!element) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReduced(motion.matches);
    syncMotion();
    motion.addEventListener("change", syncMotion);
    const nav = document.querySelector<HTMLElement>(".site-nav");
    const syncNav = () => {
      element.closest("main")?.style.setProperty("--site-nav-height", `${nav?.offsetHeight ?? 100}px`);
    };
    const resize = new ResizeObserver(syncNav);
    if (nav) resize.observe(nav);
    syncNav();
    const scrollGate = createScrollGate();
    gate.current = scrollGate;
    let previousScroll: number | null = null;
    let previousPhase = -1;
    let heldPhase = -1;
    let frame = 0;
    const update = () => {
      frame = 0;
      const scene = element.querySelector<HTMLElement>(".tool-scene");
      if (!scene) return;
      const rect = element.getBoundingClientRect();
      const navHeight = nav?.offsetHeight ?? 100;
      const scroll = navHeight - rect.top;
      const distance = element.offsetHeight - scene.offsetHeight;
      if (scroll < -2 || scroll > distance) heldPhase = -1;
      const rawPhase = getToolJourneyPhase(scroll, distance);
      const near = previousScroll !== null && previousScroll >= -scene.offsetHeight && previousScroll <= distance + scene.offsetHeight;
      const entering = isJourneyEntry(previousScroll, scroll) && scroll <= distance;
      const next = entering ? 0 : near ? getNextJourneyStage(rawPhase, previousPhase) : rawPhase;
      const sectionTop = window.scrollY + rect.top - navHeight;
      if (!motion.matches && previousScroll !== null) {
        // Entering from the problems: even a multi-screen swipe stops on the first video.
        if (entering && heldPhase !== 0) { heldPhase = 0; scrollGate.hold(sectionTop + getToolPhaseOffset(0, distance)); }
        // Every video uses the same one-stage-per-gesture behavior as the problem slides.
        else if (near && previousPhase !== -1 && next !== previousPhase && heldPhase !== next) { heldPhase = next; scrollGate.hold(sectionTop + getToolPhaseOffset(next, distance)); }
      }
      previousScroll = scroll;
      previousPhase = next;
      setPhase(next);
      setInView(rect.top < window.innerHeight && rect.bottom > navHeight && !document.hidden);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      scrollGate.destroy();
      cancelAnimationFrame(frame);
      resize.disconnect();
      motion.removeEventListener("change", syncMotion);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, []);
  useEffect(() => {
    recordings.current.forEach((video, index) => {
      if (!video) return;
      // Try narrated playback first; browsers that block audible autoplay fall back to muted.
      if (phase === index && inView && !reduced) { video.muted = mutedRef.current; void video.play().catch(() => { video.muted = true; mutedRef.current = true; forcedMute.current = true; setMuted(true); return video.play(); }).catch(() => {}); }
      else video.pause();
    });
  }, [phase, inView, reduced]);
  const move = (next: number) => {
    const element = area.current;
    const scene = element?.querySelector<HTMLElement>(".tool-scene");
    if (!element || !scene) return;
    gate.current?.pause(1200);
    const navHeight = document.querySelector<HTMLElement>(".site-nav")?.offsetHeight ?? 100;
    window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - navHeight + getToolPhaseOffset(next, element.offsetHeight - scene.offsetHeight), behavior: reduced ? "instant" : "smooth" });
  };
  return <section ref={area} className="tool-journey" aria-label="WhaleWatch solutions">
    <div className="tool-scene">
      <div className="tool-demonstration">
        <p className="up-eyebrow tool-kicker">OUR SOLUTION</p>
        <h2 className="tool-heading">Four tools. <em>One clearer strategy.</em></h2>
        {WALLET_TOOLS.map((tool, index) => <article key={tool.n} hidden={!reduced && phase !== index} className="tool-state" aria-label={tool.label}>
          <p className="tool-caption"><span>{tool.n} / 04</span>{tool.label}</p>
          <div className="tool-focus">
            <div className="tool-video">
              {videoUrls[index] ? <><video ref={el => { recordings.current[index] = el; }} src={videoUrls[index]} loop playsInline controls preload="metadata" aria-label={`Video: ${tool.label}`}/><Button type="button" variant="outline" size="sm" className="tool-restart bg-background/90 text-foreground hover:bg-background" aria-label={`Restart ${tool.label} video`} onClick={() => { const video = recordings.current[index]; if (!video) return; video.currentTime = 0; void video.play().catch(() => {}); }}><RotateCcw/> Restart</Button><Button type="button" variant="outline" size="icon" className="tool-mute bg-background/90 text-foreground hover:bg-background" aria-label={muted ? "Turn sound on" : "Mute"} title={muted ? "Turn sound on" : "Mute"} onClick={e => { e.stopPropagation(); forcedMute.current = false; applyMuted(!muted); }}>{muted ? <VolumeX/> : <Volume2/>}</Button></> : <div className="tool-video-pending"><Video aria-hidden="true"/><span>Video coming soon</span></div>}
            </div>
            <h3><span className="tool-bullet" aria-hidden="true"/><span>{tool.lines.map((line, i) => <span key={line} className={i === 2 ? "text-primary" : undefined}>{line}</span>)}</span></h3>
          </div>
        </article>)}
      </div>
      <nav className="tool-progress" aria-label="Wallet tools">
        <div>{WALLET_TOOLS.map((tool, index) => <Button key={tool.n} variant="ghost" size="icon" title={tool.label} aria-label={`Show ${tool.label}`} aria-current={phase === index ? "step" : undefined} onClick={() => move(index)}>{tool.n}</Button>)}</div>
        <Button variant="ghost" size="icon" title={phase === 3 ? "Continue to API access" : "Next tool"} aria-label={phase === 3 ? "Continue to API access" : "Next tool"} onClick={() => phase === 3 ? (gate.current?.pause(1200), document.getElementById("api-notice")?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" })) : move(phase + 1)}><ArrowDown/></Button>
      </nav>
    </div>
  </section>;
}