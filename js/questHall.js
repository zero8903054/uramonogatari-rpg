// 階段 4（前段）：公會副本大廳、公會商店與出擊模式設定 1/4

import { $, qsa, on } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";

export function createQuestHallModule(store, router, onEnsureParty, onStartMission) {
  const { data, state } = store;

  function renderGuildHeroBar() {
    const info = store.getLevelInfo();
    const lvls = data.config.levels;
    const maxUnlockExp = lvls[lvls.length - 1].minExp;
    $("qh-lv-name").textContent = `${state.guildName} · ${info.name}`;
    $("qh-lv-unlock").textContent = info.unlockText;
    $("qh-gp-text").textContent = state.guildGp;
    $("qh-exp-text").textContent =
      info.lv < lvls.length
        ? `${state.guildExp} / ${info.nextExp} EXP`
        : `${state.guildExp} EXP · MAX`;
    $("qh-exp-fill").style.width = `${Math.min(100, Math.round((state.guildExp / maxUnlockExp) * 100))}%`;
    router.updateTopHud();
  }

  function renderQuestHallPage() {
    renderGuildHeroBar();
    if (!state.partyRoster.length) onEnsureParty();
    qsa("quest-filter-pills", ".seg-tab").forEach((b) =>
      b.classList.toggle("active", b.dataset.filter === state.questFilter)
    );

    const curLv = store.getLevelInfo().lv;
    const tgtLv = Number(state.questFilter.slice(2));
    const lvls = data.config.levels;

    $("quest-cards-grid").innerHTML = data.quests
      .filter((q) => q.lv === tgtLv)
      .map((q) => {
        const locked = q.lv > curLv;
        const cleared = state.clearedQuests[q.id] || 0;
        const pubExp = Math.round(q.baseExp * data.config.rewards.publicMultiplier);
        const reqExp = lvls[q.lv - 1]?.minExp || 0;
        return `<div class="q-card${locked ? " locked" : ""}"><div class="q-card-top"><span class="q-code${q.lv > 1 ? ` lv${q.lv}` : ""}">${q.code}</span><span class="q-exp-line">+${q.baseExp} / +${pubExp} EXP</span></div><div class="q-name">${q.name}</div><div class="q-meta">${uiIcon("clock", "ic-sm")} ${q.duration}${cleared ? ` · ${uiIcon("check", "ic-sm ic-green")} 通關 ${cleared} 次` : ""}</div><div class="q-desc">${q.summary}</div>${locked ? `<button class="btn btn-secondary btn-sm btn-block" disabled>${uiIcon("lock", "ic-sm")} 需 ${reqExp} EXP 解鎖</button>` : `<button class="btn btn-primary btn-sm btn-block btn-open-quest dq-cursor" data-qid="${q.id}">接取副本</button>`}</div>`;
      })
      .join("");

    qsa("quest-cards-grid", ".btn-open-quest").forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.playClick();
        onStartMission(btn.dataset.qid);
        router.goToPage("page-quest-setup");
      });
    });
  }

  function renderQuestShopPage() {
    $("shop-gp-balance").textContent = state.guildGp;
    $("shop-grid").innerHTML = data.shopItems
      .map((it) => {
        const own = state.ownedShop.has(it.id);
        const ok = state.guildGp >= it.cost;
        return `<div class="shop-card${own ? " owned" : ""}"><div style="display:flex;justify-content:space-between;align-items:center;"><span style="color:var(--gold);">${uiIcon(it.icon, "ic-xl")}</span><span class="pill-badge ${own ? "green" : "gold"}">${own ? `${uiIcon("check", "ic-sm")} 已擁有` : `${it.cost} GP`}</span></div><div style="font-weight:800;font-size:14.5px;">${it.name}</div><div style="font-size:12px;color:var(--text-sub);flex:1;">${it.desc}</div><button class="btn ${own ? "btn-secondary" : "btn-gold"} btn-sm btn-buy-shop" data-id="${it.id}" ${own || !ok ? "disabled" : ""} style="margin-top:6px;">${own ? "已解鎖套用" : ok ? `兌換（-${it.cost} GP）` : `GP 不足（還差 ${it.cost - state.guildGp}）`}</button></div>`;
      })
      .join("");

    qsa("shop-grid", ".btn-buy-shop").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = data.shopItems.find((x) => x.id === btn.dataset.id);
        if (!it || state.ownedShop.has(it.id) || state.guildGp < it.cost) return;
        state.guildGp -= it.cost;
        state.ownedShop.add(it.id);
        store.saveState();
        Audio.playLevelUp();
        router.showToast(`已兌換【${it.name}】！`, it.icon);
        router.updateTopHud();
        renderQuestShopPage();
      });
    });
  }

  function renderQuestSetupPage() {
    const q = store.getActiveQuest();
    if (!q) return router.goToPage("page-quest-hall");
    if (!state.partyRoster.length) onEnsureParty();
    $("qs-code").textContent = q.code;
    $("qs-code").className = "q-code" + (q.lv > 1 ? ` lv${q.lv}` : "");
    $("qs-duration").innerHTML = `${uiIcon("clock", "ic-sm")} ${q.duration} ｜ ${q.tag}`;
    $("qs-title").textContent = q.name;
    $("qs-summary").textContent = q.summary;
    $("qs-exp-internal").textContent = `+${q.baseExp} EXP`;
    $("qs-exp-public").textContent = `+${Math.round(q.baseExp * data.config.rewards.publicMultiplier)} EXP`;
    qsa("qs-mode-bar", ".mode-box").forEach((b) =>
      b.classList.toggle("active", b.dataset.mode === state.activeQuestMode)
    );
    $("qs-coop-check").checked = state.activeQuestCoop;

    const rew = store.calcQuestReward(q);
    const tags = [
      state.activeQuestMode === "public" ? `${data.config.rewards.publicMultiplier.toFixed(1)}× 公開陌生人` : "",
      rew.coopBonus > 0 ? `同級聯辦 +${rew.coopBonus}` : ""
    ].filter(Boolean);
    $("qs-total-exp").textContent = `+${rew.total} EXP${tags.length ? `（${tags.join("・")}）` : ""}`;
  }

  function bindQuestHallEvents() {
    qsa("quest-filter-pills", ".seg-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.questFilter = btn.dataset.filter;
        Audio.playClick();
        renderQuestHallPage();
      });
    });
    on("btn-open-shop", () => { Audio.playClick(); router.goToPage("page-quest-shop"); });
    on("btn-shop-back", () => { Audio.playClick(); router.goToPage("page-quest-hall"); });
    on("btn-reset-guild", () => {
      const d = data.config.defaults;
      Object.assign(state, {
        guildExp: d.initialExp, guildGp: d.initialGp, clearedQuests: {},
        ownedShop: new Set(), activeQuestId: null, questFilter: "lv1"
      });
      store.saveState();
      Audio.playClick();
      router.showToast(`已重置公會進度回到 Lv.1（${d.initialExp} EXP）`, "reset");
      renderQuestHallPage();
    });
    qsa("qs-mode-bar", ".mode-box").forEach((box) => {
      box.addEventListener("click", () => {
        state.activeQuestMode = box.dataset.mode;
        Audio.playSelect();
        renderQuestSetupPage();
      });
    });
    on("qs-coop-check", (e) => {
      state.activeQuestCoop = e.target.checked;
      Audio.playSelect();
      renderQuestSetupPage();
    }, "change");
    on("btn-setup-back", () => { Audio.playClick(); router.goToPage("page-quest-hall"); });
    on("btn-setup-next", () => { Audio.playAwaken(); router.goToPage("page-quest-relay"); });
  }

  return { renderGuildHeroBar, renderQuestHallPage, renderQuestShopPage, renderQuestSetupPage, bindQuestHallEvents };
}
