import { v } from "convex/values";
import { action, query } from "./_generated/server";
import { requireHost } from "./model/auth";
import { ErrorCode, fail } from "./model/errors";
import { imageStore } from "./model/images";

// Pictures for packs. Hosts upload straight to the image store with a signed
// permission from here; every screen turns image IDs into URLs with the
// template from `config`.

/** How screens build picture URLs; null when this deployment has no image store. Public: it holds no secret. */
export const config = query({
  args: {},
  returns: v.union(v.null(), v.object({ urlTemplate: v.string() })),
  handler: async () => {
    const store = imageStore();
    return store ? { urlTemplate: store.urlTemplate() } : null;
  },
});

/** A signed, single-picture upload for a signed-in host. */
export const signUpload = action({
  args: {},
  returns: v.object({ url: v.string(), fields: v.record(v.string(), v.string()), fileField: v.string() }),
  handler: async (ctx) => {
    await requireHost(ctx);
    const store = imageStore();
    if (!store) fail(ErrorCode.imagesNotConfigured, "Picture uploads aren't set up on this server yet.");
    return store.signUpload(Date.now());
  },
});
