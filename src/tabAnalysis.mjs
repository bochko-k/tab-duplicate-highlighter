export function normalizeTabUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return "";
  }

  try {
    const url = new URL(rawUrl);
    url.hash = "";

    const pathname = normalizePathname(url.pathname);
    const origin = url.origin === "null" ? `${url.protocol}` : url.origin;

    if (url.protocol === "chrome:" || url.protocol === "chrome-extension:") {
      return `${url.protocol}//${url.host}${pathname}${url.search}`;
    }

    if (url.protocol === "about:") {
      return `${url.protocol}${pathname}${url.search}`;
    }

    return `${origin}${pathname}${url.search}`;
  } catch {
    return rawUrl.trim();
  }
}

export function groupDuplicateTabs(tabs) {
  const groupsByKey = new Map();

  for (const tab of tabs) {
    const key = normalizeTabUrl(tab.url || tab.pendingUrl || "");
    if (!key) {
      continue;
    }

    if (!groupsByKey.has(key)) {
      groupsByKey.set(key, {
        key,
        displayUrl: stripHash(tab.url || tab.pendingUrl || ""),
        tabs: [],
      });
    }

    groupsByKey.get(key).tabs.push(tab);
  }

  return [...groupsByKey.values()].filter((group) => group.tabs.length > 1);
}

export function chooseTabsToClose(groupTabs, options = {}) {
  const closePinned = options.closePinned === true;
  const tabs = [...groupTabs].sort(compareTabPosition);
  const keeper = chooseKeeper(tabs);

  return tabs
    .filter((tab) => {
      if (tab.id === keeper?.id) {
        return false;
      }

      return closePinned || !tab.pinned;
    })
    .sort((first, second) => first.id - second.id);
}

export function summarizeWindows(windows) {
  const safeWindows = Array.isArray(windows) ? windows : [];
  const tabs = safeWindows.flatMap((window) =>
    (window.tabs || []).map((tab) => ({
      ...tab,
      windowId: tab.windowId ?? window.id,
    }))
  );
  const duplicateGroups = groupDuplicateTabs(tabs);
  const duplicateKeyByTabId = new Map();

  for (const group of duplicateGroups) {
    for (const tab of group.tabs) {
      duplicateKeyByTabId.set(tab.id, group.key);
    }
  }

  return {
    duplicateGroupCount: duplicateGroups.length,
    duplicateGroups,
    duplicateKeyByTabId,
    duplicateTabCount: duplicateGroups.reduce(
      (total, group) => total + group.tabs.length,
      0
    ),
    tabCount: tabs.length,
    tabs,
    windowCount: safeWindows.length,
    windows: safeWindows,
  };
}

export function getHostname(rawUrl) {
  if (!rawUrl) {
    return "";
  }

  try {
    const url = new URL(rawUrl);
    if (url.protocol === "chrome:" || url.protocol === "chrome-extension:") {
      return url.protocol.replace(":", "");
    }
    if (url.protocol === "about:") {
      return "about";
    }
    return url.hostname || url.protocol.replace(":", "");
  } catch {
    return "";
  }
}

export function tabLabel(tab, fallback = "Без назви") {
  return tab.title || tab.url || tab.pendingUrl || fallback;
}

function chooseKeeper(tabs) {
  return (
    tabs.find((tab) => tab.active) ||
    tabs.find((tab) => tab.pinned) ||
    tabs[0] ||
    null
  );
}

function compareTabPosition(first, second) {
  const firstWindow = first.windowId ?? Number.MAX_SAFE_INTEGER;
  const secondWindow = second.windowId ?? Number.MAX_SAFE_INTEGER;

  if (firstWindow !== secondWindow) {
    return firstWindow - secondWindow;
  }

  return (first.index ?? 0) - (second.index ?? 0);
}

function normalizePathname(pathname) {
  if (!pathname || pathname === "/") {
    return "";
  }

  return pathname.replace(/\/+$/, "");
}

function stripHash(rawUrl) {
  if (!rawUrl) {
    return "";
  }

  try {
    const url = new URL(rawUrl);
    url.hash = "";
    return url.href;
  } catch {
    return rawUrl;
  }
}
