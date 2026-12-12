import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";

// The preview card for links shared on WhatsApp, X, Facebook, Slack, etc.
export const alt = "Survey Says: host a survey showdown with phone buzzers and a big-screen board";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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
          textShadow: "0 3px 12px rgba(11, 26, 92, 0.35)",
          backgroundColor: "#0055ff",
          backgroundImage: "linear-gradient(135deg, #1f5bff 0%, #6b62ff 30%, #c46cf5 55%, #ec8fa6 78%, #ffbf00 100%)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, opacity: 0.9 }}>Two teams. One unforgettable showdown.</div>
          <div style={{ display: "flex", fontSize: 104, fontWeight: 800, lineHeight: 1.02, marginTop: 18, letterSpacing: -3 }}>Survey Says</div>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700, color: "#ffd84d", marginTop: 6 }}>Game night, your way.</div>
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
                background: i === 0 ? "#ffbf00" : "#0b2f99",
                color: i === 0 ? "#1a1a1a" : "white",
                border: i === 0 ? "none" : "3px solid #ffffff55",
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
