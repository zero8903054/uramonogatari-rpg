// 多階段戰役／讀書會遠征地圖模組：魔王城縱向迷霧推進圖、分章選關與虛擬關卡建構

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { t } from "./i18n.js?v=20261216ja";

const TERRAIN_SVGS = {
  camp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 4L3 20h18L12 4z"/><path d="M12 12v8"/><path d="M9 20l3-5 3 5"/></svg>',
  meadow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 19h18"/><path d="M7 19c0-5 2-8 5-10 0 4 1 6 1 10"/><path d="M15 19c0-4 2-6 4-7"/></svg>',
  forest: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l-6 8h4l-5 7h14l-5-7h4L12 3z"/><path d="M12 18v4"/></svg>',
  mountain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 20l7-13 5 9 3-5 5 9H2z"/><path d="M7 11l2 2 2-2"/></svg>',
  volcano: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 20l5-10h8l5 10H3z"/><path d="M10 10c0-3 2-5 2-7 1 2 3 3 2 7"/></svg>',
  gate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20V7h16v13"/><path d="M2 7h20"/><path d="M9 20v-7a3 3 0 0 1 6 0v7"/></svg>',
  castle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 21V9h3V5h3v4h6V5h3v4h3v12H3z"/><path d="M10 21v-5a2 2 0 0 1 4 0v5"/><path d="M12 2v3"/></svg>',
  epilogue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 17l2-9 5 4 2-6 2 6 5-4 2 9H3z"/><path d="M4 20h16"/></svg>'
};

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

export function renderDemonMapHtml(campaign, progress, opts = {}) {
  const compact = Boolean(opts.compact);
  const interactive = opts.interactive !== false;
  const entries = progress.visibleStages || (campaign.stages || []).map((st, idx) => ({ st, idx }));
  const nodesHtml = entries
    .map(({ st, idx }, pos) => {
      const isCleared = progress.clearedSet.has(idx);
      const isCurrent = !progress.isAllCleared && idx === progress.nextIdx;
      const isLocked = !isCleared && !isCurrent;
      const cls = [
        "dmap-node",
        isCleared ? "is-cleared" : isCurrent ? "is-current" : "is-locked",
        st.isBoss ? "is-boss" : "",
        st.isEpilogue ? "is-epilogue" : "",
        compact ? "is-compact" : ""
      ].filter(Boolean).join(" ");

      const svg = TERRAIN_SVGS[st.terrain] || TERRAIN_SVGS.camp;
      const stateIcon = isCleared ? "✓" : isCurrent ? "▶" : st.isBoss ? "!" : "🔒";
      const label = isLocked && !st.isBoss && !st.isEpilogue
        ? t("campaign.mapFogCode", { code: st.code })
        : st.code;
      const subLabel = compact
        ? ""
        : `<span class="dmap-node-name">${esc(isLocked && !st.isBoss && !st.isEpilogue ? t("campaign.mapFogName") : st.name)}</span>`;
      const tag = interactive ? "button" : "div";
      const attrs = interactive
        ? `type="button" data-camp-id="${esc(campaign.questId)}" data-stage-idx="${idx}"`
        : "";
      const linkHtml = pos < entries.length - 1
        ? `<div class="dmap-link ${isCleared ? "is-lit" : "is-fog"}" aria-hidden="true"><span></span></div>`
        : "";

      return `<${tag} class="${cls}" ${attrs}><span class="dmap-pin"><span class="dmap-terrain">${svg}</span><span class="dmap-badge">${stateIcon}</span></span><span class="dmap-text"><span class="dmap-code">${esc(label)}</span>${subLabel}</span></${tag}>${linkHtml}`;
    })
    .join("");

  const statusText = progress.isAllCleared
    ? t("campaign.statusAllCleared")
    : t("campaign.progressCount", { cur: progress.clearedCount, total: progress.total });

  return `<div class="dmap-shell${compact ? " is-compact" : ""}">
    <div class="dmap-head">
      <div class="dmap-kicker">${esc(t("campaign.mapHeading"))}</div>
      <div class="dmap-castle-title">${esc(campaign.castleName)}</div>
      <div class="dmap-progress-meta">${esc(statusText)}</div>
      <div class="dmap-bar"><div class="dmap-bar-fill" style="width:${progress.pct}%"></div></div>
    </div>
    <div class="dmap-track">${nodesHtml}</div>
  </div>`;
}

export function createCampaignMapModule(store, router, onEnsureParty, onStartStageMission) {
  const { data, state } = store;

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
    ensureCampaignStarted(questId);
    router.goToPage("page-campaign-map");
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
        const isLocked = !isCleared && !isCurrent;
        const cardCls = [
          "camp-stage-card",
          isCleared ? "is-cleared" : isCurrent ? "is-current" : "is-locked",
          st.isBoss ? "is-boss" : "",
          st.isEpilogue ? "is-epilogue" : ""
        ].filter(Boolean).join(" ");

        const statusBadge = isCleared
          ? `<span class="pill-badge green">${uiIcon("check", "ic-sm")} ${t("campaign.stageCleared")}</span>`
          : isCurrent
            ? `<span class="pill-badge gold">${t("campaign.stageCurrent")}</span>`
            : `<span class="pill-badge">${uiIcon("lock", "ic-sm")} ${t("campaign.stageLocked")}</span>`;

        if (isLocked) {
          const previewTitle = st.isBoss
            ? `${st.code}｜${st.name}`
            : st.isEpilogue
              ? `${st.code}｜${st.name}`
              : t("campaign.fogStageTitle", { code: st.code });
          return `<article class="${cardCls}" id="camp-stage-${idx}">
            <div class="camp-stage-head"><span class="q-code${st.isBoss ? " lv3" : " lv2"}">${esc(st.code)}</span>${statusBadge}<span class="q-exp-line">+${st.exp} EXP</span></div>
            <div class="camp-stage-name">${esc(previewTitle)}</div>
            <div class="camp-fog-hint">${uiIcon("lock", "ic-sm")} ${esc(t("campaign.fogUnlockHint"))}</div>
          </article>`;
        }

        const roleDots = st.checklist
          .map((item) => {
            const r = data.roles[item.job];
            return `<span class="camp-role-chip" style="color:${r?.accent || "var(--gold)"}" title="${esc(r?.name || item.job)}">${INSIGNIA_SVGS[item.job]?.basic || ""}</span>`;
          })
          .join("");
        const btnCls = isCurrent ? "btn btn-primary btn-sm btn-block dq-cursor" : "btn btn-secondary btn-sm btn-block";
        const btnTxt = isCleared
          ? t("campaign.btnReplayStage")
          : st.isBoss
            ? t("campaign.btnFightBoss")
            : st.isEpilogue
              ? t("campaign.btnStartEpilogue")
              : t("campaign.btnStartStage");

        return `<article class="${cardCls}" id="camp-stage-${idx}">
          <div class="camp-stage-head"><span class="q-code${st.isBoss ? " lv3" : st.isEpilogue ? "" : " lv2"}">${esc(st.code)}</span>${statusBadge}<span class="q-exp-line">+${st.exp} EXP</span></div>
          <div class="camp-stage-name">${esc(st.name)}</div>
          <div class="camp-stage-timing">${uiIcon("clock", "ic-sm")} ${esc(st.timing)}</div>
          <p class="camp-stage-desc">${esc(st.summary)}</p>
          ${st.sopRule ? `<div class="sop-rule-banner">${uiIcon("bulb", "ic-sm ic-gold")}<span>${esc(st.sopRule)}</span></div>` : ""}
          <div class="camp-role-strip"><span class="camp-role-lbl">${esc(t("campaign.rolesLabel"))}</span><div class="camp-role-icons">${roleDots}</div></div>
          <button type="button" class="${btnCls} btn-start-stage" data-stage-idx="${idx}">${esc(btnTxt)}</button>
        </article>`;
      })
      .join("");

    $("camp-demon-map").innerHTML = renderDemonMapHtml(camp, prog, { compact: false, interactive: true });

    qsa("camp-stage-list", ".btn-start-stage").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sIdx = Number(btn.dataset.stageIdx);
        Audio.playAwaken();
        onStartStageMission(camp.questId, sIdx);
        router.goToPage("page-quest-setup");
      });
    });

    qsa("camp-demon-map", ".dmap-node").forEach((node) => {
      node.addEventListener("click", () => {
        const sIdx = Number(node.dataset.stageIdx);
        const target = $(`camp-stage-${sIdx}`);
        Audio.playClick();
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
    rail.innerHTML = `${tabsHtml}${renderDemonMapHtml(camp, prog, { compact: true, interactive: true })}<button type="button" class="btn btn-gold btn-sm qh-rail-open-btn" id="btn-rail-open-camp">${esc(t("campaign.btnRailOpenMap"))}</button>`;
    qsa(rail, ".qh-rail-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.activeCampaignId = tab.dataset.railCid;
        store.saveState();
        Audio.playClick();
        renderQuestHallRail();
      });
    });
    qsa(rail, ".dmap-node").forEach((node) => node.addEventListener("click", () => { Audio.playClick(); openCampaign(curId); }));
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
