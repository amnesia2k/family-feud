import type { ReactNode } from "react";

/** A titled block of the gallery. */
export function GallerySection({ id, title, intro, children }: { id: string; title: string; intro: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-6 flex-col gap-5" aria-labelledby={`${id}-title`}>
      <div>
        <h2 id={`${id}-title`} className="font-display text-3xl font-bold text-balance">
          {title}
        </h2>
        <p className="max-w-2xl text-pretty text-muted">{intro}</p>
      </div>
      {children}
    </section>
  );
}

/** A labelled specimen inside a section. */
export function Specimen({ label, children, tone = "paper" }: { label: string; children: ReactNode; tone?: "paper" | "stage" }) {
  const surface = tone === "stage" ? "surface-dark bg-stage text-on-stage" : "bg-paper";
  return (
    <figure className={`flex flex-col gap-3 rounded-[var(--radius-panel)] border border-line p-4 ${surface}`}>
      <figcaption className={`text-xs font-bold tracking-wide uppercase ${tone === "stage" ? "opacity-70" : "text-muted"}`}>{label}</figcaption>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </figure>
  );
}
