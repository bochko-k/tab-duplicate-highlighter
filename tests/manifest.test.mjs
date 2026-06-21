import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("manifest only requests tab access for the duplicate tab manager", () => {
  const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));

  assert.deepEqual(manifest.permissions, ["tabs"]);
  assert.equal(manifest.permissions.includes("processes"), false);
});

test("manifest is wired to Chrome i18n messages", () => {
  const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));

  assert.equal(manifest.default_locale, "uk");
  assert.equal(manifest.name, "__MSG_extensionName__");
  assert.equal(manifest.description, "__MSG_extensionDescription__");
  assert.equal(manifest.action.default_title, "__MSG_actionTitle__");
});
