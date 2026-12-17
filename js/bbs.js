// PTT 風格公會 BBS 佈告欄狀態控制與事件綁定（依任務分版＋自由閒聊版、純箭頭 → 留言）

import { $, qsa, on, nowTimeStr } from "./dom.js?v=20261217zu";
import * as Audio from "./audio.js";
import { t } from "./i18n.js?v=20261216ja";
import {
  FREE_BOARD_ID,
  renderBoardsView,
  renderBoardThreadsView,
  renderComposeView,
  renderDetailView
} from "./bbsViews.js?v=20261217zzf";

const mmddStr = () => {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
};

export function createBbsModule(store, router) {
  const { data, state } = store;
  let viewMode = "boards"; // "boards" | "list" | "compose" | "detail"
  let boardGroup = "all";  // "all" | "lv1" | "lv2" | "lv3"
  let activeBoardId = null;
  let activeFilter = "all";
  let activePostId = null;
  let composeBoard = FREE_BOARD_ID;
  let composeCat = "proposal";

  const getCfg = () => data.config.bbs || { maxTitleLength: 40, maxBodyLength: 200, maxPushLength: 60, categories: [], seedPosts: [] };
  const getCatTag = (catId) => getCfg().categories.find((c) => c.id === catId)?.tag || `[${catId}]`;

  function getBoards() {
    const questBoards = (data.quests || []).map((q) => ({
      id: q.id, group: `lv${q.lv}`, lvClass: `lv${q.lv}`, badge: q.code, name: q.name, sub: q.realName || ""
    }));
    questBoards.push({
      id: FREE_BOARD_ID, group: "free", lvClass: "free", badge: t("bbs.freeBoardBadge"),
      name: t("bbs.freeBoardName"), sub: t("bbs.freeBoardSub")
    });
    return questBoards;
  }

  const getBoard = (boardId) => getBoards().find((b) => b.id === boardId) || getBoards().find((b) => b.id === FREE_BOARD_ID);

  function ensurePosts() {
    if (!Array.isArray(state.bbsPosts)) {
      state.bbsPosts = (getCfg().seedPosts || []).map((p) => ({
        ...p,
        pushes: (p.pushes || []).map((x) => ({ ...x, type: "arrow" }))
      }));
    }
    state.bbsPosts.forEach((p) => {
      if (!p.board) p.board = (p.id === "seed_1" || p.id === "seed_2") ? "lv1_01" : FREE_BOARD_ID;
      if (Array.isArray(p.pushes)) p.pushes.forEach((x) => { x.type = "arrow"; });
    });
    return state.bbsPosts;
  }

  function awardBbsRoleExp(amount) {
    const res = store.addRoleExp(amount);
    if (res.leveledUp && $("landing-hero-role") && state.quizResult) {
      const r = data.roles[state.quizResult.primaryId];
      if (r) $("landing-hero-role").textContent = `${r.name} · Lv.${res.lvInfo.lv} ${res.lvInfo.title}`;
      Audio.playLevelUp();
    }
    return res;
  }

  function openListView() {
    viewMode = "boards";
    activeBoardId = null;
    activePostId = null;
    activeFilter = "all";
    renderBbsBoard();
  }

  function bindCurrentView(posts, cfg) {
    if (viewMode === "boards") {
      on("btn-bbs-compose", () => {
        composeBoard = activeBoardId || FREE_BOARD_ID;
        composeCat = cfg.categories[0]?.id || "proposal";
        viewMode = "compose";
        Audio.playClick();
        renderBbsBoard();
      });
      qsa("bbs-board-groups", "[data-board-group]").forEach((btn) => btn.addEventListener("click", () => {
        const grp = btn.dataset.boardGroup;
        Audio.playClick();
        if (grp === "jump_free") { activeBoardId = FREE_BOARD_ID; activeFilter = "all"; viewMode = "list"; }
        else { boardGroup = grp; }
        renderBbsBoard();
      }));
      qsa("bbs-board-list", ".ptt-board-row").forEach((row) => row.addEventListener("click", () => {
        activeBoardId = row.dataset.boardId;
        activeFilter = "all";
        viewMode = "list";
        Audio.playClick();
        renderBbsBoard();
      }));
    } else if (viewMode === "list") {
      on("btn-bbs-back-boards", () => { Audio.playClick(); openListView(); });
      on("btn-bbs-compose", () => {
        composeBoard = activeBoardId || FREE_BOARD_ID;
        composeCat = activeFilter !== "all" ? activeFilter : (activeBoardId === FREE_BOARD_ID ? "chat" : (cfg.categories[0]?.id || "proposal"));
        viewMode = "compose";
        Audio.playClick();
        renderBbsBoard();
      });
      qsa("bbs-filter-row", "[data-bbs-filter]").forEach((btn) => btn.addEventListener("click", () => {
        activeFilter = btn.dataset.bbsFilter;
        Audio.playClick();
        renderBbsBoard();
      }));
      qsa("bbs-post-list", ".ptt-row").forEach((row) => row.addEventListener("click", () => {
        activePostId = row.dataset.postId;
        viewMode = "detail";
        Audio.playClick();
        renderBbsBoard();
      }));
    } else if (viewMode === "compose") {
      on("bbs-board-select", (e) => { composeBoard = e.target.value; }, "change");
      qsa("bbs-compose-cats", "[data-compose-cat]").forEach((btn) => btn.addEventListener("click", () => {
        composeCat = btn.dataset.composeCat;
        qsa("bbs-compose-cats", "[data-compose-cat]").forEach((b) => b.classList.toggle("active", b === btn));
        const pre = $("bbs-title-prefix");
        if (pre) { pre.className = `ptt-cat cat-${composeCat}`; pre.textContent = getCatTag(composeCat); }
        Audio.playSelect();
      }));
      on("bbs-body-input", (e) => {
        const len = e.target.value.length;
        const cnt = $("bbs-char-count");
        if (cnt) {
          cnt.textContent = `${len} / ${cfg.maxBodyLength}`;
          cnt.classList.toggle("is-full", len >= cfg.maxBodyLength);
        }
      }, "input");
      const goBack = () => { Audio.playClick(); viewMode = activeBoardId ? "list" : "boards"; renderBbsBoard(); };
      on("btn-bbs-cancel", goBack);
      on("btn-bbs-cancel-btm", goBack);
      on("btn-bbs-submit", () => {
        const title = ($("bbs-title-input")?.value || "").trim().slice(0, cfg.maxTitleLength);
        const body = ($("bbs-body-input")?.value || "").trim().slice(0, cfg.maxBodyLength);
        if (!title) return router.showToast(t("bbs.toast.needTitle"), "alert");
        if (!body) return router.showToast(t("bbs.toast.needBody"), "alert");
        const date = mmddStr();
        const post = {
          id: `p_${Date.now()}`, board: composeBoard, cat: composeCat, title, body,
          author: state.playerName, date, time: `${date} ${nowTimeStr()}`, pushes: []
        };
        posts.unshift(post);
        const postExp = data.config.rewards?.bbsPostRoleExp ?? 5;
        const lvRes = awardBbsRoleExp(postExp);
        if (!lvRes.leveledUp) Audio.playAwaken();
        router.showToast(t("bbs.toast.posted", { exp: postExp }), "scroll");
        activeBoardId = composeBoard;
        activePostId = post.id;
        viewMode = "detail";
        renderBbsBoard();
      });
    } else if (viewMode === "detail") {
      on("btn-bbs-back", () => { Audio.playClick(); viewMode = activeBoardId ? "list" : "boards"; renderBbsBoard(); });
      const submitPush = () => {
        const post = posts.find((p) => p.id === activePostId);
        const text = ($("bbs-push-input")?.value || "").trim().slice(0, cfg.maxPushLength);
        if (!post || !text) return router.showToast(t("bbs.toast.needPush"), "alert");
        post.pushes = post.pushes || [];
        post.pushes.push({ type: "arrow", author: state.playerName, text, time: `${mmddStr()} ${nowTimeStr()}` });
        const replyExp = data.config.rewards?.bbsReplyRoleExp ?? 1;
        const lvRes = awardBbsRoleExp(replyExp);
        if (!lvRes.leveledUp) Audio.playCheck();
        router.showToast(t("bbs.toast.pushed", { exp: replyExp }), "check");
        renderBbsBoard();
      };
      on("btn-bbs-push-send", submitPush);
      on("bbs-push-input", (e) => { if (e.key === "Enter") submitPush(); }, "keydown");
    }
  }

  function renderBbsBoard() {
    const el = $("landing-bbs-section");
    if (!el) return;
    const show = Boolean(state.roleLocked && state.quizResult && !state.isDemoMode && state.adventureStarted);
    el.style.display = show ? "block" : "none";
    if (!show) return;
    const cfg = getCfg();
    const posts = ensurePosts();
    const boards = getBoards();
    if (viewMode === "detail" && !posts.some((p) => p.id === activePostId)) viewMode = activeBoardId ? "list" : "boards";
    if (viewMode === "list" && !activeBoardId) viewMode = "boards";
    const activePost = viewMode === "detail" ? posts.find((p) => p.id === activePostId) : null;
    el.innerHTML = viewMode === "compose"
      ? renderComposeView({ boards, cfg, composeBoard, composeCat, getCatTag })
      : viewMode === "detail" && activePost
        ? renderDetailView({ board: getBoard(activePost.board), post: activePost, cfg, getCatTag })
        : viewMode === "list"
          ? renderBoardThreadsView({ board: getBoard(activeBoardId), posts, cfg, activeFilter, getCatTag })
          : renderBoardsView({ guildName: state.guildName, boards, posts, boardGroup });
    bindCurrentView(posts, cfg);
  }

  return { renderBbsBoard, openListView };
}
