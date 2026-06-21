import { chooseTabsToClose } from "./tabAnalysis.mjs";

export async function getAllTabWindows() {
  ensureChromeApi();

  const windows = await chrome.windows.getAll({ populate: true });
  return windows.map((window, position) => ({
    ...window,
    displayIndex: position + 1,
    tabs: [...(window.tabs || [])].sort((first, second) => first.index - second.index),
  }));
}

export async function focusTab(tab) {
  ensureChromeApi();

  if (!Number.isInteger(tab?.id)) {
    throw new Error("Не вдалося визначити вкладку для переходу.");
  }

  await chrome.tabs.update(tab.id, { active: true });

  if (Number.isInteger(tab.windowId)) {
    await chrome.windows.update(tab.windowId, { focused: true });
  }
}

export async function closeTab(tabId) {
  ensureChromeApi();

  if (!Number.isInteger(tabId)) {
    throw new Error("Не вдалося визначити вкладку для закриття.");
  }

  await chrome.tabs.remove(tabId);
}

export async function closeTabs(tabIds) {
  ensureChromeApi();

  const safeTabIds = tabIds.filter(Number.isInteger);
  if (safeTabIds.length === 0) {
    return [];
  }

  await chrome.tabs.remove(safeTabIds);
  return safeTabIds;
}

export async function closeDuplicateExtras(groupTabs) {
  const tabsToClose = chooseTabsToClose(groupTabs);
  await closeTabs(tabsToClose.map((tab) => tab.id));
  return tabsToClose;
}

export async function openManagerPage() {
  ensureChromeApi();

  await chrome.tabs.create({
    active: true,
    url: chrome.runtime.getURL("manager.html"),
  });
}

export function ensureChromeApi() {
  if (!globalThis.chrome?.windows?.getAll || !globalThis.chrome?.tabs) {
    throw new Error("Відкрийте цю сторінку як встановлене Chrome-розширення.");
  }
}
