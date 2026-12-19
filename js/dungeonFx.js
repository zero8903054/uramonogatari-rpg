// 地下城環境動態特效繪製（瀑布／熔岩／火焰／溫泉蒸氣／星光粒子）

export function dmDrawFx(ctx, fx, f, frames = 18) {
  const ph = (2 * Math.PI * ((f + (fx.ph || 0)) % frames)) / frames;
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
      const age = (f + k * 6) % frames;
      ctx.globalAlpha = Math.max(0.1, 0.65 * (1 - age / frames));
      ctx.fillRect(Math.round(fx.x + Math.sin(age * 0.5 + k) * 3), Math.round(fx.y - age), 2, 1);
    }
    ctx.globalAlpha = 1;
  } else if (fx.kind === "sparkle") {
    ctx.fillStyle = fx.col || "#fff8a5";
    for (let i = 0; i < 4; i++) {
      const ang = 2 * Math.PI * (f / frames + i / 4);
      ctx.fillRect(Math.round(fx.x + Math.cos(ang) * fx.r), Math.round(fx.y + Math.sin(ang) * fx.r * 0.5), 2, 2);
    }
  }
}
