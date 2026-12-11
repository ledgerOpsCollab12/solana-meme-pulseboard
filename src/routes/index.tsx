import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Code2, Menu, MessageSquare, Sparkles, X } from "lucide-react";
import { RequestForm } from "@/components/request-form";
import { PROGRAM_URL } from "@/lib/request-schema";
import { ProblemBillboard } from "@/components/problem-billboard";
import { EditorialSolutions } from "@/components/editorial-solutions";
import { ScrollIntro } from "@/components/scroll-intro";
import { Button } from "@/components/ui/button";
import { RastrozFaviconMark, RastrozLogo } from "@/components/rastroz-brand";

import { SiteFooter } from "@/components/site-footer";
import { UpcomingPage } from "@/components/upcoming/upcoming-page";
import filterVideo from "@/assets/filter-connected-voice.mp4.asset.json";
import botVideo from "@/assets/bot-connected-voice.mp4.asset.json";
import alertsVideo from "@/assets/alerts-connected-voice.mp4.asset.json";
import tokensVideo from "@/assets/tokens-connected-voice.mp4.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rastroz — Memecoin wallet tracker" },
      { name: "description", content: "A leaderboard of the highest-PnL wallets isn’t enough. Rastroz gives you insights and tools to segment wallets by consistency and behavior, so you can build a realistic strategy — free." },
      { property: "og:title", content: "Rastroz — Memecoin wallet tracker" },
      { property: "og:description", content: "Most top wallets aren’t consistent, are bots you can’t keep up with, or fake volume. Get insights and tools to build a realistic strategy with limited resources." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Manrope:wght@400;500;600&family=Space+Grotesk:wght@400;600;700&display=swap" },
    ],
  }),
  component: Index,
});

const PROBLEMS = [
  {
    n: "01",
    left: <>Every Solana trade. Every top wallet. <em>Proven on-chain.</em></>,
    short: "Not a simple leaderboard",
    compare: [
      { label: "Traditional leaderboards", tone: "muted" as const, text: "Traditional leaderboards only show wallets that meet their entry rules. Many are there to get noticed and promote tokens, and their PnL usually comes from one lucky hit." },
      { label: "Our leaderboard", tone: "accent" as const, text: "We analyze every active wallet on Solana and rank them by quality and PnL. No entry rules, no self-promotion: just who actually wins." },
    ],
  },
  {
    n: "02",
    left: <>Proof of <em>PnL.</em></>,
    short: "Proof of PnL",
    description: "Verify the PnL and other wallet metric by checking the transactions on Solscan.",
  },
  {
    n: "03",
    left: <>Know if it’s a whale, a bot, or fake volume <em>before you copy.</em></>,
    short: "Behavior",
    description: <>Knowing how to follow a profitable account is what matters. Choosing the wrong moment to follow one — entering late or failing to sell in time — can cost you money even when you're copying a winning account.<br/><br/>With our data, monitor their movements to define your entry, exit and risk rules before you copy a single move.</>,
  },
  {
    n: "04",
    left: <>Other trackers say it.<br/><em>We pull every trade straight from the chain.</em></>,
    short: "differentiators from other wallet trackers",
    description: "Solana wallet trackers already exist, but none have the logic to track memecoin wallets correctly. Ours is the first tool designed specifically for this market.",
  },
];

function OriginalCtaStrip({ idx, title, text, href = PROGRAM_URL, label = "Open the live tracker", external = true }: { idx: string; title: string; text: string; href?: string; label?: string; external?: boolean }) {
  return <aside className="ef-card ef-strip">{idx === "CTA/05" ? <RastrozFaviconMark className="cta-brand-mark" /> : <span className="ef-strip-idx">{idx}</span>}<div><h3>{title}</h3><p>{text}</p></div><Button asChild className="ef-btn"><a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{label} <ArrowUpRight /></a></Button></aside>;
}

function Index() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [navStuck, setNavStuck] = useState(false);
  const navSentinel = useRef<HTMLDivElement>(null);
  // The iPhone cover above the menu exists only while the menu is pinned to the top;
  // otherwise it would paint over the first video as the menu scrolls up.
  useEffect(() => {
    const sentinel = navSentinel.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry) setNavStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0); });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <main className="landing-main mx-auto max-w-[1360px] px-5 lg:px-10">
      <ScrollIntro />
      <div ref={navSentinel} className="site-nav-sentinel" aria-hidden="true" />
      <nav className="site-nav" aria-label="Main navigation" data-open={menuOpen} data-stuck={navStuck}>
        <div className="site-nav-bar">
          <a href="#" className="site-brand" aria-label="Rastroz home"><span className="site-brand-full"><RastrozLogo /></span><RastrozFaviconMark className="site-brand-mobile" /></a>
          <Button asChild className="nav-tracker site-nav-quick"><a href={PROGRAM_URL} target="_blank" rel="noopener noreferrer">Open the live tracker <ArrowUpRight /></a></Button>
          <Button type="button" variant="outline" size="icon" className="site-nav-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="site-nav-actions" onClick={() => setMenuOpen(o => !o)}>{menuOpen ? <X /> : <Menu />}</Button>
        </div>
        <div id="site-nav-actions" className="site-nav-actions" onClick={e => { if ((e.target as HTMLElement).closest("a")) setMenuOpen(false); }}>
          <Button asChild variant="outline"><a href="#decoding"><MessageSquare /> Decoding memecoin market for you</a></Button>
          <div className="tracker-access">
            <Button asChild className="nav-tracker"><a href={PROGRAM_URL} target="_blank" rel="noopener noreferrer">Open the live tracker <ArrowUpRight /></a></Button>
            <Button asChild variant="outline"><a href="#upcoming-features">Upcoming features <Sparkles /></a></Button>
          </div>
          <Button asChild variant="outline"><a href="#api-access"><Sparkles /> Request a tailored feature</a></Button>
          <Button asChild variant="outline"><a href="#api-access"><Code2 /> API access</a></Button>
        </div>
      </nav>

      <div className="ed-home-story">
        <ProblemBillboard problems={PROBLEMS} />
        <div className="original-cta-position"><OriginalCtaStrip idx="CTA/02" title="Stop copying blind." text="Filter wallets by consistency, win rate and behavior before you follow a single trade." /></div>
        <EditorialSolutions videoUrls={[filterVideo.url, alertsVideo.url, tokensVideo.url, botVideo.url]} />
        <div className="original-cta-position"><OriginalCtaStrip idx="CTA/03" title="Get the alerts before the pump." text="Add profitable wallets to your panel and see every move as it happens." label="Start tracking free" /></div>
        <aside id="api-notice" className="api-notice" aria-labelledby="api-notice-title">
          <div><p className="up-eyebrow">API & CUSTOM SOLUTIONS</p><h2 id="api-notice-title">Blockchain data<br/><em>on your terms.</em></h2><p>Direct blockchain data. The latency you need.<br/>API access, simple queries, and custom tools.</p></div>
          <Button asChild size="lg"><a href="#api-access">Request API access <ArrowUpRight/></a></Button>
        </aside>

      <UpcomingPage embedded />

      <section id="api-access" className="ed-contact" aria-labelledby="api-title">
        <div><p className="up-eyebrow">BUILD / API & CUSTOM</p><h2 id="api-title">Blockchain data<br/><em>on your terms.</em></h2><p className="mt-5 text-base leading-relaxed text-muted-foreground">We provide real-time API access tailored to your needs. Whether you're building low-latency trading tools or need specific wallet and token data, we've got you covered. You can also request custom features built for your use case, and we'll work with you to find the best pricing.</p></div>
        <RequestForm kind="api" />
      </section>
      <section id="decoding" className="ed-contact" aria-labelledby="decoding-title">
        <div><p className="up-eyebrow">COMMUNITY</p><h2 id="decoding-title">Decoding memecoin<br/><em>market for you.</em></h2><p className="mt-5 text-base leading-relaxed text-muted-foreground">Most traders don't have the infrastructure to analyze wallet and token data the way they want. We're changing that by letting our community shape what we build. Every month, we'll develop a new feature based on your suggestions. Submit your ideas, and we'll select the best or most requested one. The winning feature will be announced here and shared with you by email.</p></div>
        <RequestForm kind="recommendation" />
      </section>

      <div className="original-cta-position"><OriginalCtaStrip idx="CTA/05" title="Still reading? The wallets aren’t." text="Free, real-time, on Solana." /></div>

      </div>
      <SiteFooter />
    </main>
  );
}
