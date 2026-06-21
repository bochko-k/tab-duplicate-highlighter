import assert from "node:assert/strict";
import test from "node:test";

import {
  chooseTabsToClose,
  groupDuplicateTabs,
  normalizeTabUrl,
  summarizeWindows,
} from "../src/tabAnalysis.mjs";

test("normalizeTabUrl ignores fragments and trailing slashes while keeping query strings", () => {
  assert.equal(
    normalizeTabUrl("https://Example.com/docs/#intro"),
    normalizeTabUrl("https://example.com/docs")
  );
  assert.notEqual(
    normalizeTabUrl("https://example.com/docs?view=compact"),
    normalizeTabUrl("https://example.com/docs?view=full")
  );
});

test("normalizeTabUrl handles browser URLs and missing tab URLs without throwing", () => {
  assert.equal(
    normalizeTabUrl("chrome://extensions/#shortcuts"),
    "chrome://extensions"
  );
  assert.equal(normalizeTabUrl(""), "");
  assert.equal(normalizeTabUrl(undefined), "");
});

test("groupDuplicateTabs returns only normalized URL groups with more than one tab", () => {
  const tabs = [
    makeTab({ id: 1, url: "https://example.com/a#one" }),
    makeTab({ id: 2, url: "https://example.com/a#two" }),
    makeTab({ id: 3, url: "https://example.com/a?state=1" }),
    makeTab({ id: 4, url: "chrome://extensions/" }),
    makeTab({ id: 5, url: "chrome://extensions/#shortcuts" }),
  ];

  const groups = groupDuplicateTabs(tabs);

  assert.equal(groups.length, 2);
  assert.deepEqual(
    groups.map((group) => group.tabs.map((tab) => tab.id)),
    [
      [1, 2],
      [4, 5],
    ]
  );
});

test("chooseTabsToClose keeps active tab first and does not close pinned extras by default", () => {
  const group = [
    makeTab({ id: 1, windowId: 2, index: 0, pinned: true }),
    makeTab({ id: 2, windowId: 1, index: 0, active: true }),
    makeTab({ id: 3, windowId: 1, index: 1 }),
    makeTab({ id: 4, windowId: 3, index: 0, pinned: true }),
  ];

  assert.deepEqual(chooseTabsToClose(group).map((tab) => tab.id), [3]);
});

test("chooseTabsToClose falls back to pinned tab, then earliest tab by window and index", () => {
  const pinnedGroup = [
    makeTab({ id: 7, windowId: 4, index: 4 }),
    makeTab({ id: 8, windowId: 4, index: 3, pinned: true }),
    makeTab({ id: 9, windowId: 1, index: 0 }),
  ];
  const ordinaryGroup = [
    makeTab({ id: 12, windowId: 3, index: 0 }),
    makeTab({ id: 10, windowId: 2, index: 5 }),
    makeTab({ id: 11, windowId: 2, index: 1 }),
  ];

  assert.deepEqual(chooseTabsToClose(pinnedGroup).map((tab) => tab.id), [7, 9]);
  assert.deepEqual(chooseTabsToClose(ordinaryGroup).map((tab) => tab.id), [10, 12]);
});

test("summarizeWindows flattens tabs and reports duplicate totals", () => {
  const windows = [
    {
      id: 1,
      focused: true,
      tabs: [
        makeTab({ id: 1, windowId: 1, url: "https://example.com/a" }),
        makeTab({ id: 2, windowId: 1, url: "https://example.com/b" }),
      ],
    },
    {
      id: 2,
      focused: false,
      tabs: [makeTab({ id: 3, windowId: 2, url: "https://example.com/a#x" })],
    },
  ];

  const summary = summarizeWindows(windows);

  assert.equal(summary.windowCount, 2);
  assert.equal(summary.tabCount, 3);
  assert.equal(summary.duplicateGroupCount, 1);
  assert.equal(summary.duplicateTabCount, 2);
  assert.equal(summary.duplicateKeyByTabId.get(1), summary.duplicateKeyByTabId.get(3));
});

function makeTab(overrides = {}) {
  return {
    active: false,
    favIconUrl: "",
    id: 100,
    index: 0,
    pinned: false,
    title: "Example",
    url: "https://example.com/",
    windowId: 1,
    ...overrides,
  };
}
