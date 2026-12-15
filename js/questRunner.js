// 階段 4（後段）：7 棒冒險日誌接力 2/4、合照與雙人見證 3/4、夥伴互評結算 4/4

import { $, qsa, on, esc, nowTimeStr } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS, renderRoleMiniIcon } from "./insignias.js";
import { renderSpriteHtml } from "./sprites.js?v=20261215c";

export function createQuestRunnerModule(store, router, partyMod) {
  const { data, state } = store;

  const memberBadge = (m) => `${renderRoleMiniIcon(m.roles?.[0] || "bard", data.roles)}<span>${esc(m.name)}</span>`;

  function buildDemoPhotoSvg(qName) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="160" viewBox="0 0 420 160"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#183b8c"/><stop offset="100%" stop-color="#0a1c47"/></linearGradient></defs><rect width="420" height="160" fill="url(#bg)"/><rect x="6" y="6" width="408" height="148" rx="6" fill="none" stroke="#ffd84d" stroke-width="2" stroke-dasharray="6 4"/><path d="M210 18 L213 26 L221 29 L213 32 L210 40 L207 32 L199 29 L207 26 Z" fill="#ffd84d"/><text x="210" y="62" text-anchor="middle" fill="#ffd84d" font-family="sans-serif" font-size="15" font-weight="bold">全員大合照（認證存檔）</text><text x="210" y="94" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="18" font-weight="bold">${esc(state.guildName || data.config.defaults.guildName)} × ${esc((qName || "公會副本").slice(0, 14))}</text><text x="210" y="126" text-anchor="middle" fill="#93b4e8" font-family="monospace" font-size="12">PARTY ${state.partySize} MEMBERS · TIME ${nowTimeStr()} · VERIFIED</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function initQuestMission(qid) {
    Object.assign(state, {
      activeQuestId: qid, activeQuestMode: "internal", activeQuestCoop: false,
      activeBatonIdx: 0, questChecks: {}, questPhotoData: null, questWitnesses: new Set()
    });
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
          return `<div class="log-entry${ok ? " verified" : ""}"><div class="log-entry-head"><span style="display:inline-flex;align-items:center;gap:5px;">${renderRoleMiniIcon(item.job, data.roles)}<b>第 ${idx + 1} 棒 · ${data.roles[item.job].name}</b>（${esc(store.getOwnerLabel(item.job))}）· ${st.submittedAt}</span><span style="color:var(--${ok ? "green" : "gold"});display:inline-flex;align-items:center;gap:4px;">${uiIcon(ok ? "check" : "relay", "ic-sm")} ${ok ? `${esc(st.verifiedBy)} 已驗收` : "等待下一棒驗收"}</span></div><div>「${esc(st.memo)}」</div></div>`;
        }).join("")
      : `<div style="font-size:12px;color:var(--text-muted);padding:4px 2px;">冒險日誌尚無紀錄——完成上方第一棒並留一段話給下一棒，日誌就會開始寫下你們的故事</div>`;
  }

  function renderQuestRelayPage() {
    const q = store.getActiveQuest();
    if (!q) return router.goToPage("page-quest-hall");
    if (!state.partyRoster.length) partyMod.computePartyRoster();
    const rewCfg = data.config.rewards;
    const vCnt = q.checklist.filter((_, i) => state.questChecks[i].status === "verified").length;
    $("qr-relay-title").textContent = q.name;
    $("qr-relay-progress-pill").textContent = `${vCnt} / ${q.checklist.length}`;
    $("qr-relay-progress-pill").className = "pill-badge " + (vCnt === q.checklist.length ? "green" : "gold");

    const stCls = (s) => s.status === "verified" ? "done" : s.status === "submitted" ? "waiting" : s.overdue ? "overdue" : "";
    $("qr-baton-stepper").innerHTML = q.checklist
      .map((it, i) => {
        const s = state.questChecks[i], r = data.roles[it.job];
        const dot = s.status === "verified" ? "✓" : s.status === "submitted" ? "…" : s.overdue ? "!" : `${i + 1}`;
        return `<button type="button" class="baton-node${i === state.activeBatonIdx ? " current" : ""} ${stCls(s)}" data-bidx="${i}" title="第 ${i + 1} 棒 ${r.name}"><span class="b-svg" style="color:${r.accent}">${INSIGNIA_SVGS[it.job].basic}</span><span class="b-dot">${dot}</span></button>`;
      })
      .join("");
    qsa("qr-baton-stepper", ".baton-node").forEach((b) =>
      b.addEventListener("click", () => { state.activeBatonIdx = Number(b.dataset.bidx); Audio.playClick(); renderQuestRelayPage(); })
    );

    const idx = state.activeBatonIdx, it = q.checklist[idx], st = state.questChecks[idx];
    const role = data.roles[it.job], nxt = q.checklist[idx + 1] || q.checklist[0], nr = data.roles[nxt.job];
    const nextRecv = idx + 1 < q.checklist.length
      ? `${nr.name}（${store.getOwnerLabel(nxt.job)}）`
      : `全隊總結驗收（${nr.name} ${store.getOwnerLabel(nxt.job)}）`;
    const badge = st.status === "verified" ? `<span class="pill-badge green">${uiIcon("check", "ic-sm")} 已接力驗收</span>`
      : st.status === "submitted" ? `<span class="pill-badge gold">${uiIcon("relay", "ic-sm")} 待下游驗收</span>`
      : `<span class="pill-badge">${uiIcon("clock", "ic-sm")} 待寫日誌交棒</span>`;

    const allDone = vCnt === q.checklist.length;
    const batonCur = allDone ? "" : " dq-cursor";
    const body = st.status === "pending"
      ? `<div class="memo-compose"><textarea id="active-memo-ta" class="memo-textarea" placeholder="寫一段冒險日誌 Memo 給下一棒【${nr.name}】（例如已訂好店名、連結、注意事項或暖心打氣）...">${esc(st.draft)}</textarea><div class="memo-actions"><div style="display:flex;gap:6px;flex-wrap:wrap;"><button type="button" id="btn-fill-sample" class="btn btn-secondary btn-sm">${uiIcon("bulb", "ic-sm")} 套用範例留言</button>${st.overdue ? `<button type="button" id="btn-rescue-baton" class="btn btn-danger btn-sm">${uiIcon("flame", "ic-sm")} 緊急委託救火代打（+${rewCfg.rescueBonusExp} EXP）</button>` : ""}</div><button type="button" id="btn-submit-baton" class="btn btn-primary btn-sm${batonCur}">${uiIcon("relay", "ic-sm")} 寫入冒險日誌並交棒</button></div></div>`
      : st.status === "submitted"
        ? `<div class="memo-bubble"><div style="font-size:11px;color:var(--gold);font-weight:700;margin-bottom:3px;display:flex;align-items:center;gap:5px;">${uiIcon("book", "ic-sm")} 冒險日誌留言（${st.submittedAt}）：</div><div>「${esc(st.memo)}」</div></div><div class="relay-verify-bar"><span>等待下一棒 <b>${esc(nextRecv)}</b> 確認收到交棒</span><button type="button" id="btn-verify-baton" class="btn btn-gold btn-sm${batonCur}">${uiIcon("check", "ic-sm")} 確認收到！接下接力棒</button></div>`
        : `<div class="memo-bubble"><div style="font-size:11px;color:var(--green);font-weight:700;margin-bottom:3px;display:flex;align-items:center;gap:5px;">${uiIcon("check", "ic-sm")} 冒險日誌已存檔（${st.submittedAt}｜由 ${esc(st.verifiedBy)} 接力驗收）：</div><div>「${esc(st.memo)}」</div></div>`;

    const owner = state.partyRoster.find((m) => m.roles.includes(it.job)) || state.partyRoster[0];
    const spHtml = owner ? renderSpriteHtml({ ...partyMod.memberSpriteOpts(owner, 68), roleId: it.job }) : "";
    $("qr-active-baton-card").innerHTML = `<div class="active-baton-card ${stCls(st)}"><div class="baton-card-head"><div class="baton-emblem-lg" style="color:${role.accent};">${INSIGNIA_SVGS[it.job].basic}</div><div class="member-sprite-box" style="width:56px;height:60px;">${spHtml}</div><div style="flex:1;min-width:0;"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;"><span style="font-weight:800;font-size:14.5px;">#${idx + 1} ${role.name}</span><div style="display:flex;gap:4px;flex-wrap:wrap;">${st.rescued ? `<span class="pill-badge gold">${uiIcon("flame", "ic-sm")} +${rewCfg.rescueBonusExp}</span>` : ""}${badge}</div></div><div class="muted-note">${esc(store.getOwnerLabel(it.job))} → ${esc(nr.name)}</div></div></div><div style="font-size:13px;font-weight:700;">${it.text}</div>${body}</div>`;

    on("active-memo-ta", (e) => { st.draft = e.target.value; }, "input");
    on("btn-fill-sample", () => { st.draft = data.memoSamples[it.job] || "任務已完成，交給下一棒夥伴囉！"; Audio.playClick(); renderQuestRelayPage(); });
    on("btn-submit-baton", () => {
      const txt = (st.draft || "").trim();
      if (!txt) return router.showToast("請先留下一句話給下一棒（或按「套用範例留言」快速填入）", "bulb");
      Object.assign(st, { memo: txt, status: "submitted", overdue: false, submittedAt: nowTimeStr() });
      Audio.playCheck(); router.showToast("已寫入冒險日誌！請下一棒夥伴點擊「確認收到」驗收", "relay"); renderQuestRelayPage();
    });
    on("btn-rescue-baton", () => {
      Object.assign(st, { memo: (st.draft || "").trim() || `緊急救火代打完成！${data.memoSamples[it.job]}`, status: "submitted", overdue: false, rescued: true, submittedAt: nowTimeStr() });
      Audio.playBuff(); router.showToast(`救火代打已寫入日誌！驗收後可領 +${rewCfg.rescueBonusExp} EXP 與 +${rewCfg.rescueBonusGp} GP`, "flame"); renderQuestRelayPage();
    });
    on("btn-verify-baton", () => {
      st.status = "verified"; st.verifiedBy = `${nr.name}（${store.getOwnerLabel(nxt.job)}）`; Audio.playAwaken();
      const np = q.checklist.findIndex((_, i) => state.questChecks[i].status !== "verified");
      if (np !== -1) { state.activeBatonIdx = np; router.showToast(`第 ${idx + 1} 棒接力驗收完成！自動前往第 ${np + 1} 棒`, "check"); }
      else router.showToast("全部 7 棒接力驗收完成！可前往下一步合照與雙人見證", "trophy");
      renderQuestRelayPage();
    });

    renderAdventureLog("qr-log-entries", q);
    $("btn-relay-next").disabled = !allDone;
    $("btn-relay-next").classList.toggle("dq-cursor", allDone);
    $("qr-relay-hint").textContent = allDone ? "全部 7 棒已接力驗收，可前往下一步！" : `尚有 ${q.checklist.length - vCnt} 棒待交棒或驗收`;
  }

  function renderQuestProofPage() {
    const q = store.getActiveQuest();
    if (!q) return router.goToPage("page-quest-hall");
    const minW = data.config.rewards.minWitnessCount;
    $("qr-photo-preview").innerHTML = state.questPhotoData ? `<img src="${state.questPhotoData}" alt="活動大合照" />` : "尚未上傳活動合照（上傳後解鎖結算）";
    const wc = state.questWitnesses.size;
    $("qr-witness-count").textContent = `${wc} / ${minW} 人已見證`;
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
    const miss = [!state.questPhotoData ? "現場大合照" : "", wc < minW ? `雙人見證 ${wc}/${minW}` : ""].filter(Boolean);
    $("qr-gate-status").innerHTML = miss.length ? `尚缺：${miss.join(" ｜ ")}` : `<span style="color:var(--green);font-weight:800;">雙重認證達成！可進入夥伴互評結算</span>`;
    $("btn-complete-quest").disabled = Boolean(miss.length);
    $("btn-demo-photo").classList.toggle("dq-cursor", !state.questPhotoData);
    $("btn-complete-quest").classList.toggle("dq-cursor", !miss.length);
  }

  function renderQuestPeerPage() {
    const q = store.getActiveQuest();
    if (!q) return router.goToPage("page-quest-hall");
    const rew = store.calcQuestReward(q);
    const defRate = data.config.defaults.defaultPeerRating;
    $("peer-reward-banner").innerHTML = `<div><b>通關副本：</b>${esc(q.name)}</div><div><b>公會經驗結算：</b><span style="color:var(--gold);font-weight:800;">+${rew.total} EXP</span>${state.activeQuestCoop ? `（含同級公會合作 +${Math.round(data.config.rewards.coopBonusRate * 100)}%）` : ""}</div>`;
    $("peer-list").innerHTML = state.partyRoster
      .filter((m) => !m.isPlayer)
      .map((m) => {
        const sc = (state.peerRatings[m.name] ||= defRate);
        const stars = [1, 2, 3, 4, 5].map((n) => `<button type="button" data-name="${esc(m.name)}" data-val="${n}" aria-label="${n} 星">${uiIcon(n <= sc ? "star" : "star_empty")}</button>`).join("");
        return `<div class="peer-row"><div><b style="display:inline-flex;align-items:center;gap:6px;">${memberBadge(m)}</b><div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${m.fullTitle}</div></div><div class="star-group">${stars}</div></div>`;
      })
      .join("");
    qsa("peer-list", "button").forEach((b) =>
      b.addEventListener("click", () => { state.peerRatings[b.dataset.name] = Number(b.dataset.val); Audio.playClick(); renderQuestPeerPage(); })
    );
  }

  function bindQuestRunnerEvents() {
    on("btn-sim-overdue", () => {
      const st = state.questChecks[state.activeBatonIdx];
      if (!st || st.status !== "pending") return router.showToast("目前這一棒已非待辦狀態，請切到待交棒的棒次再模擬逾期", "alert");
      st.overdue = true; Audio.playBossAlert();
      router.showToast(`本棒已觸發逾期紅燈！發布「緊急委託」救火懸賞（+${data.config.rewards.rescueBonusExp} EXP）`, "flame");
      renderQuestRelayPage();
    });
    on("btn-cast-buff", () => {
      Audio.playBuff();
      router.showToast(data.roles[state.quizResult?.primaryId || "bard"].buffSkillText, "spark");
    });
    on("btn-auto-relay", () => {
      const q = store.getActiveQuest();
      q.checklist.forEach((it, i) => {
        const nxt = q.checklist[i + 1] || q.checklist[0], c = state.questChecks[i];
        Object.assign(c, { memo: c.memo || c.draft || data.memoSamples[it.job], status: "verified", overdue: false, submittedAt: c.submittedAt || nowTimeStr(), verifiedBy: `${data.roles[nxt.job].name}（${store.getOwnerLabel(nxt.job)}）` });
      });
      state.activeBatonIdx = q.checklist.length - 1; Audio.playAwaken();
      router.showToast("已示範跑完 7 棒接力與冒險日誌！請點「下一步」進入合照見證", "check");
      renderQuestRelayPage();
    });
    on("btn-relay-prev", () => { Audio.playClick(); router.goToPage("page-quest-setup"); });
    on("btn-relay-next", () => { Audio.playClick(); router.goToPage("page-quest-proof"); });
    on("qr-photo-input", (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { state.questPhotoData = rd.result; Audio.playCheck(); router.showToast("現場大合照已上傳存檔！", "camera"); renderQuestProofPage(); };
      rd.readAsDataURL(f);
    }, "change");
    on("btn-demo-photo", () => { state.questPhotoData = buildDemoPhotoSvg(store.getActiveQuest()?.name); Audio.playCheck(); router.showToast("已代入示範全員大合照！", "camera"); renderQuestProofPage(); });
    on("btn-proof-prev", () => { Audio.playClick(); router.goToPage("page-quest-relay"); });
    on("btn-complete-quest", () => { Audio.playAwaken(); router.goToPage("page-quest-peer"); });
    on("btn-peer-prev", () => { Audio.playClick(); router.goToPage("page-quest-proof"); });
    on("btn-confirm-peer", () => {
      const q = store.getActiveQuest(), rew = store.calcQuestReward(q), oldLv = store.getLevelInfo().lv;
      state.guildExp += rew.total; state.guildGp += rew.earnedGp;
      state.clearedQuests[q.id] = (state.clearedQuests[q.id] || 0) + 1;
      state.activeQuestId = null;
      const newLv = store.getLevelInfo().lv;
      store.saveState();
      if (newLv > oldLv) {
        Audio.playLevelUp();
        router.showToast(`LEVEL UP！【${state.guildName}】晉升為 Lv.${newLv}！解鎖全新副本階梯（+${rew.total} EXP / +${rew.earnedGp} GP）`, "crown");
        state.questFilter = `lv${newLv}`;
      } else {
        Audio.playAwaken();
        router.showToast(`【${state.guildName}】副本結算完成！獲得 +${rew.total} EXP 與 +${rew.earnedGp} GP`, "trophy");
      }
      router.goToPage("page-quest-hall");
    });
  }

  return { initQuestMission, renderQuestRelayPage, renderQuestProofPage, renderQuestPeerPage, bindQuestRunnerEvents };
}
