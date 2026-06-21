import { getAllTabWindows, openManagerPage } from "./src/chromeTabs.mjs";
import { applyStaticTranslations, t } from "./src/i18n.mjs";
import { getHostname, summarizeWindows, tabLabel } from "./src/tabAnalysis.mjs";

const elements = {};

document.addEventListener("DOMContentLoaded", () => {
  document.title = t("popupTitle");
  applyStaticTranslations();

  elements.windowCount = document.querySelector("#window-count");
  elements.tabCount = document.querySelector("#tab-count");
  elements.duplicateCount = document.querySelector("#duplicate-count");
  elements.duplicateTabCount = document.querySelector("#duplicate-tab-count");
  elements.previewList = document.querySelector("#duplicate-preview-list");
  elements.status = document.querySelector("#popup-status");
  elements.refreshButton = document.querySelector("#refresh-button");
  elements.openManagerButton = document.querySelector("#open-manager-button");

  elements.refreshButton.addEventListener("click", loadPopup);
  elements.openManagerButton.addEventListener("click", openManagerPage);

  loadPopup();
});

async function loadPopup() {
  setStatus(t("loadingTabs"));
  elements.refreshButton.disabled = true;

  try {
    const windows = await getAllTabWindows();
    const summary = summarizeWindows(windows);
    renderSummary(summary);
    renderDuplicatePreview(summary);
    setStatus(statusText(summary));
  } catch (error) {
    renderSummary(summarizeWindows([]));
    renderError(error);
  } finally {
    elements.refreshButton.disabled = false;
  }
}

function renderSummary(summary) {
  elements.windowCount.textContent = String(summary.windowCount);
  elements.tabCount.textContent = String(summary.tabCount);
  elements.duplicateCount.textContent = String(summary.duplicateGroupCount);
  elements.duplicateTabCount.textContent = t("tabCount", String(summary.duplicateTabCount));
}

function renderDuplicatePreview(summary) {
  elements.previewList.replaceChildren();

  if (summary.duplicateGroups.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-state";
    emptyState.textContent = t("noDuplicateTabsFound");
    elements.previewList.append(emptyState);
    return;
  }

  const previewGroups = summary.duplicateGroups.slice(0, 3);
  for (const group of previewGroups) {
    elements.previewList.append(createPreviewItem(group));
  }

  if (summary.duplicateGroups.length > previewGroups.length) {
    const more = document.createElement("p");
    more.className = "more-text";
    more.textContent = t(
      "moreGroupsInManager",
      String(summary.duplicateGroups.length - previewGroups.length)
    );
    elements.previewList.append(more);
  }
}

function createPreviewItem(group) {
  const item = document.createElement("article");
  item.className = "preview-item";

  const title = document.createElement("h3");
  title.textContent = tabLabel(group.tabs[0], t("untitledTab"));

  const meta = document.createElement("p");
  const host = getHostname(group.tabs[0].url || group.tabs[0].pendingUrl);
  meta.textContent = `${t("tabCount", String(group.tabs.length))}${host ? ` · ${host}` : ""}`;

  item.append(title, meta);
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

function renderError(error) {
  elements.previewList.replaceChildren();
  elements.status.textContent = error?.message || t("readTabsError");
  elements.status.classList.add("error");
}
