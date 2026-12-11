import { useEffect, useRef } from "react";
import { getProtocolAssembly, getRoadProtocolMarks, PROTOCOLS } from "@/lib/protocol-assembly";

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
    let frameInterval = 30;
    let width = 0;
    let height = 0;
    let stripDocumentTop = Infinity;
    let assemblyMeasured = false;
    let assemblyOrigin = { left: 0, top: 0 };
    let assemblySlots: { left: number; top: number; height: number }[] = [];
    // Every lane and signal lies below 55% of the backdrop, so the animated canvas only covers
    // that band: about a third of the pixels to paint and upload each frame.
    let offset = 0;
    let frame = 0;
    let visible = true;
    const lanes = Array.from({ length: 35 }, (_, i) => (i - 17) / 9);
    const journey = element.closest<HTMLElement>(".horizon-journey");
    const strip = journey?.querySelector<HTMLElement>(".marquee");
    const items = strip?.querySelectorAll<HTMLElement>(".marquee-item");
    const images = strip ? Array.from(strip.querySelectorAll<HTMLImageElement>(".marquee-item img")) : null;
    let frozenTime = 0;
    let roadTimeOffset = 0;
    let flying = false;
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
      if (!motion.matches && stamp - lastDraw < frameInterval) { schedule(); return; }
      lastDraw = stamp;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, element.width, element.height);
      context.setTransform(ratio, 0, 0, ratio, 0, -offset * ratio);
      const time = motion.matches ? 0 : stamp / 1000;
      // Scroll frames use cached geometry; repeated layout reads here used to interrupt video decode.
      const stripTop = strip ? stripDocumentTop - window.scrollY : height * 2;
      // The same scroll position drives both directions: icons leave the strip on upward return.
      const assembly = getProtocolAssembly(stripTop, height, motion.matches);
      if (assembly === 0 && lastAssembly > 0) roadTimeOffset = time - frozenTime;
      const assembling = assembly > 0 && assembly < 1;
      if (assembling && !assemblyMeasured) {
        const bounds = lanesLayer.getBoundingClientRect();
        assemblyOrigin = { left: bounds.left, top: bounds.top };
        assemblySlots = items ? Array.from(items, (item) => { const rect = item.getBoundingClientRect(); return { left: rect.left, top: rect.top + window.scrollY, height: rect.height }; }) : [];
        assemblyMeasured = true;
      } else if (!assembling) assemblyMeasured = false;
      const itemRects = assembling ? assemblySlots : [];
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
      // Protocol marks ride the road (60% larger) until the strip arrives; then the strip's own
      // images take off from each mark's road position and settle straight into their slots.
      if (assembly <= 0) frozenTime = time - roadTimeOffset;
      const roadTime = frozenTime;
      const roadMarks = getRoadProtocolMarks(roadTime, width, height);
      const roadPoint = (i: number) => {
        const mark = roadMarks[i];
        if (!mark) return { point: { x: 0, y: 0 }, size: 0, opacity: 0 };
        return { point: { x: mark.x, y: mark.y }, size: mark.size, opacity: mark.opacity };
      };
      if (assembly <= 0) logos.forEach((_, i) => {
        const image = sprites[i];
        if (!image) return;
        const { point, size, opacity } = roadPoint(i);
        if (opacity <= 0) return;
        context.globalAlpha = opacity;
        context.drawImage(image, point.x - size / 2, point.y - size / 2, size, size);
      });
      if (images && items && (assembling || flying)) {
        flying = assembling;
        const backdrop = assemblyOrigin;
        const eased = assembly * assembly * (3 - 2 * assembly);
        images.forEach((img, i) => {
          if (!assembling) { img.style.transform = ""; return; }
          const slot = itemRects[i];
          if (!slot || i >= PROTOCOLS.length) return;
          const { point, size } = roadPoint(i);
          const cx = slot.left + 20, cy = slot.top - window.scrollY + slot.height / 2;
          const dx = (backdrop.left + point.x - cx) * (1 - eased);
          const dy = (backdrop.top + point.y - cy) * (1 - eased);
          const scale = (size / 40) * (1 - eased) + eased;
          img.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        });
      }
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
      frameInterval = window.matchMedia("(max-width: 767px)").matches ? 42 : 30;
      stripDocumentTop = strip ? strip.getBoundingClientRect().top + window.scrollY : Infinity;
      assemblyMeasured = false;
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
