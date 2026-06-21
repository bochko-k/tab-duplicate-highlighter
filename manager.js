import {
  closeDuplicateExtras,
  closeTab,
  focusTab,
  getAllTabWindows,
} from "./src/chromeTabs.mjs";
import { applyStaticTranslations, t } from "./src/i18n.mjs";
import {
  chooseTabsToClose,
  getHostname,
  summarizeWindows,
  tabLabel,
} from "./src/tabAnalysis.mjs";

const duplicatePalette = [
  { accent: "#d14f3f", tint: "#fff0ed" },
  { accent: "#147d7e", tint: "#e7f7f7" },
  { accent: "#946200", tint: "#fff5dc" },
  { accent: "#3867c8", tint: "#edf3ff" },
  { accent: "#8a4db8", tint: "#f5edfb" },
  { accent: "#247344", tint: "#eaf7ef" },
];

const state = {
  groupMetaByKey: new Map(),
  summary: null,
  tabById: new Map(),
};

const elements = {};

document.addEventListener("DOMContentLoaded", () => {
  document.title = t("managerTitle");
  applyStaticTranslations();

  elements.windowCount = document.querySelector("#window-count");
  elements.tabCount = document.querySelector("#tab-count");
  elements.duplicateGroupCount = document.querySelector("#duplicate-group-count");
  elements.duplicateTabCount = document.querySelector("#duplicate-tab-count");
  elements.status = document.querySelector("#manager-status");
  elements.refreshButton = document.querySelector("#refresh-button");
  elements.duplicateGroups = document.querySelector("#duplicate-groups");
  elements.windowsList = document.querySelector("#windows-list");

  elements.refreshButton.addEventListener("click", () => refreshTabs());
  elements.duplicateGroups.addEventListener("click", handleDuplicateGroupClick);
  elements.windowsList.addEventListener("click", handleWindowListClick);

  refreshTabs();
});

async function refreshTabs(successMessage = "") {
  setStatus(successMessage || t("loadingTabs"));
  elements.refreshButton.disabled = true;

  try {
    const windows = await getAllTabWindows();
    const summary = summarizeWindows(windows);
    state.summary = summary;
    state.tabById = new Map(summary.tabs.map((tab) => [tab.id, tab]));
    state.groupMetaByKey = buildGroupMeta(summary.duplicateGroups);

    renderSummary(summary);
    renderDuplicateGroups(summary.duplicateGroups);
    renderWindows(summary.windows, summary.duplicateKeyByTabId);
    setStatus(successMessage || statusText(summary));
  } catch (error) {
    state.summary = summarizeWindows([]);
    state.tabById = new Map();
    state.groupMetaByKey = new Map();
    renderSummary(state.summary);
    renderDuplicateGroups([]);
    renderWindows([], new Map());
    setError(error?.message || t("readTabsError"));
  } finally {
    elements.refreshButton.disabled = false;
  }
}

function renderSummary(summary) {
  elements.windowCount.textContent = String(summary.windowCount);
  elements.tabCount.textContent = String(summary.tabCount);
  elements.duplicateGroupCount.textContent = String(summary.duplicateGroupCount);
  elements.duplicateTabCount.textContent = String(summary.duplicateTabCount);
}

function renderDuplicateGroups(groups) {
  elements.duplicateGroups.replaceChildren();

  if (groups.length === 0) {
    elements.duplicateGroups.append(emptyState(t("noDuplicateTabsFound")));
    return;
  }

  groups.forEach((group, index) => {
    const meta = state.groupMetaByKey.get(group.key);
    const groupElement = document.createElement("article");
    groupElement.className = "duplicate-group";
    groupElement.style.setProperty("--dupe-color", meta.color.accent);
    groupElement.style.setProperty("--dupe-tint", meta.color.tint);

    const header = document.createElement("div");
    header.className = "duplicate-group-header";

    const title = document.createElement("h3");
    title.textContent = tabLabel(group.tabs[0], t("untitledTab"));

    const count = document.createElement("span");
    count.className = "duplicate-count";
    count.textContent = t("tabCount", String(group.tabs.length));

    header.append(title, count);

    const url = document.createElement("p");
    url.className = "tab-url";
    url.textContent = group.displayUrl || t("urlUnavailable");

    const closeCandidates = chooseTabsToClose(group.tabs);
    const closeButton = document.createElement("button");
    closeButton.className = "small-button danger";
    closeButton.dataset.action = "close-extras";
    closeButton.dataset.groupIndex = String(index);
    closeButton.disabled = closeCandidates.length === 0;
    closeButton.type = "button";
    closeButton.textContent =
      closeCandidates.length === 0
        ? t("noExtrasButton")
        : t("closeExtrasButton", String(closeCandidates.length));

    groupElement.append(header, url, closeButton);
    elements.duplicateGroups.append(groupElement);
  });
}

function renderWindows(windows, duplicateKeyByTabId) {
  elements.windowsList.replaceChildren();

  if (windows.length === 0) {
    elements.windowsList.append(emptyState(t("noOpenWindowsFound")));
    return;
  }

  for (const window of windows) {
    elements.windowsList.append(createWindowPanel(window, duplicateKeyByTabId));
  }
}

function createWindowPanel(window, duplicateKeyByTabId) {
  const panel = document.createElement("article");
  panel.className = "window-panel";

  const header = document.createElement("header");
  header.className = "window-header";

  const title = document.createElement("h3");
  title.textContent = t("windowTitle", String(window.displayIndex ?? window.id));

  const meta = document.createElement("span");
  meta.className = "window-meta";
  const tabCount = window.tabs?.length || 0;
  meta.textContent = t(
    window.focused ? "tabsInWindowMetaFocused" : "tabsInWindowMeta",
    String(tabCount)
  );

  header.append(title, meta);
  panel.append(header);

  const list = document.createElement("div");
  list.className = "tab-list";

  for (const tab of window.tabs || []) {
    list.append(createTabRow(tab, duplicateKeyByTabId.get(tab.id)));
  }

  panel.append(list);
  return panel;
}

function createTabRow(tab, duplicateKey) {
  const row = document.createElement("article");
  row.className = duplicateKey ? "tab-row duplicate" : "tab-row";

  if (duplicateKey) {
    const meta = state.groupMetaByKey.get(duplicateKey);
    row.style.setProperty("--dupe-color", meta.color.accent);
    row.style.setProperty("--dupe-tint", meta.color.tint);
  }

  const favicon = createFavicon(tab);

  const content = document.createElement("div");
  content.className = "tab-content";

  const titleLine = document.createElement("div");
  titleLine.className = "tab-title-line";

  const title = document.createElement("h4");
  title.textContent = tabLabel(tab, t("untitledTab"));

  const badges = document.createElement("div");
  badges.className = "tab-badges";
  if (tab.active) {
    badges.append(badge(t("activeBadge")));
  }
  if (tab.pinned) {
    badges.append(badge(t("pinnedBadge")));
  }
  if (duplicateKey) {
    badges.append(badge(t("duplicateBadge"), "warning"));
  }

  titleLine.append(title, badges);

  const url = document.createElement("p");
  url.className = "tab-url";
  const rawUrl = tab.url || tab.pendingUrl || "";
  const host = getHostname(rawUrl);
  url.textContent = rawUrl || (host ? host : t("urlUnavailable"));

  content.append(titleLine, url);

  const actions = document.createElement("div");
  actions.className = "tab-actions";

  const focusButton = document.createElement("button");
  focusButton.className = "small-button";
  focusButton.dataset.action = "focus";
  focusButton.dataset.tabId = String(tab.id);
  focusButton.disabled = !Number.isInteger(tab.id);
  focusButton.type = "button";
  focusButton.textContent = t("focusButton");

  const closeButton = document.createElement("button");
  closeButton.className = "small-button danger";
  closeButton.dataset.action = "close";
  closeButton.dataset.tabId = String(tab.id);
  closeButton.disabled = !Number.isInteger(tab.id);
  closeButton.type = "button";
  closeButton.textContent = t("closeButton");

  actions.append(focusButton, closeButton);
  row.append(favicon, content, actions);
  return row;
}

function createFavicon(tab) {
  if (tab.favIconUrl) {
    const image = document.createElement("img");
    image.className = "favicon";
    image.src = tab.favIconUrl;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.replaceWith(faviconFallback());
    });
    return image;
  }

  return faviconFallback();
}

function faviconFallback() {
  const fallback = document.createElement("span");
  fallback.className = "favicon fallback";
  fallback.setAttribute("aria-hidden", "true");
  fallback.textContent = "";
  return fallback;
}

function badge(text, variant = "") {
  const item = document.createElement("span");
  item.className = variant ? `badge ${variant}` : "badge";
  item.textContent = text;
  return item;
}

async function handleWindowListClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const tabId = Number(button.dataset.tabId);
  const tab = state.tabById.get(tabId);

  try {
    if (button.dataset.action === "focus") {
      await focusTab(tab);
      setStatus(t("tabActivatedStatus"));
    }

    if (button.dataset.action === "close") {
      await closeTab(tabId);
      await refreshTabs(t("tabClosedStatus"));
    }
  } catch (error) {
    setError(error?.message || t("actionFailed"));
  }
}

async function handleDuplicateGroupClick(event) {
  const button = event.target.closest("button[data-action='close-extras']");
  if (!button) {
    return;
  }

  const group = state.summary?.duplicateGroups[Number(button.dataset.groupIndex)];
  if (!group) {
    return;
  }

  const tabsToClose = chooseTabsToClose(group.tabs);
  if (tabsToClose.length === 0) {
    setStatus(t("noSafeTabsInGroup"));
    return;
  }

  const confirmed = window.confirm(
    t("closeExtrasConfirm", String(tabsToClose.length))
  );
  if (!confirmed) {
    return;
  }

  try {
    await closeDuplicateExtras(group.tabs);
    await refreshTabs(t("extrasClosedStatus"));
  } catch (error) {
    setError(error?.message || t("closeExtrasError"));
  }
}

function buildGroupMeta(groups) {
  const meta = new Map();
  groups.forEach((group, index) => {
    meta.set(group.key, {
      color: duplicatePalette[index % duplicatePalette.length],
      number: index + 1,
    });
  });
  return meta;
}

function emptyState(message) {
  const item = document.createElement("p");
  item.className = "empty-state";
  item.textContent = message;
  return item;
}

function statusText(summary) {
  if (summary.tabCount === 0) {
    return t("noOpenTabsStatus");
  }

  if (summary.duplicateGroupCount === 0) {
    return t("allClearStatus");
  }

  return t("duplicateGroupsStatus", String(summary.duplicateGroupCount));
}

function setStatus(message) {
  elements.status.textContent = message;
  elements.status.classList.remove("error");
}

function setError(message) {
  elements.status.textContent = message;
  elements.status.classList.add("error");
}
