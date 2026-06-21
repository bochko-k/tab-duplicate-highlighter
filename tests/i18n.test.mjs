import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const localeCodes = ["uk", "en"];

test("all supported locales define the same message keys", () => {
  const locales = localeCodes.map((localeCode) => [
    localeCode,
    readMessages(localeCode),
  ]);
  const defaultKeys = Object.keys(locales[0][1]).sort();

  for (const [localeCode, messages] of locales) {
    assert.deepEqual(
      Object.keys(messages).sort(),
      defaultKeys,
      `${localeCode} locale keys differ from uk`
    );
  }
});

test("messages used by manifest exist in every supported locale", () => {
  for (const localeCode of localeCodes) {
    const messages = readMessages(localeCode);

    assert.equal(typeof messages.extensionName.message, "string");
    assert.equal(typeof messages.extensionDescription.message, "string");
    assert.equal(typeof messages.actionTitle.message, "string");
  }
});

test("locale strings include popup and manager labels", () => {
  const messages = readMessages("en");

  assert.equal(messages.popupTitle.message, "Duplicate tabs");
  assert.equal(messages.managerTitle.message, "Tab manager");
  assert.equal(messages.refreshButton.message, "Refresh");
  assert.equal(messages.openManagerButton.message, "Open manager");
});

function readMessages(localeCode) {
  return JSON.parse(
    readFileSync(`_locales/${localeCode}/messages.json`, "utf8")
  );
}
