import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { MyRooms } from "@/features/games/my-rooms.tsx";

export const metadata: Metadata = pageMeta({ title: "My Rooms", description: "Every room you've set up, newest first.", index: false });

// Private page behind the host sign-in gate (see host/layout.tsx). Each nested
// host route opts out of instant-navigation validation itself.
export const instant = false;

export default function RoomsPage() {
  return <MyRooms />;
}
