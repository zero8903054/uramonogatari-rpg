// PTT 公會佈告欄純檢視模板（看板目錄、單版文章列、發文表單、文章內文與純箭頭留言）

import { esc } from "./dom.js?v=20261217zu";
import { uiIcon } from "./icons.js";
import { t } from "./i18n.js?v=20261216ja";

export const FREE_BOARD_ID = "free_chat";

export function replyBadgeHtml(pushes) {
  const n = (pushes || []).length;
  return `<span class="ptt-cnt ${n > 0 ? "is-pos" : "is-zero"}">→${n}</span>`;
}

export function renderBoardsView({ guildName, boards, posts, boardGroup }) {
  const counts = {};
  posts.forEach((p) => { counts[p.board] = (counts[p.board] || 0) + 1; });
  const visible = boardGroup === "all" ? boards : boards.filter((b) => b.group === boardGroup);
  const tabs = [
    ["all", t("bbs.boardGroupAll")],
    ["lv1", t("bbs.boardGroupLv1")],
    ["lv2", t("bbs.boardGroupLv2")],
    ["lv3", t("bbs.boardGroupLv3")],
    ["jump_free", t("bbs.freeBoardName")]
  ].map(([id, lbl]) =>
    `<button type="button" class="bbs-cat-pill${boardGroup === id ? " active" : ""}" data-board-group="${id}">${esc(lbl)}</button>`
  ).join("");
  const rows = visible.map((b) => {
    const cnt = counts[b.id] || 0;
    return `
      <button type="button" class="ptt-board-row${b.id === FREE_BOARD_ID ? " is-free" : ""}" data-board-id="${esc(b.id)}">
        <span class="ptt-b-badge is-${esc(b.lvClass)}">${esc(b.badge)}</span>
        <span class="ptt-b-main">
          <span class="ptt-b-name">${esc(b.name)}</span>
          ${b.sub ? `<span class="ptt-b-sub">${esc(b.sub)}</span>` : ""}
        </span>
        <span class="ptt-b-right">
          <span class="ptt-b-cnt${cnt > 0 ? " has-posts" : ""}">${esc(t("bbs.postCount", { n: cnt }))}</span>
          <span class="ptt-b-chev">›</span>
        </span>
      </button>`;
  }).join("");
  return `
    <div class="bbs-head">
      <div class="bbs-board-name">${uiIcon("scroll", "ic-sm ic-gold")} <span>${esc(guildName)} · ${t("bbs.boardTitle")}</span></div>
      <button type="button" id="btn-bbs-compose" class="btn btn-gold btn-sm">+ ${t("bbs.btnNewPost")}</button>
    </div>
    <div class="bbs-filter-row" id="bbs-board-groups">${tabs}</div>
    <div class="ptt-board-list" id="bbs-board-list">${rows}</div>
  `;
}

export function renderBoardThreadsView({ board, posts, cfg, activeFilter, getCatTag }) {
  const boardPosts = posts.filter((p) => p.board === board.id);
  const filtered = activeFilter === "all" ? boardPosts : boardPosts.filter((p) => p.cat === activeFilter);
  const filtersHtml = [
    `<button type="button" class="bbs-cat-pill${activeFilter === "all" ? " active" : ""}" data-bbs-filter="all">${t("bbs.filterAll")}</button>`,
    ...cfg.categories.map((c) =>
      `<button type="button" class="bbs-cat-pill cat-${c.id}${activeFilter === c.id ? " active" : ""}" data-bbs-filter="${c.id}">${esc(c.tag)}</button>`
    )
  ].join("");
  const rowsHtml = filtered.length
    ? filtered.map((p) => `
      <button type="button" class="ptt-row" data-post-id="${esc(p.id)}">
        ${replyBadgeHtml(p.pushes)}
        <span class="ptt-row-main">
          <span class="ptt-row-title"><span class="ptt-cat cat-${esc(p.cat)}">${esc(getCatTag(p.cat))}</span> ${esc(p.title)}</span>
          <span class="ptt-row-meta"><span>${esc(p.author)}</span><span>${esc(p.date)} · ${esc(t("bbs.replyCount", { n: (p.pushes || []).length }))}</span></span>
        </span>
      </button>`).join("")
    : `<div class="bbs-empty">${t("bbs.empty")}</div>`;
  return `
    <div class="bbs-head">
      <button type="button" id="btn-bbs-back-boards" class="btn btn-secondary btn-sm">← ${t("bbs.btnBackBoards")}</button>
      <button type="button" id="btn-bbs-compose" class="btn btn-gold btn-sm">+ ${t("bbs.btnNewPost")}</button>
    </div>
    <div class="bbs-active-board-bar">
      <span class="ptt-b-badge is-${esc(board.lvClass)}">${esc(board.badge)}</span>
      <span class="bbs-active-board-title">${esc(board.name)}</span>
      ${board.sub ? `<span class="bbs-active-board-sub">${esc(board.sub)}</span>` : ""}
    </div>
    <div class="bbs-filter-row" id="bbs-filter-row">${filtersHtml}</div>
    <div class="ptt-list" id="bbs-post-list">${rowsHtml}</div>
  `;
}

export function renderComposeView({ boards, cfg, composeBoard, composeCat, getCatTag }) {
  const groups = [
    ["lv1", t("bbs.boardGroupLv1")],
    ["lv2", t("bbs.boardGroupLv2")],
    ["lv3", t("bbs.boardGroupLv3")]
  ];
  const optHtml = groups.map(([g, lbl]) => {
    const items = boards.filter((b) => b.group === g)
      .map((b) => `<option value="${esc(b.id)}"${composeBoard === b.id ? " selected" : ""}>${esc(b.badge)} · ${esc(b.name)}</option>`)
      .join("");
    return `<optgroup label="${esc(lbl)}">${items}</optgroup>`;
  }).join("") + `<option value="${FREE_BOARD_ID}"${composeBoard === FREE_BOARD_ID ? " selected" : ""}>${esc(t("bbs.freeBoardName"))}</option>`;
  const cats = cfg.categories.map((c) =>
    `<button type="button" class="bbs-cat-pill cat-${c.id}${composeCat === c.id ? " active" : ""}" data-compose-cat="${c.id}">${esc(c.tag)}</button>`
  ).join("");
  return `
    <div class="bbs-head">
      <div class="bbs-board-name">${uiIcon("edit", "ic-sm ic-gold")} <span>${t("bbs.composeTitle")}</span></div>
      <button type="button" id="btn-bbs-cancel" class="btn btn-secondary btn-sm">${t("bbs.btnCancel")}</button>
    </div>
    <div class="bbs-compose-box">
      <div class="bbs-field-lbl">${t("bbs.boardLabel")}</div>
      <select id="bbs-board-select" class="bbs-board-select">${optHtml}</select>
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

export function renderDetailView({ board, post, cfg, getCatTag }) {
  const pushesHtml = (post.pushes || []).length
    ? post.pushes.map((p) => `
      <div class="ptt-push-line">
        <span class="ptt-tag is-arrow">→</span>
        <span class="ptt-push-body"><span class="ptt-author">${esc(p.author)}</span><span class="ptt-colon">: </span><span class="ptt-text">${esc(p.text)}</span></span>
        <span class="ptt-time">${esc(p.time)}</span>
      </div>`).join("")
    : `<div class="bbs-empty">${t("bbs.pushEmpty")}</div>`;
  return `
    <div class="bbs-head">
      <button type="button" id="btn-bbs-back" class="btn btn-secondary btn-sm">← ${t("bbs.btnBackList")}</button>
      ${replyBadgeHtml(post.pushes)}
    </div>
    <div class="ptt-article-hdr">
      <div class="ptt-hdr-row"><span class="ptt-hdr-lbl">${t("bbs.hdrAuthor")}</span><span class="ptt-hdr-val">${esc(post.author)}</span><span class="ptt-hdr-lbl">${t("bbs.hdrBoard")}</span><span class="ptt-hdr-val">${esc(board.name)}</span></div>
      <div class="ptt-hdr-row"><span class="ptt-hdr-lbl">${t("bbs.hdrTitle")}</span><span class="ptt-hdr-val ptt-hdr-full"><span class="ptt-cat cat-${esc(post.cat)}">${esc(getCatTag(post.cat))}</span> ${esc(post.title)}</span></div>
      <div class="ptt-hdr-row"><span class="ptt-hdr-lbl">${t("bbs.hdrTime")}</span><span class="ptt-hdr-val ptt-hdr-full">${esc(post.time)}</span></div>
    </div>
    <div class="ptt-article-body">${esc(post.body)}</div>
    <div class="ptt-divider">── ${t("bbs.pushSectionTitle")} ──</div>
    <div class="ptt-push-list">${pushesHtml}</div>
    <div class="ptt-push-form">
      <span class="ptt-arrow-prefix" aria-hidden="true">→</span>
      <input id="bbs-push-input" class="text-input ptt-push-input" type="text" maxlength="${cfg.maxPushLength}" placeholder="${t("bbs.pushPh")}" />
      <button type="button" id="btn-bbs-push-send" class="btn btn-gold btn-sm">${t("bbs.btnPush")}</button>
    </div>
  `;
}
