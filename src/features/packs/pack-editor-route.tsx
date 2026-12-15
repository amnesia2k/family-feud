"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { use } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { buttonClass } from "@/components/ui/button.tsx";
import { packToolsFor } from "@/games/client-registry.tsx";
import { api } from "../../../convex/_generated/api";

/** Finds which game a pack belongs to, then opens that game's pack builder. */
export function PackEditorRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const gameId = useQuery(api.packs.gameOf, { id });
  if (gameId === undefined) return <LoadingScreen label="Opening the pack" />;
  const tools = gameId ? packToolsFor(gameId) : null;
  if (!tools) {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-4 p-6">
        <p className="font-semibold text-strike">✕ Pack not found. It may have been deleted, or it belongs to another account.</p>
        <Link href="/host/packs" className={buttonClass("secondary")}>
          Back to packs
        </Link>
      </main>
    );
  }
  // Keyed by id, so moving between packs starts a fresh draft.
  return <tools.Editor key={id} id={id} />;
}
