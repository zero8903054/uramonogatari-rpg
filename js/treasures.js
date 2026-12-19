// 隨機寶箱生成、20 種經驗值加成道具掉落、總加成試算與展示模組

import { esc } from "./dom.js";
import { t } from "./i18n.js?v=20261216ja";

const TR_VER = "20261219t";
const RARITY_ORDER = { legendary: 4, epic: 3, rare: 2, common: 1 };
const RARITY_WEIGHT = { common: 50, rare: 32, epic: 14, legendary: 4 };

export function getTreasureSheetUrl() {
  return (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_SPRITES?.treasure_icons)
    || `assets/campaign_sprites/treasure_icons.webp?v=${TR_VER}`;
}

export function renderTreasureIconHtml(item, size = 20) {
  const m = String(item?.id || "").match(/(\d+)/);
  const idx = m ? Math.max(0, Math.min(19, Number(m[1]) - 1)) : 0;
  const url = getTreasureSheetUrl();
  return `<span class="tr-px-ic" style="width:${size}px;height:${size}px;background-image:url('${url}');background-size:${size * 20}px ${size}px;background-position:-${idx * size}px 0;" aria-hidden="true"></span>`;
}

export function getSegmentChestFlags(campaignId, state) {
  if (!campaignId) return [false, true, true];
  if (!state.campaignChests || typeof state.campaignChests !== "object") state.campaignChests = {};
  const existing = state.campaignChests[campaignId];
  if (Array.isArray(existing) && existing.length === 3) return existing;
  // 每段隨機決定是否刷出寶箱（約 60% 機率，確保每條戰役至少有 1 個寶箱且第 3 段魔王關必有）
  const flags = [Math.random() < 0.6, Math.random() < 0.65, true];
  if (!flags[0] && !flags[1]) flags[Math.random() < 0.5 ? 0 : 1] = true;
  state.campaignChests[campaignId] = flags;
  return flags;
}

export function getTreasureBonusRate(data, ownedSet) {
  if (!ownedSet || !ownedSet.size) return 0;
  let sum = 0;
  for (const it of data.treasures || []) {
    if (ownedSet.has(it.id)) sum += Number(it.expBonusRate || 0);
  }
  return Math.min(1.0, Math.round(sum * 1000) / 1000);
}

export function pickWeightedTreasure(list, ownedSet) {
  if (!Array.isArray(list) || !list.length) return null;
  const unowned = list.filter((it) => !ownedSet?.has(it.id));
  const pool = unowned.length ? unowned : list;
  const totalW = pool.reduce((acc, it) => acc + (RARITY_WEIGHT[it.rarity] || 20), 0);
  let r = Math.random() * totalW;
  for (const it of pool) {
    r -= RARITY_WEIGHT[it.rarity] || 20;
    if (r <= 0) return it;
  }
  return pool[pool.length - 1];
}

export function rollTreasureDrop(data, state, { hasChest = false, standaloneRate = 0.5 } = {}) {
  const list = Array.isArray(data.treasures) ? data.treasures : [];
  if (!list.length) return null;
  const triggered = hasChest ? true : Math.random() < standaloneRate;
  if (!triggered) return null;
  if (!(state.ownedTreasures instanceof Set)) state.ownedTreasures = new Set();
  const item = pickWeightedTreasure(list, state.ownedTreasures);
  if (!item) return null;
  const isNew = !state.ownedTreasures.has(item.id);
  if (isNew) state.ownedTreasures.add(item.id);
  else state.guildGp = (state.guildGp || 0) + 15;
  return { item, isNew, dupGp: isNew ? 0 : 15 };
}

export function renderTreasureShelfHtml(data, ownedSet, { showAll = false } = {}) {
  const list = Array.isArray(data.treasures) ? data.treasures : [];
  if (!list.length) return "";
  const owned = ownedSet instanceof Set ? ownedSet : new Set();
  const visible = showAll ? list : list.filter((it) => owned.has(it.id));
  if (!visible.length) return "";
  const totalPct = Math.round(getTreasureBonusRate(data, owned) * 100);
  const sorted = [...visible].sort((a, b) => (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0));
  const chips = sorted.map((it) => {
    const pct = Math.round(Number(it.expBonusRate || 0) * 100);
    const unlocked = owned.has(it.id);
    const cls = `tr-chip is-${it.rarity}${unlocked ? " is-owned" : " is-locked"}`;
    return `<span class="${cls}" title="${esc(it.desc)}">${renderTreasureIconHtml(it, 20)}<span class="tr-name">${esc(it.name)}</span><span class="tr-pct">+${pct}%</span></span>`;
  }).join("");
  const head = showAll
    ? `${t("treasure.galleryTitle")} (${owned.size}/${list.length} · +${totalPct}%)`
    : t("treasure.shelfLabel", { cur: owned.size, total: list.length, pct: totalPct });
  return `<div class="sub-insignias-label">${esc(head)}</div><div class="tr-chip-grid">${chips}</div>`;
}
