// 20 秒粗像素 Canvas 動畫引擎：正側面小人往右走（背景／地板往左 20 秒循環）＋ 10 動作 20 秒循環戰鬥動畫

const SA_VER = "20261218i", SA_W = 160, SA_H = 100;
const stageImgCache = new Map();
let stageRafId = 0;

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
const saVictoryUrl = () =>
  (typeof window !== "undefined" && window.EMBEDDED_CAMPAIGN_BATTLES?.triumph) || `assets/campaign_battles/triumph.webp?v=${SA_VER}`;

function drawSparks(ctx, cx, cy, count, radius, col1, col2, phase) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + phase * 1.4;
    const d = radius * (0.35 + phase * 0.85);
    ctx.fillStyle = i % 2 === 0 ? col1 : col2;
    ctx.fillRect(Math.round(cx + Math.cos(ang) * d), Math.round(cy + Math.sin(ang) * d * 0.8), 2, 2);
  }
}

function drawSlashArc(ctx, x, y, r, color, thick = 3) {
  ctx.strokeStyle = color; ctx.lineWidth = thick;
  ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.42, Math.PI * 0.42); ctx.stroke();
}

function drawShield(ctx, x, y) {
  ctx.fillStyle = "#12244a"; ctx.fillRect(x - 1, y - 1, 9, 13);
  ctx.fillStyle = "#7dd3fc"; ctx.fillRect(x, y, 7, 11);
  ctx.fillStyle = "#ffd84d"; ctx.fillRect(x + 2, y + 2, 3, 7); ctx.fillRect(x + 1, y + 4, 5, 2);
}

function drawSword(ctx, x, y, angleRad, col = "#e2e8f0", glow = null) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(angleRad);
  if (glow) { ctx.fillStyle = glow; ctx.fillRect(-1, -15, 5, 16); }
  ctx.fillStyle = "#222"; ctx.fillRect(0, -14, 3, 14);
  ctx.fillStyle = col; ctx.fillRect(1, -13, 1, 11);
  ctx.fillStyle = "#ffd84d"; ctx.fillRect(-2, -2, 7, 2);
  ctx.restore();
}

function drawScrollingBg(ctx, bgImg, sec, staticMode) {
  if (!bgImg || !bgImg.complete || !bgImg.naturalWidth) {
    ctx.fillStyle = "#16294f"; ctx.fillRect(0, 0, SA_W, SA_H); return;
  }
  const bw = bgImg.naturalWidth, bh = bgImg.naturalHeight, splitY = 76;
  const srcSplit = Math.round((splitY / SA_H) * bh);
  if (staticMode) { ctx.drawImage(bgImg, 0, 0, bw, bh, 0, 0, SA_W, SA_H); return; }
  // 精準 20 秒循環：遠景往左捲 1 輪 (224px)、地板道路往左捲 3 輪 (672px) 呼應腳步速度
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

function drawHeroFrame(ctx, heroImg, frameIdx, x, y, alpha = 1, tint = null) {
  if (!heroImg || !heroImg.complete || !heroImg.naturalWidth) return;
  const fw = heroImg.naturalWidth / 4, fh = heroImg.naturalHeight;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.drawImage(heroImg, (frameIdx % 4) * fw, 0, fw, fh, Math.round(x), Math.round(y), 38, 38);
  if (tint) {
    ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = tint;
    ctx.fillRect(Math.round(x), Math.round(y), 38, 38);
  }
  ctx.restore();
}

function drawMonsterSprite(ctx, monImg, x, y, size, flashWhite, wobbleY = 0) {
  if (!monImg || !monImg.complete || !monImg.naturalWidth) return;
  const dx = Math.round(x), dy = Math.round(y + wobbleY);
  ctx.drawImage(monImg, 0, 0, monImg.naturalWidth, monImg.naturalHeight, dx, dy, size, size);
  if (flashWhite) {
    ctx.save(); ctx.globalAlpha = 0.65; ctx.fillStyle = "#ffffff";
    ctx.fillRect(dx + 8, dy + 8, size - 16, size - 14); ctx.restore();
  }
}

function renderMarchFrame(ctx, sec, bgImg, heroImg, bgKey) {
  drawScrollingBg(ctx, bgImg, sec, false);
  const stepF = Math.floor(sec * 6) % 4, hx = 56, hy = 52;
  ctx.fillStyle = "rgba(0,0,0,0.34)"; ctx.fillRect(hx + 9, hy + 34, 18, 3);
  if (stepF === 0 || stepF === 2) {
    const dp = (sec * 6) % 1;
    ctx.fillStyle = "rgba(245,232,198,0.75)";
    ctx.fillRect(Math.round(hx + 7 - dp * 8), Math.round(hy + 33 - dp * 3), 3, 2);
  }
  drawHeroFrame(ctx, heroImg, stepF, hx, hy);
  const pCol = bgKey === "forest_mist" ? "#d9ff70" : bgKey === "mountain_lava" ? "#ff9e3b"
    : bgKey === "fortress_gate" ? "#d8b4fe" : "#fff7c2";
  ctx.fillStyle = pCol;
  for (let i = 0; i < 6; i++) {
    const px = Math.floor(((SA_W - ((sec * (16 + i * 3) + i * 31) % (SA_W + 16))) + SA_W) % SA_W);
    const py = Math.floor(14 + ((i * 19 + Math.sin(sec * 2 + i) * 7) % 62));
    ctx.fillRect(px, py, 2, 2);
  }
}

function renderBattleFrame(ctx, sec, bgImg, heroImg, monImg, isBoss) {
  const loopT = sec % 20, beat = Math.floor(loopT / 2), p = (loopT % 2) / 2, sinP = Math.sin(p * Math.PI);
  const monSize = isBoss ? 56 : 48;
  let hx = 26, hy = 52, hf = Math.floor(sec * 4) % 2 === 0 ? 1 : 3;
  let mx = isBoss ? 92 : 98, my = 89 - monSize, shakeX = 0, shakeY = 0, monFlash = false;

  // 10 種 JRPG 戰鬥動作（每動作 2 秒 ＝ 20 秒無縫循環）
  if (beat === 1) { mx -= Math.round(sinP * 30); if (p > 0.35 && p < 0.7) hx -= 3; } // 2. 怪攻→人舉盾防禦
  else if (beat === 2) { hx += Math.round(sinP * 36); hf = 0; if (p > 0.38 && p < 0.72) { mx += 7; monFlash = Math.floor(p * 24) % 2 === 0; } } // 3. 人普攻斬擊
  else if (beat === 3) { mx -= Math.round(sinP * 24); my -= Math.round(Math.sin(Math.min(1, p * 1.4) * Math.PI) * 10); hx -= Math.round(sinP * 18); hy -= Math.round(sinP * 18); } // 4. 怪重擊→人後跳躲開
  else if (beat === 4) { if (p > 0.42 && p < 0.78) hx += 10; } // 5. 怪魔彈→人斬開
  else if (beat === 5) { hx += Math.round(sinP * 40); hf = 2; if (p > 0.32 && p < 0.82) { mx += 9; monFlash = Math.floor(p * 28) % 2 === 0; } } // 6. 人二連衝刺
  else if (beat === 6) { mx -= Math.round(sinP * 34); if (p > 0.35) hx -= Math.round(Math.min(1, (p - 0.35) / 0.45) * 11); } // 7. 怪衝撞→人架刀滑退
  else if (beat === 7) { hy -= Math.round(Math.abs(Math.sin(p * Math.PI * 3)) * 2); } // 8. 人聚氣吟唱
  else if (beat === 8) { // 9. 人放絕招→怪重創＋震動
    hx += Math.round(Math.min(1, p * 2.5) * 14); hf = 0;
    if (p > 0.25 && p < 0.88) {
      mx += 12; monFlash = Math.floor(p * 30) % 2 === 0;
      shakeX = Math.round(Math.sin(sec * 55) * 2); shakeY = Math.round(Math.cos(sec * 48) * 1.5);
    }
  } else if (beat === 9) { mx += Math.round((1 - p) * 6); } // 10. 怪喘息歸位

  ctx.save(); ctx.translate(shakeX, shakeY);
  drawScrollingBg(ctx, bgImg, sec, true);
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.fillRect(hx + 8, 86, 20, 4); ctx.fillRect(mx + 8, 86, monSize - 16, 4);

  if (beat === 3 && p > 0.15 && p < 0.85) {
    drawHeroFrame(ctx, heroImg, 0, hx + 9, hy + 4, 0.32, "#38bdf8");
    drawHeroFrame(ctx, heroImg, 0, hx + 16, hy + 7, 0.18, "#7dd3fc");
  }
  if (beat === 7) {
    ctx.fillStyle = "rgba(255,216,77,0.32)"; ctx.fillRect(hx + 6, 12, 26, 76);
    drawSparks(ctx, hx + 19, hy + 18, 8, 22, "#ffd84d", "#38bdf8", 1 - p);
  }
  drawHeroFrame(ctx, heroImg, hf, hx, hy);
  drawMonsterSprite(ctx, monImg, mx, my, monSize, monFlash, Math.round(Math.sin(sec * 5) * 1.5));

  if (beat === 0) {
    drawSword(ctx, hx + 33, hy + 24, 0.45);
    if (Math.floor(p * 6) % 2 === 0) drawSparks(ctx, 80, 62, 4, 10, "#ffd84d", "#fff", p);
  } else if (beat === 1) {
    drawShield(ctx, hx + 31, hy + 15);
    if (p > 0.3 && p < 0.78) {
      drawSlashArc(ctx, hx + 36, hy + 20, 14, "#38bdf8", 3);
      drawSparks(ctx, hx + 40, hy + 20, 7, 16, "#ffd84d", "#fff", (p - 0.3) * 2);
    }
  } else if (beat === 2) {
    drawSword(ctx, hx + 34, hy + 20, -0.4 + p * 2.1, "#fff", "#ffd84d");
    if (p > 0.32 && p < 0.75) {
      drawSlashArc(ctx, hx + 36, hy + 20, 17, "#ffd84d", 3);
      drawSparks(ctx, mx + 12, 64, 7, 16, "#fff", "#ffd84d", (p - 0.32) * 2);
    }
  } else if (beat === 3 && p > 0.35 && p < 0.8) {
    ctx.fillStyle = "rgba(255,82,82,0.75)"; ctx.fillRect(mx - 12, 82, 26, 4);
    drawSparks(ctx, mx - 2, 80, 6, 14, "#ff6b6b", "#ffd84d", p);
  } else if (beat === 4) {
    drawSword(ctx, hx + 34, hy + 21, p > 0.48 ? 1.2 : -0.5);
    if (p < 0.54) {
      const ox = Math.round(mx - (p / 0.54) * (mx - hx - 36));
      ctx.fillStyle = "#c084fc"; ctx.fillRect(ox - 5, 62, 10, 10);
      ctx.fillStyle = "#fef08a"; ctx.fillRect(ox - 2, 65, 4, 4);
    } else {
      drawSlashArc(ctx, hx + 36, 67, 15, "#38bdf8", 3);
      drawSparks(ctx, hx + 40, 67, 9, 20, "#c084fc", "#fff", (p - 0.54) * 2.2);
    }
  } else if (beat === 5) {
    drawSword(ctx, hx + 34, hy + 19, Math.sin(p * Math.PI * 4) * 1.3, "#fff", "#38bdf8");
    if (p > 0.25 && p < 0.82) {
      drawSlashArc(ctx, mx + 8, 60, 16, "#ffd84d", 3); drawSlashArc(ctx, mx + 14, 68, 13, "#38bdf8", 2);
      drawSparks(ctx, mx + 14, 64, 8, 18, "#ffd84d", "#fff", p);
    }
  } else if (beat === 6) {
    drawSword(ctx, hx + 33, hy + 20, 0.08, "#e2e8f0", "#ff9e3b");
    if (p > 0.32 && p < 0.82) {
      drawSparks(ctx, hx + 36, hy + 20, 9, 18, "#ff9e3b", "#fff", p);
      ctx.fillStyle = "rgba(235,220,190,0.8)"; ctx.fillRect(hx + 2, 84, 6, 3);
    }
  } else if (beat === 7) {
    drawSword(ctx, hx + 22, hy + 10, -0.1, "#fff", "#ffd84d");
  } else if (beat === 8) {
    drawSword(ctx, hx + 34, hy + 20, 1.35, "#fff", "#ffd84d");
    const bx = Math.round(hx + 34 + p * 76), bw = Math.max(8, bx - hx - 30);
    ctx.fillStyle = "rgba(255,216,77,0.45)"; ctx.fillRect(hx + 32, 48, bw, 28);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(hx + 32, 57, bw, 10);
    drawSlashArc(ctx, Math.min(mx + 18, bx), 62, 22, "#ffd84d", 4);
    if (p > 0.25) drawSparks(ctx, mx + monSize / 2, 62, 12, 26, "#ff5b5b", "#ffd84d", p);
  } else if (beat === 9) {
    drawSword(ctx, hx + 32, hy + 24, 0.5);
    if (p < 0.65) {
      ctx.fillStyle = "rgba(210,210,220,0.65)";
      ctx.fillRect(mx + 14, Math.round(my + 6 - p * 14), 4, 4);
      ctx.fillRect(mx + 26, Math.round(my + 12 - p * 12), 3, 3);
    }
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

  const bgImg = loadStageImg(saBgUrl(bgKey));
  const heroImg = loadStageImg(saSpriteUrl("hero_walk"));
  const monImg = mode === "battle" ? loadStageImg(saSpriteUrl(`mon_${monKey}`)) : null;
  const vicImg = mode === "victory" ? loadStageImg(saVictoryUrl()) : null;
  const t0 = performance.now();

  function tick(now) {
    if (!canvasEl.isConnected) { stageRafId = 0; return; }
    const sec = (now - t0) / 1000;
    ctx.imageSmoothingEnabled = false;
    if (mode === "victory") {
      if (vicImg && vicImg.complete && vicImg.naturalWidth) ctx.drawImage(vicImg, 0, 0, vicImg.naturalWidth, vicImg.naturalHeight, 0, 0, SA_W, SA_H);
      drawSparks(ctx, 80, 42, 8, 34, "#ffd84d", "#fff", (sec % 2) / 2);
    } else if (mode === "battle") {
      renderBattleFrame(ctx, sec, bgImg, heroImg, monImg, isBoss);
    } else {
      renderMarchFrame(ctx, sec, bgImg, heroImg, bgKey);
    }
    stageRafId = requestAnimationFrame(tick);
  }
  stageRafId = requestAnimationFrame(tick);
}
