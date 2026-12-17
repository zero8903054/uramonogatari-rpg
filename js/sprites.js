// 單格 Canvas 精靈播放器與多階軟權重雙通道（Hair / Outfit）即時換色引擎

let paletteCfg = null;
let npcAppearanceMap = {};
const imgCache = new Map();
const sheetCache = new Map();
const jobCache = new Map();
let hydrateQueued = false;
let tickerStarted = false;

export function initSprites(palettes, npcs = []) {
  paletteCfg = palettes;
  npcAppearanceMap = Object.fromEntries(
    npcs.map((n) => [n.name, n.appearance || { gender: "male", hairColor: "default", outfitColor: "default" }])
  );
  startAnimTicker();
}

export const getHairColors = () => paletteCfg?.hairColors || [];
export const getOutfitColors = () => paletteCfg?.outfitColors || [];

export function normalizeHairColor(id) {
  return getHairColors().some((x) => x.id === id) ? id : "default";
}

export function normalizeOutfitColor(id) {
  return getOutfitColors().some((x) => x.id === id) ? id : "default";
}

export function getNpcAppearance(name) {
  return npcAppearanceMap[name] || { gender: "male", hairColor: "default", outfitColor: "default" };
}

const keyOf = (roleId, gender, tier) =>
  `${roleId || "bard"}_${gender === "female" ? "female" : "male"}_${tier === "high" || tier === "mythic" ? tier : "basic"}`;

function assetUrl(key, embeddedMap, suffix) {
  if (embeddedMap && embeddedMap[key]) return embeddedMap[key];
  const base = paletteCfg?.spriteBasePath || "assets/sprites_sf2_hd";
  return `${base}/${key}${suffix}`;
}

export function getSpriteSrc(roleId, gender, tier) {
  return assetUrl(keyOf(roleId, gender, tier), window.EMBEDDED_SPRITES, ".webp");
}

function loadImg(src) {
  if (imgCache.has(src)) return imgCache.get(src);
  const p = new Promise((resolve, reject) => {
    const im = new Image();
    if (!src.startsWith("data:")) im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
  imgCache.set(src, p);
  return p;
}

function tintChannelSoft(sp, mk, ch, [R, G, B]) {
  const alphaTh = paletteCfg?.recolorCurve?.alphaThreshold ?? 20;
  const tr = R / 255, tg = G / 255, tb = B / 255;
  const tlum = Math.max(0.18, 0.299 * tr + 0.587 * tg + 0.114 * tb);
  const lumCap = tlum < 0.55 ? 0.78 : 0.92;

  for (let i = 0; i < sp.length; i += 4) {
    if (sp[i + 3] <= alphaTh) continue;
    const mv = mk[i + ch];
    if (mv < 64) continue;
    const w = mv >= 220 ? 0.88 : 0.44;
    const origLum = (0.299 * sp[i] + 0.587 * sp[i + 1] + 0.114 * sp[i + 2]) / 255;
    const blendLum = Math.min(lumCap, 0.64 * origLum + 0.36 * (origLum * (tlum / 0.46)));
    const scale = Math.max(0.22, Math.min(1.55, blendLum / tlum));
    const hi = Math.max(0, Math.min(0.20, (origLum - 0.76) * 0.42));
    const nr = (Math.min(1, tr * scale) * (1 - hi) + hi) * 255;
    const ng = (Math.min(1, tg * scale) * (1 - hi) + hi) * 255;
    const nb = (Math.min(1, tb * scale) * (1 - hi) + hi) * 255;
    sp[i]     = Math.min(255, Math.round(sp[i] * (1 - w) + nr * w));
    sp[i + 1] = Math.min(255, Math.round(sp[i + 1] * (1 - w) + ng * w));
    sp[i + 2] = Math.min(255, Math.round(sp[i + 2] * (1 - w) + nb * w));
  }
}

function getRecoloredSheet(key, hairId, outfitId) {
  const ck = `${key}|${hairId}|${outfitId}`;
  if (sheetCache.has(ck)) return Promise.resolve(sheetCache.get(ck));
  if (jobCache.has(ck)) return jobCache.get(ck);

  const spSrc = assetUrl(key, window.EMBEDDED_SPRITES, ".webp");
  const mkSrc = assetUrl(key, window.EMBEDDED_MASKS, "_mask.png?v=20261215c");
  const hRgb = getHairColors().find((x) => x.id === hairId)?.rgb;
  const oRgb = getOutfitColors().find((x) => x.id === outfitId)?.rgb;

  if (!hRgb && !oRgb) {
    const job = loadImg(spSrc).then((im) => {
      sheetCache.set(ck, im);
      jobCache.delete(ck);
      return im;
    }).catch(() => { jobCache.delete(ck); return null; });
    jobCache.set(ck, job);
    return job;
  }

  const job = Promise.all([loadImg(spSrc), loadImg(mkSrc)]).then(([im, mIm]) => {
    const w = im.naturalWidth || 128;
    const h = im.naturalHeight || 128;
    const mkCanvas = (srcImg) => {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(srcImg, 0, 0, w, h);
      return [c, ctx, ctx.getImageData(0, 0, w, h)];
    };
    const [c1, x1, d1] = mkCanvas(im);
    const [, , d2] = mkCanvas(mIm);
    if (hRgb) tintChannelSoft(d1.data, d2.data, 0, hRgb);
    if (oRgb) tintChannelSoft(d1.data, d2.data, 1, oRgb);
    x1.putImageData(d1, 0, 0);
    sheetCache.set(ck, c1);
    jobCache.delete(ck);
    return c1;
  }).catch(() => loadImg(spSrc).catch(() => null).finally(() => jobCache.delete(ck)));

  jobCache.set(ck, job);
  return job;
}

function drawCanvasFrame(cv, sheet, frames, frameIdx) {
  if (!sheet || !cv) return;
  const sw = sheet.naturalWidth || sheet.width;
  const sh = sheet.naturalHeight || sheet.height;
  if (!sw || !sh) return;
  const cw = Math.max(1, Math.round(sw / Math.max(1, frames)));
  if (cv.width !== cw || cv.height !== sh) {
    cv.width = cw;
    cv.height = sh;
  }
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cw, sh);
  ctx.drawImage(sheet, (frameIdx % frames) * cw, 0, cw, sh, 0, 0, cw, sh);
  cv._lastCk = cv.dataset.ck;
  cv._lastFrame = frameIdx;
}

function paintCanvasNow(cv, now = performance.now()) {
  const ck = cv.dataset.ck;
  if (!ck) return;
  const frames = Number(cv.dataset.frames) || 1;
  const fps = Number(cv.dataset.fps) || 8;
  const fi = frames > 1 ? Math.floor((now * fps) / 1000) % frames : 0;
  const cached = sheetCache.get(ck);
  if (cached) {
    if (cv._lastCk !== ck || cv._lastFrame !== fi) {
      drawCanvasFrame(cv, cached, frames, fi);
    }
    return;
  }
  const [key, hId, oId] = ck.split("|");
  getRecoloredSheet(key, hId, oId).then((sheet) => {
    if (sheet && cv.isConnected && cv.dataset.ck === ck) {
      const fNow = frames > 1 ? Math.floor((performance.now() * fps) / 1000) % frames : 0;
      drawCanvasFrame(cv, sheet, frames, fNow);
    }
  });
}

function startAnimTicker() {
  if (tickerStarted || typeof requestAnimationFrame !== "function") return;
  tickerStarted = true;
  const step = (now) => {
    const list = document.querySelectorAll("canvas.sf2-anim-canvas");
    for (let i = 0; i < list.length; i++) {
      const cv = list[i];
      if (cv.offsetParent !== null) paintCanvasNow(cv, now);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function hydrateRecolors(root = document) {
  const now = performance.now();
  root.querySelectorAll("canvas.sf2-anim-canvas").forEach((cv) => paintCanvasNow(cv, now));
}

function buildSpriteMeta(opts) {
  const r = opts.roleId || "bard";
  const t = opts.tier === "high" || opts.tier === "mythic" ? opts.tier : "basic";
  const g = opts.gender === "female" ? "female" : "male";
  const hId = normalizeHairColor(opts.hairColor);
  const oId = normalizeOutfitColor(opts.outfitColor);
  const key = keyOf(r, g, t);
  const ck = `${key}|${hId}|${oId}`;
  const glow = paletteCfg?.roleGlows?.[r] || "rgba(255,216,77,.36)";
  const shadow = t === "mythic"
    ? paletteCfg?.mythicGlow
    : `drop-shadow(0 0 3px ${glow}) drop-shadow(0 2px 3px rgba(0,0,0,.42))`;
  const anim = paletteCfg?.animations?.[key];
  const frames = anim?.frames || 1;
  const fps = anim?.fps || 8;
  const pixCls = anim?.pixelated !== false ? " pixelated" : "";
  return { r, t, key, ck, shadow, frames, fps, pixCls, sz: opts.size || 96 };
}

export function updateSpriteCanvas(container, opts) {
  const cv = container?.querySelector("canvas.sf2-anim-canvas");
  if (!cv) {
    if (container) container.innerHTML = renderSpriteHtml(opts);
    return;
  }
  const m = buildSpriteMeta(opts);
  const wrap = container.querySelector(".sf2-hd-sprite");
  if (wrap) {
    wrap.className = `sf2-hd-sprite tier-${m.t}${opts.className ? ` ${opts.className}` : ""}`;
    wrap.style.width = `${m.sz}px`;
    wrap.style.height = `${m.sz}px`;
  }
  cv.style.filter = m.shadow;
  cv.dataset.ck = m.ck;
  cv.dataset.frames = String(m.frames);
  cv.dataset.fps = String(m.fps);
  paintCanvasNow(cv, performance.now());
}

export function renderSpriteHtml(opts) {
  const m = buildSpriteMeta(opts);
  if (!hydrateQueued) {
    hydrateQueued = true;
    requestAnimationFrame(() => { hydrateQueued = false; hydrateRecolors(); });
  }
  const cls = opts.className ? ` ${opts.className}` : "";
  return `<span class="sf2-hd-sprite tier-${m.t}${cls}" style="width:${m.sz}px;height:${m.sz}px;" aria-hidden="true"><canvas class="sf2-anim-canvas${m.pixCls}" width="128" height="128" style="filter:${m.shadow};" data-ck="${m.ck}" data-frames="${m.frames}" data-fps="${m.fps}"></canvas></span>`;
}

export async function getSpriteFrameCanvas(opts) {
  const m = buildSpriteMeta(opts);
  const hId = normalizeHairColor(opts.hairColor);
  const oId = normalizeOutfitColor(opts.outfitColor);
  const sheet = await getRecoloredSheet(m.key, hId, oId);
  if (!sheet) return null;
  const sw = sheet.naturalWidth || sheet.width;
  const sh = sheet.naturalHeight || sheet.height;
  const cw = Math.max(1, Math.round(sw / Math.max(1, m.frames)));
  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = sh;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, 0, 0, cw, sh, 0, 0, cw, sh);
  return cv;
}
