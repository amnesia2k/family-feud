"use client";

import { LoadingScreen } from "@/components/loading-screen.tsx";
import { useUser } from "@clerk/nextjs";
import { AppShell, PageTitle } from "@/components/app-shell";
import { DisplaySection } from "./display-section.tsx";
import { EmailSection } from "./email-section.tsx";
import { GoogleSection } from "./google-section.tsx";
import { PasswordSection } from "./password-section.tsx";
import { ProfileSection } from "./profile-section.tsx";
import { useReverifyPrompt } from "./use-reverify.tsx";

/** The host's own account: profile, emails, password and Google, all on our own screens. */
export function AccountSettings() {
  const { user } = useUser();
  const { onNeedsReverification, dialog } = useReverifyPrompt();

  return (
    <AppShell>
      <PageTitle title="Your account" subtitle="Your name, display, sign-in details and connected accounts." />
      {user ? (
        <div className="flex max-w-3xl flex-col gap-6">
          <ProfileSection user={user} onNeedsReverification={onNeedsReverification} />
          <DisplaySection />
          <EmailSection user={user} onNeedsReverification={onNeedsReverification} />
          <PasswordSection user={user} onNeedsReverification={onNeedsReverification} />
          <GoogleSection user={user} onNeedsReverification={onNeedsReverification} />
        </div>
      ) : (
        <LoadingScreen variant="inline" label="Loading your account" />
      )}
      {dialog}
    </AppShell>
  );
}
