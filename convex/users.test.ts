import { Webhook } from "svix";
import { beforeAll, describe, expect, test } from "vitest";
import { STARTER_PACK_ID } from "../src/games/survey-says/starter-pack.ts";
import { api } from "./_generated/api";
import { asHost, newBackend } from "./test.setup";

/** A throwaway signing secret in Svix's format (base64 after the prefix). */
const SECRET = `whsec_${btoa("test-signing-secret-32-bytes-long")}`;

type Backend = ReturnType<typeof newBackend>;

/** Post a Clerk event the way Svix signs it. */
async function sendClerkEvent(t: Backend, event: unknown, secret = SECRET) {
  const body = JSON.stringify(event);
  const id = `msg_${crypto.randomUUID()}`;
  const now = new Date();
  const signature = new Webhook(secret).sign(id, now, body);
  return await t.fetch("/clerk-users-webhook", {
    method: "POST",
    headers: {
      "svix-id": id,
      "svix-timestamp": String(Math.floor(now.getTime() / 1000)),
      "svix-signature": signature,
    },
    body,
  });
}

function clerkUser(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    first_name: "Tola",
    last_name: "Ade",
    username: "tola",
    image_url: "https://img.clerk.test/tola.png",
    primary_email_address_id: "idn_1",
    email_addresses: [
      { id: "idn_0", email_address: "old@example.com" },
      { id: "idn_1", email_address: "tola@example.com" },
    ],
    ...overrides,
  };
}

const allRows = (t: Backend) =>
  t.run(async (ctx) => ({
    users: await ctx.db.query("users").collect(),
    packs: await ctx.db.query("packs").collect(),
    rooms: await ctx.db.query("rooms").collect(),
    events: await ctx.db.query("events").collect(),
    eventGuests: await ctx.db.query("eventGuests").collect(),
    participants: await ctx.db.query("participants").collect(),
    actions: await ctx.db.query("actions").collect(),
  }));

beforeAll(() => {
  process.env.CLERK_WEBHOOK_SECRET = SECRET;
});

describe("Clerk webhook", () => {
  test("sign-up and profile edits keep the users table in step", async () => {
    const t = newBackend();
    expect((await sendClerkEvent(t, { type: "user.created", data: clerkUser("host-1") })).status).toBe(200);
    expect((await sendClerkEvent(t, { type: "user.updated", data: clerkUser("host-1", { first_name: "Tolu", username: null }) })).status).toBe(200);

    const { users } = await allRows(t);
    expect(users).toHaveLength(1);
    // The primary address, not the first one; a cleared username is dropped, not kept stale.
    expect(users[0]).toMatchObject({ clerkId: "host-1", firstName: "Tolu", lastName: "Ade", email: "tola@example.com" });
    expect(users[0].username).toBeUndefined();
    expect(await asHost(t).query(api.users.me, {})).toMatchObject({ firstName: "Tolu", email: "tola@example.com" });
  });

  test("a request without a valid signature changes nothing", async () => {
    const t = newBackend();
    const forged = await sendClerkEvent(t, { type: "user.created", data: clerkUser("host-1") }, `whsec_${btoa("someone-elses-secret-value!!")}`);
    expect(forged.status).toBe(400);
    const unsigned = await t.fetch("/clerk-users-webhook", { method: "POST", body: JSON.stringify({ type: "user.created", data: clerkUser("host-1") }) });
    expect(unsigned.status).toBe(400);
    expect((await allRows(t)).users).toHaveLength(0);
  });

  test("events we don't follow are acknowledged and ignored", async () => {
    const t = newBackend();
    const res = await sendClerkEvent(t, { type: "session.created", data: { id: "sess_1" } });
    expect(res.status).toBe(200);
    expect((await allRows(t)).users).toHaveLength(0);
  });

  test("deleting an account removes the host's packs and games, and only theirs", async () => {
    const t = newBackend();
    const host = asHost(t, "host-1");
    const other = asHost(t, "host-2");

    await host.mutation(api.packs.create, { from: { kind: "blank" } });
    const { roomId, code } = await host.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID });
    const phone = await t.mutation(api.participants.join, { code, name: "Lions" });
    if (!phone.ok) throw new Error("claim failed");
    const party = await host.mutation(api.events.create, { name: "Party" });
    await t.mutation(api.events.join, { code: party.code, name: "Ada" });
    // A recorded command, as a retried buzz or host action leaves behind.
    await t.run((ctx) => ctx.db.insert("actions", { roomId, actionId: "h:action-0001", result: { ok: true }, createdAt: Date.now() }));
    await other.mutation(api.packs.create, { from: { kind: "blank" } });
    await other.mutation(api.rooms.create, { gameId: "survey-says", packId: STARTER_PACK_ID });

    expect((await sendClerkEvent(t, { type: "user.deleted", data: { id: "host-1", deleted: true } })).status).toBe(200);
    await t.finishAllScheduledFunctions(() => {});

    const rows = await allRows(t);
    expect(rows.users.map((u) => u.clerkId)).toEqual(["host-2"]);
    expect(rows.packs).toHaveLength(1);
    expect(rows.rooms).toHaveLength(1);
    expect(rows.events).toHaveLength(1);
    expect(rows.eventGuests).toHaveLength(0);
    expect(rows.participants).toHaveLength(0);
    expect(rows.actions).toHaveLength(0);
    expect(await t.query(api.rooms.displayRoom, { roomId })).toEqual({ status: "notFound" });
  });
});

describe("first visit", () => {
  test("ensure creates the host's row once, even if the webhook arrives too", async () => {
    const t = newBackend();
    const host = asHost(t, "host-1");
    expect(await host.query(api.users.me, {})).toBeNull();

    const first = await host.mutation(api.users.ensure, {});
    await sendClerkEvent(t, { type: "user.created", data: clerkUser("host-1") });
    expect(await host.mutation(api.users.ensure, {})).toBe(first);

    const { users } = await allRows(t);
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({ _id: first, firstName: "Tola" });
  });

  test("ensure needs a signed-in host", async () => {
    const t = newBackend();
    await expect(t.mutation(api.users.ensure, {})).rejects.toThrow(/Sign in/);
  });
});
