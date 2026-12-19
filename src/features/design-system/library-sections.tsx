"use client";

import { useState } from "react";
import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import { COMING_GAMES, LIVE_GAMES } from "@/features/games/catalog.ts";
import { CatalogueCard } from "@/features/games/catalogue-card.tsx";
import { PackPreviewModal } from "@/features/games/pack-preview.tsx";
import { STARTER_PACKS as WORD_PACKS } from "@/games/guess-the-word/starter-packs.ts";
import { STARTER_PACKS as QUIZ_PACKS } from "@/games/quiz-race/starter-packs.ts";
import { STARTER_PACK } from "@/games/survey-says/starter-pack.ts";
import { GallerySection, Specimen } from "./gallery-layout.tsx";

/** One built-in pack per game, so each preview shows real content without Convex. */
const SAMPLES = [
  { gameId: "survey-says", pack: STARTER_PACK },
  { gameId: "quiz-race", pack: Object.values(QUIZ_PACKS)[0] },
  { gameId: "guess-the-word", pack: Object.values(WORD_PACKS)[0] },
] as const;

/** The game library: the public catalogue's cards and the setup screens' pack preview. */
export function LibrarySection() {
  const [open, setOpen] = useState<string | null>(null);
  const live = LIVE_GAMES[0];
  const coming = COMING_GAMES[0];
  return (
    <GallerySection id="library" title="Game library" intro="Catalogue cards on /games (no Clerk or Convex), and the pack preview a setup screen opens from its Preview button. Each game lays out its own items through packToolsFor.">
      <div className="grid gap-5 md:grid-cols-2">
        {live && <CatalogueCard game={live} />}
        {coming && <CatalogueCard game={coming} />}
      </div>
      <Specimen label="Pack preview (built-in packs)">
        {SAMPLES.map(({ gameId, pack }) => (
          <div key={gameId}>
            <Button variant="secondary" size="sm" onClick={() => setOpen(gameId)} icon={<SiteIcon name="eye" className="h-4 w-4" />} aria-haspopup="dialog">
              Preview {pack.name}
            </Button>
            <PackPreviewModal open={open === gameId} onClose={() => setOpen(null)} gameId={gameId} packName={pack.name} pack={pack} />
          </div>
        ))}
        <div>
          <Button variant="ghost" size="sm" onClick={() => setOpen("loading")}>
            Preview while loading
          </Button>
          <PackPreviewModal open={open === "loading"} onClose={() => setOpen(null)} gameId="quiz-race" packName="Loading pack" pack={undefined} />
        </div>
      </Specimen>
    </GallerySection>
  );
}
