// PTT 風格公會 BBS 佈告欄模組（5 分類發文、200 字內文上限與推／噓／→ 推文系統）

import { $, qsa, on, esc, nowTimeStr } from "./dom.js?v=20261217zu";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { t } from "./i18n.js?v=20261216ja";

const mmddStr = () => {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
};

const PUSH_LABELS = { push: "推", boo: "噓", arrow: "→" };

export function createBbsModule(store, router) {
  const { data, state } = store;
  let viewMode = "list"; // "list" | "compose" | "detail"
  let activeFilter = "all";
  let activePostId = null;
  let composeCat = "proposal";
  let pushType = "push";

  const getCfg = () => data.config.bbs || { maxTitleLength: 40, maxBodyLength: 200, maxPushLength: 60, categories: [], seedPosts: [] };
  const getCatTag = (catId) => getCfg().categories.find((c) => c.id === catId)?.tag || `[${catId}]`;

  function ensurePosts() {
    if (!Array.isArray(state.bbsPosts)) {
      state.bbsPosts = (getCfg().seedPosts || []).map((p) => ({
        ...p,
        pushes: (p.pushes || []).map((x) => ({ ...x }))
      }));
    }
    return state.bbsPosts;
  }

  function pushScoreBadge(pushes) {
    const net = (pushes || []).reduce((acc, p) => acc + (p.type === "push" ? 1 : p.type === "boo" ? -1 : 0), 0);
    if (net >= 99) return `<span class="ptt-cnt is-hot">爆</span>`;
    if (net >= 10) return `<span class="ptt-cnt is-warm">${net}</span>`;
    if (net > 0) return `<span class="ptt-cnt is-pos">${net}</span>`;
    if (net < 0) return `<span class="ptt-cnt is-neg">X${Math.min(9, Math.abs(net))}</span>`;
    return `<span class="ptt-cnt is-zero">0</span>`;
  }

  function openListView() {
    viewMode = "list";
    activePostId = null;
    renderBbsBoard();
  }

  function renderListHtml(posts, cfg) {
    const filtered = activeFilter === "all" ? posts : posts.filter((p) => p.cat === activeFilter);
    const filtersHtml = [
      `<button type="button" class="bbs-cat-pill${activeFilter === "all" ? " active" : ""}" data-bbs-filter="all">${t("bbs.filterAll")}</button>`,
      ...cfg.categories.map((c) =>
        `<button type="button" class="bbs-cat-pill cat-${c.id}${activeFilter === c.id ? " active" : ""}" data-bbs-filter="${c.id}">${esc(c.tag)}</button>`
      )
    ].join("");
    const rowsHtml = filtered.length
      ? filtered.map((p) => `
        <button type="button" class="ptt-row" data-post-id="${esc(p.id)}">
          ${pushScoreBadge(p.pushes)}
          <span class="ptt-row-main">
            <span class="ptt-row-title"><span class="ptt-cat cat-${esc(p.cat)}">${esc(getCatTag(p.cat))}</span> ${esc(p.title)}</span>
            <span class="ptt-row-meta"><span>${esc(p.author)}</span><span>${esc(p.date)} · ${(p.pushes || []).length} 則</span></span>
          </span>
        </button>`).join("")
      : `<div class="bbs-empty">${t("bbs.empty")}</div>`;
    return `
      <div class="bbs-head">
        <div class="bbs-board-name">${uiIcon("scroll", "ic-sm ic-gold")} <span>${esc(state.guildName)} · ${t("bbs.boardTitle")}</span></div>
        <button type="button" id="btn-bbs-compose" class="btn btn-gold btn-sm">+ ${t("bbs.btnNewPost")}</button>
      </div>
      <div class="bbs-filter-row" id="bbs-filter-row">${filtersHtml}</div>
      <div class="ptt-list" id="bbs-post-list">${rowsHtml}</div>
    `;
  }

  function renderComposeHtml(cfg) {
    const cats = cfg.categories.map((c) =>
      `<button type="button" class="bbs-cat-pill cat-${c.id}${composeCat === c.id ? " active" : ""}" data-compose-cat="${c.id}">${esc(c.tag)}</button>`
    ).join("");
    return `
      <div class="bbs-head">
        <div class="bbs-board-name">${uiIcon("edit", "ic-sm ic-gold")} <span>${t("bbs.composeTitle")}</span></div>
        <button type="button" id="btn-bbs-cancel" class="btn btn-secondary btn-sm">${t("bbs.btnCancel")}</button>
      </div>
      <div class="bbs-compose-box">
        <div class="bbs-field-lbl">${t("bbs.catLabel")}</div>
        <div class="bbs-filter-row" id="bbs-compose-cats">${cats}</div>
        <div class="bbs-field-lbl">${t("bbs.titleLabel")}</div>
        <div class="bbs-title-row">
          <span id="bbs-title-prefix" class="ptt-cat cat-${esc(composeCat)}">${esc(getCatTag(composeCat))}</span>
          <input id="bbs-title-input" class="text-input" type="text" maxlength="${cfg.maxTitleLength}" placeholder="${t("bbs.titlePh")}" />
        </div>
        <div class="bbs-field-head">
          <span class="bbs-field-lbl" style="margin:0;">${t("bbs.bodyLabel")}</span>
          <span id="bbs-char-count" class="bbs-char-count">0 / ${cfg.maxBodyLength}</span>
        </div>
        <textarea id="bbs-body-input" class="bbs-textarea" rows="5" maxlength="${cfg.maxBodyLength}" placeholder="${t("bbs.bodyPh")}"></textarea>
        <div class="bbs-compose-actions">
          <button type="button" id="btn-bbs-cancel-btm" class="btn btn-secondary btn-sm">${t("bbs.btnCancel")}</button>
          <button type="button" id="btn-bbs-submit" class="btn btn-primary btn-sm dq-cursor">${t("bbs.btnSubmit")}</button>
        </div>
      </div>
    `;
  }

  function renderDetailHtml(post, cfg) {
    const pushesHtml = (post.pushes || []).length
      ? post.pushes.map((p) => `
        <div class="ptt-push-line">
          <span class="ptt-tag is-${esc(p.type)}">${PUSH_LABELS[p.type] || "→"}</span>
          <span class="ptt-push-body"><span class="ptt-author">${esc(p.author)}</span><span class="ptt-colon">: </span><span class="ptt-text">${esc(p.text)}</span></span>
          <span class="ptt-time">${esc(p.time)}</span>
        </div>`).join("")
      : `<div class="bbs-empty">${t("bbs.pushEmpty")}</div>`;
    return `
      <div class="bbs-head">
        <button type="button" id="btn-bbs-back" class="btn btn-secondary btn-sm">← ${t("bbs.btnBackList")}</button>
        ${pushScoreBadge(post.pushes)}
      </div>
      <div class="ptt-article-hdr">
        <div class="ptt-hdr-row"><span class="ptt-hdr-lbl">${t("bbs.hdrAuthor")}</span><span class="ptt-hdr-val">${esc(post.author)}</span><span class="ptt-hdr-lbl">${t("bbs.hdrBoard")}</span><span class="ptt-hdr-val">${esc(state.guildName)}</span></div>
        <div class="ptt-hdr-row"><span class="ptt-hdr-lbl">${t("bbs.hdrTitle")}</span><span class="ptt-hdr-val ptt-hdr-full"><span class="ptt-cat cat-${esc(post.cat)}">${esc(getCatTag(post.cat))}</span> ${esc(post.title)}</span></div>
        <div class="ptt-hdr-row"><span class="ptt-hdr-lbl">${t("bbs.hdrTime")}</span><span class="ptt-hdr-val ptt-hdr-full">${esc(post.time)}</span></div>
      </div>
      <div class="ptt-article-body">${esc(post.body)}</div>
      <div class="ptt-divider">── ${t("bbs.pushSectionTitle")} ──</div>
      <div class="ptt-push-list">${pushesHtml}</div>
      <div class="ptt-push-form">
        <div class="ptt-type-group" id="bbs-push-types">
          <button type="button" class="ptt-type-btn is-push${pushType === "push" ? " active" : ""}" data-ptype="push">推</button>
          <button type="button" class="ptt-type-btn is-boo${pushType === "boo" ? " active" : ""}" data-ptype="boo">噓</button>
          <button type="button" class="ptt-type-btn is-arrow${pushType === "arrow" ? " active" : ""}" data-ptype="arrow">→</button>
        </div>
        <input id="bbs-push-input" class="text-input ptt-push-input" type="text" maxlength="${cfg.maxPushLength}" placeholder="${t("bbs.pushPh")}" />
        <button type="button" id="btn-bbs-push-send" class="btn btn-gold btn-sm">${t("bbs.btnPush")}</button>
      </div>
    `;
  }

  function bindCurrentView(posts, cfg) {
    if (viewMode === "list") {
      on("btn-bbs-compose", () => {
        composeCat = activeFilter !== "all" ? activeFilter : (cfg.categories[0]?.id || "proposal");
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
        pushType = "push";
        Audio.playClick();
        renderBbsBoard();
      }));
    } else if (viewMode === "compose") {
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
      on("btn-bbs-cancel", () => { Audio.playClick(); openListView(); });
      on("btn-bbs-cancel-btm", () => { Audio.playClick(); openListView(); });
      on("btn-bbs-submit", () => {
        const title = ($("bbs-title-input")?.value || "").trim().slice(0, cfg.maxTitleLength);
        const body = ($("bbs-body-input")?.value || "").trim().slice(0, cfg.maxBodyLength);
        if (!title) return router.showToast(t("bbs.toast.needTitle"), "alert");
        if (!body) return router.showToast(t("bbs.toast.needBody"), "alert");
        const date = mmddStr();
        const post = {
          id: `p_${Date.now()}`, cat: composeCat, title, body,
          author: state.playerName, date, time: `${date} ${nowTimeStr()}`, pushes: []
        };
        posts.unshift(post);
        store.saveState();
        Audio.playAwaken();
        router.showToast(t("bbs.toast.posted"), "scroll");
        activePostId = post.id;
        viewMode = "detail";
        renderBbsBoard();
      });
    } else if (viewMode === "detail") {
      on("btn-bbs-back", () => { Audio.playClick(); openListView(); });
      qsa("bbs-push-types", "[data-ptype]").forEach((btn) => btn.addEventListener("click", () => {
        pushType = btn.dataset.ptype;
        qsa("bbs-push-types", "[data-ptype]").forEach((b) => b.classList.toggle("active", b === btn));
        Audio.playClick();
      }));
      const submitPush = () => {
        const post = posts.find((p) => p.id === activePostId);
        const text = ($("bbs-push-input")?.value || "").trim().slice(0, cfg.maxPushLength);
        if (!post || !text) return router.showToast(t("bbs.toast.needPush"), "alert");
        post.pushes = post.pushes || [];
        post.pushes.push({ type: pushType, author: state.playerName, text, time: `${mmddStr()} ${nowTimeStr()}` });
        store.saveState();
        Audio.playCheck();
        router.showToast(t("bbs.toast.pushed"), "check");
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
    if (viewMode === "detail" && !posts.some((p) => p.id === activePostId)) viewMode = "list";
    el.innerHTML = viewMode === "compose"
      ? renderComposeHtml(cfg)
      : viewMode === "detail"
        ? renderDetailHtml(posts.find((p) => p.id === activePostId), cfg)
        : renderListHtml(posts, cfg);
    bindCurrentView(posts, cfg);
  }

  return { renderBbsBoard, openListView };
}
