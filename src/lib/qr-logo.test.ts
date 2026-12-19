import assert from "node:assert/strict";
import { describe, it } from "node:test";
import QRCode from "qrcode";
import { LOGO_SHARE, withLogo } from "./qr-logo.ts";

const URL = "https://party-game.edumatrix.xyz/join/K7QPM";
const MARGIN = 4;

async function qr() {
  const options = { margin: MARGIN, errorCorrectionLevel: "H" } as const;
  const modules = QRCode.create(URL, options).modules.size;
  return { modules, svg: await QRCode.toString(URL, { type: "svg", ...options }) };
}

describe("QR logo", () => {
  it("puts a white tile and the mark in the middle, inside the svg", async () => {
    const { modules, svg } = await qr();
    const out = withLogo(svg, modules, MARGIN);
    assert.ok(out.endsWith("</svg></svg>"));
    const tile = /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"[^>]*fill="#ffffff"\/><svg/.exec(out);
    assert.ok(tile, "white tile before the mark");
    const [x, y, w] = tile.slice(1).map(Number);
    const centre = (modules + MARGIN * 2) / 2;
    assert.ok(Math.abs(x + w / 2 - centre) < 0.01 && Math.abs(y + w / 2 - centre) < 0.01, "centred");
  });

  it("covers well under the 30% a level-H code can lose", async () => {
    const { modules, svg } = await qr();
    const w = Number(/width="([\d.]+)" height="[\d.]+" rx=/.exec(withLogo(svg, modules, MARGIN))![1]);
    assert.ok((w * w) / (modules * modules) < 0.1);
    assert.ok(LOGO_SHARE <= 0.25);
  });

  it("leaves an svg it doesn't recognise alone", () => {
    const odd = '<svg viewBox="0 0 10 20"></svg>';
    assert.equal(withLogo(odd, 2, 4), odd);
  });
});
