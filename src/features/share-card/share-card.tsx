import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

// The link-preview cards for WhatsApp, X, Facebook, Slack and friends. Every
// screen worth sharing has its own opengraph-image.tsx that calls
// renderShareCard with its words and one of the pictures below, so all the
// cards share one layout: the PartyDeck mark, a headline, a picture.
//
// Images can't read theme tokens, so the colours are Midnight & Mint's (the
// default look) as fixed hex values, copied from globals.css.

export const SHARE_CARD_SIZE = { width: 1200, height: 630 };
export const SHARE_CARD_TYPE = "image/png";

const C = {
  stage: "#221a40",
  stageDeep: "#17122b",
  stageRaised: "#33295c",
  mint: "#22c793",
  mintEdge: "#13926b",
  onMint: "#08231a",
  orange: "#ff9a52",
  coral: "#cf3a40",
  coralEdge: "#9c262b",
  blue: "#2f6fe4",
  blueEdge: "#1f4fae",
  sun: "#ffc53d",
  grape: "#8b4fc4",
  green: "#1f9d63",
  white: "#ffffff",
} as const;

/**
 * The display font (Fredoka Bold, SIL Open Font License), in public/ so it
 * ships with the build.
 *
 * Read inside a cached function, never at module load: Next imports these
 * modules at runtime to build every page's metadata, and a failed top-level
 * read once crashed every room page. A missing file falls back to the
 * built-in font instead of failing.
 */
async function loadFont(): Promise<ArrayBuffer | null> {
  "use cache";
  cacheLife("max");
  try {
    const bytes = await readFile(join(process.cwd(), "public/fonts/Fredoka-Bold.ttf"));
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  } catch {
    return null;
  }
}

export type ShareArt = { kind: "deck" } | { kind: "board" } | { kind: "steps" } | { kind: "code"; code?: string; caption?: string } | { kind: "buzzer" } | { kind: "tv" } | { kind: "games" };

interface ShareCardProps {
  /** Small line above the headline. */
  eyebrow: string;
  title: string;
  /** The orange line under the headline. */
  tagline?: string;
  body?: string;
  art: ShareArt;
}

export async function renderShareCard({ eyebrow, title, tagline, body, art }: ShareCardProps) {
  const font = await loadFont();
  // Long headlines step down so they never run into the picture.
  const titleSize = title.length > 22 ? 72 : title.length > 14 ? 88 : 104;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: "0 72px",
          gap: 56,
          color: C.white,
          fontFamily: font ? "Fredoka" : undefined,
          backgroundColor: C.stage,
          backgroundImage: "radial-gradient(circle at 80% 18%, #3a2d6b 0%, transparent 55%), radial-gradient(circle at 8% 100%, #16352f 0%, transparent 50%)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 32, fontWeight: 700 }}>
            <Mark size={56} />
            PartyDeck
          </div>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, opacity: 0.8, marginTop: 30 }}>{eyebrow}</div>
          <div style={{ display: "flex", fontSize: titleSize, fontWeight: 800, lineHeight: 1.02, marginTop: 12, letterSpacing: -2 }}>{title}</div>
          {tagline && <div style={{ display: "flex", fontSize: 42, fontWeight: 700, color: C.orange, marginTop: 10 }}>{tagline}</div>}
          {body && <div style={{ display: "flex", fontSize: 27, marginTop: 24, lineHeight: 1.4, maxWidth: 580, opacity: 0.92 }}>{body}</div>}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 380 }}>
          <Art art={art} />
        </div>
      </div>
    ),
    { ...SHARE_CARD_SIZE, fonts: font ? [{ name: "Fredoka", data: font, weight: 700, style: "normal" }] : undefined },
  );
}

/** The PartyDeck mark (features/marketing/partydeck-logo.tsx). */
function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <rect x="6" y="9" width="17" height="24" rx="4" transform="rotate(-16 14 21)" fill={C.blue} />
      <rect x="17" y="9" width="17" height="24" rx="4" transform="rotate(16 26 21)" fill={C.orange} />
      <rect x="11.5" y="6" width="17" height="24" rx="4" fill={C.mint} />
      <path d="m20 12.5 1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5Z" fill={C.onMint} />
    </svg>
  );
}

function Art({ art }: { art: ShareArt }) {
  switch (art.kind) {
    case "deck":
      return <Mark size={360} />;
    case "board":
      return <SurveyBoard />;
    case "steps":
      return <Steps />;
    case "code":
      return <CodeTiles code={art.code} caption={art.caption} />;
    case "buzzer":
      return <Buzzer />;
    case "tv":
      return <Tv />;
    case "games":
      return <GameGrid />;
  }
}

/** A raised tile, the board's basic piece. */
function Piece({ bg, edge, color = C.white, children, style }: { bg: string; edge: string; color?: string; children?: ReactNode; style?: React.CSSProperties }) {
  return <div style={{ display: "flex", alignItems: "center", borderRadius: 16, background: bg, color, boxShadow: `0 6px 0 ${edge}`, ...style }}>{children}</div>;
}

function SurveyBoard() {
  const rows: [string, string][] = [
    ["1", "38"],
    ["2", "?"],
    ["3", "?"],
    ["4", "?"],
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, width: 360 }}>
      {rows.map(([n, pts], i) => (
        <Piece key={n} bg={i === 0 ? C.mint : C.stageRaised} edge={i === 0 ? C.mintEdge : C.stageDeep} color={i === 0 ? C.onMint : C.white} style={{ justifyContent: "space-between", height: 80, padding: "0 26px", fontSize: 40, fontWeight: 800 }}>
          <span>{n}</span>
          <span>{pts}</span>
        </Piece>
      ))}
    </div>
  );
}

function Steps() {
  const steps = ["Open a room", "Guests scan in", "Run the show"];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, width: 370 }}>
      {steps.map((label, i) => (
        <Piece key={label} bg={C.stageRaised} edge={C.stageDeep} style={{ gap: 18, height: 92, padding: "0 22px", fontSize: 32, fontWeight: 700 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 56, height: 56, borderRadius: 999, background: C.mint, color: C.onMint, fontSize: 32 }}>{String(i + 1)}</div>
          <span>{label}</span>
        </Piece>
      ))}
    </div>
  );
}

function CodeTiles({ code, caption }: { code?: string; caption?: string }) {
  const letters = (code ?? "").padEnd(5, " ").slice(0, 5).split("");
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
      <div style={{ display: "flex", gap: 10 }}>
        {letters.map((ch, i) => (
          <Piece key={i} bg={code ? C.white : C.stageRaised} edge={code ? "#c9c3e0" : C.stageDeep} color={C.stage} style={{ justifyContent: "center", width: 66, height: 88, fontSize: 52, fontWeight: 800 }}>
            {code ? ch : ""}
          </Piece>
        ))}
      </div>
      {caption && <div style={{ display: "flex", fontSize: 26, fontWeight: 700, opacity: 0.8 }}>{caption}</div>}
    </div>
  );
}

function Buzzer() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 340, height: 340, borderRadius: 999, background: C.coral, boxShadow: `0 14px 0 ${C.coralEdge}` }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 260,
          height: 260,
          borderRadius: 999,
          background: C.white,
          color: C.stage,
          border: `10px solid ${C.orange}`,
          fontSize: 64,
          fontWeight: 800,
        }}
      >
        BUZZ!
      </div>
    </div>
  );
}

function Tv() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, width: 370, padding: 18, borderRadius: 22, background: C.stageDeep, border: `8px solid ${C.stageRaised}` }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: "flex", gap: 10 }}>
            <Piece bg={i === 0 ? C.mint : C.stageRaised} edge={i === 0 ? C.mintEdge : C.stage} style={{ flex: 1, height: 46 }} />
            <Piece bg={C.stageRaised} edge={C.stage} style={{ flex: 1, height: 46 }} />
          </div>
        ))}
        <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
          <Piece bg={C.coral} edge={C.coralEdge} style={{ flex: 1, height: 40 }} />
          <Piece bg={C.blue} edge={C.blueEdge} style={{ flex: 1, height: 40 }} />
        </div>
      </div>
      <div style={{ display: "flex", width: 120, height: 34, background: C.stageRaised, borderRadius: "0 0 12px 12px" }} />
    </div>
  );
}

function GameGrid() {
  const cards = [C.coral, C.blue, C.orange, C.grape, C.green, C.sun];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, width: 366 }}>
      {cards.map((bg, i) => (
        <div key={i} style={{ display: "flex", width: 110, height: 140, borderRadius: 18, background: bg, opacity: i === 0 ? 1 : 0.85, transform: `rotate(${(i % 3) * 3 - 3}deg)` }} />
      ))}
    </div>
  );
}
