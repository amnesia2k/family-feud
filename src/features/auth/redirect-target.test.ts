import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_AFTER_AUTH, safeRedirect } from "./redirect-target.ts";

test("keeps same-site paths", () => {
  assert.equal(safeRedirect("/host/packs?x=1"), "/host/packs?x=1");
});

test("falls back when nothing was asked for", () => {
  assert.equal(safeRedirect(null), DEFAULT_AFTER_AUTH);
  assert.equal(safeRedirect(""), DEFAULT_AFTER_AUTH);
});

test("refuses other sites", () => {
  for (const url of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)"]) {
    assert.equal(safeRedirect(url), DEFAULT_AFTER_AUTH, url);
  }
});
