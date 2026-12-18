// 階段 2（後兩頁）：七維雷達與陣營九宮格 3/4、現實專長／公會命名／LINE 戰報 4/4

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { t } from "./i18n.js?v=20261216ja";

const raAxes = [["E", "E", "I"], ["N", "N", "S"], ["F", "F", "T"], ["J", "J", "P"]];

function buildRadarSvg(scores, accent, roleOrder, roles, maxScore) {
  const cx = 112, cy = 112, maxR = 76, n = roleOrder.length;
  const maxVal = Math.max(maxScore || 8, ...Object.values(scores || {}));
  const pt = (i, r) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const fmt = (p) => p.map((v) => v.toFixed(1)).join(",");

  const grids = [0.33, 0.66, 1].map((lv) =>
    `<polygon points="${roleOrder.map((_, i) => fmt(pt(i, maxR * lv))).join(" ")}" fill="none" stroke="rgba(163,196,220,0.28)" stroke-width="1"/>`
  ).join("");
  let axes = "", labels = "";
  const dataPts = roleOrder.map((rid, i) => {
    const [ax, ay] = pt(i, maxR);
    const [lx, ly] = pt(i, maxR + 18);
    axes += `<line x1="${cx}" y1="${cy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="rgba(163,196,220,0.22)" stroke-width="1"/>`;
    labels += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" fill="currentColor" font-size="10.5" font-weight="700">${roles[rid].short}</text>`;
    return pt(i, maxR * Math.max(0.14, (scores?.[rid] ?? 0) / maxVal));
  });
  const dots = dataPts.map(([x, y]) => `<rect x="${(x - 3).toFixed(1)}" y="${(y - 3).toFixed(1)}" width="6" height="6" fill="${accent}"/>`).join("");
  return `<svg width="224" height="224" viewBox="0 0 224 224" style="color:var(--text-main);">${grids}${axes}<polygon points="${dataPts.map(fmt).join(" ")}" fill="${accent}" fill-opacity="0.24" stroke="${accent}" stroke-width="2"/>${dots}${labels}</svg>`;
}

function raBuildSpectrumHtml(tp) {
  if (!tp || !tp.pct) return "";
  const balancedSet = new Set(tp.balancedAxes || []);
  const rows = raAxes.map(([key, pos, neg]) => {
    const posPct = Math.min(100, Math.max(0, Math.round(Number(tp.pct[key] ?? 50))));
    const negPct = 100 - posPct;
    const isBal = balancedSet.has(key);
    const knobLeft = 100 - posPct;
    const fillLeft = Math.min(50, knobLeft);
    const fillWidth = Math.abs(knobLeft - 50);
    const posCls = !isBal && posPct > 50 ? " is-dominant" : "";
    const negCls = !isBal && negPct > 50 ? " is-dominant" : "";
    const balHtml = isBal ? `<div style="text-align:center;margin-top:-4px;"><span class="spectrum-balanced-tag">${esc(t("resultDeep.spectrum.balanced"))}</span></div>` : "";
    return `<div class="spectrum-row"><div class="spectrum-pole${posCls}"><span>${esc(t(`resultDeep.spectrum.pole${pos}`))}</span><span>${posPct}%</span></div><div class="spectrum-track" aria-label="${pos}/${neg} ${posPct}%/${negPct}%"><div class="spectrum-fill" style="left:${fillLeft}%;width:${fillWidth}%;"></div><div class="spectrum-mid"></div><div class="spectrum-knob" style="left:${knobLeft}%;"></div></div><div class="spectrum-pole${negCls}"><span>${negPct}%</span><span>${esc(t(`resultDeep.spectrum.pole${neg}`))}</span></div></div>${balHtml}`;
  }).join("");
  return `<div class="spectrum-head"><span class="spectrum-title">${esc(t("resultDeep.spectrum.title"))}</span><span class="spectrum-code-pill">${esc(t("resultDeep.spectrum.codeLabel"))} · ${esc(tp.code || "----")}</span></div>${rows}`;
}

function raFormatTraitReportLine(res) {
  const tp = res?.traitProfile;
  if (!tp || !tp.code || !tp.pct) return null;
  const summary = raAxes.map(([key, pos], idx) => {
    const ch = tp.code[idx] || pos;
    const posPct = Math.round(Number(tp.pct[key] ?? 50));
    return `${ch}${ch === pos ? posPct : 100 - posPct}`;
  }).join(" / ");
  return t("resultGuild.report.trait", { code: tp.code, summary });
}

function raFormatCandidatesReportLine(res, roles) {
  if (!Array.isArray(res?.candidates) || res.candidates.length !== 2 || res.isManualPick) return null;
  const chosenRole = roles[res.primaryId];
  const otherId = res.candidates.find((id) => id !== res.primaryId) || res.secondId;
  const otherRole = otherId ? roles[otherId] : null;
  if (!chosenRole || !otherRole) return null;
  return t("resultGuild.report.candidates", { chosen: chosenRole.name, other: otherRole.name });
}

export function createResultAnalysisModule(store, router) {
  const { data, state } = store;
  let activeDeepTab = "radar";

  function syncDeepTabUi() {
    qsa("deep-analysis-tabs", ".seg-tab").forEach((b) => b.classList.toggle("active", b.dataset.deeptab === activeDeepTab));
    qsa("page-result-deep", ".deep-pane").forEach((p) => p.classList.toggle("active", p.dataset.deeppane === activeDeepTab));
  }

  function renderResultDeepPage() {
    const res = state.quizResult;
    if (!res) return router.goToPage("page-landing");
    const role = data.roles[res.primaryId] || data.roles[data.roleOrder[0]];
    const partner = data.roles[role.partnerId] || data.roles[data.roleOrder[0]];
    const align = data.alignments[res.alignKey] || Object.values(data.alignments)[0];
    const isV2 = res.version === 2;
    const maxScore = isV2 ? (data.quizModel?.maxScore ?? 100) : data.config.quiz.maxPossibleScore;
    const ranked = Array.isArray(res.ranked) && res.ranked.length ? res.ranked : data.roleOrder;

    $("res-radar-wrap").innerHTML = buildRadarSvg(res.scores, role.accent, data.roleOrder, data.roles, maxScore);
    $("res-stat-rows").innerHTML = ranked.map((rid, i) => {
      const r = data.roles[rid], sc = res.scores?.[rid] ?? 0;
      const pct = Math.min(100, Math.max(0, Math.round((sc / maxScore) * 100)));
      const valText = isV2 ? `${sc} / ${maxScore}` : `${sc} PT · ${pct}%`;
      return `<div><div class="stat-row-head"><span style="display:inline-flex;align-items:baseline;gap:4px;">${i === 0 ? uiIcon("star", "ic-sm ic-gold") : ""}${esc(r.name)}<small class="role-sop-sub">${esc(r.sopRole)}</small></span><span style="font-family:var(--font-en);color:${r.accent};">${valText}</span></div><div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${Math.max(4, pct)}%;background:${r.accent};"></div></div></div>`;
    }).join("");
    if ($("res-spectrum-box")) $("res-spectrum-box").innerHTML = raBuildSpectrumHtml(res.traitProfile);

    const cols = [["lawful", t("resultDeep.col.lawful")], ["neutral", t("resultDeep.col.neutral")], ["chaotic", t("resultDeep.col.chaotic")]];
    const rows = [["benevolent", t("resultDeep.row.benevolent")], ["pragmatic", t("resultDeep.row.pragmatic")], ["maverick", t("resultDeep.row.maverick")]];
    $("res-align-matrix").innerHTML =
      `<div></div>${cols.map(([, l]) => `<div class="align-head">${l}</div>`).join("")}` +
      rows.map(([rk, rl]) => `<div class="align-head">${rl}</div>${cols.map(([ck]) => `<div class="align-cell${`${ck}_${rk}` === res.alignKey ? " active" : ""}">${data.alignments[`${ck}_${rk}`].name}</div>`).join("")}`).join("");

    $("res-align-detail").innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span style="font-size:18px;font-weight:800;color:var(--gold);">${align.name}</span><span class="pill-badge gold">${align.title}</span></div>
      <div style="font-size:11.5px;color:var(--text-muted);">${align.orderLabel} ｜ ${align.driveLabel}</div>
      <div style="font-size:13px;color:var(--text-main);">${align.comment}</div>
    `;
    $("res-debuff-title").textContent = role.debuffTitle;
    $("res-debuff-desc").textContent = role.debuffDesc;
    $("res-partner-svg").style.color = partner.accent;
    $("res-partner-svg").innerHTML = INSIGNIA_SVGS[partner.id].basic;
    $("res-partner-name").innerHTML = `${esc(partner.name)}<small class="role-sop-sub">${esc(partner.sopRole)}</small>`;
    $("res-partner-en").textContent = partner.en;
    $("res-partner-reason").textContent = role.partnerReason;
    if ($("deep-reality-box")) {
      const showReality = !state.isDemoMode && Boolean(state.adventureStarted) && state.realityChecked.size > 0;
      $("deep-reality-box").style.display = showReality ? "block" : "none";
      if (showReality) renderRealityBlock("deep-reality-grid", "deep-reality-feedback", true);
    }
    const decided = !state.isDemoMode && Boolean(state.adventureStarted || (state.avatarLocked && state.guildNameLocked));
    if ($("deep-step-footer")) $("deep-step-footer").style.display = decided ? "none" : "";
    syncDeepTabUi();
  }

  function buildBattleReportText() {
    const res = state.quizResult;
    if (!res) return "";
    const role = data.roles[res.primaryId] || data.roles[data.roleOrder[0]];
    const align = data.alignments[res.alignKey] || Object.values(data.alignments)[0];
    const isV2 = res.version === 2;
    const v2Max = data.quizModel?.maxScore ?? 100;
    const { barScaleMaxScore, barBlocks } = data.config.quiz;
    const barMax = isV2 ? v2Max : barScaleMaxScore;
    const ranked = Array.isArray(res.ranked) && res.ranked.length ? res.ranked : data.roleOrder;
    const sub = res.subRoleId ? t("resultGuild.report.subRole", { role: role.name, sub: data.roles[res.subRoleId].name }) : "";
    const mainTag = t("resultGuild.report.mainTag");
    const padSpace = " ".repeat(mainTag.length);
    const bars = ranked.map((rid, i) => {
      const sc = res.scores?.[rid] ?? 0;
      const blk = Math.min(barBlocks, Math.max(0, Math.round((sc / barMax) * barBlocks)));
      const valLabel = isV2 ? `${sc} / ${v2Max}` : `${sc} PT`;
      return `${i ? padSpace : mainTag} ${data.roles[rid].name.padEnd(4, "　")} ${"■".repeat(blk)}${"□".repeat(barBlocks - blk)} ${valLabel}`;
    }).join("\n");
    const chk = data.realitySkills.filter((s) => state.realityChecked.has(s.id)).map((s) => s.label);
    return [
      t("resultGuild.report.header", { guild: state.guildName }),
      t("resultGuild.report.player", { player: state.playerName }),
      t("resultGuild.report.guild", { guild: state.guildName }),
      t("resultGuild.report.mainRole", { role: role.name, sop: role.sopRole, sub }),
      t("resultGuild.report.align", { name: align.name, title: align.title }),
      raFormatTraitReportLine(res),
      raFormatCandidatesReportLine(res, data.roles),
      role.quote,
      "",
      t("resultGuild.report.aptitude"),
      bars + (chk.length ? `\n${t("resultGuild.report.skills", { skills: chk.join("、") })}` : ""),
      t("resultGuild.report.footer")
    ].filter((line) => line !== null).join("\n");
  }

  function renderRealityFeedback(fbId = "res-reality-feedback") {
    const res = state.quizResult;
    if (!res) return;
    const fb = $(fbId);
    const chosen = data.realitySkills.filter((s) => state.realityChecked.has(s.id));
    if ($("report-preview-text")) $("report-preview-text").textContent = buildBattleReportText();
    if (!fb) return;
    if (!chosen.length) { fb.style.display = "none"; return; }
    fb.style.display = "block";
    const role = data.roles[res.primaryId] || data.roles[data.roleOrder[0]];
    const mainName = role.name;
    const onlyNew = chosen.every((s) => !(s.roles?.length));
    const matchMain = chosen.some((s) => s.roles?.includes(role.id));
    const hasOther = chosen.some((s) => s.roles?.some((r) => r !== role.id));
    fb.innerHTML = onlyNew ? t("resultGuild.fb.newbie", { role: mainName })
      : matchMain && hasOther ? t("resultGuild.fb.multi", { role: mainName })
      : matchMain ? t("resultGuild.fb.match", { role: mainName }) : t("resultGuild.fb.bridge", { role: mainName });
  }

  function renderRealityBlock(gridId, fbId, readOnly) {
    const grid = $(gridId);
    if (!grid) return;
    if (readOnly) {
      const picked = data.realitySkills.filter((sk) => state.realityChecked.has(sk.id));
      grid.innerHTML = picked.length
        ? picked.map((sk) => `<div class="reality-chip checked is-readonly">${uiIcon("check", "ic-sm ic-green")}<span>${sk.label}</span></div>`).join("")
        : `<div class="muted-note">${t("resultGuild.realityEmpty")}</div>`;
    } else {
      grid.innerHTML = data.realitySkills.map((sk) => {
        const chk = state.realityChecked.has(sk.id);
        return `<label class="reality-chip${chk ? " checked" : ""}"><input type="checkbox" data-skill="${sk.id}" ${chk ? "checked" : ""} style="accent-color:var(--gold);"/><span>${sk.label}</span></label>`;
      }).join("");
      qsa(gridId, "input").forEach((inp) => inp.addEventListener("change", () => {
        state.realityChecked[inp.checked ? "add" : "delete"](inp.dataset.skill);
        inp.closest(".reality-chip").classList.toggle("checked", inp.checked);
        Audio.playClick(); store.saveState(); renderRealityFeedback(fbId);
      }));
    }
    renderRealityFeedback(fbId);
  }

  function renderResultGuildPage() {
    if (!state.quizResult) return router.goToPage("page-landing");
    const advLocked = Boolean(state.adventureStarted);
    if ($("report-preview-text")) $("report-preview-text").textContent = buildBattleReportText();
    const locked = Boolean(state.guildNameLocked || advLocked);
    const chipsEl = $("guild-preset-chips");
    if (chipsEl && Array.isArray(data.config.guildNamePresets)) {
      chipsEl.style.display = locked ? "none" : "";
      const curVal = ($("guild-name-input")?.value || "").trim();
      chipsEl.innerHTML = data.config.guildNamePresets
        .map((nm) => `<button type="button" class="preset-chip${nm === curVal ? " active" : ""}" data-gname="${nm}">${nm}</button>`)
        .join("");
      qsa("guild-preset-chips", ".preset-chip").forEach((c) => c.addEventListener("click", () => {
        if (state.guildNameLocked || state.adventureStarted) return;
        const nm = c.dataset.gname;
        if ($("guild-name-input")) $("guild-name-input").value = nm;
        state.guildName = nm;
        qsa("guild-preset-chips", ".preset-chip").forEach((b) => b.classList.toggle("active", b === c));
        Audio.playClick();
        if (state.quizResult) $("report-preview-text").textContent = buildBattleReportText();
      }));
    }
    if ($("guild-name-input")) {
      $("guild-name-input").value = (state.guildNamed || locked) ? state.guildName : "";
      $("guild-name-input").disabled = locked;
      $("guild-name-input").classList.toggle("is-locked-display", locked);
    }
    if ($("btn-save-guild-name")) {
      $("btn-save-guild-name").style.display = locked ? "none" : "";
      $("btn-save-guild-name").disabled = locked;
      $("btn-save-guild-name").textContent = t("resultGuild.btnSaveGuildName");
    }
    if ($("guild-lock-note")) $("guild-lock-note").style.display = "none";
  }

  let pendingGuildName = "";
  const closeGuildConfirm = (playSfx = false) => {
    if (playSfx) Audio.playClick();
    pendingGuildName = "";
    if ($("guild-confirm-modal")) $("guild-confirm-modal").style.display = "none";
  };

  function openGuildConfirm(rawName) {
    if (state.guildNameLocked || state.adventureStarted) return router.showToast(t("lock.guildNameToast"), "lock");
    const clean = (rawName || "").trim();
    if (!clean) return router.showToast(t("resultGuild.toast.needName"), "alert");
    pendingGuildName = clean;
    const modal = $("guild-confirm-modal");
    if (!modal) return router.applyGuildName(clean, true);
    if ($("guild-confirm-desc")) $("guild-confirm-desc").textContent = t("resultGuild.confirmDesc", { guild: clean });
    Audio.playClick();
    modal.style.display = "flex";
  }

  function bindResultAnalysisEvents() {
    qsa("deep-analysis-tabs", ".seg-tab").forEach((btn) => btn.addEventListener("click", () => {
      activeDeepTab = btn.dataset.deeptab; Audio.playClick(); syncDeepTabUi();
    }));
    on("btn-res2-prev", () => { Audio.playClick(); router.goToPage("page-result-avatar"); });
    on("btn-res2-next", () => { Audio.playClick(); router.goToPage("page-result-guild"); });
    on("btn-res3-prev", () => { Audio.playClick(); router.goToPage("page-result-deep"); });

    on("btn-save-guild-name", () => openGuildConfirm($("guild-name-input")?.value));
    on("guild-name-input", (e) => { if (e.key === "Enter") openGuildConfirm(e.target.value); }, "keydown");
    on("btn-guild-cancel", () => closeGuildConfirm(true));
    on("guild-confirm-modal", (e) => { if (e.target === $("guild-confirm-modal")) closeGuildConfirm(true); });
    on("btn-guild-confirm", () => {
      const nm = pendingGuildName;
      closeGuildConfirm(false);
      if (nm) router.applyGuildName(nm, true);
    });
    on("guild-name-input", (e) => {
      if (state.guildNameLocked) return;
      const v = e.target.value.trim();
      qsa("guild-preset-chips", ".preset-chip").forEach((b) => b.classList.toggle("active", b.dataset.gname === v));
      if (v) { state.guildName = v; if (state.quizResult) $("report-preview-text").textContent = buildBattleReportText(); }
    }, "input");

    on("btn-copy-report", () => {
      const fail = () => router.showToast(t("resultGuild.toast.copyFail"), "copy");
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(buildBattleReportText()).then(() => { Audio.playCheck(); router.showToast(t("resultGuild.toast.copyOk"), "copy"); }).catch(fail);
      else fail();
    });
    on("btn-go-party-with-me", () => { Audio.playClick(); router.goToPage("page-party-main"); router.showToast(t("resultGuild.toast.toParty", { guild: state.guildName }), "shield"); });
  }

  return { renderResultDeepPage, renderResultGuildPage, renderRealityBlock, buildBattleReportText, bindResultAnalysisEvents };
}
