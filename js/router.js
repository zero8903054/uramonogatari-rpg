// 頁面路由、底部手遊導覽列同步、頂部精簡 HUD 更新、公會更名與 Toast 提示

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { UI_ICONS, uiIcon } from "./icons.js";
import { t } from "./i18n.js?v=20261216ja";

const PAGE_TO_PHASE = {
  "page-landing": 1, "page-pick-role": 1, "page-quiz": 1, "page-loading": 1, "page-class-pick": 1,
  "page-result-hero": 2, "page-result-avatar": 2, "page-result-deep": 2, "page-result-guild": 2,
  "page-party-main": 3, "page-party-gallery": 3,
  "page-quest-hall": 4, "page-quest-shop": 4, "page-quest-setup": 4,
  "page-quest-relay": 4, "page-quest-proof": 4, "page-quest-peer": 4
};

const FLOW_PAGES = new Set([
  "page-pick-role", "page-quiz", "page-loading", "page-class-pick",
  "page-quest-setup", "page-quest-relay", "page-quest-proof", "page-quest-peer"
]);

const PHASE_HOME = ["", "page-landing", "page-result-hero", "page-party-main", "page-quest-hall"];

export function createRouter(store) {
  const { data, state } = store;
  const renderers = {};
  let toastTimer = null;
  let onGuildRenamed = () => {};
  let onResetAll = () => {};

  function registerRenderers(map) {
    Object.assign(renderers, map);
  }

  function setGuildRenameHook(fn) {
    onGuildRenamed = fn;
  }

  function setResetHook(fn) {
    onResetAll = fn;
  }

  function showToast(msg, iconName) {
    const el = $("toast");
    el.innerHTML = (iconName ? `${uiIcon(iconName, "ic-gold")}` : "") + `<span class="toast-msg">${esc(msg)}</span>`;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), data.config.defaults.toastDurationMs);
  }

  function updateTopHud() {
    const info = store.getLevelInfo();
    const lvls = data.config.levels;
    const maxExp = lvls[lvls.length - 1].minExp;
    const isParchment = state.theme === "parchment";
    if ($("btn-brand-home")) $("btn-brand-home").classList.toggle("is-unclaimed", !state.guildNamed);
    if ($("hud-res-pill")) $("hud-res-pill").classList.toggle("is-unclaimed", !state.guildNamed);
    if ($("hud-guild-name")) $("hud-guild-name").textContent = state.guildName;
    $("hud-lv").textContent = `LV.${info.lv}`;
    $("hud-exp").textContent =
      info.lv < lvls.length ? `${state.guildExp}/${info.nextExp}` : `${state.guildExp} MAX`;
    if ($("hud-exp-bar")) {
      $("hud-exp-bar").style.width = `${Math.min(100, Math.round((state.guildExp / maxExp) * 100))}%`;
    }
    $("hud-gp").textContent = state.guildGp;
    document.body.classList.toggle("theme-parchment", isParchment);
    $("btn-theme").querySelector(".ui-ic").innerHTML = UI_ICONS[isParchment ? "theme_dq" : "theme_parchment"];
    $("btn-theme-label").textContent = t("hud.btnTheme.label");
    if ($("btn-mute-label")) $("btn-mute-label").textContent = t(Audio.isMuted() ? "hud.btnMute.off" : "hud.btnMute.on");
    if ($("btn-lang-label")) $("btn-lang-label").textContent = t("hud.btnLang.label");
  }

  function syncResultSubsteps() {
    const decided = !state.isDemoMode && Boolean(state.adventureStarted || (state.avatarLocked && state.guildNameLocked));
    ["page-result-hero", "page-result-avatar", "page-result-deep", "page-result-guild"].forEach((pid) => {
      const strip = $(pid)?.querySelector(".substep-strip");
      if (!strip) return;
      strip.classList.toggle("is-decided", decided);
      const p1 = strip.querySelector('[data-i18n="result.substep.1"]');
      const p2 = strip.querySelector('[data-i18n="result.substep.2"]');
      const p3 = strip.querySelector('[data-i18n="result.substep.3"]');
      const p4 = strip.querySelector('[data-i18n="result.substep.4"]');
      if (p1) p1.textContent = t(decided ? "result.substepDecided.1" : "result.substep.1");
      if (p2) p2.style.display = decided ? "none" : "";
      if (p3) p3.textContent = t(decided ? "result.substepDecided.3" : "result.substep.3");
      if (p4) p4.style.display = decided ? "none" : "";
    });
  }

  function goToPage(pageId, opts) {
    if (
      state.currentPage === "page-result-avatar" &&
      pageId !== "page-result-avatar" &&
      pageId !== "page-result-hero" &&
      !state.isDemoMode &&
      state.quizResult &&
      !state.avatarLocked
    ) {
      state.avatarLocked = true;
      store.saveState();
    }
    state.currentPage = pageId;
    document.body.classList.toggle("in-flow", FLOW_PAGES.has(pageId));
    qsa(document, ".page-view").forEach((s) => s.classList.toggle("active", s.id === pageId));
    const activePhase = PAGE_TO_PHASE[pageId] || 1;
    qsa(document, ".bnav-item").forEach((btn) => {
      const p = Number(btn.dataset.phase);
      btn.classList.toggle("active", p === activePhase);
      btn.classList.toggle(
        "done",
        (p <= 2 && Boolean(state.quizResult) && activePhase > p) || (p === 3 && activePhase > 3)
      );
    });
    syncResultSubsteps();
    renderers[pageId]?.();
    if (!opts?.noScroll) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function applyGuildName(rawName, celebrate, opts) {
    if (state.guildNameLocked && !opts?.force) {
      showToast(t("lock.guildNameToast"), "lock");
      return false;
    }
    const clean = (rawName || "").trim() || data.config.defaults.guildName;
    state.guildName = clean;
    state.guildNamed = true;
    state.guildNameLocked = true;
    if ($("guild-name-input")) $("guild-name-input").value = clean;
    store.saveState();
    updateTopHud();
    syncResultSubsteps();
    onGuildRenamed(clean);
    if (celebrate) {
      Audio.playAwaken();
      showToast(t("router.toast.guildUpdated", { guild: clean }), "guild");
    }
    return true;
  }

  function executeResetAll() {
    if ($("reset-warn-modal")) $("reset-warn-modal").style.display = "none";
    store.resetAllState();
    if ($("player-name-input")) $("player-name-input").value = "";
    if ($("guild-name-input")) $("guild-name-input").value = "";
    if ($("party-rename-bar")) $("party-rename-bar").style.display = "none";
    onResetAll();
    updateTopHud();
    Audio.playClick();
    goToPage("page-landing");
    showToast(t("reset.toast.done"), "reset");
    return true;
  }

  function resetAll() {
    const modal = $("reset-warn-modal");
    if (modal) {
      Audio.playBossAlert();
      modal.style.display = "flex";
      return false;
    }
    if (!window.confirm(t("reset.confirm"))) return false;
    return executeResetAll();
  }

  function bindGlobalNavEvents() {
    on("btn-brand-home", () => { Audio.playClick(); goToPage("page-landing"); });
    on("btn-theme", () => {
      state.theme = state.theme === "hud" ? "parchment" : "hud";
      Audio.playClick();
      store.saveState();
      updateTopHud();
    });
    on("btn-mute", () => {
      const muted = Audio.toggleMute();
      $("btn-mute").querySelector(".ui-ic").innerHTML = UI_ICONS[muted ? "sound_off" : "sound_on"];
      $("btn-mute-label").textContent = t(muted ? "hud.btnMute.off" : "hud.btnMute.on");
    });
    on("btn-global-reset", () => resetAll());
    on("btn-reset-cancel", () => {
      Audio.playClick();
      if ($("reset-warn-modal")) $("reset-warn-modal").style.display = "none";
    });
    on("btn-reset-confirm", () => executeResetAll());
    on("reset-warn-modal", (e) => {
      if (e.target === $("reset-warn-modal")) {
        Audio.playClick();
        $("reset-warn-modal").style.display = "none";
      }
    });
    qsa(document, ".bnav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const phase = Number(btn.dataset.phase);
        Audio.playClick();
        if (phase === 2) {
          if (!state.quizResult) {
            showToast(t("router.toast.needQuizFirst"), "awaken");
            return goToPage("page-landing");
          }
          if (
            state.quizResult.version === 2 &&
            !state.quizResult.chosenRoleId &&
            !state.isDemoMode &&
            !state.quizResult.isManualPick
          ) {
            return goToPage("page-class-pick");
          }
        }
        goToPage(PHASE_HOME[phase]);
      });
    });
    qsa(document, "[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-goto");
        if (target === "page-quest-proof") {
          const q = store.getActiveQuest();
          const allOk = q && q.checklist.every((_, i) => state.questChecks[i]?.status === "verified");
          if (!allOk) {
            showToast(t("router.toast.needAllBatons"), "relay");
            return;
          }
        }
        Audio.playClick();
        goToPage(target);
      });
    });
  }

  return {
    registerRenderers,
    setGuildRenameHook,
    setResetHook,
    showToast,
    updateTopHud,
    goToPage,
    applyGuildName,
    resetAll,
    bindGlobalNavEvents
  };
}
