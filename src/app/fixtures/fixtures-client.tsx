"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { BuzzerScreen } from "@/components/buzzer-screen.tsx";
import { DisplayStage, type JoinInfo } from "@/components/display-stage.tsx";
import { notify } from "@/components/toast.tsx";
import { paintLook } from "@/features/theme/look.ts";
import { setPreference, useMode } from "@/features/theme/mode.ts";
import { HEADING_FONTS, normalizeLook, PALETTES, TEXT_FONTS, type Look } from "@/shared/look.ts";
import { displayFixtures, fastMoneyFixtures, phoneFixtures } from "./scenarios.ts";

const SIZES = {
  "1920": { w: 1920, h: 1080 },
  "1280": { w: 1280, h: 720 },
} as const;
const PHONES = [320, 375, 430] as const;

// A stand-in QR so the lobby layout can be judged without a server.
const FAKE_QR: JoinInfo = {
  joinUrl: "http://192.168.1.12:3000/join/K7QPM",
  qrSvg:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29" shape-rendering="crispEdges"><rect width="29" height="29" fill="#fff"/><path fill="#000" d="M4 4h7v7H4zM18 4h7v7h-7zM4 18h7v7H4zM5 5v5h5V5zM19 5v5h5V5zM5 19v5h5v-5zM6 6h3v3H6zM20 6h3v3h-3zM6 20h3v3H6zM13 4h2v2h-2zM12 8h3v2h-3zM14 12h3v3h-3zM18 14h2v4h-2zM12 18h4v2h-4zM20 20h5v2h-5zM22 23h3v2h-3zM13 22h2v3h-2z"/></svg>',
};

export default function FixturesClient() {
  const params = useSearchParams();
  const router = useRouter();
  const board = useMemo(() => [...displayFixtures(), ...fastMoneyFixtures()], []);
  const phones = useMemo(() => phoneFixtures(), []);
  const selected = params.get("s") ?? board[0].id;
  const size = (params.get("size") ?? "fit") as keyof typeof SIZES | "fit";
  const bare = params.get("bare") === "1";
  // The previewed look lives in the URL so a link reproduces it exactly.
  const look = normalizeLook({ palette: params.get("palette"), headingFont: params.get("heading"), textFont: params.get("text") });
  const lookKey = `${look.palette}|${look.headingFont}|${look.textFont}`;
  useEffect(() => {
    paintLook(look);
    // `lookKey` captures every field of the look.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookKey]);

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) next.set(k, v);
    router.replace(`/fixtures?${next.toString()}`);
  };

  const fixture = board.find((f) => f.id === selected);
  const phone = phones.find((f) => f.id === selected);

  const stage = fixture && (
    <DisplayStage
      view={fixture.view}
      now={fixture.now}
      join={FAKE_QR}
      cue={fixture.cue ? fixture.view.cue : null}
      className={size === "fit" ? "aspect-video w-full" : ""}
    />
  );

  if (bare && fixture) {
    const dim = size !== "fit" ? SIZES[size] : null;
    return <div style={dim ? { width: dim.w, height: dim.h } : { width: "100vw", height: "100vh" }}>{stage && <div className="h-full w-full [&>div]:!h-full">{stage}</div>}</div>;
  }

  return (
    <main className="grid min-h-dvh grid-cols-[16rem_1fr]">
      <aside className="flex flex-col gap-4 overflow-y-auto border-r-2 border-line bg-paper p-3 text-sm">
        <Link href="/" className="font-display text-lg font-black">
          Fixtures
        </Link>
        <Group title="Board" items={board.slice(0, displayFixtures().length)} selected={selected} onPick={(s) => set({ s })} />
        <Group title="Fast Money + final" items={board.slice(displayFixtures().length)} selected={selected} onPick={(s) => set({ s })} />
        <Group title="Team phone" items={phones} selected={selected} onPick={(s) => set({ s })} />
        <ThemeDemo look={look} onChange={(patch) => set(patch)} />
        <ToastDemo />
      </aside>
      <section className="flex min-w-0 flex-col gap-3 p-4">
        {fixture && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {(["fit", "1280", "1920"] as const).map((k) => (
                <button key={k} className={k === size ? "btn-primary !min-h-10" : "btn-secondary !min-h-10"} onClick={() => set({ size: k })}>
                  {k === "fit" ? "Fit" : `${SIZES[k].w}×${SIZES[k].h}`}
                </button>
              ))}
              <Link className="btn-secondary !min-h-10" href={`/fixtures?s=${fixture.id}&size=${size}&bare=1`}>
                Open bare
              </Link>
            </div>
            <div className="overflow-auto rounded-xl border-2 border-line">
              {size === "fit" ? stage : <div style={{ width: SIZES[size].w, height: SIZES[size].h }} className="[&>div]:!h-full [&>div]:!w-full">{stage}</div>}
            </div>
          </>
        )}
        {phone && (
          <div className="flex flex-wrap items-start gap-6">
            {PHONES.map((w) => (
              <figure key={w} className="flex flex-col gap-1">
                <figcaption className="text-sm font-semibold text-muted">{w}px</figcaption>
                <div className="h-[720px] overflow-hidden rounded-xl border-2 border-line" style={{ width: w }}>
                  <div className="[&>main]:!min-h-[720px]">
                    <BuzzerScreen view={phone.view} team={phone.team} online={phone.online} pending={phone.pending} />
                  </div>
                </div>
              </figure>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function Group({ title, items, selected, onPick }: { title: string; items: { id: string; label: string }[]; selected: string; onPick: (id: string) => void }) {
  return (
    <div>
      <div className="label">{title}</div>
      <ul className="flex flex-col gap-1">
        {items.map((f) => (
          <li key={f.id}>
            <button className={`w-full rounded-lg px-2 py-1.5 text-left ${f.id === selected ? "bg-brand text-on-brand" : "hover:bg-surface-tint"}`} onClick={() => onPick(f.id)}>
              {f.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Switch palette, mode and fonts to check every fixture in all four
 * palette × mode combinations. The look is painted on this page only;
 * light/dark uses the real per-device toggle.
 */
function ThemeDemo({ look, onChange }: { look: Look; onChange: (patch: Record<string, string>) => void }) {
  const { mode } = useMode();
  return (
    <div className="flex flex-col gap-2">
      <div className="label">Theme</div>
      <Segment items={PALETTES} value={look.palette} onPick={(palette) => onChange({ palette })} />
      <Segment
        items={[
          { id: "light", label: "Light" },
          { id: "dark", label: "Dark" },
        ]}
        value={mode}
        onPick={(m) => setPreference(m === "dark" ? "dark" : "light")}
      />
      <Segment items={HEADING_FONTS} value={look.headingFont} onPick={(heading) => onChange({ heading })} />
      <Segment items={TEXT_FONTS} value={look.textFont} onPick={(text) => onChange({ text })} />
    </div>
  );
}

function Segment({ items, value, onPick }: { items: readonly { id: string; label: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.id === value}
          className={`rounded-lg px-2 py-1 text-xs font-semibold ${item.id === value ? "bg-brand text-on-brand" : "border border-line hover:bg-surface-tint"}`}
          onClick={() => onPick(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** Fires one of each toast so their look can be reviewed next to the board. */
function ToastDemo() {
  const demos: { label: string; fire: () => void }[] = [
    { label: "Success", fire: () => notify.success("Pack saved", { description: "House Party Starter is ready to play." }) },
    { label: "Error", fire: () => notify.error("Couldn't create the room", { description: "Check the connection and try again." }) },
    { label: "Info + action", fire: () => notify.info("Team Lions released", { action: { label: "Undo", onClick: () => notify.success("Lions are back") } }) },
    { label: "Warning", fire: () => notify.warning("Only 3 main questions", { description: "TV Classic needs 4 rounds." }) },
    { label: "Title only", fire: () => notify.success("Room code copied") },
    {
      label: "Promise",
      fire: () => {
        const job = new Promise<string>((resolve, reject) => setTimeout(() => (Math.random() < 0.7 ? resolve("Office Party") : reject(new Error("offline"))), 1600));
        notify.promise(job, { loading: "Saving pack…", success: (name) => `${name} saved`, error: "Couldn't save the pack" }).catch(() => {});
      },
    },
  ];
  return (
    <div>
      <div className="label">Toasts</div>
      <ul className="flex flex-col gap-1">
        {demos.map((d) => (
          <li key={d.label}>
            <button className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-surface-tint" onClick={d.fire}>
              {d.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
