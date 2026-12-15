"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Modal } from "@/components/ui/modal.tsx";
import { hasRules, type RulesGameId } from "./game-rules.ts";
import { GuessTheWordRules } from "./guess-the-word-rules.tsx";
import { QuizRaceRules } from "./quiz-race-rules.tsx";
import { SurveySaysRules } from "./survey-says-rules.tsx";

/** Each game's rules, keyed by the ids in game-rules.ts. */
const GAME_RULES: Record<RulesGameId, { title: string; content: () => ReactNode }> = {
  "survey-says": { title: "How to play Survey Says", content: () => <SurveySaysRules /> },
  "quiz-race": { title: "How to play Quiz Race", content: () => <QuizRaceRules /> },
  "guess-the-word": { title: "How to play Guess the Word", content: () => <GuessTheWordRules /> },
};

interface GameRulesButtonProps {
  gameId: string;
  className?: string;
  children: ReactNode;
}

/**
 * A button that opens a game's rules in a modal, on whatever screen the host
 * is on (the setup screen, the games list). On /how-to-play, a link ending in
 * #rules-<game id> opens it straight away.
 */
export function GameRulesButton({ gameId, className, children }: GameRulesButtonProps) {
  const [clicked, setClicked] = useState(false);
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const linked = hash === `#rules-${gameId}`;
  const open = clicked || linked;
  if (!hasRules(gameId)) return null;
  const rules = GAME_RULES[gameId];

  function close() {
    setClicked(false);
    if (!linked) return;
    // Drop the hash so a refresh doesn't reopen it, without a new history entry.
    // replaceState fires no event, so tell the hash store ourselves.
    history.replaceState(null, "", window.location.pathname + window.location.search);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setClicked(true)} aria-haspopup="dialog">
        {children}
      </button>
      <Modal open={open} onClose={close} title={rules.title} eyebrow="Rules">
        {rules.content()}
      </Modal>
    </>
  );
}

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function readHash() {
  return window.location.hash;
}
