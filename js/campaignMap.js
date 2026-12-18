// 多階段戰役／讀書會遠征地圖模組：長條卷軸地圖、分章三態收合（1行已過／展開當前／2行鎖定）與虛擬關卡

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { t } from "./i18n.js?v=20261216ja";
import { renderScrollMapHtml } from "./scrollArt.js?v=20261218c";

export const renderDemonMapHtml = renderScrollMapHtml;

export function getCampaignById(data, questId) {
  return (data.campaigns && questId && data.campaigns[questId]) || null;
}

export function getCampaignProgress(state, campaign) {
  const stages = campaign?.stages || [];
  const rec = (state.campaignProgress && campaign && state.campaignProgress[campaign.questId]) || null;
  const clearedArr = Array.isArray(rec?.cleared) ? rec.cleared : [];
  const clearedSet = new Set(clearedArr.filter((i) => Number.isInteger(i) && i >= 0 && i < stages.length));
  const started = Boolean(rec?.started || clearedSet.size > 0);
  const mainIndices = stages.map((s, i) => (s.isEpilogue ? -1 : i)).filter((i) => i >= 0);
  const hasEpilogue = mainIndices.length < stages.length;
  const mainCleared = mainIndices.length > 0 && mainIndices.every((i) => clearedSet.has(i));
  const epilogueUnlocked = hasEpilogue && mainCleared;
  const visibleStages = stages.map((st, idx) => ({ st, idx })).filter(({ st }) => !st.isEpilogue || mainCleared);
  const total = visibleStages.length;
  const clearedCount = visibleStages.filter(({ idx }) => clearedSet.has(idx)).length;
  const nextEntry = visibleStages.find(({ idx }) => !clearedSet.has(idx));
  const nextIdx = nextEntry ? nextEntry.idx : stages.length;
  const isAllCleared = total > 0 && clearedCount >= total;
  const pct = total ? Math.round((clearedCount / total) * 100) : 0;
  return { started, clearedSet, clearedCount, total, nextIdx, isAllCleared, mainCleared, epilogueUnlocked, visibleStages, pct };
}

export function getStartedCampaignIds(data, state) {
  const map = data.campaigns || {};
  return Object.keys(map).filter((qid) => getCampaignProgress(state, map[qid]).started);
}

export function buildStageVirtualQuest(data, questId, stageIdx) {
  const camp = getCampaignById(data, questId);
  if (!camp) return null;
  const st = camp.stages?.[stageIdx];
  if (!st) return null;
  const parent = data.quests.find((q) => q.id === questId) || { lv: 3, realName: "", tag: "" };
  return {
    id: st.id,
    parentQuestId: questId,
    stageIdx,
    lv: parent.lv,
    code: `${parent.code} · ${st.code}`,
    name: `${camp.title}｜${st.code} ${st.name}`,
    stageShortName: st.name,
    realName: parent.realName || "",
    tag: st.code,
    duration: st.timing,
    baseExp: st.exp,
    summary: st.summary,
    sopRule: st.sopRule || "",
    isBoss: Boolean(st.isBoss),
    isEpilogue: Boolean(st.isEpilogue),
    checklist: st.checklist
  };
}

export function createCampaignMapModule(store, router, onEnsureParty, onStartStageMission) {
  const { data, state } = store;
  let expandedClearedIdx = null;

  function ensureCampaignStarted(questId) {
    if (!state.campaignProgress || typeof state.campaignProgress !== "object") {
      state.campaignProgress = {};
    }
    const rec = state.campaignProgress[questId] || { started: true, cleared: [] };
    rec.started = true;
    if (!Array.isArray(rec.cleared)) rec.cleared = [];
    state.campaignProgress[questId] = rec;
    state.activeCampaignId = questId;
    store.saveState();
  }

  function openCampaign(questId) {
    const camp = getCampaignById(data, questId);
    if (!camp) return router.goToPage("page-quest-hall");
    expandedClearedIdx = null;
    ensureCampaignStarted(questId);
    router.goToPage("page-campaign-map");
  }

  function renderExpandedCard(st, idx, isCleared) {
    const roleDots = st.checklist
      .map((item) => {
        const r = data.roles[item.job];
        return `<span class="camp-role-chip" style="color:${r?.accent || "var(--gold)"}" title="${esc(r?.name || item.job)}">${INSIGNIA_SVGS[item.job]?.basic || ""}</span>`;
      })
      .join("");
    const statusBadge = isCleared
      ? `<span class="pill-badge green">${uiIcon("check", "ic-sm")} ${t("campaign.stageCleared")}</span>`
      : `<span class="pill-badge gold">${t("campaign.stageCurrent")}</span>`;
    const btnCls = isCleared ? "btn btn-secondary btn-sm btn-block" : "btn btn-primary btn-sm btn-block dq-cursor";
    const btnTxt = isCleared
      ? t("campaign.btnReplayStage")
      : st.isBoss
        ? t("campaign.btnFightBoss")
        : st.isEpilogue
          ? t("campaign.btnStartEpilogue")
          : t("campaign.btnStartStage");
    const cls = [
      "camp-stage-card",
      isCleared ? "is-cleared" : "is-current",
      st.isBoss ? "is-boss" : "",
      st.isEpilogue ? "is-epilogue" : ""
    ].filter(Boolean).join(" ");
    const foldBtn = isCleared
      ? `<button type="button" class="camp-fold-btn" data-toggle-idx="${idx}" aria-label="收合">▲</button>`
      : "";

    return `<article class="${cls}" id="camp-stage-${idx}">
      <div class="camp-stage-head"><span class="q-code${st.isBoss ? " lv3" : st.isEpilogue ? "" : " lv2"}">${esc(st.code)}</span>${statusBadge}<span class="q-exp-line">+${st.exp} EXP</span>${foldBtn}</div>
      <div class="camp-stage-name">${esc(st.name)}</div>
      <div class="camp-stage-timing">${uiIcon("clock", "ic-sm")} ${esc(st.timing)}</div>
      <p class="camp-stage-desc">${esc(st.summary)}</p>
      ${st.sopRule ? `<div class="sop-rule-banner">${uiIcon("bulb", "ic-sm ic-gold")}<span>${esc(st.sopRule)}</span></div>` : ""}
      <div class="camp-role-strip"><span class="camp-role-lbl">${esc(t("campaign.rolesLabel"))}</span><div class="camp-role-icons">${roleDots}</div></div>
      <button type="button" class="${btnCls} btn-start-stage" data-stage-idx="${idx}">${esc(btnTxt)}</button>
    </article>`;
  }

  function renderCampaignMapPage() {
    if (!state.partyRoster.length) onEnsureParty();
    const startedIds = getStartedCampaignIds(data, state);
    const campId = state.activeCampaignId || startedIds[0] || "lv3_01";
    const camp = getCampaignById(data, campId);
    if (!camp) return router.goToPage("page-quest-hall");
    const prog = getCampaignProgress(state, camp);
    const totalExp = prog.visibleStages.reduce((acc, { st }) => acc + st.exp, 0);
    const earnedExp = prog.visibleStages.reduce((acc, { st, idx }) => acc + (prog.clearedSet.has(idx) ? st.exp : 0), 0);

    $("camp-title").textContent = camp.title;
    $("camp-subtitle").textContent = prog.epilogueUnlocked && camp.epilogueName
      ? `${camp.subtitle} · ${t("campaign.epilogueBanner", { epilogue: camp.epilogueName })}`
      : camp.subtitle;
    $("camp-progress-pill").textContent = prog.isAllCleared
      ? t("campaign.statusAllCleared")
      : t("campaign.progressCount", { cur: prog.clearedCount, total: prog.total });
    $("camp-progress-pill").className = "pill-badge " + (prog.isAllCleared ? "green" : "gold");
    $("camp-exp-summary").textContent = t("campaign.expSummary", { earned: earnedExp, total: totalExp });
    $("camp-exp-fill").style.width = `${prog.pct}%`;

    $("camp-stage-list").innerHTML = prog.visibleStages
      .map(({ st, idx }) => {
        const isCleared = prog.clearedSet.has(idx);
        const isCurrent = !prog.isAllCleared && idx === prog.nextIdx;

        // ① 已通關：預設收合成 1 行（名稱＋打勾），點擊可展開重溫
        if (isCleared && expandedClearedIdx !== idx) {
          return `<button type="button" class="camp-stage-row is-cleared" id="camp-stage-${idx}" data-toggle-idx="${idx}">
            <span class="camp-chk-icon" aria-hidden="true">✓</span>
            <span class="camp-row-code">${esc(st.code)}</span>
            <span class="camp-row-title">${esc(st.name)}</span>
          </button>`;
        }

        // ② 當前進度（或手動展開重溫的已通關章節）：完整詳細說明卡
        if (isCurrent || isCleared) {
          return renderExpandedCard(st, idx, isCleared);
        }

        // ③ 尚未解鎖：只顯示任務名稱＋鎖的圖案（精簡 2 行）
        return `<article class="camp-stage-row is-locked${st.isBoss ? " is-boss" : ""}" id="camp-stage-${idx}">
          <div class="camp-locked-title-line"><span class="camp-row-code">${esc(st.code)}</span><span class="camp-row-title">${esc(st.name)}</span></div>
          <div class="camp-locked-body-line" aria-label="${esc(t("campaign.stageLocked"))}">${uiIcon("lock", "ic-sm")}</div>
        </article>`;
      })
      .join("");

    $("camp-demon-map").innerHTML = renderScrollMapHtml(camp, prog, { compact: false, interactive: true });

    qsa("camp-stage-list", ".btn-start-stage").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sIdx = Number(btn.dataset.stageIdx);
        Audio.playAwaken();
        onStartStageMission(camp.questId, sIdx);
        router.goToPage("page-quest-setup");
      });
    });

    qsa("camp-stage-list", "[data-toggle-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.toggleIdx);
        expandedClearedIdx = expandedClearedIdx === idx ? null : idx;
        Audio.playClick();
        renderCampaignMapPage();
      });
    });

    qsa("camp-demon-map", "[data-stage-idx]").forEach((node) => {
      node.addEventListener("click", () => {
        const sIdx = Number(node.dataset.stageIdx);
        Audio.playClick();
        if (prog.clearedSet.has(sIdx)) {
          expandedClearedIdx = expandedClearedIdx === sIdx ? null : sIdx;
          renderCampaignMapPage();
        }
        const target = $(`camp-stage-${sIdx}`);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.classList.add("is-flash");
          setTimeout(() => target.classList.remove("is-flash"), 700);
        }
      });
    });
  }

  function renderQuestHallRail() {
    const layout = $("qh-layout"), rail = $("qh-campaign-rail");
    if (!layout || !rail) return;
    const startedIds = getStartedCampaignIds(data, state);
    if (!startedIds.length) {
      layout.classList.remove("has-campaign-rail");
      rail.style.display = "none";
      rail.innerHTML = "";
      return;
    }
    const curId = startedIds.includes(state.activeCampaignId) ? state.activeCampaignId : startedIds[0];
    const camp = getCampaignById(data, curId);
    if (!camp) return;
    const prog = getCampaignProgress(state, camp);
    layout.classList.add("has-campaign-rail");
    rail.style.display = "";
    const tabsHtml = startedIds.length > 1
      ? `<div class="qh-rail-tabs">${startedIds.map((id) => {
          const c = getCampaignById(data, id);
          return `<button type="button" class="qh-rail-tab${id === curId ? " active" : ""}" data-rail-cid="${id}" title="${esc(c?.title || "")}">${esc((c?.title || id).slice(0, 4))}</button>`;
        }).join("")}</div>`
      : "";
    rail.innerHTML = `${tabsHtml}${renderScrollMapHtml(camp, prog, { compact: true, interactive: true })}<button type="button" class="btn btn-gold btn-sm qh-rail-open-btn" id="btn-rail-open-camp">${esc(t("campaign.btnRailOpenMap"))}</button>`;
    qsa(rail, ".qh-rail-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.activeCampaignId = tab.dataset.railCid;
        store.saveState();
        Audio.playClick();
        renderQuestHallRail();
      });
    });
    qsa(rail, "[data-stage-idx]").forEach((node) => node.addEventListener("click", () => { Audio.playClick(); openCampaign(curId); }));
    on("btn-rail-open-camp", () => { Audio.playClick(); openCampaign(curId); });
  }

  function bindCampaignMapEvents() {
    on("btn-camp-back", () => {
      Audio.playClick();
      router.goToPage("page-quest-hall");
    });
  }

  return { openCampaign, ensureCampaignStarted, renderCampaignMapPage, renderQuestHallRail, bindCampaignMapEvents };
}
