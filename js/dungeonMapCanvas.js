// 地下城攻略進度 18 格點陣即時 Canvas 引擎（零左右裁切、底邊自動切齊、慢速悠閒 5 FPS、已破段切換死亡怪物＋已開啟空寶箱）

import { ATLAS_IDX, DUNGEON_SCENES } from "./dungeonScenes.js?v=20261220b";
import { dmDrawFx } from "./dungeonFx.js?v=20261219zb";

const DM_VER = "20261219zh";
const DM_W = 160, DM_CELL = 36, DM_MON_CELL = 40, DM_FRAMES = 18, DM_FRAME_MS = 200, DM_CHAR_MS = 185, DM_MON_MS = 210, DM_MON24_CNT = 24;
const CHAR_ROW = { wizard: 0, bard: 1, ranger: 2, dwarf: 3, scholar: 4, chef: 5, cleric: 6, athlete: 7, alchemist: 8 };
const MON_ROW = { slime: 0, goblin: 1, skeleton: 2, golem: 3, knight: 4, book: 5, wyvern: 6, boss: 7 };
const dmImgCache = new Map();
const dmActiveLoops = new Set();

function dmLoadImg(url) {
  if (!url) return null;
  if (dmImgCache.has(url)) return dmImgCache.get(url);
  const im = new Image();
  im.onerror = () => { if (!im._retried && url.includes("?")) { im._retried = true; im.src = url.split("?")[0]; } };
  im.src = url;
  dmImgCache.set(url, im);
  return im;
}

const dmMapUrl = (key) => {
  const w = typeof window !== "undefined" ? window : null;
  if (key === "lv3_01") return w?.EMBEDDED_SCROLL_MAP || `assets/campaign_scroll_map.webp?v=${DM_VER}`;
  return w?.EMBEDDED_CAMPAIGN_MAPS?.[key] || `assets/campaign_maps/map_${key}.webp?v=${DM_VER}`;
};
const dmSprUrl = (k) => (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_SPRITES?.[k])
  || `assets/campaign_sprites/${k}.webp?v=${DM_VER}`;

function dmDrawAtlas(ctx, atlas, name, cx, footY, dw, dh, flip = false) {
  if (!atlas?.complete || !atlas.naturalWidth) return;
  const cell = ATLAS_IDX[name];
  if (!cell) return;
  const dx = Math.round(cx - dw / 2), dy = Math.round(footY - dh);
  if (!flip) {
    ctx.drawImage(atlas, cell[0] * DM_CELL, cell[1] * DM_CELL, DM_CELL, DM_CELL, dx, dy, dw, dh);
    return;
  }
  ctx.save();
  ctx.translate(Math.round(cx), 0);
  ctx.scale(-1, 1);
  ctx.drawImage(atlas, cell[0] * DM_CELL, cell[1] * DM_CELL, DM_CELL, DM_CELL, -Math.round(dw / 2), dy, dw, dh);
  ctx.restore();
}

const dmShadow = (ctx, cx, y, rw) => {
  ctx.fillStyle = "rgba(8,6,18,0.44)";
  ctx.fillRect(Math.round(cx - rw), Math.round(y - 2), Math.round(rw * 2), 3);
};

function dmDrawChest(ctx, atlas, ch, isOpen, f) {
  const ph = (2 * Math.PI * ((f + ch.seg * 5) % DM_FRAMES)) / DM_FRAMES;
  dmShadow(ctx, ch.x, ch.y, 9);
  if (!isOpen) {
    ctx.fillStyle = `rgba(255,224,95,${(0.22 + 0.16 * Math.sin(ph * 2)).toFixed(2)})`;
    ctx.fillRect(ch.x - 12, ch.y - 22, 24, 22);
    dmDrawAtlas(ctx, atlas, "chest_closed", ch.x, ch.y + (f % 9 === 4 ? -1 : 0), 22, 22);
    for (let i = 0; i < 3; i++) {
      const age = (f + i * 6) % DM_FRAMES;
      ctx.fillStyle = age % 2 === 0 ? "#ffffff" : "#ffe86b";
      ctx.fillRect(ch.x - 7 + ((i * 7 + Math.round(Math.sin(age * 0.6) * 2)) % 15), ch.y - 12 - Math.round(age * 0.7), 2, 2);
    }
  } else {
    dmDrawAtlas(ctx, atlas, "chest_open", ch.x, ch.y, 24, 24);
  }
}

function dmDrawChar(ctx, atlas, chars16, a, f16) {
  const fi = (f16 + (a.ph || 0)) % 16;
  const row = CHAR_ROW[a.spr];
  dmShadow(ctx, a.x, a.y, Math.round(a.s * 0.34));
  if (row !== undefined && chars16?.complete && chars16.naturalWidth) {
    const dx = Math.round(a.x - a.s / 2), dy = Math.round(a.y - a.s);
    if (!a.flip) { ctx.drawImage(chars16, fi * DM_CELL, row * DM_CELL, DM_CELL, DM_CELL, dx, dy, a.s, a.s); return; }
    ctx.save(); ctx.translate(Math.round(a.x), 0); ctx.scale(-1, 1);
    ctx.drawImage(chars16, fi * DM_CELL, row * DM_CELL, DM_CELL, DM_CELL, -Math.round(a.s / 2), dy, a.s, a.s);
    ctx.restore();
    return;
  }
  dmDrawAtlas(ctx, atlas, a.spr, a.x, a.y, a.s, a.s, Boolean(a.flip));
}

function dmDrawMon(ctx, atlas, mons8, a, f, f8, isCleared) {
  const t = (f + (a.ph || 0)) % DM_FRAMES, ph = (2 * Math.PI * t) / DM_FRAMES;
  if (isCleared) {
    dmShadow(ctx, a.x, a.y, Math.round(a.s * 0.36));
    dmDrawAtlas(ctx, atlas, a.dead || "dead_slime", a.x, a.y, a.s, a.s, Boolean(a.flip));
    ctx.fillStyle = "rgba(220,240,255,0.78)";
    ctx.fillRect(a.x + Math.round(Math.sin(ph * 2) * 3), a.y - Math.round(a.s * 0.55) - (t % 9), 2, 2);
    return;
  }
  const fi = (f8 + (a.ph || 0)) % 8;
  const row = MON_ROW[a.spr];
  const dy = a.act === "hop"
    ? (fi === 3 || fi === 4 ? -6 : (fi === 2 || fi === 5 ? -3 : 0))
    : (a.act === "float" || a.act === "boss" ? Math.round(Math.sin(ph * 2) * 2.5) : 0);
  dmShadow(ctx, a.x, a.y, Math.round(a.s * 0.34));
  if (row !== undefined && mons8?.complete && mons8.naturalWidth) {
    const dx = Math.round(a.x - a.s / 2), py = Math.round(a.y + dy - a.s);
    if (!a.flip) { ctx.drawImage(mons8, fi * DM_MON_CELL, row * DM_MON_CELL, DM_MON_CELL, DM_MON_CELL, dx, py, a.s, a.s); return; }
    ctx.save(); ctx.translate(Math.round(a.x), 0); ctx.scale(-1, 1);
    ctx.drawImage(mons8, fi * DM_MON_CELL, row * DM_MON_CELL, DM_MON_CELL, DM_MON_CELL, -Math.round(a.s / 2), py, a.s, a.s);
    ctx.restore();
    return;
  }
  dmDrawAtlas(ctx, atlas, a.spr, a.x, a.y + dy, a.s, a.s, Boolean(a.flip));
}

function dmDrawRandMon(ctx, m24, m24d, a, mIdx, f, f8, isCleared) {
  const t = (f + (a.ph || 0)) % DM_FRAMES, ph = (2 * Math.PI * t) / DM_FRAMES;
  dmShadow(ctx, a.x, a.y, Math.round(a.s * 0.35));
  const dx = Math.round(a.x - a.s / 2), py = Math.round(a.y - a.s);
  if (isCleared) {
    if (m24d?.complete && m24d.naturalWidth) {
      ctx.drawImage(m24d, (mIdx % 6) * DM_MON_CELL, Math.floor(mIdx / 6) * DM_MON_CELL, DM_MON_CELL, DM_MON_CELL, dx, py, a.s, a.s);
    }
    ctx.fillStyle = "rgba(220,240,255,0.78)";
    ctx.fillRect(a.x + Math.round(Math.sin(ph * 2) * 3), a.y - Math.round(a.s * 0.55) - (t % 9), 2, 2);
    return;
  }
  if (!m24?.complete || !m24.naturalWidth) return;
  const fi = (f8 + (a.ph || 0)) % 8;
  if (!a.flip) { ctx.drawImage(m24, fi * DM_MON_CELL, mIdx * DM_MON_CELL, DM_MON_CELL, DM_MON_CELL, dx, py, a.s, a.s); return; }
  ctx.save(); ctx.translate(Math.round(a.x), 0); ctx.scale(-1, 1);
  ctx.drawImage(m24, fi * DM_MON_CELL, mIdx * DM_MON_CELL, DM_MON_CELL, DM_MON_CELL, -Math.round(a.s / 2), py, a.s, a.s);
  ctx.restore();
}

function dmDrawStadiumRun(ctx, runner8, a, now) {
  if (!runner8?.complete || !runner8.naturalWidth) return;
  const L = a.yBot - a.yTop, A = Math.PI * a.r, P = 2 * L + 2 * A;
  const s = ((((now / 14000) + (a.ph || 0)) % 1) + 1) % 1 * P;
  let x, y, vx, vy;
  if (s < L) { x = a.cx + a.r; y = a.yBot - s; vx = 0; vy = -1; }
  else if (s < L + A) { const th = -(s - L) / a.r; x = a.cx + Math.cos(th) * a.r; y = a.yTop + Math.sin(th) * a.r; vx = Math.sin(th); vy = -Math.cos(th); }
  else if (s < 2 * L + A) { x = a.cx - a.r; y = a.yTop + (s - L - A); vx = 0; vy = 1; }
  else { const th = Math.PI - (s - 2 * L - A) / a.r; x = a.cx + Math.cos(th) * a.r; y = a.yBot + Math.sin(th) * a.r; vx = Math.sin(th); vy = -Math.cos(th); }
  const dir = ((Math.round(Math.atan2(vy, vx) / (Math.PI / 4)) % 8) + 8) % 8;
  const fi = Math.floor(now / 130 + (a.ph || 0) * 8) % 4;
  dmShadow(ctx, x, y, 7);
  ctx.drawImage(runner8, fi * DM_CELL, dir * DM_CELL, DM_CELL, DM_CELL, Math.round(x - a.s / 2), Math.round(y - a.s), a.s, a.s);
}

function dmDrawMover(ctx, atlas, walkImg, a, f) {
  const t = (f + (a.ph || 0)) % DM_FRAMES, half = DM_FRAMES / 2;
  if (a.kind === "flier" || a.kind === "owl") {
    const flip = t >= half, u = flip ? (t - half) / half : t / half;
    const x = flip ? a.x1 - (a.x1 - a.x0) * u : a.x0 + (a.x1 - a.x0) * u;
    const y = a.y + Math.round(Math.sin(((2 * Math.PI * t) / DM_FRAMES) * 2) * a.amp);
    const wing = ["up", "mid", "dn", "dn", "mid", "up"][t % 6];
    dmDrawAtlas(ctx, atlas, a.kind === "owl" ? "owl" : `${a.prefix}_${wing}`, x, y + a.h / 2, a.w, a.h, flip);
  } else if ((a.kind === "walk" || a.kind === "oval_run") && walkImg?.complete && walkImg.naturalWidth) {
    let x, y, flip;
    if (a.kind === "oval_run") {
      const ang = (2 * Math.PI * t) / DM_FRAMES;
      x = a.cx + Math.cos(ang) * a.rx; y = a.cy + Math.sin(ang) * a.ry; flip = Math.sin(ang) > 0;
    } else {
      flip = t >= half; const u = flip ? (t - half) / half : t / half;
      x = flip ? a.x1 - (a.x1 - a.x0) * u : a.x0 + (a.x1 - a.x0) * u; y = a.y;
    }
    const fi = Math.floor(t / 2) % 4, fw = walkImg.naturalWidth / 4;
    dmShadow(ctx, x, y, 7);
    ctx.save();
    if (flip) { ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(walkImg, fi * fw, 0, fw, walkImg.naturalHeight, -Math.round(a.s / 2), Math.round(y - a.s), a.s, a.s); }
    else ctx.drawImage(walkImg, fi * fw, 0, fw, walkImg.naturalHeight, Math.round(x - a.s / 2), Math.round(y - a.s), a.s, a.s);
    ctx.restore();
  }
}

export function stopDungeonMaps() {
  for (const stop of dmActiveLoops) stop();
  dmActiveLoops.clear();
}

export function mountDungeonMap(canvasEl) {
  if (!canvasEl) return;
  const ctx = canvasEl.getContext("2d");
  if (!ctx) return;
  const mapKey = canvasEl.dataset.mapKey || "lv3_01";
  const scene = DUNGEON_SCENES[mapKey] || DUNGEON_SCENES.lv3_01;
  const mapH = scene.height || 780;
  const startFrac = Number(canvasEl.dataset.startFrac || 0);
  const endFrac = Number(canvasEl.dataset.endFrac || (1 / (scene.segs || 3)));
  const clearedSegs = (canvasEl.dataset.clearedSegs || "0,0,0").split(",").map((v) => v === "1");
  const openedChests = canvasEl.dataset.openedChests?.split(",").map(v => v === "1") ?? clearedSegs;
  const chestFlags = (canvasEl.dataset.chests || "0,0,0").split(",").map((v) => v === "1");
  const fullView = canvasEl.dataset.fullView === "1";

  const baseImg = dmLoadImg(dmMapUrl(mapKey));
  const atlas = dmLoadImg(dmSprUrl("map_actors_atlas"));
  const chars16 = dmLoadImg(dmSprUrl("map_chars_16f"));
  const mons8 = dmLoadImg(dmSprUrl("map_mons_8f"));
  const mons24 = dmLoadImg(dmSprUrl("map_mons24_8f"));
  const mons24Dead = dmLoadImg(dmSprUrl("map_mons24_dead"));
  const walkImg = dmLoadImg(dmSprUrl("hero_walk"));
  const runner8 = dmLoadImg(dmSprUrl("runner_8dir"));
  // 每次進入地圖從 24 種新怪物隨機洗牌分配（同圖不重複）
  const pool = Array.from({ length: DM_MON24_CNT }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  let rCursor = 0;
  const randAssign = scene.actors.map((a) => (a.kind === "rand_mon" ? pool[(rCursor++) % pool.length] : -1));

  const hostEl = fullView ? canvasEl : (canvasEl.parentElement || canvasEl);
  let ch = fullView ? mapH : 260;
  function syncSize() {
    if (fullView) {
      if (canvasEl.width !== DM_W || canvasEl.height !== mapH) { canvasEl.width = DM_W; canvasEl.height = mapH; }
      ch = mapH; return;
    }
    const rect = hostEl.getBoundingClientRect();
    const vw = rect.width > 10 ? rect.width : (hostEl.clientWidth || 160);
    const vh = rect.height > 10 ? rect.height : (hostEl.clientHeight || 260);
    // 嚴格鎖定 1:1 方形像素（canvas 寬高比恆等於視窗寬高比），絕不拉長變形
    const nextH = Math.max(160, Math.min(2600, Math.round(DM_W * (vh / vw))));
    if (canvasEl.width !== DM_W || Math.abs(canvasEl.height - nextH) >= 1) { canvasEl.width = DM_W; canvasEl.height = nextH; }
    ch = nextH;
  }

  let ro = null;
  if (!fullView && typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(syncSize); ro.observe(hostEl); }
  syncSize();

  const t0 = performance.now();
  let raf = 0;
  function drawSceneLayer(yOff, f, f16, f8, now) {
    ctx.save();
    ctx.translate(0, yOff);
    for (const fx of scene.fx) dmDrawFx(ctx, fx, f);
    for (const chItem of scene.chests) {
      if (chestFlags[chItem.seg]) dmDrawChest(ctx, atlas, chItem, Boolean(openedChests[chItem.seg]), f);
    }
    scene.actors.forEach((a, idx) => {
      if (a.kind === "char") dmDrawChar(ctx, atlas, chars16, a, f16);
      else if (a.kind === "mon") dmDrawMon(ctx, atlas, mons8, a, f, f8, Boolean(clearedSegs[a.seg]));
      else if (a.kind === "rand_mon") dmDrawRandMon(ctx, mons24, mons24Dead, a, randAssign[idx], f, f8, Boolean(clearedSegs[a.seg]));
      else if (a.kind === "stadium_run") dmDrawStadiumRun(ctx, runner8, a, now);
      else dmDrawMover(ctx, atlas, walkImg, a, f);
    });
    ctx.restore();
  }

  function render(now) {
    if (!canvasEl.isConnected) { cleanup(); return; }
    syncSize();
    const f = Math.floor((now - t0) / DM_FRAME_MS) % DM_FRAMES;
    const f16 = Math.floor((now - t0) / DM_CHAR_MS) % 16;
    const f8 = Math.floor((now - t0) / DM_MON_MS) % 8;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#160e26";
    ctx.fillRect(0, 0, DM_W, ch);

    if (!fullView && ch > mapH) {
      // 極端細長視窗安全鎖：採等比例 cover 縮放（scaleX === scaleY），絕不拉伸變形且角色與地面完全同步
      const sc = ch / mapH;
      const offX = Math.round((DM_W - DM_W * sc) / 2);
      ctx.save();
      ctx.translate(offX, 0);
      ctx.scale(sc, sc);
      if (baseImg?.complete && baseImg.naturalWidth) ctx.drawImage(baseImg, 0, 0, DM_W, mapH);
      drawSceneLayer(0, f, f16, f8, now);
      ctx.restore();
    } else {
      const anchorCenter = ((startFrac + endFrac) / 2) * mapH;
      let viewY = 0;
      if (!fullView && ch < mapH) {
        if (startFrac <= 0.01 && endFrac <= (1 / (scene.segs || 3)) + 0.05) viewY = 0;
        else if (endFrac >= 0.99) viewY = Math.max(0, mapH - ch);
        else viewY = Math.max(0, Math.min(mapH - ch, Math.round(anchorCenter - ch / 2)));
      }
      // 寬而矮的視窗也須看得見當前區域的寶箱，保留完整箱體與上下留白。
      if (!fullView && ch < mapH) {
        const seg = Math.max(0, Math.round(endFrac * scene.segs) - 1);
        const chest = chestFlags[seg] && scene.chests.find(c => c.seg === seg);
        if (chest) {
          const top = Math.min(viewY, chest.y - 40);
          viewY = Math.max(0, Math.min(mapH - ch, Math.max(top, chest.y + 16 - ch)));
        }
      }
      if (baseImg?.complete && baseImg.naturalWidth) ctx.drawImage(baseImg, 0, -viewY, DM_W, mapH);
      drawSceneLayer(-viewY, f, f16, f8, now);
    }
    raf = requestAnimationFrame(render);
  }

  function cleanup() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (ro) { ro.disconnect(); ro = null; }
    dmActiveLoops.delete(cleanup);
  }
  dmActiveLoops.add(cleanup);
  raf = requestAnimationFrame(render);
}
