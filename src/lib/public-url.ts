import "server-only";
import { networkInterfaces } from "node:os";
import { serverEnv } from "@/config/server-env.ts";

/**
 * The base URL phones should open. PUBLIC_URL wins (production, tunnels).
 * Otherwise it is the address this request came in on, with localhost
 * swapped for the laptop's LAN address so a QR code scanned on the same
 * Wi-Fi still works in development.
 */
export function publicBaseUrl(headers: Headers): string {
  if (serverEnv.PUBLIC_URL) return serverEnv.PUBLIC_URL.replace(/\/$/, "");
  const proto = (headers.get("x-forwarded-proto") ?? "http").split(",")[0].trim();
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? "localhost";
  const url = new URL(`${proto}://${host}`);
  if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    const lan = lanAddress();
    if (lan) url.hostname = lan;
  }
  return url.origin;
}

/**
 * The address phones on the same Wi-Fi can reach. Skips virtual adapters
 * (WSL, Docker, VPNs, VMs) and prefers home/office ranges.
 */
function lanAddress(): string | null {
  const virtual = /vethernet|wsl|docker|virtualbox|vmware|hyper-v|loopback|tailscale|zerotier|vpn/i;
  const candidates: { address: string; score: number }[] = [];
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const ni of list ?? []) {
      if (ni.family !== "IPv4" || ni.internal || ni.address.startsWith("169.254.")) continue;
      let score = virtual.test(name) ? 0 : 10;
      if (ni.address.startsWith("192.168.")) score += 3;
      else if (ni.address.startsWith("10.")) score += 2;
      else if (/^172\.(1[6-9]|2\d|3[01])\./.test(ni.address)) score += 1;
      candidates.push({ address: ni.address, score });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address ?? null;
}
