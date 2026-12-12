/**
 * A room query's result with its `view` typed as one game's view. The
 * server's game registry erases plugin types, so a game's own client hooks
 * put the type back here: in one place, for that game only.
 */
export type Viewed<R, V> = R extends { status: "ok"; view: unknown } ? Omit<R, "view"> & { view: V } : R;
