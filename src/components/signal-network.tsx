import { useEffect, useRef } from "react";
import { getProtocolAssembly, PROTOCOLS } from "@/lib/protocol-assembly";

// Perspective signal landscape: illustrative only, with no market-data requests.
export function SignalNetwork() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lanesCanvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    const lanesLayer = lanesCanvas.current;
    if (!element || !context || !lanesLayer) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tokens = getComputedStyle(document.documentElement);
    // Read theme colours once: getComputedStyle reads inside the frame loop force style recalculation.
    const palette = new Map<string, string>();
    const color = (name: string) => { let value = palette.get(name); if (value === undefined) { value = tokens.getPropertyValue(name).trim(); palette.set(name, value); } return value; };
    // The perspective lanes never move: they live on their own canvas, drawn once per resize,
    // so each animation frame only paints the small moving signals.
    let ratio = 1;
    let lastDraw = -Infinity;
    let width = 0;
    let height = 0;
    // Every lane and signal lies below 55% of the backdrop, so the animated canvas only covers
    // that band: about a third of the pixels to paint and upload each frame.
    let offset = 0;
    let frame = 0;
    let visible = true;
    const lanes = Array.from({ length: 35 }, (_, i) => (i - 17) / 9);
    const journey = element.closest<HTMLElement>(".horizon-journey");
    const strip = journey?.querySelector<HTMLElement>(".marquee");
    const targets = strip?.querySelectorAll<HTMLImageElement>(".marquee-item img");
    // Logos are pre-clipped into rounded sprites once, instead of clipping every frame.
    const sprites: (HTMLCanvasElement | null)[] = PROTOCOLS.map(() => null);
    const logos = PROTOCOLS.map(([, name], i) => {
      const image = new Image();
      image.src = `/protocols/${name}.png`;
      image.onload = () => {
        const sprite = document.createElement("canvas");
        sprite.width = sprite.height = 96;
        const paint = sprite.getContext("2d");
        if (paint) { paint.beginPath(); paint.roundRect(0, 0, 96, 96, 19); paint.clip(); paint.drawImage(image, 0, 0, 96, 96); sprites[i] = sprite; }
        restart();
      };
      return image;
    });
    const project = (lane: number, depth: number) => {
      const perspective = depth * depth;
      return { x: width * .5 + lane * width * .64 * perspective, y: height * .55 + perspective * height * .65 };
    };
    const render = (stamp: number) => {
      frame = 0;
      // Signals drift slowly, so ~30 frames per second looks identical and halves the paint work.
      if (!motion.matches && stamp - lastDraw < 30) { schedule(); return; }
      lastDraw = stamp;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, element.width, element.height);
      context.setTransform(ratio, 0, 0, ratio, 0, -offset * ratio);
      const time = motion.matches ? 0 : stamp / 1000;
      // One batch of layout reads per frame, before any drawing or style writes.
      const stripTop = strip?.getBoundingClientRect().top ?? height * 2;
      // Assembly only moves forward: scrolling back up keeps the strip complete (no reverse flight).
      const measured = getProtocolAssembly(stripTop, height, motion.matches);
      const assembly = window.scrollY < height * 0.25 ? measured : Math.max(measured, lastAssembly);
      const assembling = assembly > 0 && assembly < 1;
      const bounds = assembling ? lanesLayer.getBoundingClientRect() : null;
      const targetRects = assembling && targets ? Array.from(targets, (target) => target.getBoundingClientRect()) : [];
      if (strip && assembly !== lastAssembly) {
        lastAssembly = assembly;
        strip.style.setProperty("--protocol-assembly", `${assembly}`);
        strip.dataset['assembled'] = String(assembly === 1);
      }
      lanes.forEach((lane, i) => {
        for (let signal = 0; signal < 2; signal++) {
          const depth = .09 + ((time * .045 + i * .137 + signal * .5) % .91);
          const point = project(lane, depth);
          const tail = project(lane, Math.max(.02, depth - .035));
          context.globalAlpha = Math.min(.8, depth * .8);
          context.strokeStyle = i % 4 === 0 ? color("--gain") : color("--horizon-signal");
          context.lineWidth = .8 + depth;
          context.beginPath(); context.moveTo(tail.x, tail.y); context.lineTo(point.x, point.y); context.stroke();
          context.fillStyle = context.strokeStyle;
          const size = .8 + depth * 2;
          context.fillRect(point.x - size / 2, point.y - size / 2, size, size);
          if (i % 6 === 0 && depth > .52) {
            context.lineWidth = .6;
            context.strokeRect(point.x - 5 * depth, point.y - 5 * depth, 10 * depth, 10 * depth);
          }
        }
      });
      // Protocol marks share the signals' depth velocity and perspective.
      if (assembly < 1) logos.forEach((_, i) => {
        const image = sprites[i];
        if (!image) return;
        const lane = [-1.25, .85, -.5, 1.5, -.95, .35, 1.1, -.7, .6, -1.6, .2, 1.7][i] ?? 0;
        const cycle = .09 + ((time * .045 + i * .137) % .91);
        // While assembling, each mark keeps riding out of its lane toward the viewer, then lifts into its slot.
        const ride = Math.min(1, assembly / .6);
        const depth = cycle + (1 - cycle) * ride * ride * (3 - 2 * ride);
        const origin = project(lane, depth);
        const target = targetRects[i];
        const lift = Math.max(0, (assembly - .35) / .65);
        const blend = lift * lift * (3 - 2 * lift);
        const point = target && bounds ? {
          x: origin.x + (target.left + target.width / 2 - bounds.left - origin.x) * blend,
          y: origin.y + (target.top + target.height / 2 - bounds.top - origin.y) * blend,
        } : origin;
        const finalSize = target?.width || 40;
        const size = (12 + depth * depth * 44) * (1 - blend) + finalSize * blend;
        context.globalAlpha = Math.min(1, depth * 1.2 + assembly);
        context.drawImage(image, point.x - size / 2, point.y - size / 2, size, size);
      });
      context.globalAlpha = 1;
      if (!motion.matches) schedule();
    };
    const schedule = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render); };
    let lastAssembly = -1;
    // Scroll only needs a frame when the loop is idle (reduced motion); never draw inside the event itself.
    const restart = () => {
      if (frame || !visible || document.hidden) return;
      frame = requestAnimationFrame(render);
    };
    const drawLanes = () => {
      const lanesRatio = Math.min(window.devicePixelRatio, 2);
      lanesLayer.width = width * lanesRatio; lanesLayer.height = height * lanesRatio;
      const layer = lanesLayer.getContext("2d");
      if (!layer) return;
      layer.setTransform(lanesRatio, 0, 0, lanesRatio, 0, 0);
      // The canvas stays transparent: blue is confined to the perspective lanes.
      const road = layer.createLinearGradient(0, height * .55, 0, height);
      road.addColorStop(0, "transparent");
      road.addColorStop(.55, color("--horizon-line"));
      road.addColorStop(1, color("--horizon-road-glow"));
      layer.lineWidth = .7;
      layer.strokeStyle = road;
      layer.shadowColor = color("--horizon-road-glow");
      layer.shadowBlur = 5;
      lanes.forEach((lane) => {
        layer.beginPath();
        for (let step = 0; step <= 40; step++) {
          const point = project(lane, .06 + step / 40 * .94);
          if (step === 0) layer.moveTo(point.x, point.y); else layer.lineTo(point.x, point.y);
        }
        layer.stroke();
      });
    };
    const resize = () => {
      width = lanesLayer.clientWidth; height = lanesLayer.clientHeight;
      offset = height - element.clientHeight;
      // The moving signals are tiny and soft, so they do not need full Retina resolution.
      ratio = Math.min(window.devicePixelRatio, 1.25);
      element.width = width * ratio; element.height = element.clientHeight * ratio;
      drawLanes();
      cancelAnimationFrame(frame); frame = 0; lastDraw = -Infinity;
      restart();
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? false; if (!visible) { cancelAnimationFrame(frame); frame = 0; } restart(); });
    observer.observe(element);
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", restart, { passive: true });
    const onVisibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } restart(); };
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      logos.forEach((image) => { image.onload = null; });
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", restart);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", restart);
    };
  }, []);
  return <>
    <canvas ref={lanesCanvas} className="signal-network signal-lanes" aria-hidden="true" />
    <canvas ref={canvas} className="signal-network signal-motion" aria-hidden="true" />
  </>;
}
