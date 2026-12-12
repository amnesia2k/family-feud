/**
 * What every game command returns. Rejections are normal play (a stale
 * screen, a buzzer already locked), so they come back as data with the
 * engine's string `code` instead of throwing.
 */
export interface Ack {
  ok: boolean;
  error?: string;
  /** Machine-readable rejection reason (stale, locked, duplicate, ...). */
  code?: string;
  revision?: number;
  duplicateAction?: boolean;
}
