/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as crons from "../crons.js";
import type * as events from "../events.js";
import type * as http from "../http.js";
import type * as media from "../media.js";
import type * as metrics from "../metrics.js";
import type * as model_auth from "../model/auth.js";
import type * as model_cloudinary from "../model/cloudinary.js";
import type * as model_errors from "../model/errors.js";
import type * as model_events from "../model/events.js";
import type * as model_images from "../model/images.js";
import type * as model_look from "../model/look.js";
import type * as model_metrics from "../model/metrics.js";
import type * as model_packs from "../model/packs.js";
import type * as model_participants from "../model/participants.js";
import type * as model_rooms from "../model/rooms.js";
import type * as model_tokens from "../model/tokens.js";
import type * as model_users from "../model/users.js";
import type * as model_validators from "../model/validators.js";
import type * as model_webhooks from "../model/webhooks.js";
import type * as packs from "../packs.js";
import type * as participants from "../participants.js";
import type * as presence from "../presence.js";
import type * as rooms from "../rooms.js";
import type * as time from "../time.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  crons: typeof crons;
  events: typeof events;
  http: typeof http;
  media: typeof media;
  metrics: typeof metrics;
  "model/auth": typeof model_auth;
  "model/cloudinary": typeof model_cloudinary;
  "model/errors": typeof model_errors;
  "model/events": typeof model_events;
  "model/images": typeof model_images;
  "model/look": typeof model_look;
  "model/metrics": typeof model_metrics;
  "model/packs": typeof model_packs;
  "model/participants": typeof model_participants;
  "model/rooms": typeof model_rooms;
  "model/tokens": typeof model_tokens;
  "model/users": typeof model_users;
  "model/validators": typeof model_validators;
  "model/webhooks": typeof model_webhooks;
  packs: typeof packs;
  participants: typeof participants;
  presence: typeof presence;
  rooms: typeof rooms;
  time: typeof time;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  presence: import("@convex-dev/presence/_generated/component.js").ComponentApi<"presence">;
};
