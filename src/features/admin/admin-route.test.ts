import assert from "node:assert/strict";
import { test } from "node:test";
import { adminDecision, parseAdminIds } from "./admin-route.ts";

const SECRET = "/ops-k3v9q2m8x7w4";
const ADMINS = parseAdminIds(" user_admin , ,user_two");

test("the admin list ignores blanks and spaces", () => {
  assert.deepEqual([...ADMINS], ["user_admin", "user_two"]);
});

test("only a listed admin at the secret path gets the dashboard", () => {
  assert.equal(adminDecision({ path: SECRET, adminPath: SECRET, userId: "user_admin", adminIds: ADMINS }).kind, "admin");
  assert.equal(adminDecision({ path: SECRET, adminPath: SECRET, userId: "user_other", adminIds: ADMINS }).kind, "missing");
  assert.equal(adminDecision({ path: SECRET, adminPath: SECRET, userId: null, adminIds: ADMINS }).kind, "missing");
});

test("the real route is a 404 for everyone, admins included", () => {
  assert.equal(adminDecision({ path: "/admin", adminPath: SECRET, userId: "user_admin", adminIds: ADMINS }).kind, "missing");
  assert.equal(adminDecision({ path: "/admin/anything", adminPath: undefined, userId: null, adminIds: ADMINS }).kind, "missing");
});

test("other pages pass, including ones that only start like the secret", () => {
  assert.equal(adminDecision({ path: "/host", adminPath: SECRET, userId: null, adminIds: ADMINS }).kind, "pass");
  assert.equal(adminDecision({ path: `${SECRET}x`, adminPath: SECRET, userId: "user_admin", adminIds: ADMINS }).kind, "pass");
});

test("with no secret path set, the dashboard is off", () => {
  assert.equal(adminDecision({ path: "/ops-k3v9q2m8x7w4", adminPath: undefined, userId: "user_admin", adminIds: ADMINS }).kind, "pass");
});
