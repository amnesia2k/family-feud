"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { SiteIcon } from "@/components/site-icon";
import { api } from "../../../convex/_generated/api";

const noopSubscribe = () => () => {};

/** The event a setup page was opened from (`?event=<id>`), or null. Read from the URL so the page needs no Suspense boundary. */
export function useSetupEventId(): string | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(location.search).get("event"),
    () => null,
  );
}

/**
 * The way back from a setup page: to the event it was opened from (by name),
 * otherwise to the host home's game list.
 */
export function SetupBackLink() {
  const eventId = useSetupEventId();
  const events = useQuery(api.events.mine, eventId ? {} : "skip");
  const name = events?.find((e) => e.id === eventId)?.name;
  const href = eventId ? `/host/events/${eventId}` : "/host";
  return (
    <Link href={href} className="flex items-center gap-1.5 self-start font-display font-bold text-muted hover:text-brand">
      <SiteIcon name="back" className="h-4 w-4" /> {eventId ? `Back to ${name ?? "the event"}` : "All games"}
    </Link>
  );
}
