import { notify } from "@/components/toast.tsx";
import type { Ack } from "@/games/survey-says/protocol.ts";

const COMMAND_TOAST = "host-command";

/**
 * A command that didn't apply. Game-rule rejections (stale screen, buzzers
 * locked) are normal play, so they warn; lost connections and permission
 * errors are real failures. Successes get no toast: the board shows them, and
 * a toast per tap would bury the console mid-round. One shared ID, so quick
 * taps replace the toast instead of stacking.
 */
export function showRejection(ack: Ack) {
  const message = ack.error ?? "That didn't go through.";
  if (ack.code === "server" || ack.code === "forbidden") notify.error(message, { id: COMMAND_TOAST });
  else notify.warning(message, { id: COMMAND_TOAST });
}
