"use client";

import { useQuery } from "convex/react";
import { useState } from "react";
import { SiteIcon } from "@/components/site-icon";
import { Button } from "@/components/ui/button.tsx";
import { Modal } from "@/components/ui/modal.tsx";
import { SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { packToolsFor } from "@/games/client-registry.tsx";
import { api } from "../../../convex/_generated/api";

interface PackPreviewModalProps {
  open: boolean;
  onClose: () => void;
  gameId: string;
  packName: string;
  /** The pack from packs.get; undefined while it loads. */
  pack: unknown;
}

/** A pack's first questions or words, laid out by the game's own Preview (pack-tools.ts). */
export function PackPreviewModal({ open, onClose, gameId, packName, pack }: PackPreviewModalProps) {
  const Preview = packToolsFor(gameId)?.Preview;
  return (
    <Modal open={open} onClose={onClose} title={packName} eyebrow="Pack preview" size="md">
      {!Preview ? null : pack === undefined ? <SkeletonGrid count={3} gridClassName="grid gap-3" itemClassName="h-20 rounded-[var(--radius-control)]" label="Loading the pack" /> : <Preview pack={pack} />}
    </Modal>
  );
}

interface PackPreviewButtonProps {
  gameId: string;
  packId: string;
  packName: string;
}

/**
 * "Preview" next to the pack chosen on a setup screen. The pack loads only
 * once the modal opens, so flicking between packs costs nothing. Games
 * without a Preview get no button.
 */
export function PackPreviewButton({ gameId, packId, packName }: PackPreviewButtonProps) {
  const [open, setOpen] = useState(false);
  const result = useQuery(api.packs.get, open ? { id: packId, gameId } : "skip");
  if (!packToolsFor(gameId)?.Preview) return null;
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)} icon={<SiteIcon name="eye" className="h-4 w-4" />} aria-haspopup="dialog">
        Preview {packName}
      </Button>
      <PackPreviewModal open={open} onClose={() => setOpen(false)} gameId={gameId} packName={packName} pack={result?.pack} />
    </>
  );
}
