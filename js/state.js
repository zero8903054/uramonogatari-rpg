// 全域狀態管理、localStorage 持久化、公會等級與獎勵試算

import { normalizeHairColor, normalizeOutfitColor } from "./sprites.js?v=20261215c";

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
    clearedQuests: {},
    questHistory: [],
    bbsPosts: null,
    signatures: {},
    ownedShop: new Set(),
    questFilter: "lv1",
    activeQuestId: null,
    activeQuestMode: "internal",
    activeQuestCoop: false,
    activeBatonIdx: 0,
    questChecks: {},
    questPhotoData: null,
    questWitnesses: new Set(),
    peerRatings: {}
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
        clearedQuests: state.clearedQuests,
        questHistory: state.questHistory.slice(0, 30),
        bbsPosts: Array.isArray(state.bbsPosts) ? state.bbsPosts.slice(0, 50) : null,
        signatures: state.signatures,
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
      if (saved.signatures && typeof saved.signatures === "object" && !Array.isArray(saved.signatures)) {
        state.signatures = { ...saved.signatures };
      }
      if (Array.isArray(saved.realityChecked)) state.realityChecked = new Set(saved.realityChecked);
      if (Array.isArray(saved.ownedShop)) state.ownedShop = new Set(saved.ownedShop);
    } catch (_) {}
  }

  function getLevelInfo(exp = state.guildExp) {
    const lvls = data.config.levels;
    for (let i = lvls.length - 1; i >= 0; i--) {
      if (exp >= lvls[i].minExp) return lvls[i];
    }
    return lvls[0];
  }

  function getRoleLevelInfo(exp = state.roleExp) {
    const lvls = data.config.roleLevels || [
      { lv: 1, tier: "basic", minExp: 0, nextExp: 200, title: "入門" },
      { lv: 2, tier: "high", minExp: 200, nextExp: 650, title: "應用" },
      { lv: 3, tier: "mythic", minExp: 650, nextExp: 650, title: "實戰" }
    ];
    for (let i = lvls.length - 1; i >= 0; i--) {
      if (exp >= lvls[i].minExp) return lvls[i];
    }
    return lvls[0];
  }

  function getActiveQuest() {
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
    const total = base + coopBonus + rescueBonus;
    const roleExp = Math.round(total * (r.roleExpQuestRate ?? 0.5));
    const earnedGp =
      r.baseClearGp +
      rescueCount * r.rescueBonusGp +
      (state.activeQuestCoop ? r.coopBonusGp : 0);
    return { base, coopBonus, rescueBonus, total, roleExp, earnedGp };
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
      clearedQuests: {},
      questHistory: [],
      bbsPosts: null,
      signatures: {},
      ownedShop: new Set(),
      questFilter: "lv1",
      activeQuestId: null,
      activeQuestMode: "internal",
      activeQuestCoop: false,
      activeBatonIdx: 0,
      questChecks: {},
      questPhotoData: null,
      questWitnesses: new Set(),
      peerRatings: {}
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
    data,
    state,
    setData,
    saveState,
    loadState,
    resetAllState,
    getLevelInfo,
    getRoleLevelInfo,
    getActiveQuest,
    getOwnerLabel,
    calcQuestReward,
    addRoleExp,
    getCustomSignature,
    getSignature,
    setSignature
  };
}
