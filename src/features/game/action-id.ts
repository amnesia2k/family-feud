/**
 * Random ID for one command, so a retry after a lost reply is applied once.
 * Built from getRandomValues because phones testing over plain-HTTP Wi-Fi
 * addresses have no crypto.randomUUID.
 */
export function actionId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
