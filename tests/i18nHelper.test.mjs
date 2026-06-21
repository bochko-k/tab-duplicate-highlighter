import assert from "node:assert/strict";
import test from "node:test";

import { t } from "../src/i18n.mjs";

test("t calls chrome.i18n.getMessage without substitutions when none are needed", () => {
  const calls = [];
  const originalChrome = globalThis.chrome;
  globalThis.chrome = {
    i18n: {
      getMessage(...args) {
        calls.push(args);
        return args.length === 1 && args[0] === "refreshButton" ? "Оновити" : "";
      },
    },
  };

  try {
    assert.equal(t("refreshButton"), "Оновити");
    assert.deepEqual(calls, [["refreshButton"]]);
  } finally {
    globalThis.chrome = originalChrome;
  }
});

test("t passes substitutions only when a message needs them", () => {
  const originalChrome = globalThis.chrome;
  globalThis.chrome = {
    i18n: {
      getMessage(messageName, substitutions) {
        assert.equal(messageName, "tabCount");
        assert.deepEqual(substitutions, ["3"]);
        return "3 вкладки";
      },
    },
  };

  try {
    assert.equal(t("tabCount", "3"), "3 вкладки");
  } finally {
    globalThis.chrome = originalChrome;
  }
});
