import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NarratedWalletVideo } from "@/components/narrated-wallet-video";
import heroMp4 from "@/assets/hero-connected-voice.mp4.asset.json";
import heroWebm from "@/assets/hero-connected-voice.webm.asset.json";
import heroPoster from "@/assets/hero-connected-voice-poster.jpg.asset.json";
import heroMobileMp4 from "@/assets/hero-connected-voice-mobile.mp4.asset.json";
import heroMobileWebm from "@/assets/hero-connected-voice-mobile.webm.asset.json";
import recordingTiming from "@/lib/recording-timing.json";
const NARRATED_RECORDING = {
  mp4: heroMp4.url,
  webm: heroWebm.url,
  mobileMp4: heroMobileMp4.url,
  mobileWebm: heroMobileWebm.url,
  poster: heroPoster.url,
  endingStart: recordingTiming.hero.endingStart,
} as const;
import { createIntroScrollState, stepIntroScroll, type IntroScrollState } from "@/lib/forward-intro";
import { getFocusedVideoTransform, type VideoFocusGeometry } from "@/lib/video-focus";
import { SignalNetwork } from "@/components/signal-network";
import { ProtocolMarquee } from "@/components/protocol-marquee";
import { getOpeningProgress } from "@/lib/opening-progress";
import { createIntroAnimationDriver } from "@/lib/intro-animation-driver";
import { getProductFocus } from "@/lib/product-focus";
import { IntroBrand } from "@/components/intro-brand";
import { RastrozFaviconMark } from "@/components/rastroz-brand";

export function ScrollIntro() {
  const intro = useRef<HTMLElement>(null);
  const cta = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = intro.current;
    const button = cta.current;
    if (!section || !button) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const journey = section.closest<HTMLElement>(".horizon-journey");
    journey?.setAttribute("data-intro-live", "true");
    const started = performance.now();
    let scrollState: IntroScrollState | null = null;
    const scene = section.querySelector<HTMLElement>(".holo-sticky");
    const slot = section.querySelector<HTMLElement>(".intro-cta-slot");
    const product = section.querySelector<HTMLElement>(".holo-product");
    const title = section.querySelector<HTMLElement>(".intro-title-layer");
    const iface = section.querySelector<HTMLElement>(".integrated-interface");
    // Layout is measured only on resize; scroll frames then do pure arithmetic and style writes,
    // which avoids forced reflows (layout thrashing) on every scroll event.
    const recording = section.querySelector<HTMLElement>(".narrated-wallet-video");
    const player = recording?.querySelector("video");
    const composition = section.querySelector<HTMLElement>(".optical-composition");
    const mobile = window.matchMedia("(max-width: 767px)");
    let layout = { top: 0, distance: 1, height: 1, start: 0, end: 0 };
    let geometry: VideoFocusGeometry | null = null;
    let stale = true;
    const measure = () => {
      const height = scene?.offsetHeight ?? window.innerHeight;
      const top = section.getBoundingClientRect().top + window.scrollY;
      const start = Math.min(window.innerHeight * 0.73, window.innerHeight - button.offsetHeight - 32);
        // Phones: the live CTA sits right under the full-size recording instead of the screen bottom.
        if (slot && product) {
          const ctaGap = Math.round(Math.min(34, Math.max(18, window.innerHeight * 0.038)));
          slot.style.top = mobile.matches ? `${product.offsetTop + product.offsetHeight + ctaGap}px` : "";
        slot.style.bottom = mobile.matches ? "auto" : "";
      }
      const end = slot && scene && slot.offsetParent ? slot.offsetTop : start;
      layout = { top, distance: section.offsetHeight - height, height, start, end };
      // The recording keeps its final layout; the unfocused framing is a transform of it, so the
      // scroll handoff never re-lays-out the video (the main source of stutter).
      const aspect = player && player.videoHeight > 0 ? player.videoWidth / player.videoHeight : 16 / 9;
      geometry = iface && composition ? {
        width: iface.clientWidth, height: iface.clientHeight, aspect, mobile: mobile.matches,
        gap: composition.clientWidth < 1280 ? 32 : 48,
      } : null;
      stale = false;
    };
    const written = new Map<string, string>();
    const write = (target: HTMLElement, name: string, value: string) => {
      const key = (target === section ? "s" : target === button ? "b" : "j") + name;
      if (written.get(key) === value) return;
      written.set(key, value);
      target.style.setProperty(name, value);
    };
    const round = (value: number) => Math.round(value * 1000) / 1000;
    const update = () => {
      if (stale) measure();
      const opening = getOpeningProgress(performance.now() - started, motion.matches);
      write(section, "--opening-shift", `${round(opening.shift)}svh`);
      write(section, "--opening-blur", `${round(opening.blur)}px`);
      write(section, "--opening-scene", `${round(opening.scene)}`);
      if (journey) write(journey, "--opening-scene", `${round(opening.scene)}`);
      const { top, distance, height, start, end } = layout;
      const scroll = motion.matches ? distance : window.scrollY - top;
      const step = stepIntroScroll(scrollState ?? createIntroScrollState(scroll), scroll, distance, height);
      scrollState = step.state;
      const state = step.view;
      // Upward return: the presentation slides down with the page while the title slides in above.
      const pan = motion.matches ? 0 : step.pan;
      write(section, "--return-y", `${Math.round(pan * height)}px`);
      write(section, "--return-title-y", `${step.returning && !motion.matches ? Math.round((pan - 1) * height) : 0}px`);
      if (step.arrived) section.dataset["returnArrival"] = "true";
      else if (state.progress > 0 && section.dataset["returnArrival"]) delete section.dataset["returnArrival"];
      // Phones keep the arrival layout: the recording does not move up to full width.
      const focus = mobile.matches ? { focus: 0, ready: true } : getProductFocus(state.progress);
      write(section, "--product-focus", `${round(focus.focus)}`);
      if (recording) {
        const transform = motion.matches || !geometry || mobile.matches ? "none" : getFocusedVideoTransform(geometry, focus.focus);
        if (recording.style.transform !== transform) recording.style.transform = transform;
      }
      const ready = String(motion.matches || state.content >= 0.5);
      if (iface && iface.dataset["presentationReady"] !== ready) iface.dataset["presentationReady"] = ready;
      const ctaProgress = mobile.matches ? state.mobileCta : state.cta;
      write(button, "--cta-y", `${Math.round(start + (end - start) * ctaProgress)}px`);
      write(section, "--intro-opacity", `${round(state.titleOpacity)}`);
      write(section, "--intro-scale", `${round(1 + state.progress * 0.06)}`);
      write(section, "--shell-opacity", `${round(state.shell)}`);
      write(section, "--content-opacity", `${round(state.content)}`);
      write(section, "--facts-opacity", `${round(state.facts)}`);
      write(section, "--cta-reveal", `${round(state.shell)}`);
      write(section, "--window-scale", `${round(0.93 + state.shell * 0.07)}`);
      const productInert = !motion.matches && state.content < 0.5;
      if (product && product.inert !== productInert) product.inert = productInert;
      const titleInert = !motion.matches && state.titleOpacity === 0;
      if (title && title.inert !== titleInert) title.inert = titleInert;
      return !opening.done;
    };
    const driver = createIntroAnimationDriver(update, {
      request: (callback) => requestAnimationFrame(callback),
      cancel: (id) => cancelAnimationFrame(id),
    });
    const refresh = () => driver.refresh();
    const visible = () => { if (!document.hidden) refresh(); };
    let resizeFrame = 0;
    // Deferring resize work to the next frame prevents ResizeObserver feedback loops.
    const remeasure = () => {
      stale = true;
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(refresh);
    };
    const observer = new ResizeObserver(remeasure);
    observer.observe(section);
    if (scene) observer.observe(scene);
    if (iface) observer.observe(iface);
    player?.addEventListener("loadedmetadata", remeasure);
    // Scroll events are coalesced into one update per frame.
    let scrollFrame = 0;
    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; refresh(); });
    };
    refresh();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", remeasure);
    window.addEventListener("pageshow", remeasure);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visible);
    motion.addEventListener("change", refresh);
    return () => {
      driver.stop();
      journey?.removeAttribute("data-intro-live");
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(scrollFrame);
      player?.removeEventListener("loadedmetadata", remeasure);
      if (recording) recording.style.transform = "";
      window.removeEventListener("resize", remeasure);
      cancelAnimationFrame(resizeFrame);
      window.removeEventListener("pageshow", remeasure);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", visible);
      motion.removeEventListener("change", refresh);
    };
  }, []);

  return (
    <>
      <div className="horizon-journey">
      <div className="horizon-backdrop"><SignalNetwork /></div>
      <section ref={intro} className="scroll-intro holo-intro panoramic-intro horizon-intro optical-product-intro editorial-product-intro" aria-labelledby="intro-title">
        <div className="holo-sticky">
          <IntroBrand />
          <div className="horizon-livestream"><i aria-hidden="true" /> Livestream from Solana blockchain</div>
          <div className="intro-title-layer">
            <div className="intro-title-lockup">
            <RastrozFaviconMark className="intro-title-mark" />
            <h1 id="intro-title" className="intro-headline" aria-label="Track the most profitable wallets in memecoin trading.">
              {["Track the most", "profitable wallets", "in memecoin trading."].map((line, index) => {
                const content = line;
                return index === 1 ? <em key={line} className="headline-line" aria-hidden="true">{content}</em> : <span key={line} className="headline-line" aria-hidden="true">{content}</span>;
              })}
            </h1>
            </div>
          </div>
          <div className="holo-product optical-product">
            <div className="holo-heading"><span>RASTROZ / WALLET INTELLIGENCE</span><span className="product-live"><i /> SOLANA · LIVE · FREE</span></div>
            <div className="holo-composition integrated-composition optical-composition">
              <div className="holo-copy">
                <span className="ef-tag"><b>BEYOND THE LEADERBOARD</b></span>
                <h2>We classify for you <em>all wallets trading memecoins.</em></h2>
                <div className="holo-glass">
                  <ul className="product-benefits">
                    <li>Analyze top-performing wallets by PnL, win rate, consistency, trading activity, and more</li>
                    <li>Get real time alerts and tools to understand how each wallet trades.</li>
                  </ul>
                </div>
              </div>
              <div className="holo-video integrated-interface" aria-label="Rastroz narrated product presentation">
                <NarratedWalletVideo recording={NARRATED_RECORDING} />
              </div>
            </div>
          </div>
          <div className="intro-cta-slot" aria-hidden="true" />
          <div ref={cta} className="persistent-live-dock">
            <div className="live-dock-copy"><RastrozFaviconMark className="live-dock-brand" /><div><h3>The wallets are moving right now.</h3><p>Every second you read, top wallets are entering positions. Watch them live.</p></div></div>
            <Button type="button" size="lg" className="persistent-live-cta">See live movements <ArrowUpRight aria-hidden="true" /></Button>
          </div>
        </div>
      </section>
      <div className="intro-evidence">
        <ProtocolMarquee />
      </div>
      </div>
    </>
  );
}