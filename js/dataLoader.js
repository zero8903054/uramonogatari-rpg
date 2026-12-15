// 外部 JSON 資料檔載入器（支援原生 fetch 與離線單檔 window.__EMBEDDED_DATA__）

const DATA_FILES = [
  ["config", "data/config.json"],
  ["palettes", "data/palettes.json"],
  ["rolesPack", "data/roles.json"],
  ["alignments", "data/alignments.json"],
  ["questions", "data/questions.json"],
  ["realitySkills", "data/reality_skills.json"],
  ["npcs", "data/npcs.json"],
  ["questsPack", "data/quests.json"],
  ["shopItems", "data/shop.json"]
];

async function fetchJson(key, url) {
  if (window.__EMBEDDED_DATA__ && window.__EMBEDDED_DATA__[key]) {
    return window.__EMBEDDED_DATA__[key];
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`無法載入設定檔：${url} (${res.status})`);
  return res.json();
}

export async function loadGameData() {
  const pairs = await Promise.all(
    DATA_FILES.map(async ([k, url]) => [k, await fetchJson(k, url)])
  );
  const raw = Object.fromEntries(pairs);
  return {
    config: raw.config,
    palettes: raw.palettes,
    roleOrder: raw.rolesPack.order,
    roles: raw.rolesPack.roles,
    alignments: raw.alignments,
    questions: raw.questions,
    realitySkills: raw.realitySkills,
    npcs: raw.npcs,
    quests: raw.questsPack.quests,
    memoSamples: raw.questsPack.memoSamples,
    shopItems: raw.shopItems
  };
}
