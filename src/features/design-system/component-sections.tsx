"use client";

import { useState } from "react";
import { SiteIcon } from "@/components/site-icon";
import { Avatar } from "@/components/ui/avatar.tsx";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { useConfirm } from "@/components/ui/confirm-dialog.tsx";
import { EmptyState } from "@/components/ui/empty-state.tsx";
import { ErrorPanel, SkeletonGrid } from "@/components/ui/state-panels.tsx";
import { notify } from "@/components/toast.tsx";
import { Modal } from "@/components/ui/modal.tsx";
import { Field, fieldDescribedBy } from "@/components/ui/field.tsx";
import { RoomCode } from "@/components/ui/room-code.tsx";
import { ScoreCounter } from "@/components/ui/score-counter.tsx";
import { Select, type SelectOption } from "@/components/ui/select.tsx";
import { FilterTabs } from "@/components/ui/filter-tabs.tsx";
import { TeamBadge } from "@/components/ui/team-badge.tsx";
import { TEAM_SLOTS } from "@/components/ui/team-palette.ts";
import { TimerRing } from "@/components/ui/timer-ring.tsx";
import { GallerySection, Specimen } from "./gallery-layout.tsx";

const VARIANTS: ButtonVariant[] = ["primary", "accent", "secondary", "danger", "ghost"];
const SIZES: ButtonSize[] = ["sm", "md", "lg"];
const ROUND_OPTIONS: SelectOption<"3" | "4" | "5" | "6">[] = [
  { value: "3", label: "3 rounds", hint: "About 15 minutes" },
  { value: "4", label: "4 rounds", badge: "Default" },
  { value: "5", label: "5 rounds" },
  { value: "6", label: "6 rounds", hint: "Needs a pack with 6 questions", disabled: true },
];
const TEAM_NAMES = ["The Jollof Squad", "Aunties United", "Groomsmen", "Bridesmaids", "Uncle Tunde's Table", "Office Legends", "Cousins", "The Late Arrivals"];

export function ButtonsSection() {
  return (
    <GallerySection id="buttons" title="Buttons and chips" intro="Buttons are game pieces: a solid lower edge that presses down. The biggest button on a screen is always the next step of the show.">
      <Specimen label="Variants">
        {VARIANTS.map((v) => (
          <Button key={v} variant={v}>
            {v[0].toUpperCase() + v.slice(1)}
          </Button>
        ))}
      </Specimen>
      <Specimen label="Sizes">
        {SIZES.map((s) => (
          <Button key={s} size={s} icon={<SiteIcon name="play" className="h-5 w-5" />}>
            Start round ({s})
          </Button>
        ))}
      </Specimen>
      <Specimen label="States">
        <Button loading loadingLabel="Creating room…">Create room</Button>
        <Button variant="accent" loading>Reveal</Button>
        <Button disabled>Disabled</Button>
        <Button variant="secondary" disabled>Disabled</Button>
      </Specimen>
      <Specimen label="On the stage" tone="stage">
        <Button>Next round</Button>
        <Button variant="accent">Reveal answer</Button>
        <Button variant="secondary">Mute</Button>
      </Specimen>
      <Specimen label="Chips">
        <Chip>Draft</Chip>
        <Chip tone="brand">Round 2</Chip>
        <Chip tone="accent">Built-in</Chip>
        <Chip tone="success" icon={<span aria-hidden="true">●</span>}>
          Live
        </Chip>
        <Chip tone="strike">Offline</Chip>
      </Specimen>
    </GallerySection>
  );
}

export function TeamsSection() {
  return (
    <GallerySection id="teams" title="Teams" intro="Up to 8 teams, each with a colour and a shape so no team is told apart by colour alone. Long names truncate.">
      <Specimen label="All 8 slots">
        {TEAM_SLOTS.map((slot) => (
          <TeamBadge key={slot} slot={slot} name={TEAM_NAMES[slot - 1]} />
        ))}
      </Specimen>
      <Specimen label="Sizes, scores and the active team">
        <TeamBadge slot={1} name="Aunties United" score={120} size="sm" />
        <TeamBadge slot={2} name="Groomsmen" score={85} active />
        <TeamBadge slot={5} name="Office Legends" score={240} size="lg" />
      </Specimen>
    </GallerySection>
  );
}

export function IdentitySection() {
  return (
    <GallerySection id="identity" title="Identity" intro="Initials on a colour picked from the name, the same on every screen. Illustrated avatars arrive with the join flow in Phase 2.">
      <Specimen label="Avatars">
        <Avatar name="Olatilewa Olatoye" size="lg" />
        <Avatar name="Chiamaka" />
        <Avatar name="Uncle Tunde" />
        <Avatar name="Bisi" size="sm" />
        <Avatar name="Kemi Adeyemi" size="sm" />
      </Specimen>
    </GallerySection>
  );
}

export function GamePiecesSection() {
  const [score, setScore] = useState(85);
  return (
    <GallerySection id="game" title="Game pieces" intro="The shared pieces every game uses: room code, scores and the countdown.">
      <Specimen label="Room code (sm, md)">
        <RoomCode code="K7QPM" size="sm" />
        <RoomCode code="K7QPM" />
      </Specimen>
      <Specimen label="Room code on the TV" tone="stage">
        <RoomCode code="K7QPM" size="tv" />
      </Specimen>
      <Specimen label="Score counter (rolls up; reduced motion jumps)">
        <ScoreCounter value={score} className="font-display text-6xl font-bold" />
        <Button variant="secondary" size="sm" onClick={() => setScore((s) => s + 35)}>
          +35 points
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setScore(0)}>
          Reset
        </Button>
      </Specimen>
      <Specimen label="Timer ring (warning at 5 seconds)">
        <TimerRing secondsLeft={20} totalSeconds={20} />
        <TimerRing secondsLeft={12} totalSeconds={20} />
        <TimerRing secondsLeft={5} totalSeconds={20} />
        <TimerRing secondsLeft={0} totalSeconds={20} />
        <TimerRing secondsLeft={14} totalSeconds={25} size="7rem" />
      </Specimen>
    </GallerySection>
  );
}

export function FormsSection() {
  const [rounds, setRounds] = useState<"3" | "4" | "5" | "6">("4");
  const [confirm, confirmDialog] = useConfirm();
  const [answer, setAnswer] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [filterTab, setFilterTab] = useState("all");

  async function ask(tone: "danger" | "primary") {
    const ok = await confirm(
      tone === "danger"
        ? { title: "Delete this pack?", body: "Its questions go with it. This can't be undone.", confirmLabel: "Delete pack" }
        : { title: "Start the next round?", body: "The board clears and the face-off begins.", confirmLabel: "Start round", tone: "primary" },
    );
    setAnswer(ok ? "Confirmed" : "Cancelled");
  }

  return (
    <GallerySection id="forms" title="Forms and empty states" intro="Every input has a label. Form problems go to a toast; an inline error is for a field that must stay marked.">
      <div className="grid gap-4 md:grid-cols-2">
        <Specimen label="Field with a hint">
          <div className="w-full">
            <Field id="dk-pack" label="Pack name" hint="Guests see this on the board.">
              <input id="dk-pack" className="input" defaultValue="Wedding Night Classics" aria-describedby={fieldDescribedBy("dk-pack", { hint: "x" })} />
            </Field>
          </div>
        </Specimen>
        <Specimen label="Field with an error">
          <div className="w-full">
            <Field id="dk-code" label="Room code" error="That code isn't open. Check the TV and try again.">
              <input id="dk-code" className="input" defaultValue="K7QPN" aria-invalid="true" aria-describedby={fieldDescribedBy("dk-code", { error: "x" })} />
            </Field>
          </div>
        </Specimen>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Specimen label="Dropdown (select-only combobox: arrows, Home/End, type to jump)">
          <div className="w-full">
            <label className="label" htmlFor="dk-rounds">
              Rounds
            </label>
            <Select id="dk-rounds" value={rounds} options={ROUND_OPTIONS} onChange={setRounds} />
          </div>
        </Specimen>
        <Specimen label={`Confirm dialog (replaces window.confirm)${answer ? `: ${answer}` : ""}`}>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" onClick={() => void ask("danger")}>
              Delete pack…
            </Button>
            <Button variant="secondary" onClick={() => void ask("primary")}>
              Start round…
            </Button>
          </div>
          {confirmDialog}
        </Specimen>
      </div>
      <Specimen label="Filter tabs (narrow a list; toggle buttons with aria-pressed, scroll sideways on a phone)">
        <FilterTabs
          label="Show packs for"
          options={[
            { value: "all", label: "All games", count: 5 },
            { value: "survey-says", label: "Survey Says", count: 2 },
            { value: "quiz-race", label: "Quiz Race", count: 3 },
          ]}
          value={filterTab}
          onChange={setFilterTab}
        />
      </Specimen>
      <Specimen label="Modal (long content: a game's rules). Escape, the backdrop or the close button shuts it.">
        <Button variant="secondary" onClick={() => setModalOpen(true)}>
          Open the modal
        </Button>
        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="How to play Survey Says" eyebrow="Rules">
          <div className="flex flex-col gap-3">
            {Array.from({ length: 12 }, (_, i) => (
              <p key={i} className="text-pretty text-muted">
                Chapter {i + 1}. Long rules scroll inside the panel while the header and its close button stay put.
              </p>
            ))}
          </div>
        </Modal>
      </Specimen>
      <Specimen label="Empty state">
        <div className="w-full">
          <EmptyState icon="book" title="No packs yet" body="Make your own questions, or start from the built-in House Party Starter." action={<Button icon={<SiteIcon name="plus" className="h-5 w-5" />}>Create a pack</Button>} />
        </div>
      </Specimen>
      <Specimen label="Loading: skeleton grid">
        <div className="w-full">
          <SkeletonGrid count={2} label="Loading question packs" />
        </div>
      </Specimen>
      <Specimen label="Error panel">
        <div className="w-full">
          <ErrorPanel body="We couldn't load your packs. Check your connection and try again." onRetry={() => notify.info("Retrying")} />
        </div>
      </Specimen>
    </GallerySection>
  );
}

const MOTION_TOKENS = [
  ["pop", "var(--ease-pop)", "var(--duration-pop)", "Joins, chips, badges arriving"],
  ["slide", "var(--ease-slide)", "var(--duration-slide)", "Cuts between game phases"],
  ["flip", "var(--ease-flip)", "var(--duration-flip)", "Board tiles turning over"],
] as const;

export function MotionSection() {
  const [moved, setMoved] = useState(false);
  return (
    <GallerySection id="motion" title="Motion" intro="Big moments are earned. Only transform and opacity animate, and reduced motion turns these off.">
      <Specimen label="Eases and durations (click to play)">
        <div className="flex w-full flex-col gap-3">
          {MOTION_TOKENS.map(([name, ease, duration, use]) => (
            <div key={name} className="flex items-center gap-4">
              <code className="w-14 shrink-0 font-bold">{name}</code>
              <div className="relative h-10 flex-1 rounded-[var(--radius-control)] bg-surface-tint">
                <span
                  className="absolute top-1 left-1 h-8 w-8 rounded-[var(--radius-control)] bg-brand"
                  style={{ transform: moved ? "translateX(calc(min(60vw, 32rem)))" : "none", transition: `transform ${duration} ${ease}` }}
                />
              </div>
              <span className="hidden w-56 shrink-0 text-sm text-muted md:block">{use}</span>
            </div>
          ))}
          <div>
            <Button variant="secondary" size="sm" onClick={() => setMoved((m) => !m)}>
              Play
            </Button>
          </div>
        </div>
      </Specimen>
    </GallerySection>
  );
}
