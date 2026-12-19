// 應用程式進入點：雙語資料載入、模組初始化、即時語系切換與路由綁定

import { $, on } from "./dom.js";
import { initCjkTypography } from "./typography.js?v=20261217zw";
import * as Audio from "./audio.js";
import { loadGameData } from "./dataLoader.js?v=20261220motion1";
import { detectInitialLang, getLang, initI18n, applyStaticI18n } from "./i18n.js?v=20261216ja";
import { hydrateStaticIcons } from "./icons.js";
import { initSprites } from "./sprites.js?v=20261217zzu";
import { createStore } from "./state.js?v=20261220b";
import { createRouter } from "./router.js?v=20261218a";
import { createBbsModule } from "./bbs.js?v=20261217zzj";
import { createQuizModule } from "./quiz.js?v=20261220a";
import { createClassPickModule } from "./classPick.js?v=20261217zzu";
import { createResultHeroModule } from "./resultHero.js?v=20261220a";
import { createResultAnalysisModule } from "./resultAnalysis.js?v=20261218h";
import { createReportCardModule } from "./reportCard.js?v=20261217zzv";
import { createPartyModule } from "./party.js?v=20261220a";
import { createCampaignMapModule } from "./campaignMap.js?v=20261220b";
import { createQuestHallModule } from "./questHall.js?v=20261220motion1";
import { createQuestRunnerModule } from "./questRunner.js?v=20261220b";
import { createDevGalleryModule } from "./devGallery.js?v=20261220motion1";

const DEF_PLAYER_NAMES = new Set(["匿名冒險者", "冒險者", "名無しの冒険者", "冒険者"]);
const DEF_GUILD_NAMES = new Set(["裏物語工廠東京組", "裏物語ファクトリー東京組"]);

function syncDefaultNames(state, nextData) {
  const def = nextData.config.defaults;
  if (!state.playerName || DEF_PLAYER_NAMES.has(state.playerName)) {
    state.playerName = state.isDemoMode ? (def.demoPlayerName || def.playerName) : def.playerName;
  }
  if (!state.guildNamed || DEF_GUILD_NAMES.has(state.guildName)) {
    state.guildName = def.guildName;
  }
}

async function bootstrap() {
  hydrateStaticIcons(document);
  const initialLang = detectInitialLang();
  const data = await loadGameData(initialLang);
  initI18n(initialLang, data.ui, { syncUrl: initialLang === "ja" });
  applyStaticI18n(document);
  initSprites(data.palettes, data.npcs);

  const store = createStore(data);
  store.loadState();
  syncDefaultNames(store.state, data);

  const router = createRouter(store);
  const bbs = createBbsModule(store, router);
  const party = createPartyModule(store, router);
  const quiz = createQuizModule(store, router, party.computePartyRoster, bbs.openListView);
  const classPick = createClassPickModule(store, router, party.computePartyRoster);
  const resHero = createResultHeroModule(store, router, classPick.selectCandidateRole);
  const resAnalysis = createResultAnalysisModule(store, router);
  const reportCard = createReportCardModule(store, router, resAnalysis.buildBattleReportText);
  const questRunner = createQuestRunnerModule(store, router, party);
  const campaignMap = createCampaignMapModule(
    store,
    router,
    party.computePartyRoster,
    questRunner.initQuestMission
  );
  const questHall = createQuestHallModule(
    store,
    router,
    party.computePartyRoster,
    questRunner.initQuestMission,
    campaignMap.openCampaign
  );
  const devGallery = createDevGalleryModule(store);

  router.setGuildRenameHook(() => {
    if (store.state.quizResult && $("report-preview-text")) {
      $("report-preview-text").textContent = resAnalysis.buildBattleReportText();
    }
    if (store.state.currentPage === "page-landing") bbs.renderBbsBoard();
    if (store.state.currentPage === "page-result-guild") resAnalysis.renderResultGuildPage();
    if (store.state.currentPage === "page-party-main") party.renderPartyMainPage();
    if (store.state.currentPage === "page-quest-hall") questHall.renderGuildHeroBar();
  });
  router.setResetHook(() => {
    party.computePartyRoster();
  });

  router.registerRenderers({
    "page-landing": () => { quiz.renderLandingPage(); bbs.renderBbsBoard(); },
    "page-pick-role": quiz.renderPickRolePage,
    "page-quiz": quiz.renderQuizQuestion,
    "page-class-pick": classPick.renderClassPickPage,
    "page-result-hero": resHero.renderResultHeroPage,
    "page-result-avatar": () => {
      resHero.renderResultAvatarPage();
      const box = $("avatar-reality-block");
      if (box) {
        box.style.display = store.state.isDemoMode ? "none" : "";
        if (!store.state.isDemoMode) {
          resAnalysis.renderRealityBlock("res-reality-grid", "res-reality-feedback", Boolean(store.state.adventureStarted));
        }
      }
    },
    "page-result-deep": resAnalysis.renderResultDeepPage,
    "page-result-guild": resAnalysis.renderResultGuildPage,
    "page-party-main": party.renderPartyMainPage,
    "page-party-gallery": party.renderPartyGalleryPage,
    "page-quest-hall": questHall.renderQuestHallPage,
    "page-campaign-map": campaignMap.renderCampaignMapPage,
    "page-quest-shop": questHall.renderQuestShopPage,
    "page-quest-setup": questHall.renderQuestSetupPage,
    "page-quest-relay": questRunner.renderQuestRelayPage,
    "page-quest-proof": questRunner.renderQuestProofPage,
    "page-quest-peer": questRunner.renderQuestPeerPage
  });

  async function switchLanguage(nextLang) {
    const oldNpcs = [...store.data.npcs];
    const oldRoster = [...store.state.partyRoster];
    const nextData = await loadGameData(nextLang);
    store.setData(nextData);
    initI18n(nextLang, nextData.ui, { syncUrl: true });
    initSprites(nextData.palettes, nextData.npcs);
    syncDefaultNames(store.state, nextData);

    const nameMap = {};
    oldNpcs.forEach((npc, i) => {
      if (nextData.npcs[i]) nameMap[npc.name] = nextData.npcs[i].name;
    });
    const oldPlayer = oldRoster.find((m) => m.isPlayer);
    party.computePartyRoster();
    const newPlayer = store.state.partyRoster.find((m) => m.isPlayer);
    if (oldPlayer && newPlayer) nameMap[oldPlayer.name] = newPlayer.name;

    store.state.questWitnesses = new Set([...store.state.questWitnesses].map((n) => nameMap[n] || n));
    const remappedRatings = {};
    Object.entries(store.state.peerRatings).forEach(([k, v]) => { remappedRatings[nameMap[k] || k] = v; });
    store.state.peerRatings = remappedRatings;
    const remappedSigs = {};
    Object.entries(store.state.signatures || {}).forEach(([k, v]) => {
      remappedSigs[k === "__player__" ? k : (nameMap[k] || k)] = v;
    });
    store.state.signatures = remappedSigs;

    applyStaticI18n(document);
    const inp = $("player-name-input");
    if (inp) inp.value = DEF_PLAYER_NAMES.has(store.state.playerName) ? "" : store.state.playerName;
    quiz.renderLandingInsignias();
    router.updateTopHud();
    router.goToPage(store.state.currentPage, { noScroll: true });
    devGallery.refreshIfOpen();
    store.saveState();
  }

  on("btn-lang", () => {
    Audio.playClick();
    switchLanguage(getLang() === "ja" ? "zh" : "ja");
  });

  quiz.renderLandingInsignias();
  $("player-name-input").value = DEF_PLAYER_NAMES.has(store.state.playerName) ? "" : store.state.playerName;
  party.computePartyRoster();
  router.updateTopHud();

  router.bindGlobalNavEvents();
  quiz.bindQuizEvents();
  classPick.bindClassPickEvents();
  resHero.bindResultHeroEvents();
  resAnalysis.bindResultAnalysisEvents();
  reportCard.bindReportCardEvents();
  party.bindPartyEvents();
  campaignMap.bindCampaignMapEvents();
  questHall.bindQuestHallEvents();
  questRunner.bindQuestRunnerEvents();
  devGallery.bindDevGalleryEvents();

  router.goToPage("page-landing", { noScroll: true });
  initCjkTypography();
  document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
}

bootstrap().catch((err) => {
  console.error("[URAMONOGATARI] 啟動失敗:", err);
});
