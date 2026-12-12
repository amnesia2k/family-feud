import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { publicBaseUrl } from "@/lib/public-url.ts";

/** Room codes are short letters and digits; anything else is not a code. */
const CODE_PATTERN = /^[A-Z0-9]{3,10}$/;

/**
 * The link and QR code phones use to join a game, for the TV board and the
 * host console. Built on the server because only the server knows the
 * address phones can reach (see publicBaseUrl).
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/join-link/[code]">) {
  const code = (await ctx.params).code.trim().toUpperCase();
  if (!CODE_PATTERN.test(code)) return Response.json({ error: "Not a room code." }, { status: 400 });
  const joinUrl = `${publicBaseUrl(request.headers)}/join/${code}`;
  const qrSvg = await QRCode.toString(joinUrl, { type: "svg", margin: 4, errorCorrectionLevel: "M" });
  return Response.json({ code, joinUrl, qrSvg }, { headers: { "Cache-Control": "no-store" } });
}
