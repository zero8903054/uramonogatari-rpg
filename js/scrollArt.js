// 戰役上方 20 秒點陣動態場景框（行軍捲軸／10 動作戰鬥／凱旋）＋ 下方 3 段連貫動態粗像素卷軸地圖

import { esc } from "./dom.js";
import { t } from "./i18n.js?v=20261216ja";

const MAP_ASSET_VER = "20261219o";

function getScrollMapSrc(campaign) {
  const key = campaign?.mapKey || campaign?.questId || "lv3_01";
  if (key !== "lv3_01") {
    const emb = typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_MAPS?.[key];
    return emb || `assets/campaign_maps/map_${key}.webp?v=${MAP_ASSET_VER}`;
  }
  return (typeof window !== "undefined" && window.EMBEDDED_SCROLL_MAP)
    || `assets/campaign_scroll_map.webp?v=${MAP_ASSET_VER}`;
}

function getCheerSrc() {
  return (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_SPRITES?.party_cheer)
    || `assets/campaign_sprites/party_cheer.webp?v=${MAP_ASSET_VER}`;
}

export function getRandomEventSrc(imgKey) {
  return (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_EVENTS?.[imgKey])
    || `assets/campaign_events/${imgKey}.webp?v=${MAP_ASSET_VER}`;
}

export function renderDqBattleEventHtml(ev, opts = {}) {
  if (!ev) return "";
  const pct = Math.round(Number(ev.expBonusRate || 0) * 100);
  const expGain = Number(opts.expGain || 0);
  const headLeft = opts.label || t("questSetup.eventTitle");
  const headRight = pct > 0 ? `+${pct}% EXP` : "";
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

  // 3 段連貫長型地圖：預設顯示當前 1 段；展開已破關任務時向上延伸顯示先前區域（最多 3 段）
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
  const panoHeightPct = (100 / visibleFrac).toFixed(2);
  const translatePct = (startFrac * 100).toFixed(2);
  const vpRatioH = Math.max(120, Math.round(720 * visibleFrac));
  const segNum = Math.min(3, Math.floor(ratio * 2.999) + 1);
  const remSegs = Math.max(0, 3 - segNum);
  const markerInViewPct = Math.min(86, Math.max(18, Math.round((((endFrac - 0.14) - startFrac) / visibleFrac) * 100)));

  const statusText = progress.isAllCleared
    ? t("campaign.statusAllCleared")
    : t("campaign.progressCount", { cur: progress.clearedCount, total: progress.total });

  const bottomText = remSegs > 0
    ? t("campaign.scrollSegRem", { seg: segNum, rem: remSegs })
    : curEntry?.st?.isBoss && !progress.isAllCleared
      ? t("campaign.scrollBottomBoss")
      : t("campaign.scrollBottomEnd");

  const st = curEntry?.st || {};
  const spotLabel = st.spot || st.name || "";
  const stageBadge = progress.isAllCleared
    ? `✓ ${t("campaign.statusAllCleared")}`
    : `▶ ${st.code || ""}`;

  // 右上獨立框（卷軸上方）：全破播歡呼；進行中依 sceneMode 播 20 秒行軍或 10 動作戰鬥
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

  const sceneTag = interactive ? "button" : "div";
  const sceneAttrs = interactive && curEntry
    ? `type="button" data-camp-id="${esc(campaign.questId)}" data-stage-idx="${curEntry.idx}"`
    : "";

  return `<div class="camp-right-stack">
    ${sceneBoxHtml}

    <div class="dscroll-shell" data-shown-segs="${shownSegs}">
      <div class="dscroll-roller top" aria-hidden="true"><span class="roller-cap"></span><span class="roller-bar"></span><span class="roller-cap"></span></div>
      <div class="dscroll-paper">
        <div class="dscroll-head">
          <div class="dscroll-kicker">${esc(t("campaign.mapHeading"))}</div>
          <div class="dscroll-progress-meta">${esc(statusText)}</div>
          <div class="dmap-bar"><div class="dmap-bar-fill" style="width:${progress.pct}%"></div></div>
        </div>
        <${sceneTag} class="dscroll-viewport${st.isBoss ? " is-boss" : ""}" style="aspect-ratio:160/${vpRatioH};" ${sceneAttrs} aria-label="${esc(spotLabel)}">
          <div class="dscroll-panorama" style="height:${panoHeightPct}%;transform:translateY(-${translatePct}%);">
            <img class="dscroll-map-img" src="${getScrollMapSrc(campaign)}" alt="${esc(t("campaign.mapHeading"))}" decoding="async" />
          </div>
          <div class="dscroll-stage-pill">${esc(stageBadge)}</div>
          <div class="dscroll-hero-pin" style="top:${markerInViewPct}%;" aria-hidden="true"><span></span></div>
          <div class="dscroll-spot-caption">${esc(spotLabel)}</div>
        </${sceneTag}>
        <div class="dscroll-bottom-seal${remSegs > 0 ? " is-sealed" : " is-end"}">${remSegs > 0 ? "🔒 " : "✦ "}${esc(bottomText)}</div>
      </div>
      <div class="dscroll-roller bottom" aria-hidden="true"><span class="roller-cap"></span><span class="roller-bar"></span><span class="roller-cap"></span></div>
    </div>
  </div>`;
}
