import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { publicBaseUrl } from "@/lib/public-url.ts";
import { withLogo } from "@/lib/qr-logo.ts";

/** Room codes are short letters and digits; anything else is not a code. */
const CODE_PATTERN = /^[A-Z0-9]{3,10}$/;
/** White border round the code, in modules: the 4 the QR standard asks for. */
const QUIET_ZONE = 4;

/**
 * The link and QR code phones use to join a game, for the TV board and the
 * host console. Built on the server because only the server knows the
 * address phones can reach (see publicBaseUrl).
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/join-link/[code]">) {
  const code = (await ctx.params).code.trim().toUpperCase();
  if (!CODE_PATTERN.test(code)) return Response.json({ error: "Not a room code." }, { status: 400 });
  const joinUrl = `${publicBaseUrl(request.headers)}/join/${code}`;
  // Level H so the logo in the middle (lib/qr-logo.ts) costs nothing when scanning.
  const options = { margin: QUIET_ZONE, errorCorrectionLevel: "H" } as const;
  const modules = QRCode.create(joinUrl, options).modules.size;
  const qrSvg = withLogo(await QRCode.toString(joinUrl, { type: "svg", ...options }), modules, QUIET_ZONE);
  return Response.json({ code, joinUrl, qrSvg }, { headers: { "Cache-Control": "no-store" } });
}
