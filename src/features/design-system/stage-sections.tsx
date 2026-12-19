"use client";

import { useState } from "react";
import { Stage } from "@/components/board.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Celebration } from "@/components/ui/celebration.tsx";
import { FinalStage } from "@/components/ui/final-stage.tsx";
import { LeaderboardRow } from "@/components/ui/leaderboard-row.tsx";
import { PhaseCardView, PhaseTransition, type PhaseCard } from "@/components/ui/phase-transition.tsx";
import { Podium } from "@/components/ui/podium.tsx";
import { QrCard } from "@/components/ui/qr-card.tsx";
import { RevealTile } from "@/components/ui/reveal-tile.tsx";
import { GallerySection, Specimen } from "./gallery-layout.tsx";

// A stand-in QR so the card can be judged without a server.
const SAMPLE_QR =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29" shape-rendering="crispEdges"><rect width="29" height="29" fill="#fff"/><path fill="#000" d="M4 4h7v7H4zM18 4h7v7h-7zM4 18h7v7H4zM5 5v5h5V5zM19 5v5h5V5zM5 19v5h5v-5zM6 6h3v3H6zM20 6h3v3h-3zM6 20h3v3H6zM13 4h2v2h-2zM12 8h3v2h-3zM14 12h3v3h-3zM18 14h2v4h-2zM12 18h4v2h-4zM20 20h5v2h-5zM22 23h3v2h-3zM13 22h2v3h-2z"/></svg>';

const PHASES: PhaseCard[] = [
  { title: "Round 2", subtitle: "Double points" },
  { title: "Fast Money", subtitle: "The Aunties", slot: 1 },
  { title: "Final scores", subtitle: "Groomsmen win!", slot: 2 },
];

/** A 16:9 stage box, so the cqh-sized pieces render at TV proportions. */
function Screen({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Stage className={`aspect-video w-full rounded-[var(--radius-panel)] ${className}`}>{children}</Stage>;
}

/** The TV stage pieces (src/components/ui/), sized to the stage box they sit in. */
export function StageSections() {
  return (
    <GallerySection id="stage" title="Stage (TV)" intro="Pieces for the TV and projector. They are sized in stage units (cqh), so each specimen sits in a 16:9 stage box like the real screen.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Specimen label="Reveal tile: hidden, revealed, long answer, hero" tone="stage">
          <Screen>
            <div className="grid h-full grid-cols-2 grid-rows-[1fr_1fr_1.4fr] gap-[3cqh] p-[5cqh]">
              <RevealTile rank={1} revealed label="Jollof rice" points={38} />
              <RevealTile rank={2} revealed={false} />
              <RevealTile rank={3} revealed label="Small chops and puff-puff from the caterer" points={14} />
              <RevealTile rank={4} revealed label="Cake" />
              <div className="col-span-2">
                <RevealTile rank={1} revealed label="Moi moi" points={42} size="hero" />
              </div>
            </div>
          </Screen>
        </Specimen>
        <FlipDemo />
        <Specimen label="QR card: tv and md, loading" tone="stage">
          <Screen className="grid place-items-center">
            <QrCard svg={SAMPLE_QR} url="party-game.edumatrix.xyz/join" size="tv" />
          </Screen>
          <QrCard svg={SAMPLE_QR} url="party-game.edumatrix.xyz/join" />
          <QrCard svg={null} />
        </Specimen>
        <Specimen label="Leaderboard row: tv panels (active with tag, idle), md rows with rank" tone="stage">
          <Screen>
            <div className="flex h-full flex-col justify-center gap-[4cqh] p-[5cqh]">
              <div className="grid grid-cols-2 gap-[3cqw]">
                <LeaderboardRow slot={1} name="The Aunties" score={164} tag="Playing" active size="tv" />
                <LeaderboardRow slot={2} name="Groomsmen" score={120} size="tv" />
              </div>
            </div>
          </Screen>
          <div className="flex w-full flex-col gap-2">
            {(
              [
                [3, "Sun Seekers", 210],
                [5, "Grape Escape", 180],
                [4, "Green Team", 95],
              ] as const
            ).map(([slot, name, score], i) => (
              <LeaderboardRow key={slot} slot={slot} name={name} score={score} rank={i + 1} active={i === 0} tag={i === 0 ? "Leading" : null} />
            ))}
          </div>
        </Specimen>
        <Specimen label="Podium: winner and runner-up, three teams, a tie" tone="stage">
          <Screen>
            <div className="grid h-full grid-cols-3 items-end gap-[3cqw] p-[5cqh]">
              <Podium
                className="h-[70cqh] w-full"
                entries={[
                  { slot: 1, name: "Aunties", score: 312, place: 1 },
                  { slot: 2, name: "Groomsmen", score: 240, place: 2 },
                ]}
              />
              <Podium
                className="h-[70cqh] w-full"
                entries={[
                  { slot: 3, name: "Sun", score: 300, place: 1 },
                  { slot: 4, name: "Green", score: 260, place: 2 },
                  { slot: 5, name: "Grape", score: 210, place: 3 },
                ]}
              />
              <Podium
                className="h-[70cqh] w-full"
                entries={[
                  { slot: 1, name: "Aunties", score: 200, place: 1 },
                  { slot: 2, name: "Groomsmen", score: 200, place: 1 },
                ]}
              />
            </div>
          </Screen>
        </Specimen>
        <Specimen label="Phase transition: accent, team 1, team 2 (press Play to see the wipe)" tone="stage">
          <PhaseDemo />
          {PHASES.map((card) => (
            <Screen key={card.title} className="max-w-[calc(33%-0.5rem)]">
              <PhaseCardView card={card} />
            </Screen>
          ))}
        </Specimen>
        <CelebrationDemo />
        <FinalStageDemo />
      </div>
    </GallerySection>
  );
}

function FlipDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Specimen label="Reveal tile: the flip" tone="stage">
      <Screen>
        <div className="mx-auto flex h-full w-[70%] flex-col justify-center gap-[3cqh]">
          <div className="h-[18cqh]">
            <RevealTile rank={1} revealed={open} label="Jollof rice" points={38} />
          </div>
          <div className="h-[18cqh]">
            <RevealTile rank={2} revealed={open} label="Fried rice" points={21} />
          </div>
        </div>
      </Screen>
      <Button variant="accent" size="sm" onClick={() => setOpen((o) => !o)}>
        {open ? "Hide answers" : "Reveal answers"}
      </Button>
    </Specimen>
  );
}

function PhaseDemo() {
  const [step, setStep] = useState(0);
  const card = PHASES[step % PHASES.length];
  return (
    <div className="flex w-full flex-col gap-2">
      <Screen>
        <div className="grid h-full place-items-center font-display text-[6cqh] font-bold text-on-scene/40">The board</div>
        <PhaseTransition phaseKey={`demo-${step}`} card={card} />
      </Screen>
      <Button variant="accent" size="sm" className="self-start" onClick={() => setStep((s) => s + 1)}>
        Play the next cut
      </Button>
    </div>
  );
}

function CelebrationDemo() {
  const [run, setRun] = useState(0);
  return (
    <Specimen label="Celebration: flash and confetti in the winner's colours (hidden with reduced motion)" tone="stage">
      <Screen>
        <div className="grid h-full place-items-center font-display text-[8cqh] font-bold">Aunties win!</div>
        <Celebration key={run} slot={1} />
      </Screen>
      <Button variant="accent" size="sm" onClick={() => setRun((r) => r + 1)}>
        Celebrate again
      </Button>
    </Specimen>
  );
}

function FinalStageDemo() {
  const [run, setRun] = useState(0);
  const [tie, setTie] = useState(false);
  return (
    <Specimen label="Final stage: every game's end on the TV (winner with confetti, or a tie)" tone="stage">
      <Screen>
        <div className="h-full px-[5cqw] py-[4cqh]">
          <FinalStage
            key={`${run}-${tie}`}
            winner={tie ? null : { slot: 1, name: "The Aunties" }}
            podium={[
              { slot: 1, name: "The Aunties", score: tie ? 280 : 312, place: 1 },
              { slot: 2, name: "Groomsmen", score: 280, place: tie ? 1 : 2 },
            ]}
          />
        </div>
      </Screen>
      <div className="flex gap-2">
        <Button variant="accent" size="sm" onClick={() => setRun((r) => r + 1)}>
          Play again
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setTie((t) => !t)}>
          {tie ? "Show a winner" : "Show a tie"}
        </Button>
      </div>
    </Specimen>
  );
}
