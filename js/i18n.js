// 輕量雙語引擎（繁體中文 zh / 日文 ja）：URL 參數 ?lang=ja 偵測、模板插值與靜態 DOM 套用

const LANG_STORAGE_KEY = "uramonogatari_lang_v1";
let currentLang = "zh";
let currentDict = {};

export function detectInitialLang() {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "ja" || q === "jp") return "ja";
    if (q === "zh" || q === "zh-Hant" || q === "tw") return "zh";
  } catch (_) {}
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "ja" || saved === "zh") return saved;
  } catch (_) {}
  return "zh";
}

export function getLang() {
  return currentLang;
}

export function initI18n(lang, dict, opts = {}) {
  currentLang = lang === "ja" ? "ja" : "zh";
  currentDict = dict || {};
  document.documentElement.lang = currentLang === "ja" ? "ja" : "zh-Hant";
  try {
    localStorage.setItem(LANG_STORAGE_KEY, currentLang);
  } catch (_) {}
  if (opts.syncUrl) {
    try {
      const url = new URL(window.location.href);
      if (currentLang === "ja") url.searchParams.set("lang", "ja");
      else url.searchParams.delete("lang");
      window.history.replaceState(null, "", url.toString());
    } catch (_) {}
  }
}

export function t(key, vars) {
  let str = Object.prototype.hasOwnProperty.call(currentDict, key) ? currentDict[key] : key;
  if (vars) {
    Object.keys(vars).forEach((k) => {
      str = str.replaceAll(`{${k}}`, String(vars[k] ?? ""));
    });
  }
  return str;
}

export function applyStaticI18n(root = document) {
  if (root === document && currentDict["html.title"]) {
    document.title = t("html.title");
  }
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  root.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.setAttribute("placeholder", t(el.dataset.i18nPh));
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.setAttribute("title", t(el.dataset.i18nTitle));
  });
  root.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
}
