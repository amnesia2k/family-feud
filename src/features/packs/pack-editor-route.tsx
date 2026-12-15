"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { use } from "react";
import { LoadingScreen } from "@/components/loading-screen.tsx";
import { buttonClass } from "@/components/ui/button.tsx";
import { packToolsFor } from "@/games/client-registry.tsx";
import { api } from "../../../convex/_generated/api";
import { NEW_PACK_ID } from "./use-pack-draft.ts";

interface PackEditorRouteProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Finds which game a pack belongs to, then opens that game's pack builder.
 * A new pack (`/host/packs/new?game=…`) isn't saved yet, so its game comes
 * from the address instead.
 */
export function PackEditorRoute({ params, searchParams }: PackEditorRouteProps) {
  const { id } = use(params);
  const { game } = use(searchParams);
  const isNew = id === NEW_PACK_ID;
  const saved = useQuery(api.packs.gameOf, isNew ? "skip" : { id });
  const gameId = isNew ? (typeof game === "string" ? game : null) : saved;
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
