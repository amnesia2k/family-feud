"use client";

import { useState, type ComponentProps } from "react";
import { SiteIcon } from "./site-icon";

/**
 * A password field with a show/hide button. Hosts often type long passwords
 * on a phone (Clerk wants 15+ characters), where one typo is easy to make and
 * hard to spot behind the dots.
 */
export function PasswordInput({ className = "input", ...input }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...input} type={visible ? "text" : "password"} className={`${className} pr-12`} />
      <button
        type="button"
        className="absolute inset-y-0 right-1 my-auto grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        aria-controls={input.id}
        onClick={() => setVisible((v) => !v)}
      >
        <SiteIcon name={visible ? "eye-off" : "eye"} className="h-5 w-5" />
      </button>
    </div>
  );
}
