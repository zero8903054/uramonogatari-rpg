// 階段 2（前兩頁）：職業覺醒主卡 1/4 與單屏手遊角色換裝間 2/4

import { $, qsa, on } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { getHairColors, getOutfitColors, renderSpriteHtml, updateSpriteCanvas } from "./sprites.js?v=20261215c";
import { t } from "./i18n.js?v=20261216ja";

export function createResultHeroModule(store, router) {
  const { data, state } = store;
  let activeAvatarTab = "hair";

  function syncAvatarTabUi() {
    qsa("avatar-edit-tabs", ".seg-tab").forEach((b) =>
      b.classList.toggle("active", b.dataset.avtab === activeAvatarTab)
    );
    qsa("page-result-avatar", ".tray-pane").forEach((p) =>
      p.classList.toggle("active", p.dataset.avpane === activeAvatarTab)
    );
  }

  function selectDemoRole(roleId) {
    const ranked = [roleId, ...data.roleOrder.filter((r) => r !== roleId)];
    const scores = Object.fromEntries(ranked.map((r, i) => [r, Math.max(2, 16 - i * 2)]));
    state.avatar.hairColor = "default";
    state.avatar.outfitColor = "default";
    state.quizResult = {
      ...(state.quizResult || {}),
      scores, ranked, primaryId: roleId, secondId: ranked[1], subRoleId: null,
      diff: 4, tieBreakSource: null, alignKey: state.quizResult?.alignKey || "neutral_benevolent"
    };
    store.saveState();
    Audio.playSelect();
    renderResultHeroPage();
  }

  function renderResultHeroPage() {
    const res = state.quizResult;
    if (!res) return router.goToPage("page-landing");
    const isDemo = Boolean(state.isDemoMode);
    if (isDemo) {
      state.avatar.hairColor = "default";
      state.avatar.outfitColor = "default";
    }
    const role = data.roles[res.primaryId];
    const tier = !isDemo && res.subRoleId ? "high" : "basic";

    const demoBar = $("demo-role-bar");
    if (demoBar) {
      demoBar.style.display = isDemo ? "block" : "none";
      if (isDemo) {
        const gLbl = t("resultHero.demoToggleGender");
        demoBar.innerHTML = `<div class="demo-role-head"><span>${t("resultHero.demoHeader")}</span><button type="button" id="btn-demo-gender" class="preset-chip">${gLbl}</button></div><div class="demo-role-chips">${data.roleOrder.map((rid) => `<button type="button" class="demo-role-chip${rid === res.primaryId ? " active" : ""}" data-demo-role="${rid}">${data.roles[rid].name}</button>`).join("")}</div>`;
        qsa("demo-role-bar", ".demo-role-chip").forEach((btn) =>
          btn.addEventListener("click", () => selectDemoRole(btn.dataset.demoRole))
        );
        on("btn-demo-gender", () => {
          state.avatar.gender = state.avatar.gender === "female" ? "male" : "female";
          store.saveState();
          Audio.playSelect();
          renderResultHeroPage();
        });
      }
    }

    document.body.style.setProperty("--role-accent", role.accent);
    document.body.style.setProperty("--role-glow", `${role.accent}44`);
    $("res-player-tag").textContent = isDemo ? t("resultHero.demoPlayerTag") : state.playerName;
    $("res-notif-lines").innerHTML = role.systemAlert.map((l) => `<div>${l}</div>`).join("");
    $("res-emblem-svg").innerHTML = INSIGNIA_SVGS[res.primaryId][tier];
    $("res-rank-tag").textContent = !isDemo && res.subRoleId ? t("resultHero.rankTag.subRole") : role.rank;
    $("res-hero-sprite").innerHTML = renderSpriteHtml({
      roleId: res.primaryId, tier, ...state.avatar, size: 138
    });
    $("res-role-en").textContent = `${role.en} · ${role.sopRole}`;
    $("res-role-name").textContent = role.name;
    $("res-role-summary").textContent = role.summary;
    $("res-quote").textContent = role.quote;

    const tieKey = { q10: "quiz.tieBreak.q10", q9: "quiz.tieBreak.q9", default: "quiz.tieBreak.default" }[res.tieBreakSource];
    const tieLabel = tieKey ? t(tieKey) : res.tieBreakSource;
    const pills = [
      !isDemo && res.subRoleId ? `<span class="pill-badge gold">${uiIcon("star", "ic-sm")} ${t("resultHero.pill.subRole", { name: data.roles[res.subRoleId].name })}</span>` : "",
      !isDemo && res.tieBreakSource ? `<span class="pill-badge red">${uiIcon("awaken", "ic-sm")} ${t("resultHero.pill.tieBreak", { source: tieLabel })}</span>` : ""
    ].filter(Boolean);
    $("res-pills").innerHTML = pills.join("");
    $("res-pills").style.display = pills.length ? "" : "none";
    $("res-tasks-list").innerHTML = role.tasks.map((line) => `<li>${line}</li>`).join("");
    if ($("res-tasks-drawer")) $("res-tasks-drawer").open = isDemo;
    const isGenderLocked = !isDemo && Boolean(state.avatarLocked);
    qsa("hero-gender-pills", ".hero-gender-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.gender === state.avatar.gender);
      btn.disabled = isGenderLocked;
    });
    const retakeLbl = $("btn-retake-quiz")?.querySelector("[data-i18n]");
    if (retakeLbl) retakeLbl.textContent = state.roleLocked ? t("lock.btnReset") : t("resultHero.btnRetake");
    if ($("btn-res1-next")) {
      $("btn-res1-next").textContent = !isDemo && state.avatarLocked ? t("resultHero.btnViewAvatar") : t("resultHero.btnNext");
    }
  }

  function renderResultAvatarPage() {
    const res = state.quizResult;
    if (!res) return router.goToPage("page-landing");
    const isDemo = Boolean(state.isDemoMode);
    const isLocked = !isDemo && Boolean(state.avatarLocked);
    if (isDemo) {
      state.avatar.hairColor = "default";
      state.avatar.outfitColor = "default";
    }
    const role = data.roles[res.primaryId];
    const tier = !isDemo && res.subRoleId ? "high" : "basic";
    state.avatarPreviewTier = tier;
    const fullTitle = tier === "high" ? `${t("resultAvatar.highPrefix")}${role.name}` : role.name;

    if ($("btn-random-avatar")) $("btn-random-avatar").style.display = isDemo || isLocked ? "none" : "";
    if ($("avatar-demo-note")) $("avatar-demo-note").style.display = isDemo ? "block" : "none";
    if ($("avatar-lock-note")) $("avatar-lock-note").style.display = isLocked ? "block" : "none";
    if ($("avatar-tray")) $("avatar-tray").classList.toggle("is-locked", isLocked);
    if ($("btn-avatar-next")) {
      $("btn-avatar-next").textContent = !isDemo && !isLocked ? t("resultAvatar.btnConfirmNext") : t("resultAvatar.btnNext");
    }
    if ($("avatar-edit-tabs")) $("avatar-edit-tabs").style.display = isDemo ? "none" : "";

    updateSpriteCanvas($("avatar-main-sprite"), {
      roleId: res.primaryId, tier, ...state.avatar, size: 186
    });
    $("avatar-stage-title").textContent = fullTitle;

    const isColorUnlocked = (c) => !c.shopId || state.ownedShop.has(c.shopId);
    const renderDotSwatches = (elId, labelId, list, stateKey, attr) => {
      const cur = list.find((c) => c.id === state.avatar[stateKey]) || list[0];
      if ($(labelId)) $(labelId).textContent = cur.name;
      $(elId).innerHTML = list
        .map((c) => {
          const shopLocked = !isColorUnlocked(c);
          const boughtDye = Boolean(c.shopId && state.ownedShop.has(c.shopId));
          const lockedOut = shopLocked || (isLocked && !boughtDye);
          const cls = `swatch-dot-btn${c.id === state.avatar[stateKey] ? " active" : ""}${shopLocked ? " is-shop-locked" : ""}`;
          return `
          <button type="button" class="${cls}" data-${attr}="${c.id}" style="background:${c.swatch};" title="${c.name}" aria-label="${c.name}" ${!shopLocked && lockedOut ? "disabled" : ""}></button>
        `;
        })
        .join("");
      const pane = $(elId).closest(".tray-pane");
      if (pane && !pane.querySelector(".swatch-shop-hint")) {
        const hint = document.createElement("div");
        hint.className = "swatch-shop-hint";
        pane.appendChild(hint);
      }
      const hintEl = pane?.querySelector(".swatch-shop-hint");
      if (hintEl) hintEl.textContent = t("resultAvatar.shopHint");

      qsa(elId, ".swatch-dot-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute(`data-${attr}`);
          const c = list.find((x) => x.id === id);
          if (!c) return;
          if (!isColorUnlocked(c)) {
            Audio.playClick();
            router.showToast(t("resultAvatar.shopLockedToast", { name: c.name }), "lock");
            return;
          }
          const boughtDye = Boolean(c.shopId && state.ownedShop.has(c.shopId));
          if (!state.isDemoMode && state.avatarLocked && !boughtDye) return;
          state.avatar[stateKey] = id;
          store.saveState();
          Audio.playSelect();
          renderResultAvatarPage();
        });
      });
    };

    renderDotSwatches("avatar-hair-pills", "avatar-hair-name", getHairColors(), "hairColor", "hair-color");
    renderDotSwatches("avatar-color-pills", "avatar-outfit-name", getOutfitColors(), "outfitColor", "outfit-color");
    if (isDemo) {
      qsa("page-result-avatar", ".tray-pane").forEach((p) => p.classList.remove("active"));
    } else {
      syncAvatarTabUi();
    }
  }

  function bindResultHeroEvents() {
    on("btn-res1-next", () => {
      state.avatarPreviewTier = state.quizResult?.subRoleId ? "high" : "basic";
      Audio.playClick();
      router.goToPage("page-result-avatar");
    });
    on("btn-res1-direct", () => {
      if (!state.isDemoMode && !state.avatarLocked) {
        state.avatarLocked = true;
        store.saveState();
      }
      Audio.playClick();
      router.goToPage("page-result-guild");
    });
    on("btn-avatar-prev", () => { Audio.playClick(); router.goToPage("page-result-hero"); });
    on("btn-avatar-next", () => {
      if (!state.isDemoMode && !state.avatarLocked) {
        state.avatarLocked = true;
        store.saveState();
        router.showToast(t("lock.avatarConfirmed"), "check");
      }
      Audio.playClick();
      router.goToPage("page-result-deep");
    });

    qsa("avatar-edit-tabs", ".seg-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeAvatarTab = btn.dataset.avtab;
        Audio.playClick();
        if (isDemo) {
      qsa("page-result-avatar", ".tray-pane").forEach((p) => p.classList.remove("active"));
    } else {
      syncAvatarTabUi();
    }
      });
    });

    qsa("hero-gender-pills", ".hero-gender-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!state.isDemoMode && state.avatarLocked) return;
        state.avatar.gender = btn.dataset.gender;
        store.saveState();
        Audio.playSelect();
        renderResultHeroPage();
      });
    });

    on("btn-random-avatar", () => {
      if (!state.isDemoMode && state.avatarLocked) return;
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      const availHair = getHairColors().filter((c) => !c.shopId || state.ownedShop.has(c.shopId));
      const availOutfit = getOutfitColors().filter((c) => !c.shopId || state.ownedShop.has(c.shopId));
      state.avatar = {
        ...state.avatar,
        hairColor: pick(availHair).id,
        outfitColor: pick(availOutfit).id
      };
      store.saveState();
      Audio.playAwaken();
      renderResultAvatarPage();
    });
  }

  return { renderResultHeroPage, renderResultAvatarPage, bindResultHeroEvents };
}
