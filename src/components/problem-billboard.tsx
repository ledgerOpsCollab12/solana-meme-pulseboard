import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowRightLeft, Wallet, Box, ChartNoAxesCombined, Bot, Layers, Crosshair } from "lucide-react";
import { RastrozMark } from "@/components/rastroz-brand";
import { Button } from "@/components/ui/button";
import { getBillboardOffset, getBillboardStage } from "@/lib/billboard-progress";
import { registerStageSection } from "@/lib/stage-scroll";

type Problem = {
  n: string;
  short: string;
  left?: ReactNode;
  big?: boolean;
  subtitle?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  description?: ReactNode;
  compare?: { label: string; text: string; tone: "muted" | "accent" }[];
};

const problemIcons = [Crosshair, ChartNoAxesCombined, Bot, Layers];
function ProblemHeading({ index, children }: { index: number; children: ReactNode }) {
  const Icon = problemIcons[index] ?? Layers;
  return <div className="pb-identity">
    <div className="pb-tech-frame" aria-hidden="true"><svg viewBox="0 0 340 104" preserveAspectRatio="none"><path d="M4 102V24L26 4H320Q336 4 336 22V82" /></svg><div className="pb-tech-icons">{index === 0 ? <><ArrowRightLeft /><Wallet /><Box /></> : <Icon />}</div></div>
    <div className="pb-title-lockup"><RastrozMark /><h2>{children}</h2></div>
  </div>;
}

export function ProblemBillboard({ problems }: { problems: Problem[] }) {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  const glide = useRef<((top: number) => void) | null>(null);
  const navHeight = () => document.querySelector<HTMLElement>(".site-nav")?.offsetHeight ?? 100;
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReduced(motion.matches);
    syncMotion();
    motion.addEventListener("change", syncMotion);
    const measure = () => {
      const scene = element.querySelector<HTMLElement>(".pb-scene");
      if (!scene) return null;
      const top = window.scrollY + element.getBoundingClientRect().top - navHeight();
      return { top, distance: element.offsetHeight - scene.offsetHeight };
    };
    // Gestures glide one slide at a time through the shared stepper (same feel as the tools).
    const stepper = registerStageSection(() => {
      const box = measure();
      if (!box) return null;
      return { offsets: problems.map((_, index) => box.top + getBillboardOffset(index, box.distance, problems.length)), end: box.top + box.distance };
    });
    glide.current = stepper.glideTo;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = measure();
      if (!box) return;
      setActive(getBillboardStage(window.scrollY - box.top, box.distance, problems.length));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => { stepper.unregister(); cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); motion.removeEventListener("change", syncMotion); };
  }, [problems]);

  const move = (stage: number) => {
    const element = section.current;
    const scene = element?.querySelector<HTMLElement>(".pb-scene");
    if (!element || !scene) return;
    glide.current?.(window.scrollY + element.getBoundingClientRect().top - navHeight() + getBillboardOffset(stage, element.offsetHeight - scene.offsetHeight, problems.length));
  };

  const current = problems[active] ?? problems[0];
  // A slide without its own left title gives the whole stage to its text.
  const wide = !reduced && !current?.left;

  return (
    <section ref={section} className="pb-journey" aria-label="Wallet intelligence — the problem">
      <div className="pb-scene">
        <div className={"pb-main" + (wide ? " pb-main--wide" : "")}>
          {!reduced && !wide ? (
            <div className={"pb-heading" + (!reduced && current?.big ? " pb-heading--big" : "")}>
              {reduced ? null : <ProblemHeading key={active} index={active}>{current?.left}</ProblemHeading>}
              {reduced || !current?.subtitle ? null : <p>{current.subtitle}</p>}
            </div>
          ) : null}
          <div className="pb-problems">
            {problems.map((problem, index) => (
              <article key={problem.n} hidden={!reduced && index !== active}>
                <p className="up-eyebrow">{problem.n} / 04</p>
                {reduced && problem.left ? <ProblemHeading index={index}>{problem.left}</ProblemHeading> : null}
                {reduced && problem.subtitle ? <p className="pb-static-subtitle">{problem.subtitle}</p> : null}
                {problem.title ? <h3>{problem.title}</h3> : null}
                {problem.lead ? <p className="pb-lead">{problem.lead}</p> : null}
                {problem.compare ? (
                  <div className="pb-compare">
                    {problem.compare.map((block) => (
                      <div key={block.label} className={"pb-compare-block is-" + block.tone}>
                        <p className="pb-compare-label">{block.label}</p>
                        <p>{block.text}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
                {problem.description ? <p className="pb-desc">{problem.description}</p> : null}
              </article>
            ))}
          </div>
        </div>
        <nav className="pb-tabs" aria-label="Problems">
          {problems.map((problem, index) => {
            const Icon = problemIcons[index] ?? Layers;
            return (
            <Button key={problem.n} variant="ghost" aria-current={index === active ? "step" : undefined} onClick={() => move(index)}>
              <span className="pb-tab-index"><Icon aria-hidden="true" />{problem.n}</span><strong>{problem.short}</strong>
            </Button>
          ); })}
        </nav>
        <div className="pb-foot"><span>FOUR PROBLEMS · ONE AT A TIME</span><span>SCROLL TO CONTINUE <ArrowDown aria-hidden="true" /></span></div>
      </div>
    </section>
  );
}
