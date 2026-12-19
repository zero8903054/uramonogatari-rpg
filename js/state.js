// 全域狀態管理、localStorage 持久化、公會等級與獎勵試算

import { normalizeHairColor, normalizeOutfitColor } from "./sprites.js?v=20261217zzu";
import { buildStageVirtualQuest } from "./campaignMap.js?v=20261219w";
import { getTreasureBonusRate } from "./treasures.js?v=20261219za";

export function createStore(initialData) {
  const data = { ...initialData };
  const d = data.config.defaults;
  const state = {
    theme: d.theme,
    currentPage: "page-landing",
    playerName: d.playerName,
    guildName: d.guildName,
    guildNamed: false,
    roleLocked: false,
    avatarLocked: false,
    guildNameLocked: false,
    adventureStarted: false,
    avatar: { gender: "male", hairColor: "default", outfitColor: "default" },
    avatarPreviewTier: "basic",
    quizStep: 0,
    answers: {},
    quizResult: null,
    isDemoMode: false,
    realityChecked: new Set(),
    partySize: d.partySize,
    npcSeedOffset: 0,
    partyRoster: [],
    guildExp: d.initialExp,
    roleExp: d.initialExp,
    guildGp: d.initialGp,
    clearedQuests: {}, campaignProgress: {}, campaignChests: {}, ownedTreasures: new Set(), activeCampaignId: null, activeStageIdx: null,
    questHistory: [],
    bbsPosts: null,
    signatures: {},
    ownedShop: new Set(),
    questFilter: "lv1",
    activeQuestId: null,
    activeQuestMode: "internal",
    activeQuestCoop: false,
    activeRandomEventId: null,
    activeBatonIdx: 0,
    questChecks: {},
    questPhotoData: null,
    questWitnesses: new Set(),
    peerRatings: {}, peerMessages: {}, receivedStars: 0, memberStars: {}, memberFeedbacks: {}
  };

  function saveState() {
    try {
      const payload = {
        theme: state.theme,
        playerName: state.playerName,
        guildName: state.guildName,
        guildNamed: state.guildNamed,
        roleLocked: state.roleLocked,
        avatarLocked: state.avatarLocked,
        guildNameLocked: state.guildNameLocked,
        adventureStarted: state.adventureStarted,
        avatar: state.avatar,
        answers: state.answers,
        quizResult: state.quizResult,
        isDemoMode: state.isDemoMode,
        partySize: state.partySize,
        npcSeedOffset: state.npcSeedOffset,
        guildExp: state.guildExp,
        roleExp: state.roleExp,
        guildGp: state.guildGp,
        clearedQuests: state.clearedQuests, campaignProgress: state.campaignProgress, campaignChests: state.campaignChests, ownedTreasures: [...state.ownedTreasures], activeCampaignId: state.activeCampaignId,
        questHistory: state.questHistory.slice(0, 30),
        bbsPosts: Array.isArray(state.bbsPosts) ? state.bbsPosts.slice(0, 50) : null,
        signatures: state.signatures,
        receivedStars: state.receivedStars, memberStars: state.memberStars, memberFeedbacks: state.memberFeedbacks,
        realityChecked: [...state.realityChecked],
        ownedShop: [...state.ownedShop]
      };
      localStorage.setItem(data.config.storageKey, JSON.stringify(payload));
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw =
        localStorage.getItem(data.config.storageKey) ||
        localStorage.getItem(data.config.legacyStorageKey);
      if (!raw) return;
      const saved = JSON.parse(raw);
      ["theme", "playerName", "guildName", "answers", "quizResult", "partySize", "clearedQuests"]
        .forEach((k) => { if (saved[k]) state[k] = saved[k]; });
      const defGuilds = new Set([data.config.defaults.guildName, "裏物語工廠東京組", "裏物語ファクトリー東京組"]);
      if (typeof saved.guildNamed === "boolean") state.guildNamed = saved.guildNamed;
      else if (saved.guildName && !defGuilds.has(saved.guildName)) state.guildNamed = true;
      if (typeof saved.roleLocked === "boolean") state.roleLocked = saved.roleLocked;
      if (typeof saved.avatarLocked === "boolean") state.avatarLocked = saved.avatarLocked;
      if (typeof saved.guildNameLocked === "boolean") state.guildNameLocked = saved.guildNameLocked;
      if (typeof saved.adventureStarted === "boolean") state.adventureStarted = saved.adventureStarted;
      if (typeof saved.isDemoMode === "boolean") state.isDemoMode = saved.isDemoMode;
      ["npcSeedOffset", "guildExp", "roleExp", "guildGp"]
        .forEach((k) => { if (typeof saved[k] === "number") state[k] = saved[k]; });
      if (typeof saved.roleExp !== "number" && typeof saved.guildExp === "number") {
        state.roleExp = saved.guildExp;
      }
      if (saved.avatar?.gender) {
        state.avatar = {
          gender: saved.avatar.gender === "female" ? "female" : "male",
          hairColor: normalizeHairColor(saved.avatar.hairColor),
          outfitColor: normalizeOutfitColor(saved.avatar.outfitColor)
        };
      }
      if (Array.isArray(saved.questHistory)) state.questHistory = saved.questHistory;
      if (Array.isArray(saved.bbsPosts)) state.bbsPosts = saved.bbsPosts;
      if (saved.signatures && typeof saved.signatures === "object" && !Array.isArray(saved.signatures)) state.signatures = { ...saved.signatures };
      if (saved.campaignProgress && typeof saved.campaignProgress === "object" && !Array.isArray(saved.campaignProgress)) state.campaignProgress = saved.campaignProgress;
      if (saved.campaignChests && typeof saved.campaignChests === "object" && !Array.isArray(saved.campaignChests)) state.campaignChests = saved.campaignChests;
      if (Array.isArray(saved.ownedTreasures)) state.ownedTreasures = new Set(saved.ownedTreasures);
      if (typeof saved.activeCampaignId === "string") state.activeCampaignId = saved.activeCampaignId;
      if (typeof saved.receivedStars === "number") state.receivedStars = Math.max(0, Math.floor(saved.receivedStars));
      if (saved.memberStars && typeof saved.memberStars === "object" && !Array.isArray(saved.memberStars)) state.memberStars = { ...saved.memberStars };
      if (saved.memberFeedbacks && typeof saved.memberFeedbacks === "object" && !Array.isArray(saved.memberFeedbacks)) state.memberFeedbacks = { ...saved.memberFeedbacks };
      if (Array.isArray(saved.realityChecked)) state.realityChecked = new Set(saved.realityChecked);
      if (Array.isArray(saved.ownedShop)) state.ownedShop = new Set(saved.ownedShop);
    } catch (_) {}
  }

  function getLevelInfo(exp = state.guildExp) {
    const lvls = data.config.levels;
    const curve = data.config.guildLevelCurve || {};
    const maxLv = curve.maxLevel || 99;
    const step = curve.postLv3StepExp || 600;
    const base3 = lvls[lvls.length - 1];
    const calcPct = (min, next, isMax) => (isMax ? 100 : Math.min(100, Math.max(0, Math.round(((exp - min) / Math.max(1, next - min)) * 100))));
    if (exp >= base3.minExp) {
      const extra = Math.min(maxLv - base3.lv, Math.floor((exp - base3.minExp) / step));
      const lv = base3.lv + extra;
      const minExp = base3.minExp + extra * step;
      const isMax = lv >= maxLv;
      const nextExp = isMax ? minExp : minExp + step;
      const name = extra === 0 ? base3.name : (curve.postLv3Name || "Lv.{lv} 上級公會").replace("{lv}", lv);
      const unlockText = extra === 0 ? base3.unlockText : (curve.postLv3UnlockText || base3.unlockText);
      return { lv, name, minExp, nextExp, isMax, pct: calcPct(minExp, nextExp, isMax), unlockText };
    }
    for (let i = lvls.length - 1; i >= 0; i--) {
      if (exp >= lvls[i].minExp) {
        const cur = lvls[i];
        return { ...cur, isMax: false, pct: calcPct(cur.minExp, cur.nextExp, false) };
      }
    }
    return { ...lvls[0], isMax: false, pct: calcPct(lvls[0].minExp, lvls[0].nextExp, false) };
  }

  function getRoleLevelInfo(exp = state.roleExp) {
    const curve = data.config.roleLevelCurve || {};
    const maxLv = curve.maxLevel || 99;
    const baseStep = curve.baseStep || 40;
    const stepInc = curve.stepInc || 15;
    const tiers = curve.tiers || [
      { minLv: 1, tier: "basic", title: "入門" },
      { minLv: 5, tier: "high", title: "應用" },
      { minLv: 15, tier: "mythic", title: "實戰" }
    ];
    let lv = 1, minExp = 0;
    while (lv < maxLv) {
      const need = baseStep + stepInc * (lv - 1);
      if (exp < minExp + need) {
        const tInfo = [...tiers].reverse().find((x) => lv >= x.minLv) || tiers[0];
        const nextExp = minExp + need;
        const pct = Math.min(100, Math.max(0, Math.round(((exp - minExp) / need) * 100)));
        return { lv, tier: tInfo.tier, title: tInfo.title, minExp, nextExp, isMax: false, pct };
      }
      minExp += need;
      lv++;
    }
    const tInfo = tiers[tiers.length - 1];
    return { lv: maxLv, tier: tInfo.tier, title: tInfo.title, minExp, nextExp: minExp, isMax: true, pct: 100 };
  }

  function getActiveQuest() {
    if (state.activeQuestId && state.activeStageIdx != null) {
      return buildStageVirtualQuest(data, state.activeQuestId, state.activeStageIdx);
    }
    return data.quests.find((q) => q.id === state.activeQuestId) || null;
  }

  function getOwnerLabel(jobId) {
    return state.partyRoster
      .filter((m) => m.roles.includes(jobId))
      .map((m) => m.name)
      .join(" / ");
  }

  function calcQuestReward(quest) {
    const r = data.config.rewards;
    const mult = state.activeQuestMode === "public" ? r.publicMultiplier : 1;
    const base = Math.round(quest.baseExp * mult);
    const coopBonus = state.activeQuestCoop ? Math.round(base * r.coopBonusRate) : 0;
    const rescueCount = Object.values(state.questChecks).filter((c) => c.rescued).length;
    const rescueBonus = rescueCount * r.rescueBonusExp;
    const activeEv = (data.randomEvents || []).find((x) => x.id === state.activeRandomEventId);
    const eventBonusRate = Number(activeEv?.expBonusRate || 0);
    const eventBonus = eventBonusRate > 0 ? Math.round(base * eventBonusRate) : 0;
    const treasureBonusRate = getTreasureBonusRate(data, state.ownedTreasures);
    const treasureBonus = treasureBonusRate > 0 ? Math.round(base * treasureBonusRate) : 0;
    const total = base + coopBonus + rescueBonus + eventBonus + treasureBonus;
    const roleExp = Math.round(total * (r.roleExpQuestRate ?? 0.5));
    const earnedGp =
      r.baseClearGp +
      rescueCount * r.rescueBonusGp +
      (state.activeQuestCoop ? r.coopBonusGp : 0);
    return { base, coopBonus, rescueBonus, eventBonusRate, eventBonus, treasureBonusRate, treasureBonus, total, roleExp, earnedGp };
  }

  function addRoleExp(amount) {
    const oldLv = getRoleLevelInfo().lv;
    state.roleExp = Math.max(0, (state.roleExp || 0) + Number(amount || 0));
    const nextInfo = getRoleLevelInfo();
    saveState();
    return { oldLv, newLv: nextInfo.lv, lvInfo: nextInfo, leveledUp: nextInfo.lv > oldLv };
  }

  function resetAllState() {
    try {
      localStorage.removeItem(data.config.storageKey);
      localStorage.removeItem(data.config.legacyStorageKey);
    } catch (_) {}
    const def = data.config.defaults;
    Object.assign(state, {
      currentPage: "page-landing",
      playerName: def.playerName,
      guildName: def.guildName,
      guildNamed: false,
      roleLocked: false,
      avatarLocked: false,
      guildNameLocked: false,
      adventureStarted: false,
      avatar: { gender: "male", hairColor: "default", outfitColor: "default" },
      avatarPreviewTier: "basic",
      quizStep: 0,
      answers: {},
      quizResult: null,
      isDemoMode: false,
      realityChecked: new Set(),
      partySize: def.partySize,
      npcSeedOffset: 0,
      partyRoster: [],
      guildExp: def.initialExp,
      roleExp: def.initialExp,
      guildGp: def.initialGp,
      clearedQuests: {}, campaignProgress: {}, campaignChests: {}, ownedTreasures: new Set(), activeCampaignId: null, activeStageIdx: null,
      questHistory: [],
      bbsPosts: null,
      signatures: {},
      ownedShop: new Set(),
      questFilter: "lv1",
      activeQuestId: null,
      activeQuestMode: "internal",
      activeQuestCoop: false,
      activeRandomEventId: null,
      activeBatonIdx: 0,
      questChecks: {},
      questPhotoData: null,
      questWitnesses: new Set(),
      peerRatings: {}, peerMessages: {}, receivedStars: 0, memberStars: {}, memberFeedbacks: {}
    });
  }

  function getCustomSignature(key) {
    return typeof state.signatures[key] === "string" ? state.signatures[key].trim() : "";
  }

  function getSignature(key, fallback = "") {
    return getCustomSignature(key) || fallback;
  }

  function setSignature(key, rawText) {
    const maxLen = data.config.defaults?.signatureMaxLen || 80;
    const cleaned = String(rawText || "").replace(/\s+/g, " ").trim().slice(0, maxLen);
    if (cleaned) state.signatures[key] = cleaned;
    else delete state.signatures[key];
    saveState();
    return cleaned;
  }

  function setData(nextData) {
    Object.assign(data, nextData);
  }

  return {
    data, state, setData, saveState, loadState, resetAllState,
    getLevelInfo, getRoleLevelInfo, getActiveQuest, getOwnerLabel,
    calcQuestReward, addRoleExp, getCustomSignature, getSignature, setSignature
  };
}
