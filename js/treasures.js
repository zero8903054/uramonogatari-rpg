// 隨機寶箱生成（30% 機率）、20 種經驗值加成道具掉落、置中開箱跳窗與角色資訊欄展示

import { esc } from "./dom.js";
import { t } from "./i18n.js?v=20261216ja";

const TR_VER = "20261219u";
export const CHEST_SPAWN_RATE = 0.3;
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

export function getSegmentChestFlags(campaignId, state, segCount = 3) {
  const n = Math.max(1, Number(segCount) || 3);
  if (!campaignId) return Array(n).fill(false);
  if (!state.campaignChests || typeof state.campaignChests !== "object") state.campaignChests = {};
  const existing = state.campaignChests[campaignId];
  if (Array.isArray(existing) && existing.length === n) return existing;
  // 每段獨立以 30% 機率隨機出現發光寶箱（升級段落數時沿用既有紀錄並補足新段）
  const base = Array.isArray(existing) ? existing.slice(0, n) : [];
  while (base.length < n) base.push(Math.random() < CHEST_SPAWN_RATE);
  state.campaignChests[campaignId] = base;
  return base;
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

export function rollTreasureDrop(data, state, { hasChest = false, standaloneRate = CHEST_SPAWN_RATE } = {}) {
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

export function renderTreasureExpPillHtml(data, ownedSet) {
  const pct = Math.round(getTreasureBonusRate(data, ownedSet) * 100);
  return pct > 0 ? `<span class="tr-exp-badge">EXP+${pct}%</span>` : "";
}

function renderTreasureIconSlots(items, size = 22) {
  const sorted = [...items].sort((a, b) => (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0));
  const slots = sorted.map((it) => {
    const pct = Math.round(Number(it.expBonusRate || 0) * 100);
    return `<span class="tr-icon-slot is-${it.rarity}" title="${esc(`${it.name} (EXP+${pct}%)：${it.desc}`)}">${renderTreasureIconHtml(it, size)}</span>`;
  }).join("");
  return `<div class="tr-icon-row">${slots}</div>`;
}

export function renderTreasureShelfHtml(data, ownedSet, { showAll = false } = {}) {
  const list = Array.isArray(data.treasures) ? data.treasures : [];
  if (!list.length) return "";
  const owned = ownedSet instanceof Set ? ownedSet : new Set();
  const visible = showAll ? list : list.filter((it) => owned.has(it.id));
  if (!visible.length) return "";
  if (!showAll) return renderTreasureIconSlots(visible, 24);
  const totalPct = Math.round(getTreasureBonusRate(data, owned) * 100);
  const sorted = [...visible].sort((a, b) => (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0));
  const chips = sorted.map((it) => {
    const pct = Math.round(Number(it.expBonusRate || 0) * 100);
    const unlocked = owned.has(it.id);
    const cls = `tr-chip is-${it.rarity}${unlocked ? " is-owned" : " is-locked"}`;
    return `<span class="${cls}" title="${esc(it.desc)}">${renderTreasureIconHtml(it, 20)}<span class="tr-name">${esc(it.name)}</span><span class="tr-pct">+${pct}%</span></span>`;
  }).join("");
  const head = `${t("treasure.galleryTitle")} (${owned.size}/${list.length} · +${totalPct}%)`;
  return `<div class="sub-insignias-label">${esc(head)}</div><div class="tr-chip-grid">${chips}</div>`;
}

export function renderCompactTreasureRowHtml(data, ownedSet) {
  const list = Array.isArray(data.treasures) ? data.treasures : [];
  const owned = ownedSet instanceof Set ? ownedSet : new Set();
  const items = list.filter((it) => owned.has(it.id));
  if (!items.length) return "";
  return renderTreasureIconSlots(items, 22);
}

export function showTreasureDropModal(drop, data, ownedSet) {
  if (!drop?.item || typeof document === "undefined") return;
  let mask = document.getElementById("treasure-drop-modal");
  if (!mask) {
    mask = document.createElement("div");
    mask.id = "treasure-drop-modal";
    mask.className = "warn-modal-mask tr-modal-mask";
    mask.style.display = "none";
    document.body.appendChild(mask);
  }
  const it = drop.item;
  const pct = Math.round(Number(it.expBonusRate || 0) * 100);
  const totalPct = Math.round(getTreasureBonusRate(data, ownedSet) * 100);
  const rarityLbl = t(`treasure.rarity.${it.rarity || "common"}`);
  const bonusHtml = drop.isNew
    ? `<div class="tr-modal-bonus-pill">${esc(t("treasure.modal.bonus", { pct }))}</div><div class="tr-modal-total">${esc(t("treasure.modal.total", { pct: totalPct }))}</div>`
    : `<div class="tr-modal-bonus-pill">${esc(t("treasure.modal.dup", { gp: drop.dupGp }))}</div>`;

  mask.innerHTML = `<div class="sys-window tr-modal-box" role="dialog" aria-modal="true">
    <div class="tr-modal-kicker">${esc(t("treasure.modal.title"))}</div>
    <div class="tr-modal-icon-stage is-${esc(it.rarity || "common")}">${renderTreasureIconHtml(it, 48)}</div>
    <div class="tr-modal-rarity is-${esc(it.rarity || "common")}">${esc(rarityLbl)}</div>
    <h3 class="tr-modal-name">${esc(it.name)}</h3>
    <p class="tr-modal-desc">${esc(it.desc)}</p>
    ${bonusHtml}
    <button type="button" class="btn btn-primary btn-block dq-cursor" id="btn-tr-modal-ok">${esc(t("treasure.modal.btnOk"))}</button>
  </div>`;
  mask.style.display = "flex";
  const close = () => { mask.style.display = "none"; };
  document.getElementById("btn-tr-modal-ok")?.addEventListener("click", close);
  mask.onclick = (e) => { if (e.target === mask) close(); };
}
