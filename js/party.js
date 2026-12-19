// 階段 3：4～8 人動態編隊自動補位演算法、隊伍頁與全 21 款兵科章圖鑑

import { $, qsa, on, esc } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { INSIGNIA_SVGS } from "./insignias.js";
import { getNpcAppearance, renderSpriteHtml, hydrateRecolors } from "./sprites.js?v=20261217zzu";
import { t } from "./i18n.js?v=20261216ja";
import { getMemberSigKey, mountSignatureBlock } from "./signature.js?v=20261217zzh";

export function createPartyModule(store, router) {
  const { data, state } = store;

  function memberSpriteOpts(member, size = 84) {
    const app = member.isPlayer ? state.avatar : getNpcAppearance(member.name);
    return {
      roleId: member.roles[0],
      tier: member.tier || "basic",
      gender: app.gender,
      hairColor: app.hairColor || "default",
      outfitColor: app.outfitColor || "default",
      size
    };
  }

  function computePartyRoster() {
    const N = state.partySize;
    const pool = data.npcs;
    const { maxRolesPerMember, balancedMinSize } = data.config.party;
    const members = [
      { name: `${state.playerName}${t("party.youSuffix")}`, shortName: state.playerName, isPlayer: true, ranks: state.quizResult ? state.quizResult.ranked : [...data.roleOrder] }
    ];
    for (let i = 0; i < N - 1; i++) {
      const npc = pool[(i + state.npcSeedOffset) % pool.length];
      members.push({ name: npc.name, shortName: npc.name, isPlayer: false, ranks: npc.ranks });
    }

    const claimed = new Set();
    const roster = members.map((m) => ({ ...m, roles: [] }));
    roster.forEach((m) => {
      const pick = m.ranks.find((r) => !claimed.has(r)) || m.ranks[0];
      m.roles.push(pick);
      claimed.add(pick);
    });

    data.roleOrder
      .filter((r) => !claimed.has(r))
      .forEach((rid) => {
        const candidates = roster.filter((m) => m.roles.length < maxRolesPerMember);
        candidates.sort((a, b) =>
          N >= balancedMinSize && a.roles.length !== b.roles.length
            ? a.roles.length - b.roles.length
            : (a.ranks.indexOf(rid) - b.ranks.indexOf(rid)) || (a.roles.length - b.roles.length)
        );
        candidates[0].roles.push(rid);
        claimed.add(rid);
      });

    roster.forEach((m) => {
      const bn = data.roles[m.roles[0]].name;
      const len = m.roles.length;
      m.tier = m.isPlayer ? store.getRoleLevelInfo().tier : (len >= 3 ? "mythic" : len === 2 ? "high" : "basic");
      m.tierLabel = t(`party.tierLabel.${m.tier}`);
      m.fullTitle = m.tier === "mythic" ? t("party.title.mythic", { role: bn }) : m.tier === "high" ? t("party.title.high", { role: bn }) : bn;
    });

    state.partyRoster = roster;
    return roster;
  }

  let historyExpanded = false;

  function renderGuildHistory() {
    const box = $("guild-history-box");
    if (!box) return;
    let list = Array.isArray(state.questHistory) ? state.questHistory : [];
    if (!list.length && Object.keys(state.clearedQuests || {}).length) {
      list = Object.keys(state.clearedQuests).map((qid) => {
        const q = data.quests.find((x) => x.id === qid);
        return q ? { id: q.id, code: q.code, name: q.name, realName: q.realName || "", date: "—", exp: q.baseExp, gp: data.config.rewards.baseClearGp, photo: null } : null;
      }).filter(Boolean);
    }
    const toggleLabel = historyExpanded ? `▲ ${t("party.historyHide")}` : t("party.historyShow");
    const cards = !historyExpanded
      ? ""
      : list.length
        ? `<div class="history-list">${list.map((h) => `<div class="history-card"><div class="history-meta"><span class="q-code">${esc(h.code)}</span><span class="history-date">${uiIcon("clock", "ic-sm")} ${esc(h.date)}</span><span class="history-rew">+${h.exp} EXP · +${h.gp} GP</span></div><div class="history-title">${esc(h.name)}${h.realName ? ` <small class="q-real-name">${esc(h.realName)}</small>` : ""}</div>${h.photo ? `<img class="history-photo" src="${h.photo}" alt="${esc(h.name)}" loading="lazy" />` : ""}</div>`).join("")}</div><button type="button" class="btn btn-secondary btn-sm btn-block history-collapse-foot" data-history-toggle="1">▲ ${esc(t("party.historyHide"))}</button>`
        : `<div class="history-empty">${t("party.historyEmpty")}</div>`;
    box.innerHTML = `<div class="history-head"><div class="history-head-left"><span class="sec-label" style="margin:0;">${uiIcon("book", "ic-sm ic-gold")} ${t("party.historyTitle")}</span><span class="pill-badge gold">${t("party.historyCount", { n: list.length })}</span></div><button type="button" class="btn btn-secondary btn-sm history-toggle-btn" data-history-toggle="1">${esc(toggleLabel)}</button></div>${cards}`;
    qsa("guild-history-box", "[data-history-toggle]").forEach((btn) => btn.addEventListener("click", () => {
      historyExpanded = !historyExpanded;
      Audio.playClick();
      renderGuildHistory();
    }));
  }

  function renderPartyMainPage() {
    const roster = computePartyRoster();
    const hasBrass = state.ownedShop.has("skin_brass");
    const advLocked = Boolean(state.adventureStarted);
    const nameLocked = Boolean(state.guildNameLocked || advLocked);
    if ($("party-page-title")) $("party-page-title").textContent = state.guildName || t("party.title");
    const statsEl = $("party-guild-stats");
    if (statsEl) {
      const info = store.getLevelInfo();
      const expTxt = info.isMax ? `${state.guildExp} EXP · MAX` : `${state.guildExp} / ${info.nextExp} EXP`;
      statsEl.innerHTML = `<div class="exp-head"><span class="exp-lv">${esc(info.name)}</span><span class="exp-nums"><b>${expTxt}</b> · <span class="cyan">GP <b>${state.guildGp}</b></span></span></div><div class="exp-track"><div class="exp-fill" style="width:${info.pct}%;"></div></div>`;
    }
    if ($("btn-rename-guild-party")) {
      $("btn-rename-guild-party").style.display = nameLocked ? "none" : "";
    }
    if (nameLocked && $("party-rename-bar")) {
      $("party-rename-bar").style.display = "none";
    }
    const cnt = (tierKey) => roster.filter((m) => m.tier === tierKey).length;
    $("party-summary-banner").innerHTML = `
      <span>${esc(state.guildName)} · ${t("party.sizeUnit", { n: state.partySize })}</span>
      ${cnt("mythic") ? `<span class="pill-badge red">${t("party.badge.mythic", { n: cnt("mythic") })}</span>` : ""}
      ${cnt("high") ? `<span class="pill-badge gold">${t("party.badge.high", { n: cnt("high") })}</span>` : ""}
      ${cnt("basic") ? `<span class="pill-badge green">${t("party.badge.basic", { n: cnt("basic") })}</span>` : ""}
      ${hasBrass ? `<span class="pill-badge gold">${uiIcon("medal", "ic-sm")} ${t("party.badge.brass")}</span>` : ""}
    `;
    const lvOf = (m) => {
      if (m.isPlayer) return store.getRoleLevelInfo();
      const lvls = data.config.roleLevels || [{ lv: 1, tier: "basic", title: "入門" }, { lv: 5, tier: "high", title: "應用" }, { lv: 15, tier: "mythic", title: "實戰" }];
      return lvls.find((x) => x.tier === m.tier) || lvls[0];
    };
    const paradeBar = $("party-parade-bar");
    const renderSlot = (m, idx) => {
      const pr = data.roles[m.roles[0]];
      const lv = lvOf(m).lv;
      return `<button type="button" class="parade-slot${m.isPlayer ? " is-player" : ""}" data-member-idx="${idx}">${renderSpriteHtml(memberSpriteOpts(m, 64))}<span class="parade-name"><span class="parade-emblem" style="color:${pr.accent};">${INSIGNIA_SVGS[m.roles[0]][m.tier]}</span><span class="parade-lv">Lv.${lv}</span><span>${esc(m.shortName || m.name)}</span></span></button>`;
    };
    const slotsHtml = roster.map((m, i) => renderSlot(m, i)).join("");
    paradeBar.innerHTML = `<div class="parade-wrap">${slotsHtml}</div><div class="parade-hint">${t("party.paradeHint")}</div>`;
    qsa("party-parade-bar", ".parade-slot").forEach((btn) => btn.addEventListener("click", () => {
      openMemberCard(Number(btn.dataset.memberIdx));
    }));
    $("party-coverage-strip").innerHTML = data.roleOrder
      .map((id) => `<span class="pill-badge green">${uiIcon("check", "ic-sm")} ${data.roles[id].name}：${roster.filter((m) => m.roles.includes(id)).map((m) => m.shortName || m.name).join("＋")}</span>`)
      .join("");
    renderGuildHistory();
  }

  function openMemberCard(idx) {
    const m = state.partyRoster[idx];
    const modal = $("member-card-modal"), body = $("member-card-body");
    if (!m || !modal || !body) return;
    const pr = data.roles[m.roles[0]];
    const lvls = data.config.roleLevels || [{ lv: 1, tier: "basic", title: "入門" }, { lv: 5, tier: "high", title: "應用" }, { lv: 15, tier: "mythic", title: "實戰" }];
    const lvInfo = m.isPlayer ? store.getRoleLevelInfo() : (lvls.find((x) => x.tier === m.tier) || lvls[0]);
    const lvVal = m.isPlayer ? `Lv.${lvInfo.lv} ${lvInfo.title}（${state.roleExp} EXP）` : `Lv.${lvInfo.lv} ${lvInfo.title}`;
    const skills = m.isPlayer
      ? data.realitySkills.filter((sk) => state.realityChecked.has(sk.id))
      : data.realitySkills.filter((sk) => Array.isArray(sk.roles) && sk.roles.some((r) => m.roles.includes(r)));
    const skillsHtml = skills.length
      ? `<ul class="mcard-list">${skills.map((sk) => `<li>${esc(sk.label)}</li>`).join("")}</ul>`
      : `<span class="mcard-empty">${t("party.card.emptySkills")}</span>`;
    let qList = Array.isArray(state.questHistory) ? state.questHistory : [];
    if (!qList.length && Object.keys(state.clearedQuests || {}).length) {
      qList = Object.keys(state.clearedQuests).map((qid) => {
        const q = data.quests.find((x) => x.id === qid);
        return q ? { date: "—", name: q.name } : null;
      }).filter(Boolean);
    }
    const questsHtml = qList.length
      ? `<ul class="mcard-list">${qList.slice(0, 4).map((h) => `<li><small>${esc(h.date)}</small>${esc(h.name)}</li>`).join("")}</ul>`
      : `<span class="mcard-empty">${t("party.card.emptyQuests")}</span>`;
    const allPosts = Array.isArray(state.bbsPosts) ? state.bbsPosts : (data.config.bbs?.seedPosts || []);
    const authorName = m.shortName || m.name;
    const myPosts = allPosts.filter((p) => p.author === authorName);
    const catTag = (cid) => data.config.bbs?.categories?.find((c) => c.id === cid)?.tag || "";
    const postsHtml = myPosts.length
      ? `<ul class="mcard-list">${myPosts.slice(0, 4).map((p) => `<li><small>${esc(p.date)}</small>${esc(catTag(p.cat))} ${esc(p.title)}</li>`).join("")}</ul>`
      : `<span class="mcard-empty">${t("party.card.emptyPosts")}</span>`;
    const subs = m.roles.slice(1).filter((sid) => data.roles[sid]);
    const subHtml = subs.length
      ? `<div class="sub-insignias-box"><div class="sub-insignias-label">${t("resultHero.subInsigniasLabel")}</div><div class="sub-insignias-row">${subs.map((sid) => `<span class="sub-insignia-chip"><span class="sub-insignia-svg" style="color:${data.roles[sid].accent};">${INSIGNIA_SVGS[sid].basic}</span><span>${data.roles[sid].name}</span></span>`).join("")}</div></div>`
      : "";
    const badges = m.isPlayer ? (data.shopItems || []).filter((it) => (it.category || "badge") === "badge" && !it.consumable && state.ownedShop.has(it.id)) : [];
    const badgeHtml = badges.length
      ? `<div class="sub-insignias-box owned-badges-box"><div class="sub-insignias-label">${t("resultHero.ownedBadgesLabel")}</div><div class="sub-insignias-row">${badges.map((it) => `<span class="owned-badge-chip">${uiIcon(it.icon, "ic-sm ic-gold")}<span>${it.name}</span></span>`).join("")}</div></div>`
      : "";
    const mStars = m.isPlayer ? (state.receivedStars || 0) : (state.memberStars?.[m.name] || 0);
    const fbList = (!m.isPlayer && Array.isArray(state.memberFeedbacks?.[m.name])) ? state.memberFeedbacks[m.name] : [];
    const fbHtml = fbList.length ? `<div class="mcard-feedbacks">${fbList.slice(0, 3).map((fb) => `<div class="mcard-fb-item"><span>★${fb.stars}</span>「${esc(fb.text)}」<small>— ${esc(fb.from)}</small></div>`).join("")}</div>` : "";
    body.innerHTML = `
      <div class="mcard-head"><span class="mcard-name">${m.isPlayer ? uiIcon("hero_mark", "ic-sm ic-gold") : ""}${esc(m.name)}</span><span class="reveal-rank-group"><span class="pill-badge gold">Lv.${lvInfo.lv} ${esc(lvInfo.title)}</span><span class="tr-star-badge">★ ${mStars}</span></span></div>
      <div class="mcard-visual"><div class="mcard-emblem" style="color:${pr.accent};">${INSIGNIA_SVGS[m.roles[0]][m.tier]}</div><div>${renderSpriteHtml(memberSpriteOpts(m, 126))}</div></div>
      <div class="mcard-role-block"><div class="result-en">${esc(pr.en)} · ${esc(pr.sopRole)}</div><div class="mcard-role-title">${esc(m.fullTitle)}</div><div class="reveal-summary" style="margin-bottom:0;">${esc(pr.summary)}</div></div>
      <div class="mcard-stats">
        <div class="mcard-stat"><span class="mcard-stat-k">${t("party.card.level")}</span><span class="mcard-stat-v">${esc(lvVal)}</span></div>
        <div class="mcard-stat"><span class="mcard-stat-k">${t("party.card.skills")}</span><div class="mcard-stat-v">${skillsHtml}</div></div>
        <div class="mcard-stat"><span class="mcard-stat-k">${t("party.card.quests")}</span><div class="mcard-stat-v">${questsHtml}</div></div>
        <div class="mcard-stat"><span class="mcard-stat-k">${t("party.card.posts")}</span><div class="mcard-stat-v">${postsHtml}</div></div>
      </div>${subHtml}${badgeHtml}${fbHtml}<div id="mcard-sig-slot" class="sig-slot"></div>
    `;
    mountSignatureBlock($("mcard-sig-slot"), {
      store, router, sigKey: getMemberSigKey(m), defaultText: pr.quote, editable: Boolean(m.isPlayer)
    });
    modal.style.display = "flex";
    hydrateRecolors(body);
    Audio.playSelect();
  }

  let galleryGender = null;

  function renderPartyGalleryPage() {
    if (!galleryGender) galleryGender = state.avatar.gender;
    if ($("btn-gallery-gender-label")) {
      $("btn-gallery-gender-label").textContent = t("gallery.toggleGender");
    }
    const rows = data.roleOrder
      .map((rid) => {
        const r = data.roles[rid];
        const cell = (tierKey, lbl) =>
          `<td style="color:${r.accent};"><div class="gallery-cell-pair">${INSIGNIA_SVGS[rid][tierKey]}${renderSpriteHtml({ roleId: rid, tier: tierKey, ...state.avatar, gender: galleryGender, size: 96 })}</div><br/><small>${lbl}</small></td>`;
        return `<tr><td style="text-align:left;font-weight:700;">${r.no}. ${r.name}<br/><small style="color:var(--text-muted);">${r.sopRole}</small></td>${cell("basic", r.name)}${cell("high", t("party.title.high", { role: r.name }))}${cell("mythic", t("party.title.mythic", { role: r.name }))}</tr>`;
      })
      .join("");
    $("gallery-table").innerHTML = `<thead><tr><th>${t("gallery.th.role")}</th><th>${t("gallery.th.basic")}</th><th>${t("gallery.th.high")}</th><th>${t("gallery.th.mythic")}</th></tr></thead><tbody>${rows}</tbody>`;
  }

  function bindPartyEvents() {
    on("btn-rename-guild-party", () => {
      if (state.guildNameLocked) return router.showToast(t("lock.guildNameToast"), "lock");
      const bar = $("party-rename-bar");
      const open = bar.style.display === "none";
      bar.style.display = open ? "block" : "none";
      if (open) { $("party-guild-name-input").value = state.guildName; $("party-guild-name-input").focus(); }
      Audio.playClick();
    });
    const savePartyName = () => {
      router.applyGuildName($("party-guild-name-input").value, true);
      $("party-rename-bar").style.display = "none";
    };
    on("btn-party-save-gname", savePartyName);
    on("party-guild-name-input", (e) => { if (e.key === "Enter") savePartyName(); }, "keydown");
    on("btn-open-gallery", () => { galleryGender = state.avatar.gender; Audio.playClick(); router.goToPage("page-party-gallery"); });
    on("btn-gallery-toggle-gender", () => {
      galleryGender = (galleryGender || state.avatar.gender) === "male" ? "female" : "male";
      Audio.playSelect();
      renderPartyGalleryPage();
    });
    ["btn-gallery-back-top", "btn-gallery-back-bottom"].forEach((id) =>
      on(id, () => { Audio.playClick(); router.goToPage("page-party-main"); })
    );
    on("btn-party-prev", () => {
      Audio.playClick();
      router.goToPage(state.quizResult ? "page-result-guild" : "page-landing");
    });
    const closeMemberCard = () => {
      Audio.playClick();
      if ($("member-card-modal")) $("member-card-modal").style.display = "none";
    };
    on("btn-member-card-close", closeMemberCard);
    on("member-card-modal", (e) => { if (e.target === $("member-card-modal")) closeMemberCard(); });
    const closeStartWarn = () => {
      Audio.playClick();
      if ($("start-adv-modal")) $("start-adv-modal").style.display = "none";
    };
    const commitStartAdventure = () => {
      if ($("start-adv-modal")) $("start-adv-modal").style.display = "none";
      if (!state.isDemoMode && state.quizResult && !state.adventureStarted) {
        state.adventureStarted = true;
        state.roleLocked = true;
        state.avatarLocked = true;
        state.guildNameLocked = true;
        state.guildNamed = true;
        store.saveState();
        router.updateTopHud();
      }
      Audio.playAwaken();
      router.goToPage("page-quest-hall");
    };
    on("btn-start-adv-cancel", closeStartWarn);
    on("btn-start-adv-confirm", commitStartAdventure);
    on("start-adv-modal", (e) => { if (e.target === $("start-adv-modal")) closeStartWarn(); });
    on("btn-party-to-quests", () => {
      if (!state.isDemoMode && state.quizResult && !state.adventureStarted) {
        const modal = $("start-adv-modal");
        if (modal) { Audio.playClick(); modal.style.display = "flex"; return; }
        commitStartAdventure();
        return;
      }
      Audio.playClick();
      router.goToPage("page-quest-hall");
    });
  }

  return { computePartyRoster, renderPartyMainPage, renderPartyGalleryPage, bindPartyEvents, memberSpriteOpts };
}
