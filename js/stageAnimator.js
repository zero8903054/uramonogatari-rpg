// 20 秒粗像素 Canvas 動畫引擎：正側面小人往右走（20 秒視差捲動）＋ GPT 實繪 6 動作主角 × 6 怪物 10 動作 20 秒循環戰鬥

const SA_VER = "20261219t", SA_W = 200, SA_H = 125;
const SA_MON_ROW = { slime: 0, goblin: 1, skeleton: 2, golem: 3, knight: 4, book: 5, wyvern: 6, boss: 7 };
const FX_DEFS = {
  shield: 12,
  slash: 12,
  double_slash: 12,
  charge: 12,
  beam: 12,
  crit: 12,
  spark: 10
};
const stageImgCache = new Map();
let stageRafId = 0, flashCv = null, flashCtx = null;

function loadStageImg(url) {
  if (!url) return null;
  if (stageImgCache.has(url)) return stageImgCache.get(url);
  const im = new Image();
  im.src = url;
  stageImgCache.set(url, im);
  return im;
}

const saBgUrl = (k = "camp_meadow") =>
  (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_BGS?.[k]) || `assets/campaign_bgs/${k}.webp?v=${SA_VER}`;
const saSpriteUrl = (k) =>
  (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_SPRITES?.[k]) || `assets/campaign_sprites/${k}.webp?v=${SA_VER}`;

function drawFxStrip(ctx, fxMap, key, prog, cx, cy, dw, dh) {
  const im = fxMap?.[key];
  const nf = FX_DEFS[key] || 12;
  if (!im || !im.complete || !im.naturalWidth) return;
  const clamped = Math.max(0, Math.min(0.999, prog));
  const fi = Math.floor(clamped * nf);
  const fw = im.naturalWidth / nf;
  ctx.drawImage(im, fi * fw, 0, fw, im.naturalHeight, Math.round(cx - dw / 2), Math.round(cy - dh / 2), dw, dh);
}

function drawPixelOrb(ctx, cx, cy, sec) {
  const pulse = Math.floor(sec * 12) % 2;
  const x = Math.round(cx), y = Math.round(cy);
  ctx.fillStyle = "#581c87";
  ctx.fillRect(x - 6, y - 4, 12, 8); ctx.fillRect(x - 4, y - 6, 8, 12);
  ctx.fillStyle = "#c084fc";
  ctx.fillRect(x - 4, y - 4, 8, 8);
  ctx.fillStyle = pulse ? "#fef08a" : "#ffffff";
  ctx.fillRect(x - 2, y - 2, 4, 4);
}

function drawScrollingBg(ctx, bgImg, sec, staticMode) {
  if (!bgImg || !bgImg.complete || !bgImg.naturalWidth) {
    ctx.fillStyle = "#16294f"; ctx.fillRect(0, 0, SA_W, SA_H); return;
  }
  const bw = bgImg.naturalWidth, bh = bgImg.naturalHeight;
  if (staticMode) { ctx.drawImage(bgImg, 0, 0, bw, bh, 0, 0, SA_W, SA_H); return; }
  const splitY = 94, srcSplit = Math.round((splitY / SA_H) * bh);
  const loopP = (sec % 20) / 20;
  const farOff = Math.floor(loopP * bw) % bw, gndOff = Math.floor(loopP * bw * 3) % bw;
  const drawBand = (sy, sh, dy, dh, off) => {
    const fw = Math.min(SA_W, bw - off);
    ctx.drawImage(bgImg, off, sy, fw, sh, 0, dy, fw, dh);
    if (fw < SA_W) ctx.drawImage(bgImg, 0, sy, SA_W - fw, sh, fw, dy, SA_W - fw, dh);
  };
  drawBand(0, srcSplit, 0, splitY, farOff);
  drawBand(srcSplit, bh - srcSplit, splitY, SA_H - splitY, gndOff);
}

function drawTintedSprite(ctx, img, sx, sy, sw, sh, dx, dy, dw, dh, alpha, tint) {
  if (!img || !img.complete || !img.naturalWidth) return;
  if (!tint) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.drawImage(img, sx, sy, sw, sh, Math.round(dx), Math.round(dy), dw, dh);
    ctx.restore(); return;
  }
  if (!flashCv) { flashCv = document.createElement("canvas"); flashCtx = flashCv.getContext("2d"); }
  if (flashCv.width !== dw || flashCv.height !== dh) { flashCv.width = dw; flashCv.height = dh; }
  flashCtx.imageSmoothingEnabled = false;
  flashCtx.globalCompositeOperation = "source-over";
  flashCtx.clearRect(0, 0, dw, dh);
  flashCtx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  flashCtx.globalCompositeOperation = "source-atop";
  flashCtx.fillStyle = tint;
  flashCtx.fillRect(0, 0, dw, dh);
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.drawImage(flashCv, Math.round(dx), Math.round(dy));
  ctx.restore();
}

function renderMarchFrame(ctx, sec, bgImg, walkImg, bgKey) {
  drawScrollingBg(ctx, bgImg, sec, false);
  const stepF = Math.floor(sec * 6) % 4, hx = 74, hy = 65;
  ctx.fillStyle = "rgba(0,0,0,0.34)"; ctx.fillRect(hx + 11, hy + 43, 24, 4);
  if (stepF === 0 || stepF === 2) {
    const dp = (sec * 6) % 1;
    ctx.fillStyle = "rgba(245,232,198,0.75)";
    ctx.fillRect(Math.round(hx + 9 - dp * 10), Math.round(hy + 41 - dp * 4), 4, 2);
  }
  if (walkImg && walkImg.complete && walkImg.naturalWidth) {
    const fw = walkImg.naturalWidth / 4;
    ctx.drawImage(walkImg, stepF * fw, 0, fw, walkImg.naturalHeight, hx, hy, 48, 48);
  }
  const pCol = bgKey === "forest_mist" ? "#7efce0" : bgKey === "mountain_lava" ? "#ff9e3b"
    : bgKey === "fortress_gate" ? "#d8b4fe" : bgKey === "arcane_crystal" ? "#67e8f9"
    : bgKey === "sage_library" ? "#fde68a" : bgKey === "colosseum_track" ? "#fef08a" : "#fff7c2";
  ctx.fillStyle = pCol;
  for (let i = 0; i < 6; i++) {
    const px = Math.floor(((SA_W - ((sec * (20 + i * 4) + i * 37) % (SA_W + 18))) + SA_W) % SA_W);
    const py = Math.floor(14 + ((i * 23 + Math.sin(sec * 2 + i) * 8) % 76));
    ctx.fillRect(px, py, 2, 2);
  }
}

function renderBattleFrame(ctx, sec, bgImg, battleImg, monImg, monRow, fxMap, isBoss) {
  const loopT = sec % 20, beat = Math.floor(loopT / 2), p = (loopT % 2) / 2, sinP = Math.sin(p * Math.PI);
  const hSize = 68, mSize = isBoss ? 72 : 62;
  let hx = 22, hy = 112 - hSize, pose = 0;
  let mx = isBoss ? 114 : 122, my = 112 - mSize, shakeX = 0, shakeY = 0, monTint = null;

  // 10 種 JRPG 戰鬥動作（使用 GPT 實繪 6 動作精靈：0備戰 1盾防 2斬擊 3後跳閃避 4舉劍聚氣 5黃金絕招）
  if (beat === 0) {
    pose = 0; hy += Math.round(Math.sin(sec * 6) * 1);
  } else if (beat === 1) {
    // 2. 怪物攻擊 → 人類舉盾防禦
    pose = 1; mx -= Math.round(sinP * 38); if (p > 0.34 && p < 0.72) hx -= 4;
  } else if (beat === 2) {
    // 3. 人類普攻斬擊 → 怪物輪廓受擊白閃後退
    pose = p > 0.22 ? 2 : 0; hx += Math.round(sinP * 48);
    if (p > 0.36 && p < 0.74) { mx += 9; monTint = Math.floor(p * 24) % 2 === 0 ? "rgba(255,255,255,0.82)" : null; }
  } else if (beat === 3) {
    // 4. 怪物重擊 → 人類後跳閃避（青色殘影）
    pose = 3; mx -= Math.round(sinP * 30); my -= Math.round(Math.sin(Math.min(1, p * 1.35) * Math.PI) * 12);
    hx -= Math.round(sinP * 20); hy -= Math.round(sinP * 22);
  } else if (beat === 4) {
    // 5. 怪物魔彈 → 人類揮劍斬碎
    pose = p > 0.44 ? 2 : 0; if (p > 0.42 && p < 0.78) hx += 12;
  } else if (beat === 5) {
    // 6. 人類二連衝刺連擊
    pose = p < 0.18 ? 0 : (Math.floor(p * 10) % 2 === 0 ? 2 : 5);
    hx += Math.round(sinP * 52);
    if (p > 0.3 && p < 0.84) { mx += 11; monTint = Math.floor(p * 28) % 2 === 0 ? "rgba(255,244,170,0.8)" : null; }
  } else if (beat === 6) {
    // 7. 怪物狂暴衝撞 → 人類舉盾硬擋滑退
    pose = 1; mx -= Math.round(sinP * 42);
    if (p > 0.34) hx -= Math.round(Math.min(1, (p - 0.34) / 0.46) * 13);
  } else if (beat === 7) {
    // 8. 人類舉劍聚氣吟唱
    pose = 4; hy -= Math.round(Math.abs(Math.sin(p * Math.PI * 3)) * 2);
  } else if (beat === 8) {
    // 9. 人類施放黃金絕招 → 怪物重創白紅閃爍＋畫面震動
    pose = 5; hx += Math.round(Math.min(1, p * 2.4) * 18);
    if (p > 0.24 && p < 0.9) {
      mx += 14;
      monTint = Math.floor(p * 30) % 2 === 0 ? "rgba(255,255,255,0.88)" : "rgba(255,90,90,0.55)";
      shakeX = Math.round(Math.sin(sec * 55) * 2.5); shakeY = Math.round(Math.cos(sec * 48) * 2);
    }
  } else if (beat === 9) {
    // 10. 怪物受傷喘息重整 → 雙方歸位
    pose = 0; mx += Math.round((1 - p) * 8);
  }

  ctx.save(); ctx.translate(shakeX, shakeY);
  drawScrollingBg(ctx, bgImg, sec, true);

  // 腳底地面陰影
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.fillRect(hx + 18, 108, 28, 5);
  ctx.fillRect(mx + 12, 108, mSize - 24, 5);

  // Beat 7 聚氣：全點陣神聖光柱精靈（pixelfx holy/blessing）
  if (beat === 7) {
    drawFxStrip(ctx, fxMap, "charge", (p * 1.6) % 1, hx + 34, hy + 24, 62, 96);
  }
  // Beat 3 閃避青色像素殘影
  if (beat === 3 && battleImg?.complete && battleImg.naturalWidth && p > 0.14 && p < 0.86) {
    const fw = battleImg.naturalWidth / 6;
    drawTintedSprite(ctx, battleImg, 3 * fw, 0, fw, battleImg.naturalHeight, hx + 12, hy + 5, hSize, hSize, 0.35, "rgba(56,189,248,0.85)");
    drawTintedSprite(ctx, battleImg, 3 * fw, 0, fw, battleImg.naturalHeight, hx + 22, hy + 9, hSize, hSize, 0.2, "rgba(125,211,252,0.85)");
  }

  // 主角 6 動作實繪精靈
  if (battleImg && battleImg.complete && battleImg.naturalWidth) {
    const fw = battleImg.naturalWidth / 6;
    ctx.drawImage(battleImg, pose * fw, 0, fw, battleImg.naturalHeight, Math.round(hx), Math.round(hy), hSize, hSize);
  }
  // 怪物 8 格逐格點陣精靈（含精準輪廓受擊白紅閃）
  if (monImg && monImg.complete && monImg.naturalWidth) {
    const bob = Math.round(Math.sin(sec * 5) * 2);
    if (monRow >= 0) {
      const fi = Math.floor(sec * 5.2) % 8, fw = monImg.naturalWidth / 8, fh = monImg.naturalHeight / 8;
      drawTintedSprite(ctx, monImg, fi * fw, monRow * fh, fw, fh, mx, my + bob, mSize, mSize, 1, monTint);
    } else {
      drawTintedSprite(ctx, monImg, 0, 0, monImg.naturalWidth, monImg.naturalHeight, mx, my + bob, mSize, mSize, 1, monTint);
    }
  }

  // 全部我方戰鬥特效皆為真實點陣精靈圖（零向量弧線／零平滑方塊）
  if (beat === 1 && p > 0.30 && p < 0.86) {
    const t = (p - 0.30) / 0.56;
    drawFxStrip(ctx, fxMap, "shield", t, hx + 48, hy + 36, 76, 60);
    drawFxStrip(ctx, fxMap, "spark", t, hx + 56, hy + 36, 56, 42);
  } else if (beat === 2 && p > 0.26 && p < 0.82) {
    const t = (p - 0.26) / 0.56;
    drawFxStrip(ctx, fxMap, "slash", t, mx + 12, 74, 82, 64);
    if (p > 0.36) drawFxStrip(ctx, fxMap, "spark", (p - 0.36) / 0.46, mx + 18, 76, 60, 44);
  } else if (beat === 3 && p > 0.36 && p < 0.84) {
    drawFxStrip(ctx, fxMap, "spark", (p - 0.36) / 0.48, mx - 2, 98, 60, 44);
  } else if (beat === 4) {
    if (p < 0.52) {
      const ox = Math.round(mx + 6 - (p / 0.52) * (mx - hx - 48));
      drawPixelOrb(ctx, ox, 80, sec);
    } else {
      const t = (p - 0.52) / 0.48;
      drawFxStrip(ctx, fxMap, "slash", t, hx + 52, 78, 82, 64);
      drawFxStrip(ctx, fxMap, "crit", t, hx + 60, 78, 68, 50);
    }
  } else if (beat === 5 && p > 0.24 && p < 0.88) {
    const t = (p - 0.24) / 0.64;
    drawFxStrip(ctx, fxMap, "double_slash", t, mx + 14, 74, 90, 64);
    drawFxStrip(ctx, fxMap, "spark", (t * 1.4) % 1, mx + 18, 76, 62, 46);
  } else if (beat === 6 && p > 0.30 && p < 0.86) {
    const t = (p - 0.30) / 0.56;
    drawFxStrip(ctx, fxMap, "shield", t, hx + 46, hy + 36, 78, 62);
    drawFxStrip(ctx, fxMap, "spark", t, hx + 56, hy + 36, 58, 44);
  } else if (beat === 8 && p > 0.10) {
    const t = Math.min(1, (p - 0.10) / 0.85);
    drawFxStrip(ctx, fxMap, "beam", (t * 1.8) % 1, hx + 106, 76, 134, 58);
    if (p > 0.22) drawFxStrip(ctx, fxMap, "crit", (p - 0.22) / 0.78, mx + mSize / 2, 76, 92, 66);
  } else if (beat === 9 && p < 0.65) {
    drawFxStrip(ctx, fxMap, "spark", p / 0.65, mx + 24, my + 16, 48, 36);
  }
  ctx.restore();
}

export function stopStageAnimator() {
  if (stageRafId) { cancelAnimationFrame(stageRafId); stageRafId = 0; }
}

export function mountStageAnimator(canvasEl) {
  stopStageAnimator();
  if (!canvasEl) return;
  const ctx = canvasEl.getContext("2d");
  if (!ctx) return;
  const mode = canvasEl.dataset.mode || "march";
  const bgKey = canvasEl.dataset.bg || "camp_meadow";
  const monKey = canvasEl.dataset.mon || "slime";
  const isBoss = canvasEl.dataset.boss === "1";

  const bgImg = loadStageImg(saBgUrl(isBoss && mode === "battle" ? "boss_arena" : bgKey));
  const walkImg = mode === "march" ? loadStageImg(saSpriteUrl("hero_walk")) : null;
  const battleImg = mode === "battle" ? loadStageImg(saSpriteUrl("hero_battle")) : null;
  const monRow = SA_MON_ROW[monKey] ?? -1;
  const monImg = mode === "battle" ? loadStageImg(saSpriteUrl(monRow >= 0 ? "map_mons_8f" : `mon_${monKey}`)) : null;
  const fxMap = mode === "battle"
    ? Object.fromEntries(Object.keys(FX_DEFS).map((k) => [k, loadStageImg(saSpriteUrl(`fx_${k}`))]))
    : null;
  const t0 = performance.now();

  function tick(now) {
    if (!canvasEl.isConnected) { stageRafId = 0; return; }
    const sec = (now - t0) / 1000;
    ctx.imageSmoothingEnabled = false;
    if (mode === "battle") renderBattleFrame(ctx, sec, bgImg, battleImg, monImg, monRow, fxMap, isBoss);
    else renderMarchFrame(ctx, sec, bgImg, walkImg, bgKey);
    stageRafId = requestAnimationFrame(tick);
  }
  stageRafId = requestAnimationFrame(tick);
}
