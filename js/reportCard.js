// LINE 戰報圖卡產生器（純前端 Canvas 合成：兵科章 SVG + 換色像素角色 + 職業戰力 + 簽名檔）

import { $, on } from "./dom.js";
import * as Audio from "./audio.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { getSpriteFrameCanvas } from "./sprites.js?v=20261217zzu";
import { t, getLang } from "./i18n.js?v=20261216ja";

const RC_W = 720, RC_H = 1080;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawCard(ctx, x, y, w, h, r, fill, stroke, lw = 3) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function loadSvgImage(svgStr, color, size = 160) {
  let colored = svgStr.replace(/currentColor/g, color);
  if (!/xmlns=/.test(colored)) colored = colored.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  colored = colored.replace("<svg ", `<svg width="${size}" height="${size}" `);
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(colored)}`;
  });
}

function wrapText(ctx, text, maxW, maxLines = 2) {
  const chars = [...String(text || "")], lines = [];
  let line = "";
  for (const ch of chars) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      lines.push(line); line = ch;
      if (lines.length >= maxLines) break;
    } else { line += ch; }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && chars.length > lines.join("").length) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + "…";
  }
  return lines;
}

function paletteForTheme(theme) {
  return theme === "parchment"
    ? { bg: "#efe5cf", panel: "#fbf7ec", inner: "#f2e8d2", border: "#4f3524", soft: "#bda98b", gold: "#8b2622", goldText: "#fff8ea", text: "#2b1d15", sub: "#5e4636", muted: "#7e6754", barBg: "rgba(79,53,36,0.16)", glow: "rgba(196,142,40,0.22)" }
    : { bg: "#061028", panel: "#0d245c", inner: "#08173d", border: "#ffffff", soft: "rgba(255,255,255,0.28)", gold: "#ffd84d", goldText: "#1c1203", text: "#ffffff", sub: "#c8d8f8", muted: "#8ca8db", barBg: "rgba(255,255,255,0.14)", glow: "rgba(255,216,77,0.20)" };
}

export async function renderBattleReportCanvas(store) {
  const { data, state } = store, res = state.quizResult;
  if (!res) return null;
  const role = data.roles[res.primaryId] || data.roles[data.roleOrder[0]];
  const partner = data.roles[role.partnerId] || data.roles[data.roleOrder[0]];
  const align = data.alignments[res.alignKey] || Object.values(data.alignments)[0];
  const roleLv = store.getRoleLevelInfo(), tier = roleLv.tier;
  const pal = paletteForTheme(state.theme);
  const font = getLang() === "ja" ? '"Noto Sans JP", sans-serif' : '"PingFang TC", "Noto Sans TC", sans-serif';

  const [emblemImg, spriteCv] = await Promise.all([
    loadSvgImage(INSIGNIA_SVGS[role.id][tier], role.accent),
    getSpriteFrameCanvas({ roleId: role.id, tier, ...state.avatar })
  ]);

  const cv = document.createElement("canvas");
  cv.width = RC_W; cv.height = RC_H;
  const ctx = cv.getContext("2d");

  ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, RC_W, RC_H);
  drawCard(ctx, 20, 20, RC_W - 40, RC_H - 40, 22, pal.panel, pal.border, 6);

  // 頂部標頭列（公會名＋位階）
  ctx.font = `800 22px ${font}`; ctx.fillStyle = pal.gold; ctx.textBaseline = "middle";
  ctx.fillText(state.guildNamed ? `【${state.guildName}】` : t("reportCard.kicker"), 48, 62, 430);
  const lvBadge = `Lv.${roleLv.lv} ${roleLv.title}`;
  ctx.font = `800 20px ${font}`;
  const bw = Math.max(126, ctx.measureText(lvBadge).width + 34);
  drawCard(ctx, RC_W - 48 - bw, 42, bw, 40, 20, pal.gold, null);
  ctx.fillStyle = pal.goldText; ctx.textAlign = "center";
  ctx.fillText(lvBadge, RC_W - 48 - bw / 2, 62); ctx.textAlign = "left";

  // 角色主舞台（兵科章＋像素角色＋簽名檔）
  drawCard(ctx, 44, 98, RC_W - 88, 396, 16, pal.inner, pal.soft, 3);
  const rad = ctx.createRadialGradient(RC_W / 2, 232, 16, RC_W / 2, 232, 210);
  rad.addColorStop(0, pal.glow); rad.addColorStop(1, "transparent");
  ctx.fillStyle = rad; ctx.fillRect(46, 100, RC_W - 92, 260);

  const pName = state.playerName || data.config.defaults.playerName;
  ctx.font = `800 19px ${font}`;
  const pw = Math.min(240, ctx.measureText(pName).width + 30);
  drawCard(ctx, 64, 114, pw, 34, 17, pal.panel, pal.soft, 2);
  ctx.fillStyle = pal.text; ctx.fillText(pName, 79, 131, pw - 30);

  if (emblemImg) ctx.drawImage(emblemImg, 148, 154, 152, 152);
  if (spriteCv) {
    ctx.save(); ctx.imageSmoothingEnabled = false;
    const sc = Math.min(188 / spriteCv.width, 188 / spriteCv.height);
    const dw = Math.round(spriteCv.width * sc), dh = Math.round(spriteCv.height * sc);
    ctx.drawImage(spriteCv, Math.round(466 - dw / 2), Math.round(316 - dh), dw, dh);
    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.font = `700 17px ${font}`; ctx.fillStyle = pal.muted;
  ctx.fillText(`${role.en} · ${role.sopRole}`, RC_W / 2, 340);
  ctx.font = `900 40px ${font}`; ctx.fillStyle = pal.gold;
  ctx.fillText(role.name, RC_W / 2, 382);
  ctx.font = `600 19px ${font}`; ctx.fillStyle = pal.sub;
  ctx.fillText(role.summary, RC_W / 2, 418, RC_W - 128);

  const sig = store.getSignature("__player__", role.quote);
  ctx.textAlign = "left"; ctx.fillStyle = pal.gold; ctx.fillRect(72, 444, 5, 34);
  ctx.font = `600 18px ${font}`; ctx.fillStyle = pal.text;
  wrapText(ctx, sig, RC_W - 168, 2).forEach((ln, idx) => ctx.fillText(ln, 88, 453 + idx * 21));

  // 七維戰力條區
  drawCard(ctx, 44, 512, RC_W - 88, 336, 16, pal.inner, pal.soft, 3);
  ctx.font = `800 19px ${font}`; ctx.fillStyle = pal.gold;
  ctx.fillText(t("reportCard.statsTitle"), 66, 542);

  const isV2 = res.version === 2;
  const maxScore = isV2 ? (data.quizModel?.maxScore ?? 100) : data.config.quiz.maxPossibleScore;
  const ranked = Array.isArray(res.ranked) && res.ranked.length ? res.ranked : data.roleOrder;
  ranked.slice(0, 7).forEach((rid, i) => {
    const r = data.roles[rid], sc = res.scores?.[rid] ?? 0;
    const pct = Math.min(100, Math.max(4, Math.round((sc / maxScore) * 100)));
    const y = 576 + i * 38, nameStr = i === 0 ? `★ ${r.name}` : r.name;
    ctx.font = `800 17px ${font}`; ctx.fillStyle = i === 0 ? pal.gold : pal.text;
    ctx.fillText(nameStr, 66, y);
    const nw = ctx.measureText(nameStr).width;
    ctx.font = `500 14px ${font}`; ctx.fillStyle = pal.muted;
    ctx.fillText(r.sopRole, 66 + nw + 8, y + 1);
    ctx.textAlign = "right"; ctx.font = `800 16px ${font}`; ctx.fillStyle = r.accent;
    ctx.fillText(isV2 ? `${sc} / ${maxScore}` : `${sc} PT · ${pct}%`, RC_W - 66, y);
    ctx.textAlign = "left";
    drawCard(ctx, 66, y + 12, RC_W - 132, 11, 6, pal.barBg, null);
    drawCard(ctx, 66, y + 12, Math.max(12, Math.round(((RC_W - 132) * pct) / 100)), 11, 6, r.accent, null);
  });

  // 底部雙欄：協作陣營＆人格代碼 ／ 最佳夥伴＆現實專長
  const colW = (RC_W - 102) / 2;
  const skills = data.realitySkills.filter((s) => state.realityChecked.has(s.id)).map((s) => s.label.split("/")[0].trim());
  const skTxt = skills.length ? `${t("resultGuild.realityLabel")}：${skills.slice(0, 3).join("・")}` : t("resultGuild.realityEmpty");
  [
    [44, t("reportCard.alignTitle"), `${align.name} · ${align.title}`, res.traitProfile?.code ? `${t("resultDeep.spectrum.codeLabel")} ${res.traitProfile.code}` : align.orderLabel],
    [44 + colW + 14, t("reportCard.partnerTitle"), `${partner.name}  ${partner.sopRole}`, skTxt]
  ].forEach(([bx, kicker, mainTxt, subTxt]) => {
    drawCard(ctx, bx, 866, colW, 134, 14, pal.inner, pal.soft, 2.5);
    ctx.font = `800 16px ${font}`; ctx.fillStyle = pal.gold; ctx.fillText(kicker, bx + 18, 894);
    ctx.font = `800 20px ${font}`; ctx.fillStyle = pal.text; ctx.fillText(mainTxt, bx + 18, 928, colW - 36);
    ctx.font = `500 15px ${font}`; ctx.fillStyle = pal.sub;
    wrapText(ctx, subTxt, colW - 36, 2).forEach((ln, idx) => ctx.fillText(ln, bx + 18, 958 + idx * 20));
  });

  const now = new Date();
  const dateStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getDate()).padStart(2, "0")}`;
  ctx.font = `700 15px ${font}`; ctx.fillStyle = pal.muted;
  ctx.fillText(t("html.title"), 48, RC_H - 46);
  ctx.textAlign = "right"; ctx.fillText(dateStr, RC_W - 48, RC_H - 46); ctx.textAlign = "left";
  return cv;
}

export function createReportCardModule(store, router, buildReportText) {
  let latestBlob = null, latestDataUrl = "";

  async function openReportCardModal() {
    if (!store.state.quizResult) return router.showToast(t("router.toast.needQuizFirst"), "alert");
    const modal = $("report-card-modal"), img = $("report-card-img");
    if (!modal || !img) return;
    Audio.playSelect();
    const cv = await renderBattleReportCanvas(store);
    if (!cv) return;
    latestDataUrl = cv.toDataURL("image/png");
    img.src = latestDataUrl;
    latestBlob = await new Promise((resolve) => cv.toBlob(resolve, "image/png"));
    modal.style.display = "flex";
  }

  function downloadCard() {
    if (!latestDataUrl) return;
    const a = document.createElement("a");
    const safeName = (store.state.playerName || "adventurer").replace(/[\\/:*?"<>|]/g, "_");
    a.href = latestDataUrl; a.download = `uramonogatari_report_${safeName}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    Audio.playCheck(); router.showToast(t("reportCard.toast.downloaded"), "check");
  }

  async function shareCard() {
    if (!latestBlob) return downloadCard();
    const file = new File([latestBlob], "uramonogatari_report.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] }) && navigator.share) {
      try {
        await navigator.share({ files: [file], title: t("html.title"), text: buildReportText() });
        Audio.playAwaken(); return;
      } catch (err) { if (err?.name === "AbortError") return; }
    }
    downloadCard();
  }

  function bindReportCardEvents() {
    const close = () => { Audio.playClick(); if ($("report-card-modal")) $("report-card-modal").style.display = "none"; };
    on("btn-hero-report-card", openReportCardModal);
    on("btn-guild-report-card", openReportCardModal);
    on("btn-report-card-share", shareCard);
    on("btn-report-card-download", downloadCard);
    on("btn-report-card-copy", async () => {
      try { await navigator.clipboard.writeText(buildReportText()); Audio.playCheck(); router.showToast(t("resultGuild.toast.copyOk"), "copy"); }
      catch (_) { router.showToast(t("resultGuild.toast.copyFail"), "alert"); }
    });
    on("btn-report-card-close", close);
    on("report-card-modal", (e) => { if (e.target === $("report-card-modal")) close(); });
  }

  return { openReportCardModal, bindReportCardEvents };
}
