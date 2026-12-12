import { Webhook } from "svix";
import { z } from "zod";
import { dropEmpty, type UserProfile } from "./users";

/**
 * Clerk delivers webhooks through Svix. This file is the only place that
 * knows that, so swapping the provider or the verifier touches nothing else.
 */

/** The account events the users table follows. Clerk sends many more; those are ignored. */
export type ClerkUserEvent =
  | { type: "user.upserted"; clerkId: string; profile: UserProfile }
  | { type: "user.deleted"; clerkId: string };

/**
 * The verified event, or "invalid" when the signature does not match (a
 * forged or replayed request), or "ignored" for events we don't follow.
 */
export async function readClerkWebhook(req: Request, secret: string): Promise<ClerkUserEvent | "invalid" | "ignored"> {
  const body = await req.text();
  const headers = {
    "svix-id": req.headers.get("svix-id") ?? "",
    "svix-timestamp": req.headers.get("svix-timestamp") ?? "",
    "svix-signature": req.headers.get("svix-signature") ?? "",
  };
  try {
    // Checks the HMAC and rejects timestamps more than 5 minutes off, so a
    // captured request cannot be replayed later.
    new Webhook(secret).verify(body, headers);
  } catch {
    return "invalid";
  }
  return parseClerkEvent(JSON.parse(body));
}

const emailSchema = z.object({ id: z.string(), email_address: z.string() });

// Clerk's payload carries far more than this; we read only what we keep.
const userSchema = z.object({
  id: z.string().min(1),
  first_name: z.string().nullish(),
  last_name: z.string().nullish(),
  username: z.string().nullish(),
  image_url: z.string().nullish(),
  primary_email_address_id: z.string().nullish(),
  email_addresses: z.array(emailSchema).default([]),
});

const eventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("user.created"), data: userSchema }),
  z.object({ type: z.literal("user.updated"), data: userSchema }),
  z.object({ type: z.literal("user.deleted"), data: z.object({ id: z.string().min(1) }) }),
]);

export function parseClerkEvent(payload: unknown): ClerkUserEvent | "ignored" {
  const parsed = eventSchema.safeParse(payload);
  if (!parsed.success) return "ignored";
  const event = parsed.data;
  if (event.type === "user.deleted") return { type: "user.deleted", clerkId: event.data.id };
  const user = event.data;
  const email = user.email_addresses.find((e) => e.id === user.primary_email_address_id)?.email_address;
  return {
    type: "user.upserted",
    clerkId: user.id,
    profile: dropEmpty({
      firstName: user.first_name,
      lastName: user.last_name,
      username: user.username,
      email,
      imageUrl: user.image_url,
    }),
  };
}
