// 地下城攻略進度 18 格點陣即時 Canvas 引擎（零左右裁切、底邊自動切齊、慢速悠閒 5 FPS、已破段切換死亡怪物＋開啟發光寶箱）

import { ATLAS_IDX, DUNGEON_SCENES } from "./dungeonScenes.js?v=20261219q";

const DM_VER = "20261219t";
const DM_W = 160, DM_H = 720, DM_CELL = 36, DM_MON_CELL = 40, DM_FRAMES = 18, DM_FRAME_MS = 200, DM_CHAR_MS = 185, DM_MON_MS = 210;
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

function dmDrawFx(ctx, fx, f) {
  const ph = (2 * Math.PI * ((f + (fx.ph || 0)) % DM_FRAMES)) / DM_FRAMES;
  if (fx.kind === "waterfall" || fx.kind === "lava") {
    const c1 = fx.kind === "lava" ? "#ff7d1c" : (fx.c1 || "#91f4ff");
    const c2 = fx.kind === "lava" ? "#fff282" : "#ffffff";
    const shift = (f * 2) % 9;
    for (let dy = 0; dy < fx.h; dy += 2) {
      for (let dx = 0; dx < fx.w; dx += 2) {
        const v = (dy - shift + ((dx * 3) % 7) + 18) % 9;
        if (v <= 3) { ctx.fillStyle = v <= 1 ? c2 : c1; ctx.fillRect(fx.x + dx, fx.y + dy, 2, 2); }
      }
    }
    ctx.fillStyle = c2;
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(fx.x + ((i * 5 + f) % Math.max(2, fx.w)), fx.y + fx.h - 2 - Math.round(Math.abs(Math.sin(ph + i)) * 3), 2, 2);
    }
  } else if (fx.kind === "flame") {
    const h = fx.big ? 8 : 5, w = fx.big ? 3 : 2;
    ctx.fillStyle = `rgba(255,180,55,${(0.2 + 0.1 * Math.sin(ph * 2)).toFixed(2)})`;
    ctx.fillRect(fx.x - w - 2, fx.y - h - 1, (w + 2) * 2 + 1, h + 3);
    for (let dy = 0; dy < h; dy++) {
      const sway = Math.round(Math.sin(ph * 2 + dy * 0.7) * (0.4 + dy * 0.14));
      const rw = Math.max(0, w - Math.floor((dy * w) / Math.max(1, h - 1)));
      ctx.fillStyle = dy <= 1 ? "#fffdc3" : (dy < h - 2 ? "#ffae30" : "#ee3e18");
      ctx.fillRect(fx.x + sway - rw, fx.y - dy, rw * 2 + 1, 1);
    }
    ctx.fillStyle = "#ffe16e";
    ctx.fillRect(Math.round(fx.x + Math.sin(ph * 2) * 2), fx.y - h - ((f + (fx.ph || 0) * 2) % 9), 1, 1);
  } else if (fx.kind === "steam") {
    ctx.fillStyle = fx.col || "#e1f8ff";
    for (let k = 0; k < 3; k++) {
      const age = (f + k * 6) % DM_FRAMES;
      ctx.globalAlpha = Math.max(0.1, 0.65 * (1 - age / DM_FRAMES));
      ctx.fillRect(Math.round(fx.x + Math.sin(age * 0.5 + k) * 3), Math.round(fx.y - age), 2, 1);
    }
    ctx.globalAlpha = 1;
  } else if (fx.kind === "sparkle") {
    ctx.fillStyle = fx.col || "#fff8a5";
    for (let i = 0; i < 4; i++) {
      const ang = 2 * Math.PI * (f / DM_FRAMES + i / 4);
      ctx.fillRect(Math.round(fx.x + Math.cos(ang) * fx.r), Math.round(fx.y + Math.sin(ang) * fx.r * 0.5), 2, 2);
    }
  }
}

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
    if (f % 6 < 3) { ctx.fillStyle = "#fff8b8"; ctx.fillRect(ch.x - 2 + (f % 5), ch.y - 14 - (f % 3), 2, 2); }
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
  const startFrac = Number(canvasEl.dataset.startFrac || 0);
  const endFrac = Number(canvasEl.dataset.endFrac || 1 / 3);
  const clearedSegs = (canvasEl.dataset.clearedSegs || "0,0,0").split(",").map((v) => v === "1");
  const chestFlags = (canvasEl.dataset.chests || "0,1,1").split(",").map((v) => v === "1");
  const fullView = canvasEl.dataset.fullView === "1";

  const baseImg = dmLoadImg(dmMapUrl(mapKey));
  const atlas = dmLoadImg(dmSprUrl("map_actors_atlas"));
  const chars16 = dmLoadImg(dmSprUrl("map_chars_16f"));
  const mons8 = dmLoadImg(dmSprUrl("map_mons_8f"));
  const walkImg = dmLoadImg(dmSprUrl("hero_walk"));

  const hostEl = fullView ? canvasEl : (canvasEl.parentElement || canvasEl);
  let ch = fullView ? DM_H : 240;
  function syncSize() {
    if (fullView) {
      if (canvasEl.width !== DM_W || canvasEl.height !== DM_H) { canvasEl.width = DM_W; canvasEl.height = DM_H; }
      ch = DM_H; return;
    }
    const rect = hostEl.getBoundingClientRect();
    const vw = rect.width > 10 ? rect.width : (hostEl.clientWidth || 160);
    const vh = rect.height > 10 ? rect.height : (hostEl.clientHeight || 240);
    const nextH = Math.max(160, Math.min(2400, Math.round(DM_W * (vh / vw))));
    if (canvasEl.width !== DM_W || Math.abs(canvasEl.height - nextH) >= 1) { canvasEl.width = DM_W; canvasEl.height = nextH; }
    ch = nextH;
  }

  let ro = null;
  if (!fullView && typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(syncSize); ro.observe(hostEl); }
  syncSize();

  const t0 = performance.now();
  let raf = 0;
  function drawSceneLayer(yOff, f, f16, f8) {
    ctx.save();
    ctx.translate(0, yOff);
    for (const fx of scene.fx) dmDrawFx(ctx, fx, f);
    for (const chItem of scene.chests) {
      if (chestFlags[chItem.seg]) dmDrawChest(ctx, atlas, chItem, Boolean(clearedSegs[chItem.seg]), f);
    }
    for (const a of scene.actors) {
      if (a.kind === "char") dmDrawChar(ctx, atlas, chars16, a, f16);
      else if (a.kind === "mon") dmDrawMon(ctx, atlas, mons8, a, f, f8, Boolean(clearedSegs[a.seg]));
      else dmDrawMover(ctx, atlas, walkImg, a, f);
    }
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

    if (!fullView && ch > DM_H) {
      // 超長戰役（如 18 天訓練）：頂段固定頂端、底段固定底端、中段無縫銜接填滿整框零留黑
      const midTarget = ch - 480;
      if (baseImg?.complete && baseImg.naturalWidth) {
        ctx.drawImage(baseImg, 0, 0, DM_W, 240, 0, 0, DM_W, 240);
        for (let y = 240; y < 240 + midTarget; y += 240) {
          const sliceH = Math.min(240, 240 + midTarget - y);
          ctx.drawImage(baseImg, 0, 240, DM_W, sliceH, 0, y, DM_W, sliceH);
        }
        ctx.drawImage(baseImg, 0, 480, DM_W, 240, 0, ch - 240, DM_W, 240);
      }
      // 前兩段角色與特效置於上部，第三段魔王廳固定於底端
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, DM_W, 480); ctx.clip();
      drawSceneLayer(0, f, f16, f8);
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(0, ch - 240, DM_W, 240); ctx.clip();
      drawSceneLayer(ch - DM_H, f, f16, f8);
      ctx.restore();
    } else {
      const anchorCenter = ((startFrac + endFrac) / 2) * DM_H;
      let viewY = 0;
      if (!fullView) {
        if (startFrac <= 0.01 && endFrac <= 0.4) viewY = 0;
        else if (endFrac >= 0.99) viewY = Math.max(0, DM_H - ch);
        else viewY = Math.max(0, Math.min(DM_H - ch, Math.round(anchorCenter - ch / 2)));
      }
      if (baseImg?.complete && baseImg.naturalWidth) ctx.drawImage(baseImg, 0, -viewY, DM_W, DM_H);
      drawSceneLayer(-viewY, f, f16, f8);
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
