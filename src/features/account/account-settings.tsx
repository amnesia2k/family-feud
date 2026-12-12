"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import { useUser } from "@clerk/nextjs";
import { AppShell, PageTitle } from "@/components/app-shell";
import { SiteIcon } from "@/components/site-icon";
import { Avatar } from "@/components/ui/avatar.tsx";
import { Chip } from "@/components/ui/chip.tsx";
import { DisplaySection } from "./display-section.tsx";
import { EmailSection } from "./email-section.tsx";
import { GoogleSection } from "./google-section.tsx";
import { PasswordSection } from "./password-section.tsx";
import { ProfileSection } from "./profile-section.tsx";
import { useReverifyPrompt } from "./use-reverify.tsx";

/** The settings sub-nav: anchors into the one page, so nothing reloads. */
const SECTIONS = [
  { id: "profile", label: "Profile", icon: "users" },
  { id: "display", label: "Display", icon: "palette" },
  { id: "email", label: "Email", icon: "info" },
  { id: "password", label: "Password", icon: "key" },
  { id: "connected", label: "Connected accounts", icon: "link" },
];

/** The host's own account: profile, look, emails, password and Google, all on our own screens. */
export function AccountSettings() {
  const { user } = useUser();
  const { onNeedsReverification, dialog } = useReverifyPrompt();

  return (
    <AppShell>
      <PageTitle eyebrow="Settings" title="Your account" subtitle="Your name, the look your guests see, and how you sign in." />
      {user ? (
        <>
          <section className="relative flex flex-wrap items-center gap-5 overflow-hidden rounded-[var(--radius-sheet)] bg-brand p-6 text-on-brand sm:p-8" style={{ boxShadow: "0 6px 0 var(--color-brand-edge)" }}>
            <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "radial-gradient(currentColor 1.2px, transparent 1.6px)", backgroundSize: "22px 22px" }} aria-hidden="true" />
            <div className="relative rounded-full ring-4 ring-on-brand/30">
              <Avatar name={user.fullName || user.username || "Host"} seed={user.id} size="lg" />
            </div>
            <div className="relative min-w-0">
              <p className="font-display text-2xl leading-tight font-bold break-words sm:text-3xl">{user.fullName || user.username}</p>
              <p className="opacity-85 break-all">{user.primaryEmailAddress?.emailAddress}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Chip className="!bg-on-brand/15 !text-on-brand">Host</Chip>
                {user.createdAt && <Chip className="!bg-on-brand/15 !text-on-brand">Hosting since {user.createdAt.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</Chip>}
              </div>
            </div>
          </section>

          <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
            <nav aria-label="Settings sections" className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-8 lg:flex-col lg:overflow-visible">
              {SECTIONS.map((s) => (
                <a key={s.id} href={`#${s.id}`} className="flex shrink-0 items-center gap-2.5 rounded-[var(--radius-control)] border-2 border-line bg-paper px-3.5 py-2.5 font-display font-semibold text-ink hover:border-brand hover:text-brand lg:border-transparent lg:bg-transparent">
                  <SiteIcon name={s.icon} className="h-5 w-5 text-muted" />
                  {s.label}
                </a>
              ))}
            </nav>
            <div className="settings-stack flex min-w-0 flex-col gap-6">
              <div id="profile">
                <ProfileSection user={user} onNeedsReverification={onNeedsReverification} />
              </div>
              <DisplaySection />
              <div id="email">
                <EmailSection user={user} onNeedsReverification={onNeedsReverification} />
              </div>
              <div id="password">
                <PasswordSection user={user} onNeedsReverification={onNeedsReverification} />
              </div>
              <div id="connected">
                <GoogleSection user={user} onNeedsReverification={onNeedsReverification} />
              </div>
            </div>
          </div>
        </>
      ) : (
        <LoadingScreen variant="inline" label="Loading your account" />
      )}
      {dialog}
    </AppShell>
  );
}
