// 階段 1：首頁純向量兵科章、24 題四維性格光譜＋實務校準測驗與自選職業頁

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { t } from "./i18n.js?v=20261216ja";
import { evaluateQuizV2, buildDemoQuizResult } from "./quizScoring.js?v=20261217v2";
import { renderCompactTreasureRowHtml, renderTreasureExpPillHtml } from "./treasures.js?v=20261219za";

const qzScaleMeta = [
  { key: "quiz.scale.strongA", cls: "is-pole-a is-strong", dots: [1, 1] },
  { key: "quiz.scale.slightA", cls: "is-pole-a is-slight", dots: [1, 0] },
  { key: "quiz.scale.slightB", cls: "is-pole-b is-slight", dots: [0, 1] },
  { key: "quiz.scale.strongB", cls: "is-pole-b is-strong", dots: [1, 1] }
];

function qzRenderScaleHtml(q, chosen, data) {
  const vals = data.quizModel?.scaleValues || [2, 1, -1, -2];
  const cur = chosen === undefined || chosen === null || chosen === "" ? null : Number(chosen);
  const btns = vals.map((val, i) => {
    const m = qzScaleMeta[i];
    const dots = m.dots.map((d) => `<span class="scale-dot${d ? " filled" : ""}"></span>`).join("");
    return `<button type="button" class="opt-btn scale-btn ${m.cls}${cur === val ? " selected" : ""}" data-scale="${val}"><span class="scale-dots" aria-hidden="true">${dots}</span><span>${esc(t(m.key))}</span></button>`;
  }).join("");
  return `<div class="scale-poles-card"><div class="scale-pole-item is-a"><span class="scale-pole-tag">${esc(t("quiz.scale.poleA"))}</span><p class="scale-pole-text">${esc(q.poleA.label)}</p></div><div class="scale-pole-item is-b"><span class="scale-pole-tag">${esc(t("quiz.scale.poleB"))}</span><p class="scale-pole-text">${esc(q.poleB.label)}</p></div></div><div class="scale-btn-row">${btns}</div>`;
}

function qzRenderOptionsHtml(q, chosen, data) {
  if (q.type === "axis_scale") return qzRenderScaleHtml(q, chosen, data);
  if (q.type === "role_chip" && q.id === 21) {
    return q.options.map((o) => {
      const accent = data.roles[o.role]?.accent || "currentColor";
      const svg = INSIGNIA_SVGS[o.role]?.basic || "";
      return `<button type="button" class="opt-btn role-chip-btn${chosen === o.key ? " selected" : ""}" data-key="${o.key}"><span class="opt-key">${o.key}</span><span class="role-chip-ic" style="color:${accent}" aria-hidden="true">${svg}</span><span class="role-chip-text">${esc(o.text)}</span></button>`;
    }).join("");
  }
  const compact = q.type === "role_chip" ? " is-compact" : "";
  return q.options.map((o) =>
    `<button type="button" class="opt-btn${compact}${chosen === o.key ? " selected" : ""}" data-key="${o.key}"><span class="opt-key">${o.key}</span><span>${esc(o.text)}</span></button>`
  ).join("");
}

export function evaluateQuiz(answersMap, data) {
  return evaluateQuizV2(answersMap, data);
}

export function createQuizModule(store, router, onComputeParty, onOpenBbs) {
  const { data, state } = store;
  let pickedRoleId = data.roleOrder[0];
  let advTimer = null;
  let finishTimer = null;

  const clearTimers = () => {
    clearTimeout(advTimer);
    clearTimeout(finishTimer);
  };

  function renderLandingPage() {
    renderLandingInsignias();
    const locked = Boolean(state.roleLocked && state.quizResult && !state.isDemoMode);
    const showBbs = Boolean(locked && state.adventureStarted);
    if ($("landing-card")) $("landing-card").classList.toggle("is-bbs-mode", showBbs);
    [["landing-hero-intro", showBbs], ["landing-sub-links", showBbs], ["landing-input-group", locked], ["landing-cta-row", locked], ["btn-quick-demo", locked]]
      .forEach(([id, hide]) => { if ($(id)) $(id).style.display = hide ? "none" : ""; });
    if ($("player-name-input")) { $("player-name-input").disabled = locked; if (locked) $("player-name-input").value = state.playerName; }
    if ($("btn-start-quiz")) $("btn-start-quiz").disabled = locked;
    if ($("btn-choose-role")) $("btn-choose-role").disabled = locked;
    if ($("btn-landing-continue")) $("btn-landing-continue").textContent = showBbs ? t("landing.btnGuildBoard") : t("landing.btnContinue");
    const bar = $("landing-lock-bar");
    if (bar) {
      bar.style.display = locked ? "flex" : "none";
      if (locked) {
        const rid = state.quizResult.primaryId;
        const r = data.roles[rid];
        const roleLv = store.getRoleLevelInfo();
        if ($("landing-hero-emblem") && r) {
          $("landing-hero-emblem").style.color = r.accent;
          $("landing-hero-emblem").innerHTML = INSIGNIA_SVGS[rid][roleLv.tier];
        }
        if ($("landing-hero-player")) $("landing-hero-player").textContent = state.playerName;
        if ($("landing-hero-role") && r) {
          $("landing-hero-role").innerHTML = `<span>${esc(`${r.name} · Lv.${roleLv.lv} ${roleLv.title}`)}</span>${renderTreasureExpPillHtml(data, state.ownedTreasures)}`;
        }
        const trEl = $("landing-hero-treasures");
        if (trEl) {
          const trHtml = renderCompactTreasureRowHtml(data, state.ownedTreasures);
          trEl.style.display = trHtml ? "block" : "none";
          trEl.innerHTML = trHtml;
        }
      }
    }
  }

  function renderPickRolePage() {
    if (!data.roles[pickedRoleId]) pickedRoleId = data.roleOrder[0];
    if ($("pick-player-badge")) $("pick-player-badge").textContent = state.playerName;
    const grid = $("pick-role-grid");
    if (!grid) return;
    grid.innerHTML = data.roleOrder
      .map((rid) => {
        const r = data.roles[rid];
        const act = rid === pickedRoleId ? " active" : "";
        return `<button type="button" class="pick-role-card${act}" data-role="${rid}"><span class="pick-role-emblem" style="color:${r.accent}">${INSIGNIA_SVGS[rid].basic}</span><span class="pick-role-body"><span class="pick-role-head"><span class="pick-role-name">${esc(r.name)}</span><span class="pick-role-sop">${esc(r.sopRole)}</span></span><span class="pick-role-desc">${esc(r.summary)}</span></span></button>`;
      })
      .join("");
    qsa("pick-role-grid", ".pick-role-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        pickedRoleId = btn.dataset.role;
        qsa("pick-role-grid", ".pick-role-card").forEach((b) =>
          b.classList.toggle("active", b.dataset.role === pickedRoleId)
        );
        Audio.playSelect();
      });
    });
  }

  function renderLandingInsignias() {
    const el = $("landing-insignias");
    if (!el) return;
    el.innerHTML = data.roleOrder
      .map((rid) => {
        const r = data.roles[rid];
        return `<div class="insignia-mini" style="color:${r.accent}"><div class="landing-insignia-only">${INSIGNIA_SVGS[rid].basic}</div><span class="nm">${esc(r.name)}</span></div>`;
      })
      .join("");
  }

  function renderQuizQuestion() {
    clearTimers();
    if (!data.questions?.length) return;
    state.quizStep = Math.max(0, Math.min(state.quizStep, data.questions.length - 1));
    const q = data.questions[state.quizStep];
    const chosen = state.answers[q.id];
    const stageKey = q.type === "axis_scale"
      ? "quiz.stage.spectrum"
      : q.isBoss ? "quiz.stage.boss" : "quiz.stage.practice";

    $("quiz-window").classList.toggle("boss-mode", Boolean(q.isBoss));
    $("quiz-counter").textContent = `${String(q.id).padStart(2, "0")} / ${data.questions.length}`;
    $("quiz-weight-badge").textContent = t(stageKey);
    $("quiz-weight-badge").className = "weight-badge" + (q.isBoss ? " boss" : "");
    $("quiz-progress-segs").innerHTML = data.questions
      .map((it, i) => {
        const sep = it.id === 21 ? " stage-sep" : "";
        const boss = it.isBoss ? " boss-seg" : "";
        const st = i < state.quizStep ? " done" : i === state.quizStep ? " current" : "";
        return `<div class="prog-seg${sep}${boss}${st}"></div>`;
      })
      .join("");
    $("quiz-tag").textContent = q.tag;
    $("quiz-q-title").textContent = `Q${q.id}. ${q.title}`;
    $("quiz-q-scenario").textContent = q.scenario;
    if ($("quiz-player-label")) {
      $("quiz-player-label").textContent = t(q.type === "axis_scale" ? "quiz.scale.hint" : "quiz.hint");
    }

    const optsEl = $("quiz-options");
    if (document.activeElement && optsEl.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    optsEl.className = q.type === "axis_scale"
      ? "options-list scale-wrap no-hover"
      : q.id === 21
        ? "options-list role-chip-grid no-hover"
        : "options-list no-hover";
    optsEl.innerHTML = qzRenderOptionsHtml(q, chosen, data);
    optsEl.onpointermove = () => {
      optsEl.classList.remove("no-hover");
      optsEl.onpointermove = null;
    };

    let advancing = false;
    qsa("quiz-options", ".opt-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (advancing) return;
        advancing = true;
        qsa("quiz-options", ".opt-btn").forEach((b) => b.classList.remove("selected", "pressed"));
        btn.classList.add("selected", "pressed");
        state.answers[q.id] = q.type === "axis_scale" ? Number(btn.dataset.scale) : btn.dataset.key;
        store.saveState();
        Audio.playSelect();
        advTimer = setTimeout(() => {
          if (state.currentPage !== "page-quiz") return;
          if (state.quizStep < data.questions.length - 1) {
            state.quizStep++;
            if (data.questions[state.quizStep].isBoss) Audio.playBossAlert();
            renderQuizQuestion();
            window.scrollTo({ top: 0, behavior: "smooth" });
          } else {
            router.goToPage("page-loading");
            finishTimer = setTimeout(() => {
              if (state.currentPage !== "page-loading") return;
              state.isDemoMode = false;
              state.roleLocked = false;
              state.avatarLocked = false;
              state.avatar.hairColor = "default";
              state.avatar.outfitColor = "default";
              state.quizResult = evaluateQuizV2(state.answers, data);
              store.saveState();
              onComputeParty();
              router.goToPage("page-class-pick");
              Audio.playAwaken();
            }, data.config.defaults.quizFinishDelayMs);
          }
        }, 160);
      });
    });
    $("btn-prev-q").disabled = state.quizStep === 0;
  }

  function bindQuizEvents() {
    on("btn-start-quiz", () => {
      if (state.roleLocked) return router.showToast(t("lock.roleToast"), "lock");
      clearTimers();
      state.playerName = $("player-name-input").value.trim() || data.config.defaults.playerName;
      state.isDemoMode = false;
      state.quizStep = 0;
      state.answers = {};
      state.quizResult = null;
      state.avatar.hairColor = "default";
      state.avatar.outfitColor = "default";
      store.saveState();
      Audio.playAwaken();
      router.goToPage("page-quiz");
    });

    on("btn-quick-demo", () => {
      if (state.roleLocked) return router.showToast(t("lock.roleToast"), "lock");
      clearTimers();
      state.playerName = $("player-name-input").value.trim() || data.config.defaults.demoPlayerName || data.config.defaults.playerName;
      state.isDemoMode = true;
      state.answers = { ...data.config.quiz.demoAnswers };
      state.avatar.hairColor = "default";
      state.avatar.outfitColor = "default";
      state.quizResult = buildDemoQuizResult(data.roleOrder[0], data);
      store.saveState();
      onComputeParty();
      Audio.playAwaken();
      router.goToPage("page-result-hero");
      router.showToast(t("quiz.toast.demoLoaded"), "spark");
    });

    on("btn-choose-role", () => {
      if (state.roleLocked) return router.showToast(t("lock.roleToast"), "lock");
      state.playerName = $("player-name-input").value.trim() || data.config.defaults.playerName;
      pickedRoleId = state.quizResult?.primaryId || data.roleOrder[0];
      store.saveState();
      Audio.playClick();
      router.goToPage("page-pick-role");
    });

    on("btn-landing-continue", () => {
      Audio.playClick();
      if (state.adventureStarted) {
        onOpenBbs?.();
        $("landing-bbs-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        router.goToPage("page-result-hero");
      }
    });
    on("btn-landing-reset", () => router.resetAll());
    on("btn-landing-reset-mini", () => router.resetAll());

    on("btn-pick-back", () => {
      Audio.playClick();
      router.goToPage("page-landing");
    });

    on("btn-confirm-pick-role", () => {
      if (state.roleLocked) return router.showToast(t("lock.roleToast"), "lock");
      const roleId = data.roles[pickedRoleId] ? pickedRoleId : data.roleOrder[0];
      const ranked = [roleId, ...data.roleOrder.filter((r) => r !== roleId)];
      const scores = Object.fromEntries(ranked.map((r, i) => [r, i === 0 ? 18 : Math.max(4, 12 - i)]));
      state.isDemoMode = false;
      state.roleLocked = true;
      state.avatarLocked = false;
      state.avatar.hairColor = "default";
      state.avatar.outfitColor = "default";
      state.quizResult = {
        scores, ranked, primaryId: roleId, secondId: ranked[1], subRoleId: null,
        diff: 6, tieBreakSource: null, orderScore: 0, driveScore: 2,
        alignKey: "neutral_benevolent", isManualPick: true
      };
      store.saveState();
      onComputeParty();
      Audio.playAwaken();
      router.goToPage("page-result-hero");
      router.showToast(t("pickRole.toast.picked", { role: data.roles[roleId].name }), "awaken");
    });

    on("btn-jump-party", () => { Audio.playClick(); router.goToPage("page-party-main"); });
    on("btn-prev-q", () => {
      clearTimers();
      if (state.quizStep > 0) { state.quizStep--; Audio.playClick(); renderQuizQuestion(); }
    });
    on("btn-reset-quiz", () => { clearTimers(); state.quizStep = 0; state.answers = {}; Audio.playClick(); router.goToPage("page-landing"); });
    on("btn-retake-quiz", () => {
      clearTimers();
      if (state.roleLocked) return router.resetAll();
      state.quizStep = 0; state.answers = {}; Audio.playClick(); router.goToPage("page-landing");
    });
  }

  return { renderLandingInsignias, renderLandingPage, renderPickRolePage, renderQuizQuestion, bindQuizEvents };
}
