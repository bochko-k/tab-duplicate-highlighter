export function t(messageName, substitutions = []) {
  const values = Array.isArray(substitutions) ? substitutions : [substitutions];
  const getMessage = globalThis.chrome?.i18n?.getMessage;
  const message =
    values.length === 0
      ? getMessage?.(messageName)
      : getMessage?.(messageName, values);

  return message || messageName;
}

export function applyStaticTranslations(root = document) {
  for (const element of root.querySelectorAll("[data-i18n]")) {
    element.textContent = t(element.dataset.i18n);
  }

  for (const element of root.querySelectorAll("[data-i18n-aria-label]")) {
    element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
  }

  for (const element of root.querySelectorAll("[data-i18n-title]")) {
    element.setAttribute("title", t(element.dataset.i18nTitle));
  }
}
