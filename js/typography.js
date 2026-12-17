// 全站中／日文排版引擎：標點後換行、首行「懸掛縮排對齊第二字、換行一律靠左

const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/;
const CLAUSE_RE =
  /(?:[^，。、！？；：」』）】》…—・｜×／,!?;:\n]|(?<!\s)[.:](?!\s|$))+(?:[，。、！？；：」』）】》…—・｜×／,!?;]+\s*|[.:](?:\s+|$))?/g;
const SKIP_TAGS = new Set([
  "SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "PRE", "CODE", "SVG", "CANVAS", "IMG"
]);
const QUOTE_SELECTOR = [
  "p", "blockquote", "li", "h1", "h2", "h3",
  ".toast-msg", ".q-desc", ".q-scenario", ".q-title", ".brief-desc", ".brief-title",
  ".card-desc", ".pick-role-desc", ".pick-card-desc", ".pick-card-quote",
  ".reveal-summary", ".lock-inline-note", ".swatch-shop-hint", ".warn-modal-desc",
  ".hero-intro", ".mode-sub", ".muted-note", ".log-entry", ".memo-bubble",
  ".reality-feedback", ".shop-card > div", ".opt-btn > span:last-child", ".align-detail > div"
].join(",");
const WRAP_SELECTOR = [
  "p", "h1", "h2", "h3", "blockquote", "li",
  ".view-sub", ".lock-inline-note", ".swatch-shop-hint", ".toast", ".toast-msg",
  ".reveal-summary", ".hero-intro", ".boss-banner", ".warn-modal-desc",
  ".class-pick-head > *", ".pick-card-meta > *", ".align-detail > div"
].join(",");

export function splitCjkClauses(text) {
  if (!text || !CJK_RE.test(text)) return [text];
  const out = text.match(CLAUSE_RE);
  return out && out.length ? out : [text];
}

function shouldSkip(node) {
  let cur = node.parentElement;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.classList?.contains("cjk-seg") || cur.hasAttribute("data-no-cjk")) return true;
    cur = cur.parentElement;
  }
  return false;
}

function segmentTextNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const targets = [];
  let n;
  while ((n = walker.nextNode())) {
    if (!n.nodeValue || !CJK_RE.test(n.nodeValue) || shouldSkip(n)) continue;
    const segs = splitCjkClauses(n.nodeValue);
    if (segs.length >= 2) targets.push([n, segs]);
  }
  for (const [textNode, segs] of targets) {
    const frag = document.createDocumentFragment();
    for (const seg of segs) {
      const sp = document.createElement("span");
      sp.className = "cjk-seg";
      sp.textContent = seg;
      frag.appendChild(sp);
    }
    textNode.parentNode?.replaceChild(frag, textNode);
  }
}

function applyQuoteHang(root) {
  root.querySelectorAll(QUOTE_SELECTOR).forEach((el) => {
    if (SKIP_TAGS.has(el.tagName) || el.closest("[data-no-cjk]")) return;
    const txt = (el.textContent || "").trim();
    const isQuote = txt.startsWith("「") || txt.startsWith("『");
    if (isQuote) {
      if (!el.dataset.cjkPadL) {
        el.dataset.cjkPadL = getComputedStyle(el).paddingLeft || "0px";
      }
      el.style.setProperty("--cjk-pad-l", el.dataset.cjkPadL);
      el.classList.add("cjk-hang-quote");
    } else if (el.classList.contains("cjk-hang-quote")) {
      el.classList.remove("cjk-hang-quote");
      el.style.removeProperty("--cjk-pad-l");
    }
  });
}

function applyWrapLeft(root) {
  root.querySelectorAll(WRAP_SELECTOR).forEach((el) => {
    if (el.querySelector("br")) {
      el.classList.add("cjk-wrap-left");
      return;
    }
    if (el.offsetWidth === 0 || el.offsetHeight === 0) return;
    const cs = getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 14) * 1.45;
    const padV = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const contentH = el.getBoundingClientRect().height - padV;
    el.classList.toggle("cjk-wrap-left", contentH > lh * 1.45);
  });
}

export function applyCjkTypography(root = document.body) {
  if (!root) return;
  segmentTextNodes(root);
  applyQuoteHang(root);
  applyWrapLeft(root);
}

export function initCjkTypography() {
  let applying = false;
  let rafId = 0;
  let resizeTimer = 0;

  const run = () => {
    rafId = 0;
    if (applying) return;
    applying = true;
    try {
      applyCjkTypography(document.body);
    } finally {
      applying = false;
    }
  };

  const schedule = () => {
    if (applying || rafId) return;
    rafId = requestAnimationFrame(run);
  };

  run();
  requestAnimationFrame(run);
  document.fonts?.ready?.then(() => schedule());
  const obs = new MutationObserver((muts) => {
    const relevant = muts.some(
      (m) => m.type !== "attributes" || m.target.classList?.contains("page-view") || m.target.id === "toast"
    );
    if (relevant) schedule();
  });
  obs.observe(document.body, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"]
  });
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!applying) applyWrapLeft(document.body);
    }, 100);
  });
}
