export type QrCardSize = "md" | "tv";

const SIZE: Record<QrCardSize, { card: string; code: string; caption: string; url: string }> = {
  md: { card: "w-56 gap-2 rounded-[var(--radius-sheet)] p-3", code: "w-full", caption: "text-lg", url: "text-xs" },
  // On the TV the code is sized to the stage (cqh) so a phone can read it from the sofa.
  tv: { card: "gap-[1.4cqh] rounded-[3cqh] p-[2cqh]", code: "h-[42cqh]", caption: "text-[3.6cqh]", url: "text-[2.2cqh]" },
};

interface QrCardProps {
  /** The QR code as SVG markup from our own /join-link route (black on white, with its quiet zone). */
  svg: string | null;
  caption?: string;
  /** The join address, printed small under the caption for anyone without a camera. */
  url?: string;
  size?: QrCardSize;
}

/**
 * A QR code on a light card, like a placard on the table. The card is always
 * light (it uses `on-scene`, white in both modes) because phone cameras read
 * dark-on-light codes best.
 */
export function QrCard({ svg, caption = "Scan to join", url, size = "md" }: QrCardProps) {
  const s = SIZE[size];
  return (
    <figure className={`flex flex-col items-center bg-on-scene text-scene ${s.card}`} style={{ boxShadow: "0 var(--piece-edge) 0 rgb(0 0 0 / 0.3), 0 18px 40px -18px rgb(0 0 0 / 0.5)" }}>
      {svg ? (
        <div className={`aspect-square [&_svg]:h-full [&_svg]:w-full ${s.code}`} role="img" aria-label="QR code to join the game" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        // Holds the space while the code loads, so the lobby doesn't jump.
        <div className={`grid aspect-square animate-pulse place-items-center rounded-[var(--radius-panel)] bg-scene/10 ${s.code}`} aria-label="Loading the QR code" role="img" />
      )}
      <figcaption className="flex flex-col items-center text-center">
        <span className={`font-display leading-tight font-bold ${s.caption}`}>{caption}</span>
        {url && <span className={`font-semibold opacity-70 ${s.url}`}>{url}</span>}
      </figcaption>
    </figure>
  );
}
