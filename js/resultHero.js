// 階段 2（前兩頁）：職業覺醒主卡 1/4 與單屏手遊角色換裝間 2/4

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { getHairColors, getOutfitColors, renderSpriteHtml, updateSpriteCanvas } from "./sprites.js?v=20261215c";
import { t } from "./i18n.js?v=20261216ja";
import { buildDemoQuizResult } from "./quizScoring.js?v=20261217v2";

export function createResultHeroModule(store, router, onSelectCandidate) {
  const { data, state } = store;
  let activeAvatarTab = "gender";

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

    const switchWrap = $("res-switch-wrap");
    if (switchWrap) {
      const canSwitch = !isDemo && !res.isManualPick && res.version === 2
        && Array.isArray(res.candidates) && res.candidates.length === 2;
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
    $("res-rank-tag").textContent = !isDemo && res.subRoleId ? t("resultHero.rankTag.subRole") : role.rank;
    $("res-hero-sprite").innerHTML = renderSpriteHtml({
      roleId: role.id, tier, ...state.avatar, size: 138
    });
    $("res-role-en").textContent = `${role.en} · ${role.sopRole}`;
    $("res-role-name").textContent = role.name;
    $("res-role-summary").textContent = role.summary;
    $("res-quote").textContent = role.quote;

    const subRole = !isDemo && res.subRoleId ? data.roles[res.subRoleId] : null;
    const pills = subRole
      ? [`<span class="pill-badge gold">${uiIcon("star", "ic-sm")} ${t("resultHero.pill.subRole", { name: subRole.name })}</span>`]
      : [];
    $("res-pills").innerHTML = pills.join("");
    $("res-pills").style.display = pills.length ? "" : "none";
    $("res-tasks-list").innerHTML = role.tasks.map((line) => `<li>${line}</li>`).join("");
    if ($("res-tasks-drawer")) $("res-tasks-drawer").open = isDemo;
  }

  function renderResultAvatarPage() {
    const res = state.quizResult;
    if (!res) return router.goToPage("page-landing");
    const isDemo = Boolean(state.isDemoMode);
    if (isDemo) {
      state.avatar.hairColor = "default";
      state.avatar.outfitColor = "default";
      activeAvatarTab = "gender";
    }
    const role = data.roles[res.primaryId] || data.roles[data.roleOrder[0]];
    const tier = !isDemo && res.subRoleId ? "high" : "basic";
    state.avatarPreviewTier = tier;
    const fullTitle = tier === "high" ? `${t("resultAvatar.highPrefix")}${role.name}` : role.name;

    if ($("btn-random-avatar")) $("btn-random-avatar").style.display = isDemo ? "none" : "";
    if ($("avatar-demo-note")) $("avatar-demo-note").style.display = isDemo ? "block" : "none";
    qsa("avatar-edit-tabs", ".seg-tab").forEach((b) => {
      if (b.dataset.avtab === "hair" || b.dataset.avtab === "outfit") {
        b.style.display = isDemo ? "none" : "";
      }
    });

    updateSpriteCanvas($("avatar-main-sprite"), {
      roleId: role.id, tier, ...state.avatar, size: 186
    });
    $("avatar-stage-title").textContent = fullTitle;

    qsa("avatar-gender-pills", ".ctrl-btn").forEach((btn) =>
      btn.classList.toggle("active", btn.dataset.gender === state.avatar.gender)
    );

    const renderDotSwatches = (elId, labelId, list, stateKey, attr) => {
      const cur = list.find((c) => c.id === state.avatar[stateKey]) || list[0];
      if ($(labelId)) $(labelId).textContent = cur.name;
      $(elId).innerHTML = list
        .map((c) => `
          <button type="button" class="swatch-dot-btn${c.id === state.avatar[stateKey] ? " active" : ""}" data-${attr}="${c.id}" style="background:${c.swatch};" title="${c.name}" aria-label="${c.name}"></button>
        `)
        .join("");
      qsa(elId, ".swatch-dot-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.avatar[stateKey] = btn.getAttribute(`data-${attr}`);
          store.saveState();
          Audio.playSelect();
          renderResultAvatarPage();
        });
      });
    };

    renderDotSwatches("avatar-hair-pills", "avatar-hair-name", getHairColors(), "hairColor", "hair-color");
    renderDotSwatches("avatar-color-pills", "avatar-outfit-name", getOutfitColors(), "outfitColor", "outfit-color");
    syncAvatarTabUi();
  }

  function bindResultHeroEvents() {
    on("btn-res1-next", () => {
      state.avatarPreviewTier = state.quizResult?.subRoleId ? "high" : "basic";
      Audio.playClick();
      router.goToPage("page-result-avatar");
    });
    on("btn-res1-direct", () => {
      Audio.playClick();
      router.goToPage("page-result-guild");
    });
    on("btn-avatar-prev", () => { Audio.playClick(); router.goToPage("page-result-hero"); });
    on("btn-avatar-next", () => { Audio.playClick(); router.goToPage("page-result-deep"); });

    qsa("avatar-edit-tabs", ".seg-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeAvatarTab = btn.dataset.avtab;
        Audio.playClick();
        syncAvatarTabUi();
      });
    });

    qsa("avatar-gender-pills", ".ctrl-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.avatar.gender = btn.dataset.gender;
        store.saveState();
        Audio.playSelect();
        renderResultAvatarPage();
      });
    });

    on("btn-random-avatar", () => {
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      state.avatar = {
        gender: pick(["male", "female"]),
        hairColor: pick(getHairColors()).id,
        outfitColor: pick(getOutfitColors()).id
      };
      store.saveState();
      Audio.playAwaken();
      renderResultAvatarPage();
    });
  }

  return { renderResultHeroPage, renderResultAvatarPage, bindResultHeroEvents };
}
