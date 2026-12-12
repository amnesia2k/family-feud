import assert from "node:assert/strict";
import { test } from "node:test";
import { passwordProblem, passwordStrength } from "./password-rules.ts";

test("accepts passwords that meet every rule", () => {
  for (const ok of ["Test1234$", "Test1234#", "Test1234@", "aB3!aB3!"]) {
    assert.equal(passwordProblem(ok), null, ok);
    assert.deepEqual(passwordStrength(ok), { level: 3, label: "Strong" });
  }
});

test("names what is missing", () => {
  assert.equal(passwordProblem("Test1234"), "Your password needs a special character like $ # @ !.");
  assert.equal(passwordProblem("test"), "Your password needs at least 8 characters, an uppercase letter, a number and a special character like $ # @ !.");
});

test("a space is not a special character", () => {
  assert.notEqual(passwordProblem("Test 1234"), null);
});

test("strength climbs from weak to strong", () => {
  assert.equal(passwordStrength("").level, 0);
  assert.equal(passwordStrength("abc").label, "Weak");
  assert.equal(passwordStrength("abcD1").label, "Okay");
  assert.equal(passwordStrength("abcD1$xy").label, "Strong");
});
