// 階段 4（前段）：公會副本大廳、公會商店與出擊模式設定 1/4

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { t } from "./i18n.js?v=20261216ja";
import { getCampaignById, getCampaignProgress } from "./campaignMap.js?v=20261220b";
import { showRandomEventModal } from "./scrollArt.js?v=20261220motion1";

// Record on encounter, independently of quest completion, language and guild resets.
export function drawStoryEvent(events, key, storage, rng = Math.random) {
  if (!events?.length || rng() >= 1 / 20) return null;
  const seen = new Set(JSON.parse(storage.getItem(key) || "[]"));
  const pool = events.filter(ev => !seen.has(ev.id));
  if (!pool.length) return null;
  const ev = pool[Math.floor(rng() * pool.length)];
  seen.add(ev.id);
  storage.setItem(key, JSON.stringify([...seen]));
  return ev;
}

async function claimEvent(data) {
  const key = data.config.storageKey + ":seenEvents";
  const draw = () => drawStoryEvent(data.randomEvents, key, localStorage);
  try {
    // Serialize claims from tabs sharing the same save.
    return globalThis.navigator?.locks
      ? await navigator.locks.request(key, draw) : draw();
  } catch (error) {
    console.warn("Cannot persist event history", error);
    return null;
  }
}

export function createQuestHallModule(store, router, onEnsureParty, onStartMission, onOpenCampaign) {
  const { data, state } = store;
  let activeShopCat = "badge";
  let renameFormOpen = false;
  let claimPending = false;

  function renderGuildHeroBar() {
    const info = store.getLevelInfo();
    $("qh-lv-name").textContent = `${state.guildName} · ${info.name}`;
    $("qh-lv-unlock").textContent = info.unlockText;
    $("qh-gp-text").textContent = state.guildGp;
    $("qh-exp-text").textContent = info.isMax ? `${state.guildExp} EXP · MAX` : `${state.guildExp} / ${info.nextExp} EXP`;
    $("qh-exp-fill").style.width = `${info.pct}%`;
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
    const iconSrc = (q, isCleared) => {
      const id = q.icon || q.id;
      if (isCleared) {
        return (window.EMBEDDED_QUEST_ICONS_COLOR && window.EMBEDDED_QUEST_ICONS_COLOR[id]) || `assets/quest_icons_color/${id}.webp?v=20261217ze`;
      }
      return (window.EMBEDDED_QUEST_ICONS && window.EMBEDDED_QUEST_ICONS[id]) || `assets/quest_icons/${id}.webp?v=20261217ze`;
    };

    $("quest-cards-grid").innerHTML = data.quests
      .filter((q) => q.lv === tgtLv)
      .map((q) => {
        const lvLocked = q.lv > curLv;
        const reqQ = q.requiresQuestId ? data.quests.find((x) => x.id === q.requiresQuestId) : null;
        const reqCamp = q.requiresQuestId ? getCampaignById(data, q.requiresQuestId) : null;
        const preLocked = Boolean(
          q.requiresQuestId
          && !(state.clearedQuests[q.requiresQuestId] > 0)
          && !(reqCamp && getCampaignProgress(state, reqCamp).mainCleared)
        );
        const locked = lvLocked || preLocked;
        const cleared = state.clearedQuests[q.id] || 0;
        const isCleared = cleared > 0;
        const pubExp = Math.round(q.baseExp * data.config.rewards.publicMultiplier);
        const reqExp = lvls[q.lv - 1]?.minExp || 0;
        const realTag = q.realName ? `<span class="q-real-name">${q.realName}</span>` : "";
        const checkBox = `<span class="q-check-box${isCleared ? " done" : ""}" aria-hidden="true">${isCleared ? "✓" : ""}</span>`;
        const camp = getCampaignById(data, q.id);
        const campProg = camp ? getCampaignProgress(state, camp) : null;
        const conqueringTag = campProg && campProg.started && !campProg.isAllCleared
          ? `<span class="q-conquering-badge">${t("campaign.conqueringBadge")}</span>`
          : "";
        const campMeta = campProg
          ? ` · <span class="q-camp-pill">${t("campaign.hallBadge", { cur: campProg.clearedCount, total: campProg.total })}</span>`
          : "";
        let actionBtn;
        if (lvLocked) {
          actionBtn = `<button class="btn btn-secondary btn-sm btn-block" disabled>${uiIcon("lock", "ic-sm")} ${t("questHall.btnLocked", { exp: reqExp })}</button>`;
        } else if (preLocked) {
          actionBtn = `<button class="btn btn-secondary btn-sm btn-block" disabled>${uiIcon("lock", "ic-sm")} ${t("questHall.btnLockedPre", { name: reqQ?.name || q.requiresQuestId })}</button>`;
        } else if (camp) {
          const cLbl = campProg.isAllCleared
            ? t("campaign.btnHallViewMap")
            : campProg.started
              ? t("campaign.btnHallContinue", { cur: campProg.clearedCount, total: campProg.total })
              : t("campaign.btnHallStart", { n: campProg.total });
          actionBtn = `<button class="btn btn-primary btn-sm btn-block btn-open-campaign dq-cursor" data-qid="${q.id}">${cLbl}</button>`;
        } else {
          actionBtn = `<button class="btn btn-primary btn-sm btn-block btn-open-quest dq-cursor" data-qid="${q.id}">${t("questHall.btnAccept")}</button>`;
        }
        return `<div class="q-card${locked ? " locked" : ""}${isCleared ? " cleared" : ""}${conqueringTag ? " is-conquering" : ""}"><div class="q-card-top"><span class="q-code-group"><span class="q-code${q.lv > 1 ? ` lv${q.lv}` : ""}">${q.code}</span>${realTag}${conqueringTag}</span><span class="q-exp-line">+${q.baseExp} / +${pubExp} EXP</span></div><div class="q-name-row">${checkBox}<span class="q-name">${q.name}</span></div><div class="q-mid"><div class="q-mid-text"><div class="q-meta">${uiIcon("clock", "ic-sm")} ${q.duration}${campMeta}${cleared ? ` · ${uiIcon("check", "ic-sm ic-green")} ${t("questHall.cleared", { n: cleared })}` : ""}</div><div class="q-desc">${q.summary}</div></div><img class="q-anim-icon${q.lv === 3 ? " lv3" : ""}${isCleared ? " is-color" : ""}" src="${iconSrc(q, isCleared)}" alt="" width="76" height="76" loading="lazy" decoding="async" /></div>${actionBtn}</div>`;
      })
      .join("");

    qsa("quest-cards-grid", ".btn-open-quest").forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.playClick();
        onStartMission(btn.dataset.qid, null);
        router.goToPage("page-quest-setup");
      });
    });
    qsa("quest-cards-grid", ".btn-open-campaign").forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.playAwaken();
        onOpenCampaign(btn.dataset.qid);
      });
    });
  }

  function renderQuestShopPage() {
    $("shop-gp-balance").textContent = state.guildGp;
    qsa("shop-filter-tabs", ".seg-tab").forEach((b) =>
      b.classList.toggle("active", b.dataset.shopcat === activeShopCat)
    );
    const items = data.shopItems.filter((it) => (it.category || "badge") === activeShopCat);
    $("shop-grid").innerHTML = items
      .map((it) => {
        const isRename = it.action === "rename_guild";
        const own = !isRename && state.ownedShop.has(it.id);
        const ok = state.guildGp >= it.cost;
        const isDye = it.category === "hair" || it.category === "outfit";
        const avatarKey = it.category === "hair" ? "hairColor" : "outfitColor";
        const equipped = isDye && own && state.avatar[avatarKey] === it.colorId;
        const visual = it.swatch
          ? `<span class="shop-swatch-dot" style="background:${it.swatch};"></span>`
          : `<span style="color:var(--gold);">${uiIcon(it.icon, "ic-xl")}</span>`;
        const badgeHtml = isRename
          ? `<span class="pill-badge gold">${t("questShop.consumableTag")} · ${it.cost} GP</span>`
          : `<span class="pill-badge ${own ? "green" : "gold"}">${own ? `${uiIcon("check", "ic-sm")} ${t("questShop.ownedTag")}` : `${it.cost} GP`}</span>`;
        let btnHtml;
        if (isRename && renameFormOpen) {
          btnHtml = `<div class="shop-rename-form"><input id="shop-rename-input" class="input-dq" type="text" maxlength="20" value="${esc(state.guildName)}" placeholder="${t("questShop.renamePh")}" /><div class="shop-rename-actions"><button type="button" class="btn btn-secondary btn-sm" id="btn-shop-rename-cancel">${t("questShop.btnCancel")}</button><button type="button" class="btn btn-gold btn-sm" id="btn-shop-rename-confirm" data-id="${it.id}">${t("questShop.btnRenameConfirm", { cost: it.cost })}</button></div></div>`;
        } else if (isRename) {
          btnHtml = `<button class="btn btn-gold btn-sm btn-open-rename" data-id="${it.id}" ${!ok ? "disabled" : ""} style="margin-top:6px;">${ok ? t("questShop.btnBuy", { cost: it.cost }) : t("questShop.btnNotEnough", { diff: it.cost - state.guildGp })}</button>`;
        } else if (own && isDye) {
          btnHtml = equipped
            ? `<button class="btn btn-secondary btn-sm" disabled style="margin-top:6px;">${t("questShop.btnEquipped")}</button>`
            : `<button class="btn btn-primary btn-sm btn-equip-dye" data-id="${it.id}" style="margin-top:6px;">${t("questShop.btnEquip")}</button>`;
        } else {
          btnHtml = `<button class="btn ${own ? "btn-secondary" : "btn-gold"} btn-sm btn-buy-shop" data-id="${it.id}" ${own || !ok ? "disabled" : ""} style="margin-top:6px;">${own ? t("questShop.btnOwned") : ok ? t("questShop.btnBuy", { cost: it.cost }) : t("questShop.btnNotEnough", { diff: it.cost - state.guildGp })}</button>`;
        }
        return `<div class="shop-card${own ? " owned" : ""}"><div style="display:flex;justify-content:space-between;align-items:center;">${visual}${badgeHtml}</div><div style="font-weight:800;font-size:14.5px;">${it.name}</div><div style="font-size:12px;color:var(--text-sub);flex:1;">${it.desc}</div>${btnHtml}</div>`;
      })
      .join("");

    qsa("shop-grid", ".btn-open-rename").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = data.shopItems.find((x) => x.id === btn.dataset.id);
        if (!it || state.guildGp < it.cost) return;
        renameFormOpen = true;
        Audio.playClick();
        renderQuestShopPage();
        const inp = $("shop-rename-input");
        if (inp) { inp.focus(); inp.select(); }
      });
    });

    if (renameFormOpen) {
      const submitRename = () => {
        const btn = $("btn-shop-rename-confirm");
        const it = data.shopItems.find((x) => x.id === btn?.dataset.id);
        const nextName = ($("shop-rename-input")?.value || "").trim();
        if (!nextName) return router.showToast(t("questShop.toast.needGuildName"), "alert");
        if (state.guildNamed && nextName === state.guildName) {
          return router.showToast(t("questShop.toast.sameGuildName"), "alert");
        }
        if (!it || state.guildGp < it.cost) return;
        state.guildGp -= it.cost;
        renameFormOpen = false;
        router.applyGuildName(nextName, false, { force: true });
        Audio.playLevelUp();
        router.showToast(t("questShop.toast.renamed", { cost: it.cost, guild: nextName }), "guild");
        renderGuildHeroBar();
        renderQuestShopPage();
      };
      on("btn-shop-rename-cancel", () => { renameFormOpen = false; Audio.playClick(); renderQuestShopPage(); });
      on("btn-shop-rename-confirm", submitRename);
      on("shop-rename-input", (e) => { if (e.key === "Enter") submitRename(); }, "keydown");
    }

    qsa("shop-grid", ".btn-buy-shop").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = data.shopItems.find((x) => x.id === btn.dataset.id);
        if (!it || state.ownedShop.has(it.id) || state.guildGp < it.cost) return;
        state.guildGp -= it.cost;
        state.ownedShop.add(it.id);
        store.saveState();
        Audio.playLevelUp();
        router.showToast(t("questShop.toast.bought", { name: it.name }), it.icon);
        router.updateTopHud();
        renderQuestShopPage();
      });
    });

    qsa("shop-grid", ".btn-equip-dye").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = data.shopItems.find((x) => x.id === btn.dataset.id);
        if (!it || !state.ownedShop.has(it.id)) return;
        if (it.category === "hair") state.avatar.hairColor = it.colorId;
        if (it.category === "outfit") state.avatar.outfitColor = it.colorId;
        store.saveState();
        Audio.playSelect();
        router.showToast(t("questShop.toast.equipped", { name: it.name }), "spark");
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
    if ($("qs-real-name")) $("qs-real-name").textContent = q.realName || "";
    $("qs-duration").innerHTML = `${uiIcon("clock", "ic-sm")} ${q.duration} ｜ ${q.tag}`;
    $("qs-title").textContent = q.name;
    $("qs-summary").textContent = q.summary;
    const sopEl = $("qs-sop-rule");
    if (sopEl) {
      sopEl.style.display = q.sopRule ? "" : "none";
      sopEl.innerHTML = q.sopRule ? `${uiIcon("bulb", "ic-sm ic-gold")}<span>${esc(q.sopRule)}</span>` : "";
    }
    $("qs-exp-internal").textContent = `+${q.baseExp} EXP`;
    $("qs-exp-public").textContent = `+${Math.round(q.baseExp * data.config.rewards.publicMultiplier)} EXP`;
    qsa("qs-mode-bar", ".mode-box").forEach((b) =>
      b.classList.toggle("active", b.dataset.mode === state.activeQuestMode)
    );
    $("qs-coop-check").checked = state.activeQuestCoop;

    const rew = store.calcQuestReward(q);
    const evEl = $("qs-random-event");
    if (evEl) { evEl.style.display = "none"; evEl.innerHTML = ""; }
    const tags = [
      state.activeQuestMode === "public" ? t("questSetup.tag.public", { mult: data.config.rewards.publicMultiplier.toFixed(1) }) : "",
      rew.coopBonus > 0 ? t("questSetup.tag.coop", { exp: rew.coopBonus }) : "",
      rew.eventBonus > 0 ? t("questSetup.tag.event", { pct: Math.round(rew.eventBonusRate * 100), exp: rew.eventBonus }) : "",
      rew.treasureBonus > 0 ? t("questSetup.tag.treasure", { pct: Math.round(rew.treasureBonusRate * 100), exp: rew.treasureBonus }) : ""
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
    qsa("shop-filter-tabs", ".seg-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeShopCat = btn.dataset.shopcat;
        renameFormOpen = false;
        Audio.playClick();
        renderQuestShopPage();
      });
    });
    on("btn-open-shop", () => { renameFormOpen = false; Audio.playClick(); router.goToPage("page-quest-shop"); });
    on("btn-shop-back", () => { renameFormOpen = false; Audio.playClick(); router.goToPage("page-quest-hall"); });
    on("btn-reset-guild", () => router.resetAll());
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
    on("btn-setup-back", () => {
      Audio.playClick();
      router.goToPage("page-quest-hall");
    });
    on("btn-setup-next", async () => {
      if (claimPending) return;
      const q = store.getActiveQuest();
      if (q && !state.activeRandomEventRolled) {
        state.activeRandomEventRolled = true;
        claimPending = true;
        const ev = await claimEvent(data);
        claimPending = false;
        if (ev) {
          state.activeRandomEventId = ev.id;
          const rew = store.calcQuestReward(q);
          Audio.playBossAlert();
          showRandomEventModal(ev, rew.eventBonus, () => {
            Audio.playAwaken();
            router.goToPage("page-quest-relay");
          });
          return;
        }
      }
      Audio.playAwaken();
      router.goToPage("page-quest-relay");
    });
  }

  return { renderGuildHeroBar, renderQuestHallPage, renderQuestShopPage, renderQuestSetupPage, bindQuestHallEvents };
}
