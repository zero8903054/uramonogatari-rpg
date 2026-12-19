// 開發者模式：一鍵預覽所有 DQ 突發事件、5 張動態長卷軸地圖、戰鬥／歡呼／背景、58 張任務圖示與 42 款角色精靈

import { $, qsa, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { t } from "./i18n.js?v=20261216ja";
import { renderSpriteHtml, hydrateRecolors } from "./sprites.js?v=20261217zzu";
import { renderDqBattleEventHtml, showRandomEventModal } from "./scrollArt.js?v=20261220motion1";
import { DUNGEON_SCENES } from "./dungeonScenes.js?v=20261220b";
import { mountDungeonMap, stopDungeonMaps } from "./dungeonMapCanvas.js?v=20261220b";
import { renderTreasureShelfHtml } from "./treasures.js?v=20261220a";

const DEV_VER = "20261219zb";
const MON24_LABELS = ["吸血蝙蝠", "紅斑毒菇", "寶箱怪", "提燈幽靈", "銀牙魔狼", "殺人蜂", "熔岩巨蟹", "獨眼魔球", "木乃伊", "小惡魔", "苔蘚樹妖", "蜥蜴戰士", "大毒蛛", "鐵錘半獸人", "牛頭人", "石像鬼", "黑貓魔女", "仙人掌怪", "雪山冰毛怪", "黃金毒蠍", "荒原殭屍", "風之女妖", "烈焰火鳥", "深海章魚"];
const RUN8_DIRS = ["東 E", "東南 SE", "南 S", "西南 SW", "西 W", "西北 NW", "北 N", "東北 NE"];

const DEV_SCENE_ASSETS = [
  { key: "party_cheer", group: "sprites", label: "小隊歡呼動圖 (party_cheer)" },
  { key: "hero_walk", group: "sprites", label: "英雄正側面行軍 (hero_walk)", stripFrames: 4, fps: 6 },
  { key: "hero_battle", group: "sprites", label: "英雄 6 招式戰鬥 (hero_battle)", stripFrames: 6, fps: 3 },
  { key: "map_chars_16f", group: "sprites", label: "地圖角色 16 格：星帽法師", stripFrames: 16, fps: 5, row: 0, rows: 9 },
  { key: "map_chars_16f", group: "sprites", label: "地圖角色 16 格：粉髮詩人", stripFrames: 16, fps: 5, row: 1, rows: 9 },
  { key: "map_chars_16f", group: "sprites", label: "地圖角色 16 格：精靈弓手", stripFrames: 16, fps: 5, row: 2, rows: 9 },
  { key: "map_chars_16f", group: "sprites", label: "地圖角色 16 格：矮人斧戰", stripFrames: 16, fps: 5, row: 3, rows: 9 },
  { key: "map_chars_16f", group: "sprites", label: "地圖角色 16 格：眼鏡學者", stripFrames: 16, fps: 5, row: 4, rows: 9 },
  { key: "map_chars_16f", group: "sprites", label: "地圖角色 16 格：營火廚師", stripFrames: 16, fps: 5, row: 5, rows: 9 },
  { key: "map_chars_16f", group: "sprites", label: "地圖角色 16 格：提燈牧師", stripFrames: 16, fps: 5, row: 6, rows: 9 },
  { key: "map_chars_16f", group: "sprites", label: "地圖角色 16 格：舉重武鬥家", stripFrames: 16, fps: 5, row: 7, rows: 9 },
  { key: "map_chars_16f", group: "sprites", label: "地圖角色 16 格：沙漏鍊金師", stripFrames: 16, fps: 5, row: 8, rows: 9 },
  { key: "fx_shield", group: "sprites", label: "點陣特效：盾防護罩 (fx_shield)", stripFrames: 12, fps: 10 },
  { key: "fx_slash", group: "sprites", label: "點陣特效：斬擊弧光 (fx_slash)", stripFrames: 12, fps: 12 },
  { key: "fx_double_slash", group: "sprites", label: "點陣特效：二連十字斬 (fx_double_slash)", stripFrames: 12, fps: 12 },
  { key: "fx_charge", group: "sprites", label: "點陣特效：舉劍聚氣光柱 (fx_charge)", stripFrames: 12, fps: 10 },
  { key: "fx_beam", group: "sprites", label: "點陣特效：黃金絕招光束 (fx_beam)", stripFrames: 12, fps: 12 },
  { key: "fx_crit", group: "sprites", label: "點陣特效：重創爆擊星爆 (fx_crit)", stripFrames: 12, fps: 12 },
  { key: "fx_spark", group: "sprites", label: "點陣特效：打擊火花 (fx_spark)", stripFrames: 10, fps: 12 },
  { key: "map_mons_8f", group: "sprites", label: "怪物 8 格：哥布林戰士", stripFrames: 8, fps: 5, row: 1, rows: 8 },
  { key: "map_mons_8f", group: "sprites", label: "怪物 8 格：骷髏槍兵", stripFrames: 8, fps: 5, row: 2, rows: 8 },
  { key: "mon_slime", group: "sprites", label: "史萊姆王 16 格呼吸 (mon_slime)" },
  { key: "mon_golem", group: "sprites", label: "岩石魔像 16 格呼吸 (mon_golem)" },
  { key: "mon_wyvern", group: "sprites", label: "火炎飛龍 16 格呼吸 (mon_wyvern)" },
  { key: "mon_knight", group: "sprites", label: "暗黑騎士 16 格呼吸 (mon_knight)" },
  { key: "mon_boss", group: "sprites", label: "魔王城大魔王 16 格呼吸 (mon_boss)" },
  { key: "mon_book", group: "sprites", label: "魔導書怪 16 格呼吸 (mon_book)" },
  { key: "boss_arena", group: "bgs", label: "魔王城王座廳 (boss_arena)" },
  { key: "camp_meadow", group: "bgs", label: "行軍背景：崖頂營地瀑布 (camp_meadow)" },
  { key: "forest_mist", group: "bgs", label: "行軍背景：翡翠古籍秘境 (forest_mist)" },
  { key: "mountain_lava", group: "bgs", label: "行軍背景：熔岩龍骨洞窟 (mountain_lava)" },
  { key: "fortress_gate", group: "bgs", label: "行軍背景：黑曜魔王城廊 (fortress_gate)" },
  { key: "sage_library", group: "bgs", label: "行軍背景：賢者地下書庫 (sage_library)" },
  { key: "arcane_crystal", group: "bgs", label: "行軍背景：星夜紫晶魔庫 (arcane_crystal)" },
  { key: "colosseum_track", group: "bgs", label: "行軍背景：瀑布競技廊道 (colosseum_track)" },
  { key: "landing_cover", group: "cover", label: "首頁 14 人動態封面" },
  ...RUN8_DIRS.map((d, r) => ({ key: "runner_8dir", group: "sprites", label: `8 方向跑者：${d}`, stripFrames: 4, fps: 7, row: r, rows: 8 })),
  ...MON24_LABELS.map((nm, r) => ({ key: "map_mons24_8f", group: "sprites", label: `隨機怪 #${String(r + 1).padStart(2, "0")}：${nm}`, stripFrames: 8, fps: 5, row: r, rows: 24 })),
  { key: "map_mons24_dead", group: "sprites", label: "24 種隨機怪被打倒圖鑑 (map_mons24_dead)" }
];

function resolveSceneSrc(item) {
  const w = typeof window !== "undefined" ? window : null;
  if (item.group === "sprites") {
    return w?.EMBEDDED_CAMPAIGN_SPRITES?.[item.key] || `assets/campaign_sprites/${item.key}.webp?v=${DEV_VER}`;
  }
  if (item.group === "bgs") {
    return w?.EMBEDDED_CAMPAIGN_BGS?.[item.key] || `assets/campaign_bgs/${item.key}.webp?v=${DEV_VER}`;
  }
  const coverEl = typeof document !== "undefined" ? document.querySelector("#landing-cover img") : null;
  return (coverEl && coverEl.getAttribute("src")) || `assets/landing_cover.webp?v=${DEV_VER}`;
}

function resolveQuestIconSrc(qid, colored) {
  const w = typeof window !== "undefined" ? window : null;
  if (colored) {
    return w?.EMBEDDED_QUEST_ICONS_COLOR?.[qid] || `assets/quest_icons_color/${qid}.webp?v=${DEV_VER}`;
  }
  return w?.EMBEDDED_QUEST_ICONS?.[qid] || `assets/quest_icons/${qid}.webp?v=${DEV_VER}`;
}

export function createDevGalleryModule(store) {
  let activeTab = "all";
  let isOpen = false;
  let stripTimer = 0;
  let previewCleared = false;

  function stopStripAnim() {
    if (stripTimer) { clearInterval(stripTimer); stripTimer = 0; }
  }

  function startStripAnim(root) {
    stopStripAnim();
    const cvs = [...root.querySelectorAll("canvas.dev-strip-cv")];
    if (!cvs.length) return;
    const items = cvs.map((cv) => {
      const im = new Image();
      im.src = cv.dataset.src || "";
      return { cv, im, frames: Number(cv.dataset.frames || 4), fps: Number(cv.dataset.fps || 5), row: Number(cv.dataset.row || 0), rows: Number(cv.dataset.rows || 1) };
    });
    const t0 = performance.now();
    stripTimer = setInterval(() => {
      const sec = (performance.now() - t0) / 1000;
      for (const it of items) {
        if (!it.im.complete || !it.im.naturalWidth) continue;
        const ctx = it.cv.getContext("2d");
        if (!ctx) continue;
        const fi = Math.floor(sec * it.fps) % it.frames;
        const fw = it.im.naturalWidth / it.frames, fh = it.im.naturalHeight / it.rows;
        const sc = Math.min(it.cv.width / fw, it.cv.height / fh);
        const dw = Math.round(fw * sc), dh = Math.round(fh * sc);
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, it.cv.width, it.cv.height);
        ctx.drawImage(it.im, fi * fw, it.row * fh, fw, fh, Math.round((it.cv.width - dw) / 2), Math.round((it.cv.height - dh) / 2), dw, dh);
      }
    }, 120);
  }

  function renderEventsSec() {
    const events = Array.isArray(store.data.randomEvents) ? store.data.randomEvents : [];
    const cards = events.map((ev, idx) => ev.next
      ? `<button type="button" data-story="${idx}" class="dev-story">${renderDqBattleEventHtml(ev)}</button>` :
      renderDqBattleEventHtml(ev, { label: `#${String(idx + 1).padStart(2, "0")} · ${ev.id}` })
    ).join("");
    return `<section><h4 class="dev-sec-title">${esc(t("devGallery.secEvents"))} (${events.length})</h4><div class="dev-events-grid">${cards}</div></section>`;
  }

  function renderMapsSec() {
    const camps = Object.values(store.data.campaigns || {});
    const cards = camps.map((c) => {
      const mKey = c.mapKey || c.questId;
      const sc = DUNGEON_SCENES[mKey] || { height: 780, segs: 3 };
      const segStr = Array(sc.segs).fill(previewCleared ? "1" : "0").join(",");
      const chestStr = Array(sc.segs).fill("1").join(",");
      return `<div class="dev-map-card">
        <div class="dev-card-lbl">${esc(c.title)}</div>
        <div class="dev-card-sub">${esc(mKey)} · 160×${sc.height} · ${sc.segs} 區</div>
        <canvas class="dev-map-img dev-map-cv" width="160" height="${sc.height}" data-map-key="${esc(mKey)}" data-full-view="1" data-cleared-segs="${segStr}" data-chests="${chestStr}" aria-label="${esc(c.title)}"></canvas>
      </div>`;
    }).join("");
    const toggleBtn = `<button type="button" class="dev-tab${previewCleared ? " active" : ""}" id="btn-dev-toggle-dead" style="margin-left:auto;">${esc(t("devGallery.btnToggleDead"))}</button>`;
    return `<section><h4 class="dev-sec-title">${esc(t("devGallery.secMaps"))} (${camps.length})${toggleBtn}</h4><div class="dev-maps-grid">${cards}</div></section>`;
  }

  function renderTreasuresSec() {
    const html = renderTreasureShelfHtml(store.data, store.state.ownedTreasures, { showAll: true });
    return `<section><h4 class="dev-sec-title">${esc(t("devGallery.secTreasures"))}</h4><div class="dev-treasure-panel">${html}</div></section>`;
  }

  function renderScenesSec() {
    const cards = DEV_SCENE_ASSETS.map((item) => {
      const src = resolveSceneSrc(item);
      const media = item.stripFrames
        ? `<canvas class="dev-strip-cv" width="72" height="72" data-src="${esc(src)}" data-frames="${item.stripFrames}" data-fps="${item.fps || 5}" data-row="${item.row || 0}" data-rows="${item.rows || 1}" aria-label="${esc(item.label)}"></canvas>`
        : `<img src="${src}" alt="${esc(item.label)}" loading="lazy" decoding="async" />`;
      return `<div class="dev-media-card"><div class="dev-media-box">${media}</div><div class="dev-card-lbl">${esc(item.label)}</div></div>`;
    }).join("");
    return `<section><h4 class="dev-sec-title">${esc(t("devGallery.secScenes"))} (${DEV_SCENE_ASSETS.length})</h4><div class="dev-media-grid">${cards}</div></section>`;
  }

  function renderQuestsSec() {
    const quests = store.data.quests || [];
    const cards = quests.map((q) => {
      const icId = q.icon || q.id;
      return `<div class="dev-quest-card">
      <div class="dev-card-lbl">${esc(q.code)} · ${esc(q.name)}</div>
      <div class="dev-quest-pair">
        <div class="dev-quest-slot"><img src="${resolveQuestIconSrc(icId, false)}" alt="${esc(q.name)}" loading="lazy" decoding="async" /><span class="dev-quest-tag">${esc(t("devGallery.gray"))}</span></div>
        <div class="dev-quest-slot"><img src="${resolveQuestIconSrc(icId, true)}" alt="${esc(q.name)}" loading="lazy" decoding="async" /><span class="dev-quest-tag">${esc(t("devGallery.color"))}</span></div>
      </div>
    </div>`;
    }).join("");
    return `<section><h4 class="dev-sec-title">${esc(t("devGallery.secQuests"))} (${quests.length} × 2)</h4><div class="dev-quests-grid">${cards}</div></section>`;
  }

  function renderSpritesSec() {
    const roles = store.data.roleOrder || [];
    const tiers = ["basic", "high", "mythic"];
    const genders = ["male", "female"];
    const tierLbls = { basic: "入門", high: "應用", mythic: "實戰" };
    const cards = [];
    for (const rid of roles) {
      const rName = store.data.roles?.[rid]?.name || rid;
      for (const g of genders) {
        for (const tr of tiers) {
          const gLbl = g === "male" ? "男" : "女";
          const spriteHtml = renderSpriteHtml({ roleId: rid, gender: g, tier: tr, size: 72 });
          cards.push(`<div class="dev-media-card">
            <div class="dev-sprite-box">${spriteHtml}</div>
            <div class="dev-card-lbl">${esc(rName)}（${gLbl}）</div>
            <div class="dev-card-sub">${esc(tierLbls[tr] || tr)} · ${esc(rid)}_${g}_${tr}</div>
          </div>`);
        }
      }
    }
    return `<section><h4 class="dev-sec-title">${esc(t("devGallery.secSprites"))} (${cards.length})</h4><div class="dev-sprites-grid">${cards.join("")}</div></section>`;
  }

  function renderDevGallery() {
    const body = $("dev-gallery-body");
    const tabsEl = $("dev-gallery-tabs");
    if (!body || !tabsEl) return;

    const tabs = [
      ["all", t("devGallery.tabAll")],
      ["events", t("devGallery.tabEvents")],
      ["treasures", t("devGallery.tabTreasures")],
      ["maps", t("devGallery.tabMaps")],
      ["scenes", t("devGallery.tabScenes")],
      ["quests", t("devGallery.tabQuests")],
      ["sprites", t("devGallery.tabSprites")]
    ];
    tabsEl.innerHTML = tabs
      .map(([id, lbl]) => `<button type="button" class="dev-tab${activeTab === id ? " active" : ""}" data-dev-tab="${id}">${esc(lbl)}</button>`)
      .join("");

    qsa("dev-gallery-tabs", "[data-dev-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.devTab || "all";
        Audio.playClick();
        renderDevGallery();
      });
    });

    const parts = [];
    if (activeTab === "all" || activeTab === "events") parts.push(renderEventsSec());
    if (activeTab === "all" || activeTab === "treasures") parts.push(renderTreasuresSec());
    if (activeTab === "all" || activeTab === "maps") parts.push(renderMapsSec());
    if (activeTab === "all" || activeTab === "scenes") parts.push(renderScenesSec());
    if (activeTab === "all" || activeTab === "quests") parts.push(renderQuestsSec());
    if (activeTab === "all" || activeTab === "sprites") parts.push(renderSpritesSec());
    body.innerHTML = parts.join("");
    body.scrollTop = 0;
    body.querySelectorAll("[data-story]").forEach(button => {
      button.addEventListener("click", () =>
        showRandomEventModal(store.data.randomEvents[Number(button.dataset.story)], 0, null, true));
    });
    const toggleDead = $("btn-dev-toggle-dead");
    if (toggleDead) {
      toggleDead.addEventListener("click", () => {
        previewCleared = !previewCleared;
        Audio.playClick();
        renderDevGallery();
      });
    }
    if (activeTab === "all" || activeTab === "sprites") hydrateRecolors(body);
    if (activeTab === "all" || activeTab === "scenes") startStripAnim(body);
    else stopStripAnim();
    stopDungeonMaps();
    if (activeTab === "all" || activeTab === "maps") {
      body.querySelectorAll("canvas.dev-map-cv").forEach((cv) => mountDungeonMap(cv));
    }
  }

  function openDevGallery() {
    const modal = $("dev-gallery-modal");
    if (!modal) return;
    isOpen = true;
    modal.style.display = "flex";
    renderDevGallery();
  }

  function closeDevGallery() {
    const modal = $("dev-gallery-modal");
    isOpen = false;
    stopStripAnim();
    stopDungeonMaps();
    if (modal) modal.style.display = "none";
  }

  function bindDevGalleryEvents() {
    const btn = $("btn-dev-mode");
    if (btn) {
      btn.addEventListener("click", () => {
        Audio.playClick();
        openDevGallery();
      });
    }
    const closeBtn = $("btn-dev-gallery-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        Audio.playClick();
        closeDevGallery();
      });
    }
    const modal = $("dev-gallery-modal");
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          Audio.playClick();
          closeDevGallery();
        }
      });
    }
  }

  function refreshIfOpen() {
    if (isOpen) renderDevGallery();
  }

  return { openDevGallery, closeDevGallery, bindDevGalleryEvents, refreshIfOpen };
}
