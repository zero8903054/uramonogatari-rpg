// 階段 2（前兩頁）：職業覺醒主卡 1/4 與單屏手遊角色換裝間 2/4

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { getHairColors, getOutfitColors, renderSpriteHtml, updateSpriteCanvas } from "./sprites.js?v=20261217zzu";
import { t } from "./i18n.js?v=20261216ja";
import { buildDemoQuizResult } from "./quizScoring.js?v=20261217v2";
import { mountSignatureBlock } from "./signature.js?v=20261217zzh";
import { renderTreasureShelfHtml, renderTreasureExpPillHtml } from "./treasures.js?v=20261219za";

export function createResultHeroModule(store, router, onSelectCandidate) {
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
    state.avatar.hairColor = "default";
    state.avatar.outfitColor = "default";
    state.quizResult = buildDemoQuizResult(roleId, data);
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
    const role = data.roles[res.primaryId] || data.roles[data.roleOrder[0]];
    const roleLv = isDemo
      ? { lv: 1, tier: "basic", minExp: 0, nextExp: 200, title: role.rank }
      : store.getRoleLevelInfo();
    const tier = roleLv.tier;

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

    const switchWrap = $("res-switch-wrap");
    if (switchWrap) {
      const canSwitch = !isDemo && !res.isManualPick && !state.avatarLocked && !state.adventureStarted
        && res.version === 2 && Array.isArray(res.candidates) && res.candidates.length === 2;
      const isOnTop1 = canSwitch && res.primaryId === res.candidates[0];
      const otherId = canSwitch ? (isOnTop1 ? res.candidates[1] : res.candidates[0]) : null;
      const otherRole = otherId ? data.roles[otherId] : null;
      if (canSwitch && otherRole) {
        const labelKey = isOnTop1 ? "resultHero.btnSwitchCandidate" : "resultHero.btnSwitchPrimary";
        switchWrap.innerHTML = `<button type="button" id="btn-switch-candidate" class="res-switch-btn">${esc(t(labelKey, { name: otherRole.name }))}</button>`;
        on("btn-switch-candidate", () => onSelectCandidate?.(otherId));
      } else {
        switchWrap.innerHTML = "";
      }
    }

    document.body.style.setProperty("--role-accent", role.accent);
    document.body.style.setProperty("--role-glow", `${role.accent}44`);
    $("res-player-tag").textContent = isDemo ? t("resultHero.demoPlayerTag") : state.playerName;
    $("res-notif-lines").innerHTML = role.systemAlert.map((l) => `<div>${l}</div>`).join("");
    $("res-emblem-svg").innerHTML = INSIGNIA_SVGS[role.id][tier];
    $("res-rank-tag").textContent = isDemo ? role.rank : `Lv.${roleLv.lv} ${roleLv.title}`;
    if ($("res-stars-slot")) $("res-stars-slot").innerHTML = isDemo ? "" : `<span class="tr-star-badge" title="${esc(t("resultHero.starsTitle"))}">★ ${state.receivedStars || 0}</span>`;
    if ($("res-exp-bonus-slot")) $("res-exp-bonus-slot").innerHTML = isDemo ? "" : renderTreasureExpPillHtml(data, state.ownedTreasures);
    $("res-hero-sprite").innerHTML = renderSpriteHtml({
      roleId: role.id, tier, ...state.avatar, size: 138
    });
    $("res-role-en").textContent = `${role.en} · ${role.sopRole}`;
    $("res-role-name").textContent = role.name;
    $("res-role-summary").textContent = role.summary;
    mountSignatureBlock($("res-sig-slot"), {
      store, router, sigKey: "__player__", defaultText: role.quote, editable: !isDemo
    });

    const expBox = $("res-role-exp");
    if (expBox) {
      if (isDemo) {
        expBox.style.display = "none";
      } else {
        const numTxt = roleLv.isMax ? t("resultHero.roleExpMax", { exp: state.roleExp }) : `${state.roleExp} / ${roleLv.nextExp} EXP`;
        expBox.style.display = "block";
        expBox.innerHTML = `<div class="role-exp-head"><span>${t("resultHero.roleExpLabel", { lv: roleLv.lv, title: roleLv.title })}</span><span>${numTxt}</span></div><div class="role-exp-track"><div class="role-exp-fill" style="width:${roleLv.pct}%;"></div></div><div class="role-exp-hint">${t("resultHero.roleExpHint")}</div>`;
      }
    }

    const subBox = $("res-sub-insignias");
    if (subBox) {
      const partySubs = state.partyRoster.find((m) => m.isPlayer)?.roles.slice(1) || [];
      const subRoles = [...new Set([...partySubs, ...(res.subRoleId ? [res.subRoleId] : [])])]
        .filter((sid) => sid && sid !== role.id && data.roles[sid]);
      if (isDemo || !subRoles.length) {
        subBox.style.display = "none";
      } else {
        subBox.style.display = "block";
        subBox.innerHTML = `<div class="sub-insignias-label">${t("resultHero.subInsigniasLabel")}</div><div class="sub-insignias-row">${subRoles.map((sid) => {
          const sr = data.roles[sid];
          return `<span class="sub-insignia-chip"><span class="sub-insignia-svg" style="color:${sr.accent};">${INSIGNIA_SVGS[sid].basic}</span><span>${sr.name}</span></span>`;
        }).join("")}</div>`;
      }
    }

    const badgeBox = $("res-owned-badges");
    if (badgeBox) {
      const ownedBadges = (data.shopItems || []).filter(
        (it) => (it.category || "badge") === "badge" && !it.consumable && state.ownedShop.has(it.id)
      );
      if (isDemo || !ownedBadges.length) {
        badgeBox.style.display = "none";
      } else {
        badgeBox.style.display = "block";
        badgeBox.innerHTML = `<div class="sub-insignias-label">${t("resultHero.ownedBadgesLabel")}</div><div class="sub-insignias-row">${ownedBadges.map((it) => `<span class="owned-badge-chip">${uiIcon(it.icon, "ic-sm ic-gold")}<span>${it.name}</span></span>`).join("")}</div>`;
      }
    }

    const trBox = $("res-treasures-box");
    if (trBox) {
      const trHtml = isDemo ? "" : renderTreasureShelfHtml(data, state.ownedTreasures);
      trBox.style.display = trHtml ? "block" : "none";
      trBox.innerHTML = trHtml;
    }

    const subRole = !isDemo && res.subRoleId ? data.roles[res.subRoleId] : null;
    const pills = subRole
      ? [`<span class="pill-badge gold">${uiIcon("star", "ic-sm")} ${t("resultHero.pill.subRole", { name: subRole.name })}</span>`]
      : [];
    $("res-pills").innerHTML = pills.join("");
    $("res-pills").style.display = pills.length ? "" : "none";
    $("res-tasks-list").innerHTML = role.tasks.map((line) => `<li>${line}</li>`).join("");
    if ($("res-tasks-drawer")) $("res-tasks-drawer").open = isDemo;
    const isGenderLocked = !isDemo && Boolean(state.avatarLocked);
    if ($("hero-gender-pills")) $("hero-gender-pills").style.display = isGenderLocked ? "none" : "";
    qsa("hero-gender-pills", ".hero-gender-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.gender === state.avatar.gender);
      btn.disabled = isGenderLocked;
    });
    const retakeLbl = $("btn-retake-quiz")?.querySelector("[data-i18n]");
    if (retakeLbl) retakeLbl.textContent = state.roleLocked ? t("lock.btnReset") : t("resultHero.btnRetake");
    if ($("btn-res1-next")) $("btn-res1-next").style.display = "none";
    if ($("btn-res1-direct")) {
      $("btn-res1-direct").textContent = !isDemo && state.adventureStarted ? t("landing.btnContinue") : t("resultHero.btnDirectStart");
    }
    const decided = !isDemo && Boolean(state.adventureStarted || (state.avatarLocked && state.guildNameLocked));
    if ($("hero-report-bar")) $("hero-report-bar").style.display = decided ? "" : "none";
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
    const role = data.roles[res.primaryId] || data.roles[data.roleOrder[0]];
    const tier = isDemo ? "basic" : store.getRoleLevelInfo().tier;
    state.avatarPreviewTier = tier;
    const fullTitle = tier === "mythic"
      ? t("party.title.mythic", { role: role.name })
      : tier === "high"
        ? t("party.title.high", { role: role.name })
        : role.name;

    if ($("avatar-demo-note")) $("avatar-demo-note").style.display = isDemo ? "block" : "none";
    if ($("avatar-lock-note")) $("avatar-lock-note").style.display = isLocked ? "block" : "none";
    if ($("avatar-tray")) $("avatar-tray").classList.toggle("is-locked", isLocked);
    if ($("btn-avatar-next")) {
      $("btn-avatar-next").textContent = !isDemo && !isLocked ? t("resultAvatar.btnConfirmNext") : t("resultAvatar.btnNext");
    }
    if ($("avatar-edit-tabs")) $("avatar-edit-tabs").style.display = isDemo ? "none" : "";

    updateSpriteCanvas($("avatar-main-sprite"), {
      roleId: role.id, tier, ...state.avatar, size: 186
    });
    $("avatar-stage-title").textContent = fullTitle;

    const isColorUnlocked = (c) => !c.shopId || state.ownedShop.has(c.shopId);
    const renderDotSwatches = (elId, labelId, list, stateKey, attr) => {
      const cur = list.find((c) => c.id === state.avatar[stateKey]) || list[0];
      if ($(labelId)) $(labelId).textContent = cur.name;
      const selectable = list.filter((c) => {
        if (!isColorUnlocked(c)) return false;
        if (!isLocked) return true;
        return Boolean(c.shopId && state.ownedShop.has(c.shopId));
      });
      const shown = selectable.length ? selectable : [cur];
      $(elId).innerHTML = shown
        .map((c) => {
          const boughtDye = Boolean(c.shopId && state.ownedShop.has(c.shopId));
          const disabled = isLocked && !boughtDye;
          const cls = `swatch-dot-btn${c.id === state.avatar[stateKey] ? " active" : ""}`;
          return `
          <button type="button" class="${cls}" data-${attr}="${c.id}" style="background:${c.swatch};" title="${c.name}" aria-label="${c.name}" ${disabled ? "disabled" : ""}></button>
        `;
        })
        .join("");
      const pane = $(elId).closest(".tray-pane");
      pane?.querySelector(".swatch-shop-hint")?.remove();

      qsa(elId, ".swatch-dot-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute(`data-${attr}`);
          const c = list.find((x) => x.id === id);
          if (!c || !isColorUnlocked(c)) return;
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
      state.avatarPreviewTier = state.isDemoMode ? "basic" : store.getRoleLevelInfo().tier;
      Audio.playClick();
      router.goToPage("page-result-avatar");
    });
    on("btn-res1-direct", () => {
      Audio.playClick();
      if (!state.isDemoMode && state.adventureStarted) {
        router.goToPage("page-quest-hall");
        return;
      }
      state.avatarPreviewTier = state.isDemoMode ? "basic" : store.getRoleLevelInfo().tier;
      router.goToPage("page-result-avatar");
    });
    on("btn-avatar-prev", () => { Audio.playClick(); router.goToPage("page-result-hero"); });
    on("btn-avatar-next", () => {
      Audio.playClick();
      router.goToPage("page-result-deep");
    });

    qsa("avatar-edit-tabs", ".seg-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeAvatarTab = btn.dataset.avtab;
        Audio.playClick();
        syncAvatarTabUi();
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
  }

  return { renderResultHeroPage, renderResultAvatarPage, bindResultHeroEvents };
}
