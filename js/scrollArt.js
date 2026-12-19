// 戰役上方 20 秒點陣動態場景框 ＋ 下方白框「攻略進度」18 格即時地下城 Canvas（零左右裁切、底邊切齊、擊敗怪物＋發光／開寶箱）

import { esc } from "./dom.js";
import { t } from "./i18n.js?v=20261216ja";

const MAP_ASSET_VER = "20261219q";

function getCheerSrc() {
  return (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_SPRITES?.party_cheer)
    || `assets/campaign_sprites/party_cheer.webp?v=${MAP_ASSET_VER}`;
}

export function getRandomEventSrc(imgKey) {
  return (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_EVENTS?.[imgKey])
    || `assets/campaign_events/${imgKey}.webp?v=${MAP_ASSET_VER}`;
}

export function getStageSegmentIndex(campaign, stageIdx) {
  const main = (campaign?.stages || []).map((st, idx) => ({ st, idx })).filter(({ st }) => !st.isEpilogue);
  const pos = main.findIndex(({ idx }) => idx === stageIdx);
  if (pos < 0 || !main.length) return 2;
  const n = main.length;
  const c1 = Math.ceil(n / 3), c2 = Math.ceil((2 * n) / 3);
  return pos < c1 ? 0 : pos < c2 ? 1 : 2;
}

export function getClearedSegments(campaign, progress) {
  const main = (campaign?.stages || []).map((st, idx) => ({ st, idx })).filter(({ st }) => !st.isEpilogue);
  if (!main.length) return [false, false, false];
  if (progress?.isAllCleared) return [true, true, true];
  const cleared = progress?.clearedSet || new Set();
  const n = main.length;
  const c1 = Math.ceil(n / 3), c2 = Math.ceil((2 * n) / 3);
  const slices = [main.slice(0, c1), main.slice(c1, c2), main.slice(c2)];
  return slices.map((sl) => sl.length > 0 && sl.every(({ idx }) => cleared.has(idx)));
}

export function renderDqBattleEventHtml(ev, opts = {}) {
  if (!ev) return "";
  const pct = Math.round(Number(ev.expBonusRate || 0) * 100);
  const expGain = Number(opts.expGain || 0);
  const headLeft = opts.label || t("questSetup.eventTitle");
  const headRight = pct > 0 ? `+${pct}%` : "";
  const bonusLine = pct > 0
    ? (expGain > 0
      ? `<span class="dq-event-bonus">${esc(t("questSetup.eventBonusLine", { pct, exp: expGain }))}</span>`
      : `<span class="dq-event-bonus">${esc(t("questSetup.eventBonusPctOnly", { pct }))}</span>`)
    : "";
  return `<div class="dq-battle-box" role="region" aria-label="${esc(headLeft)}">
    <div class="dq-battle-bar"><span>${esc(headLeft)}</span>${headRight ? `<span class="dq-battle-exp-pill">${esc(headRight)}</span>` : ""}</div>
    <div class="dq-battle-stage">
      <img class="dq-battle-sprite" src="${getRandomEventSrc(ev.img)}" alt="${esc(ev.text)}" width="56" height="56" decoding="async" />
    </div>
    <div class="dq-event-dialog">
      <span class="dq-event-arrow" aria-hidden="true">▶</span>
      <div class="dq-event-lines">
        <span class="dq-event-text">${esc(ev.text)}</span>
        ${bonusLine}
      </div>
      <span class="dq-event-caret" aria-hidden="true">▼</span>
    </div>
  </div>`;
}

export function renderScrollMapHtml(campaign, progress, opts = {}) {
  const interactive = opts.interactive !== false;
  const expandedCount = Math.max(0, Number(opts.expandedClearedCount || 0));
  const entries = progress.visibleStages || (campaign.stages || []).map((st, idx) => ({ st, idx }));
  const mainEntries = entries.filter(({ st }) => !st.isEpilogue);
  const curEntry = progress.isAllCleared
    ? entries[entries.length - 1]
    : entries.find(({ idx }) => idx === progress.nextIdx) || entries[0];

  const mainPos = mainEntries.findIndex(({ idx }) => idx === curEntry?.idx);
  let ratio = 0;
  if (progress.isAllCleared || curEntry?.st?.isEpilogue || curEntry?.st?.isBoss) {
    ratio = 1;
  } else if (mainPos >= 0 && mainEntries.length > 1) {
    ratio = mainPos / (mainEntries.length - 1);
  }
  const endFrac = Math.min(1, (1 + ratio * 2) / 3);
  const wantedSegs = Math.min(3, 1 + expandedCount);
  const startFrac = Math.max(0, endFrac - wantedSegs / 3);
  const visibleFrac = Math.max(1 / 3, endFrac - startFrac);
  const shownSegs = Math.min(3, Math.max(1, Math.round(visibleFrac * 3)));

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
  const clearedSegs = getClearedSegments(campaign, progress).map((v) => (v ? "1" : "0")).join(",");
  const chestFlags = (Array.isArray(opts.chestFlags) && opts.chestFlags.length === 3
    ? opts.chestFlags
    : [false, true, true]).map((v) => (v ? "1" : "0")).join(",");

  const sceneTag = interactive ? "button" : "div";
  const sceneAttrs = interactive && curEntry
    ? `type="button" data-camp-id="${esc(campaign.questId)}" data-stage-idx="${curEntry.idx}"`
    : "";

  return `<div class="camp-right-stack">
    ${sceneBoxHtml}

    <div class="camp-map-box" data-shown-segs="${shownSegs}">
      <div class="camp-map-head">${esc(t("campaign.mapHeading"))}</div>
      <${sceneTag} class="dscroll-viewport${st.isBoss ? " is-boss" : ""}" ${sceneAttrs} aria-label="${esc(spotLabel)}">
        <canvas id="camp-map-canvas" class="dscroll-map-canvas" width="160" height="240" data-map-key="${esc(mapKey)}" data-start-frac="${startFrac.toFixed(4)}" data-end-frac="${endFrac.toFixed(4)}" data-cleared-segs="${clearedSegs}" data-chests="${chestFlags}" aria-label="${esc(t("campaign.mapHeading"))}"></canvas>
        <div class="dscroll-stage-pill">${esc(stageBadge)}</div>
        <div class="dscroll-spot-caption">${esc(spotLabel)}</div>
      </${sceneTag}>
    </div>
  </div>`;
}
