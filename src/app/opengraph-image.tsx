import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";

// The preview card for links shared on WhatsApp, X, Facebook, Slack, etc.
export const alt = "Survey Says: host a survey showdown with phone buzzers and a big-screen board";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Midnight & Mint, the default look, as fixed colours (an image can't read theme tokens). */
const STAGE = "#221a40";
const MINT = "#22c793";
const ON_MINT = "#08231a";
const ORANGE = "#ff9a52";
const BLUE = "#2f6fe4";

/**
 * The app's display font (Fredoka Bold, SIL Open Font License), in public/ so
 * it ships in the production image too.
 *
 * Read inside a cached function, never at module load: Next imports this
 * module at runtime to build every page's metadata, and a failed top-level
 * read crashed every room page. A missing file falls back to the built-in
 * font instead of failing. 'use cache' keeps the card prerendered at build.
 */
async function loadFont(): Promise<Uint8Array | null> {
  "use cache";
  cacheLife("max");
  try {
    return new Uint8Array(await readFile(join(process.cwd(), "public/fonts/Fredoka-Bold.ttf")));
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const font = await loadFont();
  const tiles = [
    ["1", "38"],
    ["2", "24"],
    ["3", "17"],
    ["4", "11"],
  ];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: "0 80px",
          gap: 64,
          color: "white",
          fontFamily: font ? "Fredoka" : undefined,
          backgroundColor: STAGE,
          backgroundImage: "radial-gradient(circle at 78% 20%, #3a2d6b 0%, transparent 55%), radial-gradient(circle at 10% 100%, #16352f 0%, transparent 50%)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, fontWeight: 700 }}>
            <PartyDeckMark />
            PartyDeck
          </div>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, opacity: 0.85, marginTop: 28 }}>Two teams. One unforgettable showdown.</div>
          <div style={{ display: "flex", fontSize: 104, fontWeight: 800, lineHeight: 1.02, marginTop: 18, letterSpacing: -3 }}>Survey Says</div>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700, color: ORANGE, marginTop: 6 }}>Game night, your way.</div>
          <div style={{ display: "flex", fontSize: 28, marginTop: 28, lineHeight: 1.4, maxWidth: 560 }}>Phone buzzers, a big-screen board, and your own questions. Free to host.</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, width: 360 }}>
          {tiles.map(([n, pts], i) => (
            <div
              key={n}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                height: 82,
                padding: "0 26px",
                borderRadius: 16,
                fontSize: 40,
                fontWeight: 800,
                background: i === 0 ? MINT : "#33295c",
                color: i === 0 ? ON_MINT : "white",
                boxShadow: i === 0 ? "0 6px 0 #13926b" : "0 6px 0 #17122b",
              }}
            >
              <span>{n}</span>
              <span>{i === 0 ? pts : "?"}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: "Fredoka", data: font.buffer.slice(font.byteOffset, font.byteOffset + font.byteLength) as ArrayBuffer, weight: 700, style: "normal" }] : undefined },
  );
}

/** The PartyDeck mark (features/marketing/partydeck-logo.tsx) in fixed colours. */
function PartyDeckMark() {
  return (
    <svg width="64" height="64" viewBox="0 0 40 40">
      <rect x="6" y="9" width="17" height="24" rx="4" transform="rotate(-16 14 21)" fill={BLUE} />
      <rect x="17" y="9" width="17" height="24" rx="4" transform="rotate(16 26 21)" fill={ORANGE} />
      <rect x="11.5" y="6" width="17" height="24" rx="4" fill={MINT} />
      <path d="m20 12.5 1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5Z" fill={ON_MINT} />
    </svg>
  );
}
