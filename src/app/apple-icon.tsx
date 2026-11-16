import { ImageResponse } from "next/og";

// Home-screen icon for iPhone/iPad. Matches icon.svg.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  const bar = (top: number, h: number, color: string) => (
    <div style={{ position: "absolute", left: 28, top, width: 124, height: h, borderRadius: 9, background: color }} />
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0055ff" }}>
        {bar(45, 28, "#ffbf00")}
        {bar(84, 23, "#ffffff")}
        {bar(118, 23, "#b3ccff")}
      </div>
    ),
    size,
  );
}
