// 階段 1：首頁純向量兵科章、10 題舒壓覺醒測驗與適性／陣營演算法

import { $, qsa, on } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { t } from "./i18n.js?v=20261216ja";

export function evaluateQuiz(answersMap, data) {
  const { roleOrder, questions, config } = data;
  const scores = Object.fromEntries(roleOrder.map((r) => [r, 0]));
  let orderScore = 0, driveScore = 0, q9Role = null, q10Role = null;

  questions.forEach((q) => {
    const opt = q.options.find((o) => o.key === answersMap[q.id]);
    if (!opt) return;
    scores[opt.role] += q.weight;
    orderScore += opt.order;
    driveScore += opt.drive;
    if (q.id === 9) q9Role = opt.role;
    if (q.id === 10) q10Role = opt.role;
  });

  const ranked = [...roleOrder].sort(
    (a, b) =>
      scores[b] - scores[a] ||
      (a === q10Role ? -1 : b === q10Role ? 1 : a === q9Role ? -1 : b === q9Role ? 1 : roleOrder.indexOf(a) - roleOrder.indexOf(b))
  );

  const [primaryId, secondId] = ranked;
  const diff = scores[primaryId] - scores[secondId];
  const tieBreakSource =
    diff === 0 && scores[primaryId] > 0
      ? primaryId === q10Role ? "q10" : primaryId === q9Role ? "q9" : "default"
      : null;
  const subRoleId = diff <= config.quiz.subRoleMaxDiff && scores[secondId] > 0 ? secondId : null;

  const th = config.quiz.alignmentAxisThreshold;
  const col = orderScore <= -th ? "lawful" : orderScore >= th ? "chaotic" : "neutral";
  const row = driveScore >= th ? "benevolent" : driveScore <= -th ? "maverick" : "pragmatic";
  return {
    scores, ranked, primaryId, secondId, subRoleId, diff,
    tieBreakSource, orderScore, driveScore, alignKey: `${col}_${row}`
  };
}

export function createQuizModule(store, router, onComputeParty) {
  const { data, state } = store;
  let pickedRoleId = data.roleOrder[0];

  function renderLandingPage() {
    renderLandingInsignias();
    const locked = Boolean(state.roleLocked && state.quizResult && !state.isDemoMode);
    if ($("landing-input-group")) $("landing-input-group").style.display = locked ? "none" : "";
    if ($("landing-cta-row")) $("landing-cta-row").style.display = locked ? "none" : "";
    if ($("player-name-input")) {
      $("player-name-input").disabled = locked;
      if (locked) $("player-name-input").value = state.playerName;
    }
    if ($("btn-start-quiz")) $("btn-start-quiz").disabled = locked;
    if ($("btn-choose-role")) $("btn-choose-role").disabled = locked;
    if ($("btn-quick-demo")) $("btn-quick-demo").style.display = locked ? "none" : "";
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
          $("landing-hero-role").textContent = `${r.name} · Lv.${roleLv.lv} ${roleLv.title}`;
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
        return `<button type="button" class="pick-role-card${act}" data-role="${rid}"><span class="pick-role-emblem" style="color:${r.accent}">${INSIGNIA_SVGS[rid].basic}</span><span class="pick-role-body"><span class="pick-role-head"><span class="pick-role-name">${r.name}</span><span class="pick-role-sop">${r.sopRole}</span></span><span class="pick-role-desc">${r.summary}</span></span></button>`;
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
        return `<div class="insignia-mini" style="color:${r.accent}"><div class="landing-insignia-only">${INSIGNIA_SVGS[rid].basic}</div><span class="nm">${r.name}</span></div>`;
      })
      .join("");
  }

  function renderQuizQuestion() {
    const q = data.questions[state.quizStep];
    const chosen = state.answers[q.id];
    $("quiz-window").classList.toggle("boss-mode", q.isBoss);
    $("quiz-counter").textContent = `${String(q.id).padStart(2, "0")} / ${data.questions.length}`;
    $("quiz-weight-badge").textContent = t(
      q.isBoss ? "quiz.weightBadge.boss" : "quiz.weightBadge.normal",
      { weight: q.weight }
    );
    $("quiz-weight-badge").className = "weight-badge" + (q.isBoss ? " boss" : "");
    $("quiz-progress-segs").innerHTML = data.questions
      .map((it, i) => `<div class="prog-seg${it.isBoss ? " boss-seg" : ""}${i < state.quizStep ? " done" : i === state.quizStep ? " current" : ""}"></div>`)
      .join("");
    $("quiz-tag").textContent = q.tag;
    $("quiz-q-title").textContent = `Q${q.id}. ${q.title}`;
    $("quiz-q-scenario").textContent = q.scenario;
    const optsEl = $("quiz-options");
    if (document.activeElement && optsEl.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    optsEl.classList.add("no-hover");
    optsEl.innerHTML = q.options
      .map((o) => `<button type="button" class="opt-btn${chosen === o.key ? " selected" : ""}" data-key="${o.key}"><span class="opt-key">${o.key}</span><span>${o.text}</span></button>`)
      .join("");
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
        state.answers[q.id] = btn.dataset.key;
        store.saveState();
        Audio.playSelect();
        setTimeout(() => {
          if (state.quizStep < data.questions.length - 1) {
            state.quizStep++;
            if (data.questions[state.quizStep].isBoss) Audio.playBossAlert();
            renderQuizQuestion();
            window.scrollTo({ top: 0, behavior: "smooth" });
          } else {
            router.goToPage("page-loading");
            setTimeout(() => {
              state.isDemoMode = false;
              state.roleLocked = true;
              state.avatarLocked = false;
              state.avatar.hairColor = "default";
              state.avatar.outfitColor = "default";
              state.quizResult = evaluateQuiz(state.answers, data);
              store.saveState();
              onComputeParty();
              router.goToPage("page-result-hero");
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
      state.playerName = $("player-name-input").value.trim() || data.config.defaults.playerName;
      state.isDemoMode = false;
      state.quizStep = 0;
      state.answers = {};
      state.avatar.hairColor = "default";
      state.avatar.outfitColor = "default";
      store.saveState();
      Audio.playAwaken();
      router.goToPage("page-quiz");
    });

    on("btn-quick-demo", () => {
      if (state.roleLocked) return router.showToast(t("lock.roleToast"), "lock");
      state.playerName = $("player-name-input").value.trim() || data.config.defaults.demoPlayerName || data.config.defaults.playerName;
      state.isDemoMode = true;
      state.answers = { ...data.config.quiz.demoAnswers };
      state.avatar.hairColor = "default";
      state.avatar.outfitColor = "default";
      const demoRole = data.roleOrder[0];
      const ranked = [demoRole, ...data.roleOrder.filter((r) => r !== demoRole)];
      const scores = Object.fromEntries(ranked.map((r, i) => [r, Math.max(2, 16 - i * 2)]));
      state.quizResult = {
        scores, ranked, primaryId: demoRole, secondId: ranked[1], subRoleId: null,
        diff: 4, tieBreakSource: null, orderScore: 0, driveScore: 2, alignKey: "neutral_benevolent"
      };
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
      router.goToPage(state.adventureStarted ? "page-quest-hall" : "page-result-hero");
    });
    on("btn-landing-reset", () => router.resetAll());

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
      if (state.quizStep > 0) { state.quizStep--; Audio.playClick(); renderQuizQuestion(); }
    });
    on("btn-reset-quiz", () => { state.quizStep = 0; state.answers = {}; Audio.playClick(); router.goToPage("page-landing"); });
    on("btn-retake-quiz", () => {
      if (state.roleLocked) return router.resetAll();
      state.quizStep = 0; state.answers = {}; Audio.playClick(); router.goToPage("page-landing");
    });
  }

  return { renderLandingInsignias, renderLandingPage, renderPickRolePage, renderQuizQuestion, bindQuizEvents };
}
