"use client";

import { ErrorScreen } from "@/features/errors/error-screen.tsx";

// Any page that throws while rendering lands here instead of Next's bare
// error page. The message stays generic on purpose: server errors arrive
// redacted anyway, and a raw message would confuse a guest at a party.
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen title="Something went wrong" body="This page hit a snag. Try again, and if it keeps happening, head home and start over." onRetry={retry} />;
}
