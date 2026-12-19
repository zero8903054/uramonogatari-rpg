// 戰役上方 20 秒點陣動態場景框 ＋ 下方白框「攻略進度」18 格即時地下城 Canvas（零左右裁切、底邊切齊、擊敗怪物＋發光／開寶箱）

import { esc } from "./dom.js";
import { t } from "./i18n.js?v=20261216ja";
import { DUNGEON_SCENES } from "./dungeonScenes.js?v=20261220b";

const MAP_ASSET_VER = "20261220motion1";

export function getCampaignSegCount(campaign) {
  const key = campaign?.mapKey || campaign?.questId || "lv3_01";
  return DUNGEON_SCENES[key]?.segs || 3;
}

function getCheerSrc() {
  return (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_SPRITES?.party_cheer)
    || `assets/campaign_sprites/party_cheer.webp?v=${MAP_ASSET_VER}`;
}

export function getRandomEventSrc(imgKey) {
  return (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_EVENTS?.[imgKey])
    || `assets/campaign_events/${imgKey}.webp?v=${MAP_ASSET_VER}`;
}

export function getStageSegmentIndex(campaign, stageIdx) {
  const segCount = getCampaignSegCount(campaign);
  const main = (campaign?.stages || []).map((st, idx) => ({ st, idx })).filter(({ st }) => !st.isEpilogue);
  const pos = main.findIndex(({ idx }) => idx === stageIdx);
  if (pos < 0 || !main.length) return segCount - 1;
  return Math.min(segCount - 1, Math.floor((pos * segCount) / main.length));
}

export function getClearedSegments(campaign, progress) {
  const segCount = getCampaignSegCount(campaign);
  const main = (campaign?.stages || []).map((st, idx) => ({ st, idx })).filter(({ st }) => !st.isEpilogue);
  if (!main.length) return Array(segCount).fill(false);
  if (progress?.isAllCleared) return Array(segCount).fill(true);
  const cleared = progress?.clearedSet || new Set();
  const buckets = Array.from({ length: segCount }, () => []);
  main.forEach((entry, pos) => {
    const s = Math.min(segCount - 1, Math.floor((pos * segCount) / main.length));
    buckets[s].push(entry);
  });
  return buckets.map((sl) => sl.length > 0 && sl.every(({ idx }) => cleared.has(idx)));
}

export function renderDqBattleEventHtml(ev, opts = {}) {
  if (!ev) return "";
  const second = Boolean(ev.next && opts.second);
  const scene = second ? ev.next : ev;
  const pct = ev.next && !second ? 0 : Math.round(Number(ev.expBonusRate || 0) * 100);
  const expGain = Number(opts.expGain || 0);
  const heading = t("questSetup.eventTitle");
  const headLeft = ev.title ? heading.replace(/！$/, "") + "：" + ev.title : opts.label || heading;
  const headRight = ev.next ? (second ? "2 / 2" : "1 / 2") : pct > 0 ? `+${pct}%` : "";
  const bonusLine = pct > 0
    ? (expGain > 0
      ? `<span class="dq-event-bonus">${esc(t("questSetup.eventBonusLine", { pct, exp: expGain }))}</span>`
      : `<span class="dq-event-bonus">${esc(t("questSetup.eventBonusPctOnly", { pct }))}</span>`)
    : "";
  const overlay = scene.damage || scene.rank
    ? `<div class="story-layer">${scene.damage ? `<b class="damage${second ? " counter" : ""}">${esc(scene.damage)}</b>` : ""}
        ${scene.stamp ? `<b class="ruling">${esc(scene.stamp)}</b>` : ""}
        ${scene.rank ? `<b class="limit">${esc(scene.rank)}</b>` : ""}</div>` : "";
  return `<div class="dq-battle-box" role="region" aria-label="${esc(headLeft)}">
    <div class="dq-battle-bar"><span>${esc(headLeft)}</span>${headRight ? `<span class="dq-battle-exp-pill">${esc(headRight)}</span>` : ""}</div>
    <div class="dq-battle-stage">
      ${overlay ? '<div class="story-frame">' : ""}
      <img class="dq-battle-sprite${(ev.next || ev.id?.startsWith("satire_")) ? " dq-story-art" : ""}" src="${esc(getRandomEventSrc(scene.img))}" alt="${esc(scene.text)}" width="56" height="56" decoding="async" />
      ${overlay ? overlay + "</div>" : ""}
    </div>
    <div class="dq-event-dialog">
      <span class="dq-event-arrow" aria-hidden="true">▶</span>
      <div class="dq-event-lines">
        <span class="dq-event-text">${esc(scene.text)}</span>
        ${bonusLine}
      </div>
      <span class="dq-event-caret" aria-hidden="true">▼</span>
    </div>
  </div>`;
}

export function showRandomEventModal(ev, expGain, onContinue, preview = false) {
  if (!ev || typeof document === "undefined") { onContinue?.(); return; }
  let mask = document.getElementById("dq-random-event-modal");
  if (!mask) {
    mask = document.createElement("div");
    mask.id = "dq-random-event-modal";
    mask.className = "warn-modal dq-ev-modal-mask";
    mask.style.display = "none";
    document.body.appendChild(mask);
  }
  const previous = document.activeElement;
  let second = false;
  const render = () => {
    const labelKey = ev.next ? "treasure.modal.btnOk" : preview ? "party.card.close" : "questSetup.eventBtnGo";
    mask.innerHTML = `<div class="dq-ev-modal-box" role="dialog" aria-modal="true" aria-label="${esc(t("questSetup.eventTitle"))}">
      ${renderDqBattleEventHtml(ev, { expGain, second })}
      <button type="button" class="btn btn-gold btn-block dq-cursor" id="btn-dq-ev-go" aria-describedby="dq-current-line">${esc(t(labelKey))}</button>
    </div>`;
    mask.querySelector(".dq-event-text").id = "dq-current-line";
    mask.querySelector("button").focus({ preventScroll: true });
  };
  mask.style.display = "flex";
  if (ev.next) new Image().src = getRandomEventSrc(ev.next.img);
  mask.onclick = (e) => {
    if (ev.next && !second) {
      second = true;
      render();
      return;
    }
    if (e.target !== mask && !e.target.closest("button") && !ev.next && !ev.id?.startsWith("satire_")) return;
    mask.onclick = null;
    mask.style.display = "none";
    previous?.focus?.({ preventScroll: true });
    onContinue?.();
  };
  render();
}

export function renderScrollMapHtml(campaign, progress, opts = {}) {
  const interactive = opts.interactive !== false;
  const expandedCount = Math.max(0, Number(opts.expandedClearedCount || 0));
  const entries = progress.visibleStages || (campaign.stages || []).map((st, idx) => ({ st, idx }));
  const mainEntries = entries.filter(({ st }) => !st.isEpilogue);
  const curEntry = progress.isAllCleared
    ? entries[entries.length - 1]
    : entries.find(({ idx }) => idx === progress.nextIdx) || entries[0];

  const segCount = getCampaignSegCount(campaign);
  const mainPos = mainEntries.findIndex(({ idx }) => idx === curEntry?.idx);
  const curSeg = (progress.isAllCleared || curEntry?.st?.isEpilogue || mainPos < 0)
    ? segCount - 1
    : Math.min(segCount - 1, Math.floor((mainPos * segCount) / Math.max(1, mainEntries.length)));
  const endFrac = Math.min(1, (curSeg + 1) / segCount);
  const wantedSegs = Math.min(segCount, 1 + expandedCount);
  const startFrac = Math.max(0, endFrac - wantedSegs / segCount);
  const visibleFrac = Math.max(1 / segCount, endFrac - startFrac);
  const shownSegs = Math.min(segCount, Math.max(1, Math.round(visibleFrac * segCount)));

  const st = curEntry?.st || {};
  const spotLabel = st.spot || st.name || "";
  const stageBadge = progress.isAllCleared
    ? `✓ ${t("campaign.statusAllCleared")}`
    : `▶ ${st.code || ""}`;

  // 右上獨立框：全破播歡呼；進行中依 sceneMode 播 20 秒行軍或 10 動作戰鬥
  const baseMode = st.sceneMode || (st.isEpilogue ? "victory" : st.isBoss ? "battle" : "march");
  const mode = progress.isAllCleared ? "cheer" : baseMode === "victory" ? "cheer" : baseMode;
  const bgKey = st.bgKey || "camp_meadow";
  const monKey = st.enemyArt || (st.isBoss ? "boss" : "slime");
  const kicker = mode === "cheer"
    ? (progress.isAllCleared ? t("campaign.cheerKicker") : t("campaign.battleKickerEpilogue"))
    : mode === "march"
      ? t("campaign.marchKicker")
      : st.isBoss
        ? t("campaign.battleKickerBoss")
        : t("campaign.battleKicker");
  const caption = mode === "cheer"
    ? t("campaign.cheerCaption")
    : mode === "march"
      ? spotLabel
      : (st.enemyName || spotLabel);
  const boxCls = [
    "camp-battle-box",
    mode === "march" ? "is-march" : "",
    mode === "battle" && st.isBoss ? "is-boss" : "",
    mode === "cheer" ? "is-epilogue" : ""
  ].filter(Boolean).join(" ");

  const mediaHtml = mode === "cheer"
    ? `<img class="camp-battle-img" src="${getCheerSrc()}" alt="${esc(caption)}" width="160" height="100" decoding="async" />`
    : `<canvas id="camp-stage-canvas" class="camp-stage-canvas" width="200" height="125" data-mode="${esc(mode)}" data-bg="${esc(bgKey)}" data-mon="${esc(monKey)}" data-boss="${st.isBoss ? "1" : "0"}" aria-label="${esc(caption)}"></canvas>`;

  const sceneBoxHtml = `<div class="${boxCls}">
      <div class="camp-battle-head-row"><span class="camp-battle-head">${esc(kicker)}</span></div>
      <div class="camp-battle-frame">${mediaHtml}</div>
      <div class="camp-battle-enemy-name">${esc(caption)}</div>
    </div>`;

  const mapKey = campaign?.mapKey || campaign?.questId || "lv3_01";
  // 同區可能包含多天任務。領取後立即顯示空箱，怪物仍依整區通關判定。
  const cleared = getClearedSegments(campaign, progress);
  const opened = new Set(progress?.openedChests || []);
  const openedFlags = cleared.map((done, i) => done || opened.has(i) ? "1" : "0").join(",");
  const clearedSegs = cleared.map((v) => (v ? "1" : "0")).join(",");
  const chestFlags = (Array.isArray(opts.chestFlags) && opts.chestFlags.length === segCount
    ? opts.chestFlags
    : Array(segCount).fill(false)).map((v) => (v ? "1" : "0")).join(",");

  const sceneAttrs = interactive && curEntry
    ? `role="button" tabindex="0" data-camp-id="${esc(campaign.questId)}" data-stage-idx="${curEntry.idx}"`
    : "";

  return `<div class="camp-right-stack">
    ${sceneBoxHtml}

    <div class="camp-map-box" data-shown-segs="${shownSegs}">
      <div class="camp-map-head">${esc(t("campaign.mapHeading"))}</div>
      <div class="dscroll-viewport${st.isBoss ? " is-boss" : ""}" ${sceneAttrs} aria-label="${esc(spotLabel)}">
        <canvas id="camp-map-canvas" class="dscroll-map-canvas" width="160" height="240" data-map-key="${esc(mapKey)}" data-start-frac="${startFrac.toFixed(4)}" data-end-frac="${endFrac.toFixed(4)}" data-cleared-segs="${clearedSegs}" data-chests="${chestFlags}" data-opened-chests="${openedFlags}" aria-label="${esc(t("campaign.mapHeading"))}"></canvas>
        <div class="dscroll-stage-pill">${esc(stageBadge)}</div>
        <div class="dscroll-spot-caption">${esc(spotLabel)}</div>
      </div>
    </div>
  </div>`;
}
