import type { Metadata } from "next";
import Link from "next/link";
import { ModeToggle } from "@/features/theme/mode-toggle.tsx";
import { SiteIcon } from "@/components/site-icon";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, shareTags } from "@/lib/site";

const TITLE = `${SITE_NAME}: Host a Game Night with Phone Buzzers`;

export const metadata: Metadata = shareTags("/", TITLE, SITE_DESCRIPTION);

const faqs = [
  ["What do we need to play?", "A moderator's phone, one phone per team, and a laptop connected to a TV or projector for the shared board."],
  ["Can I bring my own questions?", "Yes. Open Question packs from the host screen to write and save your own questions, answers, and survey counts."],
  ["How do teams join?", "Scan the QR code on the lobby screen or enter its room code. Then claim an available team slot."],
  ["Who controls the game?", "The moderator reads questions, judges spoken answers, reveals the board, and runs the rounds from a separate private screen."],
];

// Structured data so search engines understand the app and can show the FAQ.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL.href,
      description: SITE_DESCRIPTION,
      applicationCategory: "GameApplication",
      operatingSystem: "Any (runs in the browser)",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ],
};

const steps = [
  ["01", "Set the stage", "Pick a question pack or write your own. Create a room and get ready to host.", "game"],
  ["02", "Bring your teams", "Share the room code. Each team joins with one phone to use as its buzzer.", "share"],
  ["03", "Run the showdown", "Read the questions, judge spoken answers, and reveal the board on your big screen.", "play"],
  ["04", "Find your champions", "Bank points through the rounds, then take on the Fast Money finale.", "trophy"],
];
const devices = [
  ["Moderator", "Your game, your call.", "Create the room, read questions, and judge answers from your phone.", "game"],
  ["Team phones", "Ready. Set. Buzz.", "One phone for each team. Scan the QR code and get your thumb ready.", "phone"],
  ["The big screen", "Every reveal, together.", "Connect a laptop to your TV or projector and open the shared display.", "screen"],
];
export default function Home() {
  return (
    <main className="landing">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="surface-dark home-hero">
        <nav className="home-nav" aria-label="Main navigation">
          <Link href="/" className="home-brand">Family Feud<span aria-hidden="true">.</span></Link>
          <div className="flex items-center gap-3">
            <ModeToggle className="mode-toggle-stage" />
            <Link href="/join" className="btn-secondary">Join a game</Link>
            <Link href="/host" className="btn-accent">Host a game</Link>
          </div>
        </nav>
        <header className="hero-content">
          <span className="hero-badge">Two teams. One unforgettable showdown.</span>
          <h1>Your people.<br /><span>Your Family Feud.</span></h1>
          <p className="hero-subtitle">Turn your next get-together into game night.</p>
          <p className="hero-description">Guess what 100 people said. Bring your teams, grab your phone buzzers, and put the big board on screen. You call the shots.</p>
          <Link href="/host" className="btn-accent hero-cta"><SiteIcon name="play" /> Host a game</Link>
          <p className="hero-footnote">Already have a room code? <Link href="/join">Join your team <SiteIcon name="arrow" /></Link></p>
        </header>
      </div>
      <section className="home-section" aria-labelledby="steps-heading">
        <h2 id="steps-heading">From room code to rivalry</h2>
        <p className="section-intro">A few simple steps. A whole room in on the fun.</p>
        <div className="steps-grid">
          {steps.map(([number, title, body, icon], i) => (
            <article className="step" key={title}>
              <div className={`step-icon accent-${i}`} aria-hidden="true"><SiteIcon name={icon} /></div>
              <span className="step-number">{number}</span>
              <h3>{title}</h3><p>{body}</p>
            </article>
          ))}
        </div>
        <Link href="/host" className="btn-primary section-cta">Let&apos;s get a game going <SiteIcon name="arrow" /></Link>
      </section>
      <section className="home-section device-section" aria-labelledby="devices-heading">
        <h2 id="devices-heading">One room. Everyone plays a part.</h2>
        <p className="section-intro">Everything you need is already in your hands.</p>
        <div className="devices-grid">
          {devices.map(([label, title, body, icon]) => (
            <article className="device-card" key={label}>
              <span className="device-icon" aria-hidden="true"><SiteIcon name={icon} /></span>
              <span className="device-label">{label}</span>
              <h3>{title}</h3><p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="home-section home-guide" aria-labelledby="guide-heading">
        <h2 id="guide-heading">Big guesses. Bigger reactions.</h2>
        <p>Two teams compete to uncover the most popular survey answers. Win the face-off, choose to play or pass, and work your way down the board. Three strikes give the other team a chance to steal.</p>
        <p>Later rounds raise the stakes with double and triple points. The winning team takes on Fast Money: two players, five questions, and a race against the clock.</p>
        <Link href="/how-to-play" className="btn-secondary">Explore the game rules <SiteIcon name="arrow" /></Link>
      </section>
      <section className="home-section home-faq" aria-labelledby="faq-heading">
        <h2 id="faq-heading">Before the first buzzer</h2>
        {faqs.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}
      </section>
      <footer className="home-footer"><Link href="/" className="home-brand">Family Feud.</Link><Link href="/host">Host a game</Link><Link href="/join">Join a team</Link><Link href="/how-to-play">How to play</Link></footer>
    </main>
  );
}
