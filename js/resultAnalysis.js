// 階段 2（後兩頁）：七維雷達與陣營九宮格 3/4、現實專長／公會命名／LINE 戰報 4/4

import { $, qsa, on } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";

function buildRadarSvg(scores, accent, roleOrder, roles) {
  const cx = 112, cy = 112, maxR = 76, n = roleOrder.length;
  const maxVal = Math.max(8, ...Object.values(scores));
  const pt = (i, r) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const fmt = (p) => p.map((v) => v.toFixed(1)).join(",");

  const grids = [0.33, 0.66, 1]
    .map((lv) => `<polygon points="${roleOrder.map((_, i) => fmt(pt(i, maxR * lv))).join(" ")}" fill="none" stroke="rgba(163,196,220,0.28)" stroke-width="1"/>`)
    .join("");
  let axes = "", labels = "";
  const dataPts = roleOrder.map((rid, i) => {
    const [ax, ay] = pt(i, maxR);
    const [lx, ly] = pt(i, maxR + 18);
    axes += `<line x1="${cx}" y1="${cy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="rgba(163,196,220,0.22)" stroke-width="1"/>`;
    labels += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" fill="currentColor" font-size="10.5" font-weight="700">${roles[rid].short}</text>`;
    return pt(i, maxR * Math.max(0.14, scores[rid] / maxVal));
  });
  const dots = dataPts.map(([x, y]) => `<rect x="${(x - 3).toFixed(1)}" y="${(y - 3).toFixed(1)}" width="6" height="6" fill="${accent}"/>`).join("");
  return `<svg width="224" height="224" viewBox="0 0 224 224" style="color:var(--text-main);">${grids}${axes}<polygon points="${dataPts.map(fmt).join(" ")}" fill="${accent}" fill-opacity="0.24" stroke="${accent}" stroke-width="2"/>${dots}${labels}</svg>`;
}

export function createResultAnalysisModule(store, router) {
  const { data, state } = store;
  let activeDeepTab = "radar";

  function syncDeepTabUi() {
    qsa("deep-analysis-tabs", ".seg-tab").forEach((b) =>
      b.classList.toggle("active", b.dataset.deeptab === activeDeepTab)
    );
    qsa("page-result-deep", ".deep-pane").forEach((p) =>
      p.classList.toggle("active", p.dataset.deeppane === activeDeepTab)
    );
  }

  function renderResultDeepPage() {
    const res = state.quizResult;
    if (!res) return router.goToPage("page-landing");
    const role = data.roles[res.primaryId];
    const partner = data.roles[role.partnerId];
    const align = data.alignments[res.alignKey];
    const maxScore = data.config.quiz.maxPossibleScore;

    $("res-radar-wrap").innerHTML = buildRadarSvg(res.scores, role.accent, data.roleOrder, data.roles);
    $("res-stat-rows").innerHTML = res.ranked
      .map((rid, i) => {
        const r = data.roles[rid], sc = res.scores[rid], pct = Math.round((sc / maxScore) * 100);
        return `<div><div class="stat-row-head"><span style="display:inline-flex;align-items:center;gap:4px;">${i === 0 ? uiIcon("star", "ic-sm ic-gold") : ""}${r.name} <small style="color:var(--text-muted);font-weight:400;">(${r.sopRole})</small></span><span style="font-family:var(--font-en);color:${r.accent};">${sc} PT (${pct}%)</span></div><div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${Math.max(4, pct)}%;background:${r.accent};"></div></div></div>`;
      })
      .join("");

    const cols = [["lawful", "守序"], ["neutral", "中立"], ["chaotic", "混亂"]];
    const rows = [["benevolent", "共好"], ["pragmatic", "務實"], ["maverick", "鬼才"]];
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
    $("res-partner-name").textContent = `${partner.name}（${partner.sopRole}）`;
    $("res-partner-en").textContent = partner.en;
    $("res-partner-reason").textContent = role.partnerReason;
    syncDeepTabUi();
  }

  function buildBattleReportText() {
    const res = state.quizResult;
    if (!res) return "";
    const role = data.roles[res.primaryId];
    const align = data.alignments[res.alignKey];
    const { barScaleMaxScore, barBlocks } = data.config.quiz;
    const sub = res.subRoleId ? `｜副職覺醒：高階${role.name}（兼 ${data.roles[res.subRoleId].name}）` : "";
    const bars = res.ranked
      .map((rid, i) => {
        const sc = res.scores[rid];
        const blk = Math.min(barBlocks, Math.round((sc / barScaleMaxScore) * barBlocks));
        return `${i ? "    " : "[主]"} ${data.roles[rid].name.padEnd(4, "　")} ${"■".repeat(blk)}${"□".repeat(barBlocks - blk)} ${sc} PT`;
      })
      .join("\n");
    const chk = data.realitySkills.filter((s) => state.realityChecked.has(s.id)).map((s) => s.label);
    return `【${state.guildName}｜冒險者覺醒戰報】\nPLAYER：${state.playerName}\n所屬公會：${state.guildName}\n主職業：${role.name}（原職務：${role.sopRole}）${sub}\n協作陣營：${align.name}｜${align.title}\n${role.quote}\n\n【七維戰力分布】\n${bars}${chk.length ? `\n【現實戰力認證】${chk.join("、")}` : ""}\n（由裏物語工廠 RPG 系統產出）`;
  }

  function renderRealityFeedback() {
    const res = state.quizResult;
    if (!res) return;
    const fb = $("res-reality-feedback");
    const chosen = data.realitySkills.filter((s) => state.realityChecked.has(s.id));
    if (!chosen.length) {
      fb.style.display = "none";
      $("report-preview-text").textContent = buildBattleReportText();
      return;
    }
    fb.style.display = "block";
    const mainName = data.roles[res.primaryId].name;
    const onlyNew = chosen.every((s) => s.role === "none");
    const matchMain = chosen.some((s) => s.role === res.primaryId);
    const hasOther = chosen.some((s) => s.role !== "none" && s.role !== res.primaryId);
    fb.innerHTML = onlyNew
      ? `<b>新手成長路線：</b>歡迎加入新手村！建議從 <b>Lv.1 飯局／咖啡廳（初階團內版）</b>開始，照著【${mainName}】的任務步驟輕鬆通關。`
      : matchMain && hasOther
        ? `<b>跨領域即戰力：</b>你的直覺與現實專長橫跨多項職能！在 4～6 人精簡小隊中，你正是晉升「<b>高階／神域${mainName}</b>」的王牌人選。`
        : matchMain
          ? `<b>思維與戰力高度吻合：</b>你的下班舒壓直覺與實戰技能完全對齊【${mainName}】，接手這個職位一定得心應手！`
          : `<b>跨組橋樑優勢：</b>你的思考直覺偏向【${mainName}】，同時手握其他領域技能，特別適合跟拍檔互補或擔任 6 人小隊自動補位副職！`;
    $("report-preview-text").textContent = buildBattleReportText();
  }

  function renderResultGuildPage() {
    if (!state.quizResult) return router.goToPage("page-landing");
    $("res-reality-grid").innerHTML = data.realitySkills
      .map((sk) => {
        const chk = state.realityChecked.has(sk.id);
        return `<label class="reality-chip${chk ? " checked" : ""}"><input type="checkbox" data-skill="${sk.id}" ${chk ? "checked" : ""} style="accent-color:var(--gold);"/><span>${sk.label}</span></label>`;
      })
      .join("");
    qsa("res-reality-grid", "input").forEach((inp) => {
      inp.addEventListener("change", () => {
        state.realityChecked[inp.checked ? "add" : "delete"](inp.dataset.skill);
        inp.closest(".reality-chip").classList.toggle("checked", inp.checked);
        Audio.playClick();
        store.saveState();
        renderRealityFeedback();
      });
    });
    if ($("guild-name-input")) $("guild-name-input").value = state.guildNamed ? state.guildName : "";
    renderRealityFeedback();
  }

  function bindResultAnalysisEvents() {
    qsa("deep-analysis-tabs", ".seg-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeDeepTab = btn.dataset.deeptab;
        Audio.playClick();
        syncDeepTabUi();
      });
    });
    on("btn-res2-prev", () => { Audio.playClick(); router.goToPage("page-result-avatar"); });
    on("btn-res2-next", () => { Audio.playClick(); router.goToPage("page-result-guild"); });
    on("btn-res3-prev", () => { Audio.playClick(); router.goToPage("page-result-deep"); });

    on("btn-save-guild-name", () => router.applyGuildName($("guild-name-input").value, true));
    on("guild-name-input", (e) => { if (e.key === "Enter") router.applyGuildName(e.target.value, true); }, "keydown");
    on("guild-name-input", (e) => {
      const v = e.target.value.trim();
      if (v) {
        state.guildName = v;
        state.guildNamed = true;
        router.updateTopHud();
        if (state.quizResult) $("report-preview-text").textContent = buildBattleReportText();
      }
    }, "input");
    qsa("guild-preset-chips", ".preset-chip").forEach((c) =>
      c.addEventListener("click", () => router.applyGuildName(c.dataset.gname, true))
    );

    on("btn-copy-report", () => {
      const fail = () => router.showToast("請展開下方戰報框手動複製", "copy");
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(buildBattleReportText())
          .then(() => { Audio.playCheck(); router.showToast("已複製冒險者戰報！可直接貼到 LINE 群組", "copy"); })
          .catch(fail);
      } else fail();
    });

    on("btn-go-party-with-me", () => {
      if ($("guild-name-input")?.value.trim()) router.applyGuildName($("guild-name-input").value, false);
      Audio.playClick();
      router.goToPage("page-party-main");
      router.showToast(`【${state.guildName}】已帶入你的適性！切換 4～8 人看兵科章晉升`, "shield");
    });
  }

  return { renderResultDeepPage, renderResultGuildPage, buildBattleReportText, bindResultAnalysisEvents };
}
