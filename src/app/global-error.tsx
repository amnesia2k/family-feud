"use client";

import { DEFAULT_LOOK } from "@/platform/look.ts";
import { ErrorScreen } from "@/features/errors/error-screen.tsx";
import "./globals.css";

// Last resort: the root layout itself failed, so this draws its own document.
// It gets the default palette and the device's light/dark setting only.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" data-palette={DEFAULT_LOOK.palette}>
      <body>
        <title>Something went wrong · PartyDeck</title>
        <ErrorScreen title="Something went wrong" body="PartyDeck couldn't load. Try again in a moment." onRetry={retry} />
      </body>
    </html>
  );
}
