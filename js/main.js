// 應用程式進入點：載入外部 JSON、初始化模組、註冊分頁路由與事件

import { $ } from "./dom.js";
import { loadGameData } from "./dataLoader.js";
import { hydrateStaticIcons } from "./icons.js";
import { initSprites } from "./sprites.js?v=20261215c";
import { createStore } from "./state.js?v=20261216h";
import { createRouter } from "./router.js?v=20261216b";
import { createQuizModule } from "./quiz.js?v=20261216h";
import { createResultHeroModule } from "./resultHero.js?v=20261216h";
import { createResultAnalysisModule } from "./resultAnalysis.js?v=20261216f";
import { createPartyModule } from "./party.js?v=20261216g";
import { createQuestHallModule } from "./questHall.js?v=20261215";
import { createQuestRunnerModule } from "./questRunner.js?v=20261215c";

async function bootstrap() {
  hydrateStaticIcons(document);
  const data = await loadGameData();
  initSprites(data.palettes, data.npcs);

  const store = createStore(data);
  store.loadState();

  const router = createRouter(store);
  const party = createPartyModule(store, router);
  const quiz = createQuizModule(store, router, party.computePartyRoster);
  const resHero = createResultHeroModule(store, router);
  const resAnalysis = createResultAnalysisModule(store, router);
  const questRunner = createQuestRunnerModule(store, router, party);
  const questHall = createQuestHallModule(
    store,
    router,
    party.computePartyRoster,
    questRunner.initQuestMission
  );

  router.setGuildRenameHook(() => {
    if (store.state.quizResult && $("report-preview-text")) {
      $("report-preview-text").textContent = resAnalysis.buildBattleReportText();
    }
    if (store.state.currentPage === "page-party-main") party.renderPartyMainPage();
    if (store.state.currentPage === "page-quest-hall") questHall.renderGuildHeroBar();
  });

  router.registerRenderers({
    "page-quiz": quiz.renderQuizQuestion,
    "page-result-hero": resHero.renderResultHeroPage,
    "page-result-avatar": resHero.renderResultAvatarPage,
    "page-result-deep": resAnalysis.renderResultDeepPage,
    "page-result-guild": resAnalysis.renderResultGuildPage,
    "page-party-main": party.renderPartyMainPage,
    "page-party-gallery": party.renderPartyGalleryPage,
    "page-quest-hall": questHall.renderQuestHallPage,
    "page-quest-shop": questHall.renderQuestShopPage,
    "page-quest-setup": questHall.renderQuestSetupPage,
    "page-quest-relay": questRunner.renderQuestRelayPage,
    "page-quest-proof": questRunner.renderQuestProofPage,
    "page-quest-peer": questRunner.renderQuestPeerPage
  });

  quiz.renderLandingInsignias();
  const defPlayer = data.config.defaults.playerName;
  $("player-name-input").value = store.state.playerName === defPlayer ? "" : store.state.playerName;
  party.computePartyRoster();
  router.updateTopHud();

  router.bindGlobalNavEvents();
  quiz.bindQuizEvents();
  resHero.bindResultHeroEvents();
  resAnalysis.bindResultAnalysisEvents();
  party.bindPartyEvents();
  questHall.bindQuestHallEvents();
  questRunner.bindQuestRunnerEvents();

  router.goToPage("page-landing", { noScroll: true });
}

bootstrap().catch((err) => {
  console.error("[URAMONOGATARI] 啟動失敗:", err);
});
