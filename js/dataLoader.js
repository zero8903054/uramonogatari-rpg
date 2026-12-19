// 外部 JSON 資料檔載入器（支援繁中／日文雙語切換與離線單檔 window.__EMBEDDED_DATA__ / __EMBEDDED_DATA_JA__）

const DATA_FILES = [
  ["config", "config.json"],
  ["palettes", "palettes.json"],
  ["rolesPack", "roles.json"],
  ["alignments", "alignments.json"],
  ["questions", "questions.json"],
  ["realitySkills", "reality_skills.json"],
  ["npcs", "npcs.json"],
  ["questsPack", "quests.json"],
  ["campaigns", "campaigns.json"],
  ["randomEvents", "random_events.json"],
  ["treasures", "treasures.json"],
  ["shopItems", "shop.json"]
];

const DATA_VER = "20261220motion1";
const cache = {};
let sharedQuizModelPromise = null;

async function fetchJson(key, url, embedded) {
  if (embedded && embedded[key]) return embedded[key];
  const res = await fetch(`${url}?v=${DATA_VER}`);
  if (!res.ok) throw new Error(`Failed to load ${url} (${res.status})`);
  return res.json();
}

function loadQuizModel(embedded) {
  if (embedded && embedded.quizModel) return Promise.resolve(embedded.quizModel);
  if (!sharedQuizModelPromise) {
    sharedQuizModelPromise = fetchJson("quizModel", "data/quiz_model.json", null).catch((err) => {
      sharedQuizModelPromise = null;
      throw err;
    });
  }
  return sharedQuizModelPromise;
}

export async function loadGameData(lang = "zh") {
  const norm = lang === "ja" ? "ja" : "zh";
  if (cache[norm]) return cache[norm];

  const isJa = norm === "ja";
  const prefix = isJa ? "data/ja/" : "data/";
  const uiUrl = isJa ? "data/ja/ui.json" : "data/ui_zh.json";
  const embedded = typeof window !== "undefined"
    ? (isJa ? window.__EMBEDDED_DATA_JA__ : window.__EMBEDDED_DATA__)
    : undefined;

  const entries = [
    ...DATA_FILES.map(([k, fn]) => [k, `${prefix}${fn}`]),
    ["ui", uiUrl]
  ];
  const [pairs, quizModel] = await Promise.all([
    Promise.all(entries.map(async ([k, url]) => [k, await fetchJson(k, url, embedded)])),
    loadQuizModel(embedded)
  ]);
  const raw = Object.fromEntries(pairs);
  const packed = {
    lang: norm,
    ui: raw.ui,
    config: raw.config,
    quizModel: quizModel,
    palettes: raw.palettes,
    roleOrder: raw.rolesPack.order,
    roles: raw.rolesPack.roles,
    alignments: raw.alignments,
    questions: raw.questions,
    realitySkills: raw.realitySkills,
    npcs: raw.npcs,
    quests: raw.questsPack.quests,
    campaigns: raw.campaigns || {},
    randomEvents: Array.isArray(raw.randomEvents) ? raw.randomEvents : [],
    treasures: Array.isArray(raw.treasures) ? raw.treasures : [],
    memoSamples: raw.questsPack.memoSamples,
    shopItems: raw.shopItems
  };
  cache[norm] = packed;
  return packed;
}
