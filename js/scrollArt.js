// 戰役連貫 3 倍長條卷軸地圖（每次展開 1/3 段）＋右下獨立敵人遭遇對戰點陣圖框

import { esc } from "./dom.js";
import { t } from "./i18n.js?v=20261216ja";

const MAP_ASSET_VER = "20261218f";

function getScrollMapSrc() {
  return (typeof window !== "undefined" && window.EMBEDDED_SCROLL_MAP)
    || `assets/campaign_scroll_map.webp?v=${MAP_ASSET_VER}`;
}

function getBattleSrc(artKey) {
  const k = artKey || "slime";
  return (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_BATTLES && window.EMBEDDED_CAMPAIGN_BATTLES[k])
    || `assets/campaign_battles/${k}.webp?v=${MAP_ASSET_VER}`;
}

export function renderScrollMapHtml(campaign, progress, opts = {}) {
  const interactive = opts.interactive !== false;
  const entries = progress.visibleStages || (campaign.stages || []).map((st, idx) => ({ st, idx }));
  const mainEntries = entries.filter(({ st }) => !st.isEpilogue);
  const curEntry = progress.isAllCleared
    ? entries[entries.length - 1]
    : entries.find(({ idx }) => idx === progress.nextIdx) || entries[0];

  // 3 段連貫長型地圖：計算目前捲軸位置（0% = 第1段頂部, 33.33% = 第2段, 66.67% = 第3段底端魔王城）
  const mainPos = mainEntries.findIndex(({ idx }) => idx === curEntry?.idx);
  let ratio = 0;
  if (progress.isAllCleared || curEntry?.st?.isEpilogue || curEntry?.st?.isBoss) {
    ratio = 1;
  } else if (mainPos >= 0 && mainEntries.length > 1) {
    ratio = mainPos / (mainEntries.length - 1);
  }
  const segNum = Math.min(3, Math.floor(ratio * 2.999) + 1);
  const remSegs = Math.max(0, 3 - segNum);
  const translatePct = (ratio * 66.6667).toFixed(2);
  // 英雄光標在視窗內的垂直位置（第1段偏上、第2段居中、第3段指向下方魔王城）
  const markerTopPct = Math.round(28 + ratio * 46);

  const statusText = progress.isAllCleared
    ? t("campaign.statusAllCleared")
    : t("campaign.progressCount", { cur: progress.clearedCount, total: progress.total });

  const bottomText = remSegs > 0
    ? t("campaign.scrollSegRem", { seg: segNum, rem: remSegs })
    : curEntry?.st?.isBoss && !progress.isAllCleared
      ? t("campaign.scrollBottomBoss")
      : t("campaign.scrollBottomEnd");

  const spotLabel = curEntry?.st?.spot || curEntry?.st?.name || "";
  const stageBadge = progress.isAllCleared
    ? `✓ ${t("campaign.statusAllCleared")}`
    : `▶ ${curEntry?.st?.code || ""}`;

  // 右下獨立框：本關卡敵人遭遇＋英雄對戰敵人點陣圖＋敵人名稱
  const st = curEntry?.st || {};
  const enemyArt = st.enemyArt || (st.isEpilogue ? "triumph" : st.isBoss ? "boss" : "slime");
  const enemyName = st.enemyName || st.spot || st.name || "";
  const encounterKicker = st.isEpilogue
    ? t("campaign.battleKickerEpilogue")
    : st.isBoss
      ? t("campaign.battleKickerBoss")
      : t("campaign.battleKicker");
  const battleCls = [
    "camp-battle-box",
    st.isBoss ? "is-boss" : "",
    st.isEpilogue ? "is-epilogue" : ""
  ].filter(Boolean).join(" ");
  const sceneTag = interactive ? "button" : "div";
  const sceneAttrs = interactive && curEntry
    ? `type="button" data-camp-id="${esc(campaign.questId)}" data-stage-idx="${curEntry.idx}"`
    : "";

  return `<div class="camp-right-stack">
    <div class="dscroll-shell">
      <div class="dscroll-roller top" aria-hidden="true"><span class="roller-cap"></span><span class="roller-bar"></span><span class="roller-cap"></span></div>
      <div class="dscroll-paper">
        <div class="dscroll-head">
          <div class="dscroll-kicker">${esc(t("campaign.mapHeading"))}</div>
          <div class="dscroll-progress-meta">${esc(statusText)}</div>
          <div class="dmap-bar"><div class="dmap-bar-fill" style="width:${progress.pct}%"></div></div>
        </div>
        <${sceneTag} class="dscroll-viewport${st.isBoss ? " is-boss" : ""}" ${sceneAttrs} aria-label="${esc(spotLabel)}">
          <div class="dscroll-panorama" style="transform:translateY(-${translatePct}%);">
            <img class="dscroll-map-img" src="${getScrollMapSrc()}" alt="${esc(t("campaign.mapHeading"))}" decoding="async" />
          </div>
          <div class="dscroll-stage-pill">${esc(stageBadge)}</div>
          <div class="dscroll-hero-pin" style="top:${markerTopPct}%;" aria-hidden="true"><span></span></div>
          <div class="dscroll-spot-caption">${esc(spotLabel)}</div>
        </${sceneTag}>
        <div class="dscroll-bottom-seal${remSegs > 0 ? " is-sealed" : " is-end"}">${remSegs > 0 ? "🔒 " : "✦ "}${esc(bottomText)}</div>
      </div>
      <div class="dscroll-roller bottom" aria-hidden="true"><span class="roller-cap"></span><span class="roller-bar"></span><span class="roller-cap"></span></div>
    </div>

    <div class="${battleCls}">
      <div class="camp-battle-head">${esc(encounterKicker)}</div>
      <div class="camp-battle-frame">
        <img class="camp-battle-img" src="${getBattleSrc(enemyArt)}" alt="${esc(enemyName)}" width="240" height="180" decoding="async" />
      </div>
      <div class="camp-battle-enemy-name">${esc(enemyName)}</div>
    </div>
  </div>`;
}
