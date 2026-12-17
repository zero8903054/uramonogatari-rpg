// 轉職殿堂：雙職業二選一儀式頁面渲染與角色切換

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { renderSpriteHtml } from "./sprites.js?v=20261217zzu";
import { t } from "./i18n.js?v=20261216ja";
import { applyCandidateSelection } from "./quizScoring.js?v=20261217v2";

const cpTieKeys = {
  q24: "quiz.tieBreak.q24",
  q21: "quiz.tieBreak.q21",
  q22: "quiz.tieBreak.q22",
  default: "quiz.tieBreak.default"
};

function cpRenderCard(rid, idx, res, state, data) {
  const role = data.roles[rid];
  const isTop1 = idx === 0;
  const score = res.scores?.[rid] ?? 0;
  const tagText = t(isTop1 ? "classPick.tag.top1" : "classPick.tag.top2", { score });
  const spriteHtml = renderSpriteHtml({
    roleId: rid,
    tier: "basic",
    gender: state.avatar.gender,
    hairColor: "default",
    outfitColor: "default",
    size: 112
  });
  const tieSrc = t(cpTieKeys[res.tieBreakSource] || "quiz.tieBreak.default");
  const tieHtml = isTop1 && res.diff === 0
    ? `<div class="pick-tie-note">${esc(t("classPick.tieBreakNote", { source: tieSrc }))}</div>`
    : "";
  const btnCls = isTop1 ? "btn-primary dq-cursor" : "btn-secondary";
  const btnLabel = t("classPick.btnConfirm", { role: role.name });

  return `
    <div class="pick-card${isTop1 ? " is-top1" : ""}" style="--card-accent:${role.accent}">
      <span class="pick-card-tag">${esc(tagText)}</span>
      <div class="pick-card-visual">
        <div class="pick-card-insignia" style="color:${role.accent}">${INSIGNIA_SVGS[rid].basic}</div>
        <div class="pick-card-sprite">${spriteHtml}</div>
      </div>
      <div class="pick-card-meta">
        <div class="pick-card-name">${esc(role.name)}</div>
        <div class="pick-card-sop">${esc(role.en)} · ${esc(role.sopRole)}</div>
        <div class="pick-card-summary">${esc(role.summary)}</div>
        ${tieHtml}
      </div>
      <button type="button" class="btn ${btnCls} btn-block pick-confirm-btn" data-pick-role="${rid}">${esc(btnLabel)}</button>
    </div>
  `;
}

export function createClassPickModule(store, router, onComputeParty) {
  const { data, state } = store;

  function selectCandidateRole(roleId) {
    if (!state.quizResult) return;
    state.quizResult = applyCandidateSelection(state.quizResult, roleId, data);
    state.roleLocked = true;
    state.avatar.hairColor = "default";
    state.avatar.outfitColor = "default";
    store.saveState();
    onComputeParty?.();
    Audio.playAwaken();
    router.goToPage("page-result-hero");
  }

  function renderClassPickPage() {
    const res = state.quizResult;
    const cands = res?.candidates;
    if (!Array.isArray(cands) || cands.length < 2 || !cands.every((id) => data.roles[id])) {
      return router.goToPage("page-landing");
    }
    const align = data.alignments[res.alignKey] || Object.values(data.alignments)[0];
    const code = res.traitProfile?.code || "----";
    if ($("pick-trait-badge")) {
      $("pick-trait-badge").textContent = `[ ${code} ] · ${align?.title || ""}`;
    }
    const grid = $("pick-cards-grid");
    if (!grid) return;
    grid.innerHTML = cands.slice(0, 2).map((rid, idx) => cpRenderCard(rid, idx, res, state, data)).join("");
    qsa("pick-cards-grid", ".pick-confirm-btn").forEach((btn) => {
      btn.addEventListener("click", () => selectCandidateRole(btn.dataset.pickRole));
    });
  }

  function bindClassPickEvents() {
    on("btn-class-pick-back", () => {
      state.quizStep = Math.max(0, data.questions.length - 1);
      Audio.playClick();
      router.goToPage("page-quiz");
    });
    on("btn-class-pick-leave", () => {
      Audio.playClick();
      router.goToPage("page-landing");
    });
  }

  return { renderClassPickPage, bindClassPickEvents, selectCandidateRole };
}
