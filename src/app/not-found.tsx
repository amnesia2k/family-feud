import type { Metadata } from "next";
import { ErrorScreen } from "@/features/errors/error-screen.tsx";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return <ErrorScreen title="We couldn't find that page" body="The link may be old or mistyped. Joining a game? Check the room code on the TV." />;
}
