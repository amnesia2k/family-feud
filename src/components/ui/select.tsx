"use client";

// A select-only combobox (WAI-ARIA APG pattern) styled to match the app.
// Focus stays on the trigger button; the open list is driven by
// aria-activedescendant. Keyboard: ↑/↓, Home/End, PageUp/PageDown,
// Enter/Space to choose, Escape or Tab to close, and type-to-jump.

import { useEffect, useId, useRef, useState } from "react";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  /** Small pill after the label, e.g. "Built-in". */
  badge?: string;
  /** Second line under the label. Shown in red when the option is disabled. */
  hint?: string;
  disabled?: boolean;
}

interface SelectProps<T extends string> {
  /** Id for the trigger, so a <label htmlFor> can point at it. */
  id?: string;
  value: T | "";
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  /** Adds a hidden input so the value is submitted with a native form. */
  name?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}

export function Select<T extends string>({
  id,
  value,
  options,
  onChange,
  placeholder = "Choose…",
  name,
  disabled,
  className = "",
  "aria-label": ariaLabel,
}: SelectProps<T>) {
  const autoId = useId();
  const triggerId = id ?? `${autoId}-trigger`;
  const listId = `${autoId}-list`;
  const optionId = (i: number) => `${autoId}-opt-${i}`;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const typeahead = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [dropUp, setDropUp] = useState(false);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;

  // Keep the highlighted option visible while moving through a long list.
  useEffect(() => {
    if (open && active >= 0) document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // optionId is derived from a stable useId value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  function enabledFrom(start: number, step: 1 | -1): number {
    for (let i = start; i >= 0 && i < options.length; i += step) if (!options[i].disabled) return i;
    return -1;
  }

  function openMenu(highlight?: number) {
    if (disabled || options.length === 0) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom;
      setDropUp(below < 300 && rect.top > below);
    }
    setActive(highlight ?? (selectedIndex >= 0 && !options[selectedIndex].disabled ? selectedIndex : enabledFrom(0, 1)));
    setOpen(true);
  }

  function choose(i: number) {
    const o = options[i];
    if (!o || o.disabled) return;
    if (o.value !== value) onChange(o.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function move(next: number) {
    if (next >= 0) setActive(next);
  }

  function jumpByText(key: string) {
    const now = Date.now();
    const t = typeahead.current;
    t.text = now - t.at > 600 ? key : t.text + key;
    t.at = now;
    const query = t.text.toLowerCase();
    const from = open ? active : selectedIndex;
    const order = options.map((_, k) => (from + 1 + k) % options.length);
    // A repeated single letter cycles through matches; a longer query refines.
    const startAt = query.length > 1 ? order.map((k) => (k - 1 + options.length) % options.length) : order;
    const hit = startAt.find((k) => !options[k].disabled && options[k].label.toLowerCase().startsWith(query));
    if (hit === undefined) return;
    if (open) setActive(hit);
    else choose(hit);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    const k = e.key;
    if (!open) {
      if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || k === " ") {
        e.preventDefault();
        if (k === "ArrowUp") openMenu(enabledFrom(options.length - 1, -1));
        else openMenu();
      } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        jumpByText(k);
      }
      return;
    }
    switch (k) {
      case "ArrowDown":
        e.preventDefault();
        return move(enabledFrom(active + 1, 1));
      case "ArrowUp":
        e.preventDefault();
        if (e.altKey) return choose(active);
        return move(enabledFrom(active - 1, -1));
      case "Home":
      case "PageUp":
        e.preventDefault();
        return move(enabledFrom(0, 1));
      case "End":
      case "PageDown":
        e.preventDefault();
        return move(enabledFrom(options.length - 1, -1));
      case "Enter":
      case " ":
        e.preventDefault();
        return choose(active);
      case "Escape":
        e.preventDefault();
        return setOpen(false);
      case "Tab":
        return setOpen(false);
      default:
        if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) jumpByText(k);
    }
  }

  return (
    <div className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className={`input flex items-center focus:!outline-none focus-visible:!outline-none justify-between gap-3 text-left ${open ? "!border-brand" : ""} ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected ? (
            <>
              <span className="truncate">{selected.label}</span>
              {selected.badge && <Badge>{selected.badge}</Badge>}
            </>
          ) : (
            <span className="truncate text-muted">{placeholder}</span>
          )}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`h-5 w-5 shrink-0 text-brand transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        >
          <path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <ul
        id={listId}
        role="listbox"
        aria-labelledby={triggerId}
        hidden={!open}
        tabIndex={-1}
        // Keep focus on the trigger so blur doesn't close the list mid-click.
        onMouseDown={(e) => e.preventDefault()}
        className={`absolute right-0 left-0 z-30 max-h-72 overflow-y-auto rounded-[var(--radius-panel)] border-2 border-brand bg-paper p-1.5 shadow-[0_4px_0_var(--color-brand-edge)] ${
          dropUp ? "bottom-full mb-2" : "top-full mt-2"
        }`}
      >
        {options.map((o, i) => {
          const isSelected = i === selectedIndex;
          const isActive = i === active;
          return (
            <li
              key={o.value}
              id={optionId(i)}
              role="option"
              aria-selected={isSelected}
              aria-disabled={o.disabled || undefined}
              onClick={() => choose(i)}
              onMouseMove={() => !o.disabled && active !== i && setActive(i)}
              className={`flex min-h-12 items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 ${
                o.disabled ? "cursor-not-allowed" : "cursor-pointer"
              } ${isActive ? "bg-surface-tint" : ""}`}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`flex items-center gap-2 ${o.disabled ? "text-muted" : ""} ${isSelected ? "font-semibold" : ""}`}>
                  <span className="truncate">{o.label}</span>
                  {o.badge && <Badge muted={o.disabled}>{o.badge}</Badge>}
                </span>
                {o.hint && <span className={`text-sm ${o.disabled ? "font-semibold text-strike" : "text-muted"}`}>{o.hint}</span>}
              </span>
              <span aria-hidden="true" className={`w-5 shrink-0 text-center font-black text-brand ${isSelected ? "" : "invisible"}`}>
                ✓
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Badge({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 font-display text-xs font-black ${muted ? "bg-canvas text-muted" : "bg-accent text-on-accent"}`}
    >
      {children}
    </span>
  );
}
