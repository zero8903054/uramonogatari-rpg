// 共用 DOM 查詢、跳脫與時間格式化工具

export const $ = (id) => document.getElementById(id);

export const qsa = (root, sel) =>
  (typeof root === "string" ? $(root) : root).querySelectorAll(sel);

export const on = (id, fn, ev = "click") => {
  const el = $(id);
  if (el) el.addEventListener(ev, fn);
};

export const esc = (str) =>
  String(str || "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])
  );

export const nowTimeStr = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export const todayDateStr = () => {
  const d = new Date();
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
};
