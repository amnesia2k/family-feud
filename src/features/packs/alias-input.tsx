"use client";

import { useState } from "react";

interface AliasInputProps {
  id: string;
  value: string[];
  onChange: (aliases: string[]) => void;
  disabled?: boolean;
}

/**
 * Comma-separated alternatives. Keeps the raw text locally so typing a comma
 * or a trailing space isn't swallowed by the trim on every keystroke.
 */
export function AliasInput({ id, value, onChange, disabled }: AliasInputProps) {
  const [text, setText] = useState(value.join(", "));
  return (
    <input
      id={id}
      className="input"
      value={text}
      disabled={disabled}
      placeholder="e.g. Jollof, fried rice"
      onChange={(e) => {
        setText(e.target.value);
        onChange(
          e.target.value
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}
