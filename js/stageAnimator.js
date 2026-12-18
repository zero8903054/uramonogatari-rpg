// 20 秒粗像素 Canvas 動畫引擎：正側面小人往右走（20 秒視差捲動）＋ GPT 實繪 6 動作主角 × 6 怪物 10 動作 20 秒循環戰鬥

const SA_VER = "20261219j", SA_W = 200, SA_H = 125;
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

function drawSparks(ctx, cx, cy, count, radius, col1, col2, phase) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + phase * 1.6;
    const d = radius * (0.3 + phase * 0.9);
    const x = Math.round(cx + Math.cos(ang) * d), y = Math.round(cy + Math.sin(ang) * d * 0.78);
    ctx.fillStyle = i % 2 === 0 ? col1 : col2;
    ctx.fillRect(x, y, 2, 2);
    if (i % 3 === 0) ctx.fillRect(x + 1, y - 1, 1, 1);
  }
}

function drawArcWave(ctx, x, y, r, color, thick = 3) {
  ctx.strokeStyle = color; ctx.lineWidth = thick;
  ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.44, Math.PI * 0.44); ctx.stroke();
}

function drawScrollingBg(ctx, bgImg, sec, staticMode) {
  if (!bgImg || !bgImg.complete || !bgImg.naturalWidth) {
    ctx.fillStyle = "#16294f"; ctx.fillRect(0, 0, SA_W, SA_H); return;
  }
  const bw = bgImg.naturalWidth, bh = bgImg.naturalHeight;
  if (staticMode) { ctx.drawImage(bgImg, 0, 0, bw, bh, 0, 0, SA_W, SA_H); return; }
  const splitY = 95, srcSplit = Math.round((splitY / SA_H) * bh);
  const loopP = (sec % 20) / 20;
  const farOff = Math.floor(loopP * bw) % bw, gndOff = Math.floor(loopP * bw * 3) % bw;
  const drawBand = (sy, sh, dy, dh, off) => {
    const fw = bw - off;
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
  const pCol = bgKey === "forest_mist" ? "#d9ff70" : bgKey === "mountain_lava" ? "#ff9e3b"
    : bgKey === "fortress_gate" ? "#d8b4fe" : "#fff7c2";
  ctx.fillStyle = pCol;
  for (let i = 0; i < 6; i++) {
    const px = Math.floor(((SA_W - ((sec * (20 + i * 4) + i * 37) % (SA_W + 18))) + SA_W) % SA_W);
    const py = Math.floor(14 + ((i * 23 + Math.sin(sec * 2 + i) * 8) % 76));
    ctx.fillRect(px, py, 2, 2);
  }
}

function renderBattleFrame(ctx, sec, bgImg, battleImg, monImg, isBoss) {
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

  // Beat 7 聚氣神聖光柱
  if (beat === 7) {
    ctx.fillStyle = "rgba(255,224,102,0.24)"; ctx.fillRect(hx + 16, 6, 36, 104);
    drawSparks(ctx, hx + 34, hy + 24, 10, 28, "#ffd84d", "#7dd3fc", 1 - p);
  }
  // Beat 3 閃避青色殘影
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
  // 怪物實繪精靈（含精準輪廓受擊白紅閃）
  if (monImg && monImg.complete && monImg.naturalWidth) {
    const bob = Math.round(Math.sin(sec * 5) * 2);
    drawTintedSprite(ctx, monImg, 0, 0, monImg.naturalWidth, monImg.naturalHeight, mx, my + bob, mSize, mSize, 1, monTint);
  }

  // 俐落像素打擊／防禦／魔彈／絕招特效
  if (beat === 1 && p > 0.32 && p < 0.78) {
    drawArcWave(ctx, hx + 54, hy + 38, 18, "#38bdf8", 3);
    drawSparks(ctx, hx + 58, hy + 38, 9, 22, "#ffd84d", "#fff", (p - 0.32) * 2);
  } else if (beat === 2 && p > 0.34 && p < 0.76) {
    drawSparks(ctx, mx + 16, 76, 9, 22, "#fff", "#ffd84d", (p - 0.34) * 2.2);
  } else if (beat === 3 && p > 0.36 && p < 0.82) {
    ctx.fillStyle = "rgba(255,84,84,0.75)"; ctx.fillRect(mx - 14, 102, 32, 4);
    drawSparks(ctx, mx, 100, 8, 18, "#ff6b6b", "#ffd84d", p);
  } else if (beat === 4) {
    if (p < 0.54) {
      const ox = Math.round(mx + 6 - (p / 0.54) * (mx - hx - 48));
      ctx.fillStyle = "#c084fc"; ctx.fillRect(ox - 6, 74, 12, 12);
      ctx.fillStyle = "#fef08a"; ctx.fillRect(ox - 3, 77, 6, 6);
    } else {
      drawArcWave(ctx, hx + 54, 80, 18, "#38bdf8", 3);
      drawSparks(ctx, hx + 58, 80, 10, 24, "#c084fc", "#fff", (p - 0.54) * 2.2);
    }
  } else if (beat === 5 && p > 0.28 && p < 0.84) {
    drawArcWave(ctx, mx + 12, 72, 20, "#ffd84d", 3); drawArcWave(ctx, mx + 18, 82, 16, "#38bdf8", 2);
    drawSparks(ctx, mx + 18, 76, 10, 24, "#ffd84d", "#fff", p);
  } else if (beat === 6 && p > 0.32 && p < 0.82) {
    drawSparks(ctx, hx + 54, hy + 38, 10, 22, "#ff9e3b", "#fff", p);
    ctx.fillStyle = "rgba(235,220,190,0.82)"; ctx.fillRect(hx + 8, 105, 8, 4);
  } else if (beat === 8) {
    const bx = Math.round(hx + 58 + p * 82), bw = Math.max(10, bx - hx - 54);
    ctx.fillStyle = "rgba(255,216,77,0.48)"; ctx.fillRect(hx + 56, 64, bw, 28);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(hx + 56, 72, bw, 12);
    drawArcWave(ctx, Math.min(mx + 24, bx), 78, 26, "#ffd84d", 4);
    if (p > 0.24) drawSparks(ctx, mx + mSize / 2, 76, 14, 34, "#ff5b5b", "#ffd84d", p);
  } else if (beat === 9 && p < 0.65) {
    ctx.fillStyle = "rgba(220,220,235,0.68)";
    ctx.fillRect(mx + 18, Math.round(my + 8 - p * 16), 5, 5);
    ctx.fillRect(mx + 34, Math.round(my + 16 - p * 14), 4, 4);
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
  const monImg = mode === "battle" ? loadStageImg(saSpriteUrl(`mon_${monKey}`)) : null;
  const t0 = performance.now();

  function tick(now) {
    if (!canvasEl.isConnected) { stageRafId = 0; return; }
    const sec = (now - t0) / 1000;
    ctx.imageSmoothingEnabled = false;
    if (mode === "battle") renderBattleFrame(ctx, sec, bgImg, battleImg, monImg, isBoss);
    else renderMarchFrame(ctx, sec, bgImg, walkImg, bgKey);
    stageRafId = requestAnimationFrame(tick);
  }
  stageRafId = requestAnimationFrame(tick);
}
