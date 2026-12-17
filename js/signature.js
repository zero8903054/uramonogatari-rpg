// 角色簽名檔顯示與行內即時編輯元件（支援隨時重新編輯與恢復預設）

import { esc } from "./dom.js";
import * as Audio from "./audio.js";
import { uiIcon } from "./icons.js";
import { t } from "./i18n.js?v=20261216ja";

export function getMemberSigKey(member) {
  return !member || member.isPlayer ? "__player__" : (member.shortName || member.name || "__player__");
}

export function mountSignatureBlock(container, { store, router, sigKey, defaultText, editable = true, onSaved }) {
  if (!container) return;
  const maxLen = store.data.config.defaults?.signatureMaxLen || 80;

  function renderView() {
    const custom = store.getCustomSignature(sigKey);
    const shown = custom || defaultText || "";
    if (!editable) {
      container.innerHTML = `<blockquote class="result-quote sig-quote">${esc(shown)}</blockquote>`;
      return;
    }
    container.innerHTML = `
      <div class="sig-box">
        <div class="sig-head">
          <span class="sig-label">${t("signature.label")}</span>
          <button type="button" class="sig-edit-btn">${uiIcon("edit", "ic-sm")} <span>${t("signature.btnEdit")}</span></button>
        </div>
        <blockquote class="result-quote sig-quote">${esc(shown)}</blockquote>
      </div>
    `;
    container.querySelector(".sig-edit-btn")?.addEventListener("click", () => {
      Audio.playClick();
      renderEdit();
    });
  }

  function renderEdit() {
    const custom = store.getCustomSignature(sigKey);
    container.innerHTML = `
      <div class="sig-box is-editing">
        <div class="sig-head">
          <span class="sig-label">${t("signature.label")}</span>
          <span class="sig-count">${custom.length} / ${maxLen}</span>
        </div>
        <textarea class="sig-input" maxlength="${maxLen}" rows="2" placeholder="${esc(t("signature.placeholder"))}">${esc(custom)}</textarea>
        <div class="sig-actions">
          ${custom ? `<button type="button" class="sig-btn sig-btn-reset">${t("signature.btnReset")}</button>` : ""}
          <button type="button" class="sig-btn sig-btn-cancel">${t("signature.btnCancel")}</button>
          <button type="button" class="sig-btn sig-btn-save">${t("signature.btnSave")}</button>
        </div>
      </div>
    `;
    const ta = container.querySelector(".sig-input");
    const cnt = container.querySelector(".sig-count");
    const syncCnt = () => { if (cnt && ta) cnt.textContent = `${ta.value.length} / ${maxLen}`; };
    const commit = (val) => {
      const cleaned = store.setSignature(sigKey, val);
      Audio.playSelect();
      router?.showToast(cleaned ? t("signature.toastSaved") : t("signature.toastReset"), "check");
      renderView();
      onSaved?.(cleaned);
    };
    ta?.addEventListener("input", syncCnt);
    ta?.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); commit(ta.value); }
      else if (e.key === "Escape") { Audio.playClick(); renderView(); }
    });
    container.querySelector(".sig-btn-save")?.addEventListener("click", () => commit(ta ? ta.value : ""));
    container.querySelector(".sig-btn-cancel")?.addEventListener("click", () => { Audio.playClick(); renderView(); });
    container.querySelector(".sig-btn-reset")?.addEventListener("click", () => commit(""));
    ta?.focus();
    ta?.setSelectionRange(ta.value.length, ta.value.length);
  }

  renderView();
}
