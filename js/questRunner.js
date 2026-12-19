// 階段 4（後段）：7 棒冒險日誌接力 2/4、合照與雙人見證 3/4、夥伴互評結算 4/4

import { $, qsa, on, esc, nowTimeStr, todayDateStr } from "./dom.js?v=20261217zu";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS, renderRoleMiniIcon } from "./insignias.js";
import { renderSpriteHtml } from "./sprites.js?v=20261217zzu";
import { t } from "./i18n.js?v=20261216ja";
import { getStageSegmentIndex, getCampaignSegCount } from "./scrollArt.js?v=20261219w";
import { getSegmentChestFlags, rollTreasureDrop, showTreasureDropModal } from "./treasures.js?v=20261219za";

export function createQuestRunnerModule(store, router, partyMod) {
  const { data, state } = store;

  const memberBadge = (m) => `${renderRoleMiniIcon(m.roles?.[0] || "bard", data.roles)}<span>${esc(m.name)}</span>`;

  function buildDemoPhotoSvg(qName) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="160" viewBox="0 0 420 160"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#183b8c"/><stop offset="100%" stop-color="#0a1c47"/></linearGradient></defs><rect width="420" height="160" fill="url(#bg)"/><rect x="6" y="6" width="408" height="148" rx="6" fill="none" stroke="#ffd84d" stroke-width="2" stroke-dasharray="6 4"/><path d="M210 18 L213 26 L221 29 L213 32 L210 40 L207 32 L199 29 L207 26 Z" fill="#ffd84d"/><text x="210" y="62" text-anchor="middle" fill="#ffd84d" font-family="sans-serif" font-size="15" font-weight="bold">${esc(t("questProof.demoPhoto.title"))}</text><text x="210" y="94" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="18" font-weight="bold">${esc(state.guildName || data.config.defaults.guildName)} × ${esc((qName || "").slice(0, 14))}</text><text x="210" y="126" text-anchor="middle" fill="#93b4e8" font-family="monospace" font-size="12">PARTY ${state.partySize} MEMBERS · TIME ${nowTimeStr()} · VERIFIED</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function initQuestMission(qid, stageIdx = null) {
    Object.assign(state, {
      activeQuestId: qid, activeStageIdx: stageIdx, activeQuestMode: "internal", activeQuestCoop: false,
      activeRandomEventId: null, activeRandomEventRolled: false,
      activeBatonIdx: 0, questChecks: {}, questPhotoData: null, questWitnesses: new Set()
    });
    if (stageIdx != null) {
      state.activeCampaignId = qid;
      if (!state.campaignProgress || typeof state.campaignProgress !== "object") state.campaignProgress = {};
      const rec = state.campaignProgress[qid] || { started: true, cleared: [] };
      rec.started = true;
      if (!Array.isArray(rec.cleared)) rec.cleared = [];
      state.campaignProgress[qid] = rec;
    }
    store.getActiveQuest().checklist.forEach((_, i) => {
      state.questChecks[i] = { status: "pending", memo: "", draft: "", submittedAt: "", verifiedBy: "", overdue: false, rescued: false };
    });
  }

  function renderAdventureLog(containerId, q) {
    const logged = q.checklist
      .map((item, idx) => ({ item, st: state.questChecks[idx], idx }))
      .filter((x) => x.st.status !== "pending");
    $(containerId).innerHTML = logged.length
      ? logged.map(({ item, st, idx }) => {
          const ok = st.status === "verified";
          return `<div class="log-entry${ok ? " verified" : ""}"><div class="log-entry-head"><span style="display:inline-flex;align-items:center;gap:5px;">${renderRoleMiniIcon(item.job, data.roles)}<b>${t("questRelay.batonNum", { n: idx + 1 })} · ${data.roles[item.job].name}</b>（${esc(store.getOwnerLabel(item.job))}）· ${st.submittedAt}</span><span style="color:var(--${ok ? "green" : "gold"});display:inline-flex;align-items:center;gap:4px;">${uiIcon(ok ? "check" : "relay", "ic-sm")} ${ok ? esc(t("questRelay.log.verified", { who: st.verifiedBy })) : t("questRelay.log.waiting")}</span></div><div>「${esc(st.memo)}」</div></div>`;
        }).join("")
      : `<div style="font-size:12px;color:var(--text-muted);padding:4px 2px;">${t("questRelay.log.empty")}</div>`;
  }

  function renderQuestRelayPage() {
    const q = store.getActiveQuest();
    if (!q) return router.goToPage("page-quest-hall");
    if (!state.partyRoster.length) partyMod.computePartyRoster();
    const rewCfg = data.config.rewards;
    const vCnt = q.checklist.filter((_, i) => state.questChecks[i].status === "verified").length;
    $("qr-relay-title").textContent = q.name;
    const sopRelay = $("qr-sop-rule");
    if (sopRelay) {
      sopRelay.style.display = q.sopRule ? "" : "none";
      sopRelay.innerHTML = q.sopRule ? `${uiIcon("bulb", "ic-sm ic-gold")}<span>${esc(q.sopRule)}</span>` : "";
    }
    $("qr-relay-progress-pill").textContent = `${vCnt} / ${q.checklist.length}`;
    $("qr-relay-progress-pill").className = "pill-badge " + (vCnt === q.checklist.length ? "green" : "gold");

    const stCls = (s) => s.status === "verified" ? "done" : s.status === "submitted" ? "waiting" : s.overdue ? "overdue" : "";
    $("qr-baton-stepper").innerHTML = q.checklist
      .map((it, i) => {
        const s = state.questChecks[i], r = data.roles[it.job];
        const dot = s.status === "verified" ? "✓" : s.status === "submitted" ? "…" : s.overdue ? "!" : `${i + 1}`;
        return `<button type="button" class="baton-node${i === state.activeBatonIdx ? " current" : ""} ${stCls(s)}" data-bidx="${i}" title="${t("questRelay.batonNum", { n: i + 1 })} ${r.name}"><span class="b-svg" style="color:${r.accent}">${INSIGNIA_SVGS[it.job].basic}</span><span class="b-dot">${dot}</span></button>`;
      })
      .join("");
    qsa("qr-baton-stepper", ".baton-node").forEach((b) =>
      b.addEventListener("click", () => { state.activeBatonIdx = Number(b.dataset.bidx); Audio.playClick(); renderQuestRelayPage(); })
    );

    const idx = state.activeBatonIdx, it = q.checklist[idx], st = state.questChecks[idx];
    const role = data.roles[it.job], nxt = q.checklist[idx + 1] || q.checklist[0], nr = data.roles[nxt.job];
    const nextRecv = idx + 1 < q.checklist.length
      ? `${nr.name}（${store.getOwnerLabel(nxt.job)}）`
      : t("questRelay.nextRecv.final", { role: nr.name, owner: store.getOwnerLabel(nxt.job) });
    const badge = st.status === "verified" ? `<span class="pill-badge green">${uiIcon("check", "ic-sm")} ${t("questRelay.badge.verified")}</span>`
      : st.status === "submitted" ? `<span class="pill-badge gold">${uiIcon("relay", "ic-sm")} ${t("questRelay.badge.submitted")}</span>`
      : `<span class="pill-badge">${uiIcon("clock", "ic-sm")} ${t("questRelay.badge.pending")}</span>`;

    const allDone = vCnt === q.checklist.length;
    const batonCur = allDone ? "" : " dq-cursor";
    const body = st.status === "pending"
      ? `<div class="memo-compose"><textarea id="active-memo-ta" class="memo-textarea" placeholder="${esc(t("questRelay.memo.ph", { role: nr.name }))}">${esc(st.draft)}</textarea><div class="memo-actions"><div style="display:flex;gap:6px;flex-wrap:wrap;"><button type="button" id="btn-fill-sample" class="btn btn-secondary btn-sm">${uiIcon("bulb", "ic-sm")} ${t("questRelay.btnFillSample")}</button>${st.overdue ? `<button type="button" id="btn-rescue-baton" class="btn btn-danger btn-sm">${uiIcon("flame", "ic-sm")} ${t("questRelay.btnRescue", { exp: rewCfg.rescueBonusExp })}</button>` : ""}</div><button type="button" id="btn-submit-baton" class="btn btn-primary btn-sm${batonCur}">${uiIcon("relay", "ic-sm")} ${t("questRelay.btnSubmitBaton")}</button></div></div>`
      : st.status === "submitted"
        ? `<div class="memo-bubble"><div style="font-size:11px;color:var(--gold);font-weight:700;margin-bottom:3px;display:flex;align-items:center;gap:5px;">${uiIcon("book", "ic-sm")} ${t("questRelay.memoLabel", { time: st.submittedAt })}</div><div>「${esc(st.memo)}」</div></div><div class="relay-verify-bar"><span>${t("questRelay.verifyPrompt", { recv: esc(nextRecv) })}</span><button type="button" id="btn-verify-baton" class="btn btn-gold btn-sm${batonCur}">${uiIcon("check", "ic-sm")} ${t("questRelay.btnVerifyBaton")}</button></div>`
        : `<div class="memo-bubble"><div style="font-size:11px;color:var(--green);font-weight:700;margin-bottom:3px;display:flex;align-items:center;gap:5px;">${uiIcon("check", "ic-sm")} ${t("questRelay.memoSaved", { time: st.submittedAt, who: esc(st.verifiedBy) })}</div><div>「${esc(st.memo)}」</div></div>`;

    const owner = state.partyRoster.find((m) => m.roles.includes(it.job)) || state.partyRoster[0];
    const spHtml = owner ? renderSpriteHtml({ ...partyMod.memberSpriteOpts(owner, 68), roleId: it.job }) : "";
    $("qr-active-baton-card").innerHTML = `<div class="active-baton-card ${stCls(st)}"><div class="baton-card-head"><div class="baton-emblem-lg" style="color:${role.accent};">${INSIGNIA_SVGS[it.job].basic}</div><div class="member-sprite-box" style="width:56px;height:60px;">${spHtml}</div><div style="flex:1;min-width:0;"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;"><span style="font-weight:800;font-size:14.5px;">#${idx + 1} ${role.name}</span><div style="display:flex;gap:4px;flex-wrap:wrap;">${st.rescued ? `<span class="pill-badge gold">${uiIcon("flame", "ic-sm")} +${rewCfg.rescueBonusExp}</span>` : ""}${badge}</div></div><div class="muted-note">${esc(store.getOwnerLabel(it.job))} → ${esc(nr.name)}</div></div></div><div style="font-size:13px;font-weight:700;">${it.text}</div>${body}</div>`;

    on("active-memo-ta", (e) => { st.draft = e.target.value; }, "input");
    on("btn-fill-sample", () => { st.draft = data.memoSamples[it.job] || t("questRelay.defaultSample"); Audio.playClick(); renderQuestRelayPage(); });
    on("btn-submit-baton", () => {
      const txt = (st.draft || "").trim();
      if (!txt) return router.showToast(t("questRelay.toast.needMemo"), "bulb");
      Object.assign(st, { memo: txt, status: "submitted", overdue: false, submittedAt: nowTimeStr() });
      Audio.playCheck(); router.showToast(t("questRelay.toast.submitted"), "relay"); renderQuestRelayPage();
    });
    on("btn-rescue-baton", () => {
      Object.assign(st, { memo: (st.draft || "").trim() || `${t("questRelay.rescuePrefix")}${data.memoSamples[it.job]}`, status: "submitted", overdue: false, rescued: true, submittedAt: nowTimeStr() });
      Audio.playBuff(); router.showToast(t("questRelay.toast.rescued", { exp: rewCfg.rescueBonusExp, gp: rewCfg.rescueBonusGp }), "flame"); renderQuestRelayPage();
    });
    on("btn-verify-baton", () => {
      st.status = "verified"; st.verifiedBy = `${nr.name}（${store.getOwnerLabel(nxt.job)}）`; Audio.playAwaken();
      const np = q.checklist.findIndex((_, i) => state.questChecks[i].status !== "verified");
      if (np !== -1) { state.activeBatonIdx = np; router.showToast(t("questRelay.toast.verifiedNext", { cur: idx + 1, next: np + 1 }), "check"); }
      else router.showToast(t("questRelay.toast.verifiedAll"), "trophy");
      renderQuestRelayPage();
    });

    renderAdventureLog("qr-log-entries", q);
    $("btn-relay-next").disabled = !allDone;
    $("btn-relay-next").classList.toggle("dq-cursor", allDone);
    $("qr-relay-hint").textContent = allDone ? t("questRelay.hint.allDone") : t("questRelay.hint.remaining", { rem: q.checklist.length - vCnt });
  }

  function renderQuestProofPage() {
    const q = store.getActiveQuest();
    if (!q) return router.goToPage("page-quest-hall");
    const minW = data.config.rewards.minWitnessCount;
    $("qr-photo-preview").innerHTML = state.questPhotoData ? `<img src="${state.questPhotoData}" alt="${esc(t("questProof.photoLabel"))}" />` : t("questProof.photoEmpty");
    const wc = state.questWitnesses.size;
    $("qr-witness-count").textContent = t("questProof.witnessCount", { cur: wc, min: minW });
    $("qr-witness-count").className = "pill-badge " + (wc >= minW ? "green" : "gold");
    $("qr-witness-pills").innerHTML = state.partyRoster
      .map((m) => {
        const ok = state.questWitnesses.has(m.name);
        return `<button type="button" class="witness-btn${ok ? " confirmed" : ""}" data-member="${esc(m.name)}" style="display:inline-flex;align-items:center;gap:5px;">${uiIcon(ok ? "check" : "witness", "ic-sm")} ${memberBadge(m)}</button>`;
      })
      .join("");
    qsa("qr-witness-pills", ".witness-btn").forEach((b) =>
      b.addEventListener("click", () => {
        const nm = b.dataset.member;
        state.questWitnesses[state.questWitnesses.has(nm) ? "delete" : "add"](nm);
        Audio.playSelect();
        renderQuestProofPage();
      })
    );
    renderAdventureLog("qp-log-review", q);
    const miss = [!state.questPhotoData ? t("questProof.missPhoto") : "", wc < minW ? t("questProof.missWitness", { cur: wc, min: minW }) : ""].filter(Boolean);
    $("qr-gate-status").innerHTML = miss.length ? t("questProof.gateMissing", { items: miss.join(" ｜ ") }) : `<span style="color:var(--green);font-weight:800;">${t("questProof.gateReady")}</span>`;
    $("btn-complete-quest").disabled = Boolean(miss.length);
    $("btn-demo-photo").classList.toggle("dq-cursor", !state.questPhotoData);
    $("btn-complete-quest").classList.toggle("dq-cursor", !miss.length);
  }

  function renderQuestPeerPage() {
    const q = store.getActiveQuest();
    if (!q) return router.goToPage("page-quest-hall");
    const rew = store.calcQuestReward(q);
    const defRate = data.config.defaults.defaultPeerRating;
    $("peer-reward-banner").innerHTML = `<div><b>${t("questPeer.banner.quest")}</b>${esc(q.name)}</div><div><b>${t("questPeer.banner.exp")}</b><span style="color:var(--gold);font-weight:800;">+${rew.total} EXP</span>${state.activeQuestCoop ? t("questPeer.banner.coop", { pct: Math.round(data.config.rewards.coopBonusRate * 100) }) : ""}${rew.eventBonus > 0 ? t("questPeer.banner.event", { pct: Math.round(rew.eventBonusRate * 100), exp: rew.eventBonus }) : ""}${rew.treasureBonus > 0 ? t("questPeer.banner.treasure", { pct: Math.round(rew.treasureBonusRate * 100), exp: rew.treasureBonus }) : ""}</div><div><b>${t("questPeer.banner.roleExp")}</b><span style="color:var(--cyan);font-weight:800;">+${rew.roleExp} EXP</span></div>`;
    $("peer-list").innerHTML = state.partyRoster
      .filter((m) => !m.isPlayer)
      .map((m) => {
        const sc = (state.peerRatings[m.name] ||= defRate);
        const msg = (state.peerMessages ||= {})[m.name] || "";
        const stars = [1, 2, 3, 4, 5].map((n) => `<button type="button" data-name="${esc(m.name)}" data-val="${n}" aria-label="${t("questPeer.starAria", { n })}">${uiIcon(n <= sc ? "star" : "star_empty")}</button>`).join("");
        return `<div class="peer-row"><div class="peer-row-top"><div><b style="display:inline-flex;align-items:center;gap:6px;">${memberBadge(m)}</b><div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${m.fullTitle}</div></div><div class="star-group">${stars}</div></div><input type="text" class="peer-msg-input" data-msg-name="${esc(m.name)}" maxlength="80" value="${esc(msg)}" placeholder="${esc(t("questPeer.msgPh"))}" /></div>`;
      })
      .join("");
    qsa("peer-list", "button").forEach((b) =>
      b.addEventListener("click", () => { state.peerRatings[b.dataset.name] = Number(b.dataset.val); Audio.playClick(); renderQuestPeerPage(); })
    );
    qsa("peer-list", ".peer-msg-input").forEach((inp) =>
      inp.addEventListener("input", () => { (state.peerMessages ||= {})[inp.dataset.msgName] = inp.value; })
    );
  }

  function bindQuestRunnerEvents() {
    on("btn-sim-overdue", () => {
      const st = state.questChecks[state.activeBatonIdx];
      if (!st || st.status !== "pending") return router.showToast(t("questRelay.toast.overdueNotPending"), "alert");
      st.overdue = true; Audio.playBossAlert();
      router.showToast(t("questRelay.toast.overdueTriggered", { exp: data.config.rewards.rescueBonusExp }), "flame");
      renderQuestRelayPage();
    });
    on("btn-auto-relay", () => {
      const q = store.getActiveQuest();
      q.checklist.forEach((it, i) => {
        const nxt = q.checklist[i + 1] || q.checklist[0], c = state.questChecks[i];
        Object.assign(c, { memo: c.memo || c.draft || data.memoSamples[it.job], status: "verified", overdue: false, submittedAt: c.submittedAt || nowTimeStr(), verifiedBy: `${data.roles[nxt.job].name}（${store.getOwnerLabel(nxt.job)}）` });
      });
      state.activeBatonIdx = q.checklist.length - 1; Audio.playAwaken();
      router.showToast(t("questRelay.toast.autoRelayDone"), "check");
      renderQuestRelayPage();
    });
    on("btn-relay-prev", () => { Audio.playClick(); router.goToPage("page-quest-setup"); });
    on("btn-relay-next", () => { Audio.playClick(); router.goToPage("page-quest-proof"); });
    on("qr-photo-input", (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        const im = new Image();
        im.onload = () => {
          const maxW = 480, sc = im.width > maxW ? maxW / im.width : 1;
          const cv = document.createElement("canvas");
          cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          state.questPhotoData = cv.toDataURL("image/jpeg", 0.72);
          Audio.playCheck(); router.showToast(t("questProof.toast.uploaded"), "camera"); renderQuestProofPage();
        };
        im.onerror = () => { state.questPhotoData = rd.result; Audio.playCheck(); router.showToast(t("questProof.toast.uploaded"), "camera"); renderQuestProofPage(); };
        im.src = rd.result;
      };
      rd.readAsDataURL(f);
    }, "change");
    on("btn-demo-photo", () => { state.questPhotoData = buildDemoPhotoSvg(store.getActiveQuest()?.name); Audio.playCheck(); router.showToast(t("questProof.toast.demoPhoto"), "camera"); renderQuestProofPage(); });
    on("btn-proof-prev", () => { Audio.playClick(); router.goToPage("page-quest-relay"); });
    on("btn-complete-quest", () => { Audio.playAwaken(); router.goToPage("page-quest-peer"); });
    on("btn-peer-prev", () => { Audio.playClick(); router.goToPage("page-quest-proof"); });
    on("btn-confirm-peer", () => {
      const q = store.getActiveQuest(), rew = store.calcQuestReward(q), oldLv = store.getLevelInfo().lv;
      state.guildExp += rew.total; state.roleExp += rew.roleExp; state.guildGp += rew.earnedGp;
      state.clearedQuests[q.id] = (state.clearedQuests[q.id] || 0) + 1;
      state.questHistory.unshift({
        id: q.id, code: q.code, name: q.name, realName: q.realName || "",
        date: todayDateStr(), exp: rew.total, gp: rew.earnedGp,
        mode: state.activeQuestMode, photo: state.questPhotoData || null
      });
      if (state.questHistory.length > 30) state.questHistory.length = 30;
      const isStage = Boolean(q.parentQuestId && q.stageIdx != null);
      let campAllCleared = false, epilogueJustUnlocked = false, epilogueName = "", chestDrop = null;
      if (isStage) {
        if (!state.campaignProgress || typeof state.campaignProgress !== "object") state.campaignProgress = {};
        const rec = state.campaignProgress[q.parentQuestId] || { started: true, cleared: [] };
        rec.started = true;
        if (!Array.isArray(rec.openedChests)) rec.openedChests = [];
        const prevSet = new Set(Array.isArray(rec.cleared) ? rec.cleared : []);
        const set = new Set(prevSet);
        set.add(q.stageIdx);
        rec.cleared = [...set].sort((a, b) => a - b);
        const camp = data.campaigns?.[q.parentQuestId];
        const segIdx = getStageSegmentIndex(camp, q.stageIdx);
        const chestFlags = getSegmentChestFlags(q.parentQuestId, state, getCampaignSegCount(camp));
        if (chestFlags[segIdx] && !rec.openedChests.includes(segIdx)) {
          rec.openedChests.push(segIdx);
          chestDrop = rollTreasureDrop(data, state, { hasChest: true });
        }
        state.campaignProgress[q.parentQuestId] = rec;
        state.activeCampaignId = q.parentQuestId;
        if (camp) {
          const mainIdx = camp.stages.map((s, i) => (s.isEpilogue ? -1 : i)).filter((i) => i >= 0);
          const hasEpi = mainIdx.length < camp.stages.length;
          const wasMain = mainIdx.every((i) => prevSet.has(i));
          const nowMain = mainIdx.every((i) => set.has(i));
          if (nowMain && !wasMain) {
            state.clearedQuests[q.parentQuestId] = (state.clearedQuests[q.parentQuestId] || 0) + 1;
            if (hasEpi) { epilogueJustUnlocked = true; epilogueName = camp.epilogueName || "凱旋記"; }
          }
          if (rec.cleared.length >= camp.stages.length) campAllCleared = true;
        }
      } else {
        chestDrop = rollTreasureDrop(data, state, { hasChest: false, standaloneRate: 0.3 });
      }
      const mates = state.partyRoster.filter((m) => !m.isPlayer);
      state.memberStars ||= {}; state.memberFeedbacks ||= {};
      mates.forEach((m) => {
        const sc = Number(state.peerRatings[m.name] || data.config.defaults.defaultPeerRating);
        state.memberStars[m.name] = (state.memberStars[m.name] || 0) + sc;
        const note = String((state.peerMessages || {})[m.name] || "").trim().slice(0, 80);
        if (note) { (state.memberFeedbacks[m.name] ||= []).unshift({ from: state.playerName, stars: sc, text: note, date: todayDateStr() }); state.memberFeedbacks[m.name].length = Math.min(state.memberFeedbacks[m.name].length, 8); }
      });
      state.receivedStars = (state.receivedStars || 0) + mates.reduce((acc) => acc + (Math.random() < 0.7 ? 5 : 4), 0);
      state.peerMessages = {};
      state.activeQuestId = null; state.activeStageIdx = null;
      const newLv = store.getLevelInfo().lv;
      store.saveState();
      const cs = chestDrop ? ` ｜ ${chestDrop.isNew ? t("treasure.toast.new", { name: chestDrop.item.name, pct: Math.round(chestDrop.item.expBonusRate * 100) }) : t("treasure.toast.dup", { name: chestDrop.item.name, gp: chestDrop.dupGp })}` : "";
      const p = { guild: state.guildName, epilogue: epilogueName, lv: newLv, stage: q.tag, exp: rew.total, roleExp: rew.roleExp, gp: rew.earnedGp };
      if (epilogueJustUnlocked) { Audio.playLevelUp(); router.showToast(t("campaign.toast.epilogueUnlocked", p) + cs, "crown"); }
      else if (newLv > oldLv) { Audio.playLevelUp(); router.showToast(t("questPeer.toast.levelUp", p) + cs, "crown"); state.questFilter = `lv${Math.min(3, newLv)}`; }
      else if (campAllCleared) { Audio.playLevelUp(); router.showToast(t("campaign.toast.allCleared", p) + cs, "crown"); }
      else if (isStage) { Audio.playAwaken(); router.showToast(t("campaign.toast.stageCleared", p) + cs, "trophy"); }
      else { Audio.playAwaken(); router.showToast(t("questPeer.toast.cleared", p) + cs, "trophy"); }
      router.goToPage(isStage ? "page-campaign-map" : "page-quest-hall");
      if (chestDrop) showTreasureDropModal(chestDrop, data, state.ownedTreasures);
    });
  }

  return { initQuestMission, renderQuestRelayPage, renderQuestProofPage, renderQuestPeerPage, bindQuestRunnerEvents };
}
