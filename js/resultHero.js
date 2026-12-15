// 階段 2（前兩頁）：職業覺醒主卡 1/4 與單屏手遊角色換裝間 2/4

import { $, qsa, on } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { getHairColors, getOutfitColors, renderSpriteHtml, updateSpriteCanvas } from "./sprites.js?v=20261215c";

export function createResultHeroModule(store, router) {
  const { data, state } = store;
  let activeAvatarTab = "tier";

  function syncAvatarTabUi() {
    qsa("avatar-edit-tabs", ".seg-tab").forEach((b) =>
      b.classList.toggle("active", b.dataset.avtab === activeAvatarTab)
    );
    qsa("page-result-avatar", ".tray-pane").forEach((p) =>
      p.classList.toggle("active", p.dataset.avpane === activeAvatarTab)
    );
  }

  function renderResultHeroPage() {
    const res = state.quizResult;
    if (!res) return router.goToPage("page-landing");
    const role = data.roles[res.primaryId];
    const tier = res.subRoleId ? "high" : "basic";

    document.body.style.setProperty("--role-accent", role.accent);
    document.body.style.setProperty("--role-glow", `${role.accent}44`);
    $("res-player-tag").textContent = state.playerName;
    $("res-notif-lines").innerHTML = role.systemAlert.map((l) => `<div>${l}</div>`).join("");
    $("res-emblem-svg").innerHTML = INSIGNIA_SVGS[res.primaryId][tier];
    $("res-rank-tag").textContent = res.subRoleId ? "高階覺醒" : role.rank;
    $("res-hero-sprite").innerHTML = renderSpriteHtml({
      roleId: res.primaryId, tier, ...state.avatar, size: 138
    });
    $("res-role-en").textContent = `${role.en} · ${role.sopRole}`;
    $("res-role-name").textContent = role.name;
    $("res-role-summary").textContent = role.summary;
    $("res-quote").textContent = role.quote;

    $("res-pills").innerHTML = [
      `<span class="pill-badge green">#${role.no}</span>`,
      res.subRoleId ? `<span class="pill-badge gold">${uiIcon("star", "ic-sm")} 副職：${data.roles[res.subRoleId].name}</span>` : "",
      res.tieBreakSource ? `<span class="pill-badge red">${uiIcon("awaken", "ic-sm")} ${res.tieBreakSource}決勝</span>` : ""
    ].join("");
    $("res-tasks-list").innerHTML = role.tasks.map((t) => `<li>${t}</li>`).join("");
  }

  function renderResultAvatarPage() {
    const res = state.quizResult;
    if (!res) return router.goToPage("page-landing");
    const role = data.roles[res.primaryId];
    const tiers = [
      ["basic", "基礎", role.name],
      ["high", "高階", `高階${role.name}`],
      ["mythic", "神域", `神域${role.name}`]
    ];
    const active = tiers.find(([id]) => id === state.avatarPreviewTier) || tiers[0];

    updateSpriteCanvas($("avatar-main-sprite"), {
      roleId: res.primaryId, tier: active[0], ...state.avatar, size: 186
    });
    $("avatar-stage-title").textContent = `${active[2]}（${active[1]}）`;

    const rankHost = $("avatar-rank-preview");
    const existingCards = qsa("avatar-rank-preview", ".rank-preview-card");
    if (existingCards.length === tiers.length) {
      tiers.forEach(([id], i) => {
        existingCards[i].classList.toggle("active", id === state.avatarPreviewTier);
        updateSpriteCanvas(existingCards[i], { roleId: res.primaryId, tier: id, ...state.avatar, size: 68 });
      });
    } else {
      rankHost.innerHTML = tiers
        .map(([id, label]) => `
          <button type="button" class="rank-preview-card${id === state.avatarPreviewTier ? " active" : ""}" data-tier="${id}">
            ${renderSpriteHtml({ roleId: res.primaryId, tier: id, ...state.avatar, size: 68 })}
            <span>${label}</span>
          </button>
        `)
        .join("");
      qsa("avatar-rank-preview", ".rank-preview-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.avatarPreviewTier = btn.dataset.tier;
          Audio.playSelect();
          renderResultAvatarPage();
        });
      });
    }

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
