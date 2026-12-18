// 戰役長條卷軸地圖渲染與 8 款 JRPG 地點／怪物場景向量插畫

import { esc } from "./dom.js";
import { t } from "./i18n.js?v=20261216ja";

const SCENE_SVGS = {
  camp: `<svg viewBox="0 0 120 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="120" height="116" fill="#13244a"/>
    <circle cx="95" cy="22" r="10" fill="#ffe899" opacity="0.9"/>
    <circle cx="22" cy="18" r="1.8" fill="#fff"/><circle cx="48" cy="14" r="1.5" fill="#fff"/><circle cx="72" cy="24" r="1.6" fill="#fff"/>
    <path d="M0 78 Q35 64 70 76 T120 72 L120 116 L0 116 Z" fill="#1d3c36"/>
    <path d="M18 82 L44 38 L70 82 Z" fill="#d9a15b" stroke="#2c1b0e" stroke-width="2.5"/>
    <path d="M44 38 L52 82 L36 82 Z" fill="#5e3719"/>
    <path d="M80 86 L96 86 L92 92 L84 92 Z" fill="#6b3e1e"/>
    <path d="M88 64 C94 72 95 79 88 85 C81 79 82 72 88 64 Z" fill="#ff7b29"/>
    <path d="M88 71 C91 76 91 80 88 84 C85 80 85 76 88 71 Z" fill="#ffe36e"/>
    <rect x="0" y="96" width="120" height="20" fill="#162e29"/>
  </svg>`,
  meadow: `<svg viewBox="0 0 120 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="120" height="116" fill="#2a5c8a"/>
    <ellipse cx="32" cy="22" rx="16" ry="7" fill="#dceeff" opacity="0.85"/>
    <ellipse cx="88" cy="28" rx="14" ry="6" fill="#dceeff" opacity="0.8"/>
    <path d="M0 72 Q40 54 78 68 T120 64 L120 116 L0 116 Z" fill="#3a8a4b"/>
    <path d="M0 86 Q60 76 120 88 L120 116 L0 116 Z" fill="#286b3a"/>
    <rect x="20" y="54" width="5" height="24" fill="#7c4e24"/>
    <polygon points="14,56 36,56 41,61 36,66 14,66" fill="#d9b273" stroke="#3c2410" stroke-width="2"/>
    <path d="M74 84 C58 84 56 64 74 52 C92 64 90 84 74 84 Z" fill="#4ad4ff" stroke="#0c3454" stroke-width="2.5"/>
    <circle cx="67" cy="70" r="3" fill="#fff"/><circle cx="81" cy="70" r="3" fill="#fff"/>
    <circle cx="68" cy="70" r="1.5" fill="#091d36"/><circle cx="80" cy="70" r="1.5" fill="#091d36"/>
    <path d="M69 77 Q74 81 79 77" stroke="#091d36" stroke-width="2" fill="none" stroke-linecap="round"/>
  </svg>`,
  forest: `<svg viewBox="0 0 120 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="120" height="116" fill="#12282d"/>
    <polygon points="22,18 6,68 38,68" fill="#1c473e"/><polygon points="22,40 4,84 40,84" fill="#173b34"/>
    <polygon points="96,16 78,68 114,68" fill="#1c473e"/><polygon points="96,38 76,84 116,84" fill="#173b34"/>
    <rect x="0" y="80" width="120" height="36" fill="#112722"/>
    <ellipse cx="60" cy="90" rx="52" ry="8" fill="#6fd8c6" opacity="0.18"/>
    <path d="M46 66 L36 58 L48 60 Z M74 66 L84 58 L72 60 Z" fill="#67b85c" stroke="#142912" stroke-width="1.8"/>
    <circle cx="60" cy="68" r="14" fill="#67b85c" stroke="#142912" stroke-width="2.2"/>
    <rect x="49" y="80" width="22" height="16" rx="4" fill="#5e3d24" stroke="#1c1108" stroke-width="2"/>
    <circle cx="54" cy="66" r="2.8" fill="#ffe14d"/><circle cx="66" cy="66" r="2.8" fill="#ffe14d"/>
    <path d="M54 74 L57 72 L60 75 L63 72 L66 74" stroke="#142912" stroke-width="2" fill="none"/>
  </svg>`,
  mountain: `<svg viewBox="0 0 120 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="120" height="116" fill="#233252"/>
    <polygon points="4,86 38,24 72,86" fill="#4f607d"/><polygon points="26,46 38,24 50,46 42,42 38,48 33,42" fill="#e6eefc"/>
    <polygon points="56,86 88,30 120,86" fill="#3c4b66"/>
    <rect x="0" y="84" width="120" height="32" fill="#38404f"/>
    <rect x="44" y="54" width="32" height="28" rx="6" fill="#8b94a3" stroke="#242933" stroke-width="2.5"/>
    <rect x="33" y="60" width="12" height="20" rx="3" fill="#747d8c" stroke="#242933" stroke-width="2"/>
    <rect x="75" y="60" width="12" height="20" rx="3" fill="#747d8c" stroke="#242933" stroke-width="2"/>
    <rect x="52" y="62" width="6" height="4" fill="#ffba3b"/><rect x="62" y="62" width="6" height="4" fill="#ffba3b"/>
    <path d="M18 82 Q22 72 18 64 M26 84 Q30 74 26 66" stroke="#b5e7ff" stroke-width="2" fill="none" opacity="0.7"/>
  </svg>`,
  volcano: `<svg viewBox="0 0 120 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="120" height="116" fill="#33111d"/>
    <polygon points="10,92 48,26 72,26 110,92" fill="#4f2222"/>
    <path d="M52 26 Q60 44 54 64 T64 92" stroke="#ff6229" stroke-width="5" fill="none"/>
    <path d="M36 52 L20 38 L38 42 Z M84 52 L100 38 L82 42 Z" fill="#c92e2e" stroke="#260808" stroke-width="2"/>
    <ellipse cx="60" cy="64" rx="18" ry="14" fill="#d93829" stroke="#260808" stroke-width="2.4"/>
    <polygon points="48,52 42,40 54,48" fill="#ffd166"/><polygon points="72,52 78,40 66,48" fill="#ffd166"/>
    <circle cx="53" cy="62" r="2.8" fill="#ffe97d"/><circle cx="67" cy="62" r="2.8" fill="#ffe97d"/>
    <path d="M54 71 Q60 76 66 71" stroke="#ffe97d" stroke-width="2" fill="none"/>
    <rect x="0" y="90" width="120" height="26" fill="#240b12"/>
  </svg>`,
  gate: `<svg viewBox="0 0 120 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="120" height="116" fill="#18172e"/>
    <rect x="16" y="24" width="88" height="68" fill="#343854" stroke="#0d0e1a" stroke-width="2.5"/>
    <path d="M40 92 L40 54 A20 20 0 0 1 80 54 L80 92 Z" fill="#121224" stroke="#858fb3" stroke-width="2.5"/>
    <circle cx="26" cy="48" r="5" fill="#ff9436"/><circle cx="94" cy="48" r="5" fill="#ff9436"/>
    <rect x="52" y="54" width="16" height="14" rx="3" fill="#636d8f" stroke="#0d0e1a" stroke-width="2"/>
    <rect x="55" y="59" width="10" height="3" fill="#ff5454"/>
    <rect x="49" y="68" width="22" height="22" rx="3" fill="#464d6b" stroke="#0d0e1a" stroke-width="2"/>
    <line x1="76" y1="42" x2="76" y2="90" stroke="#d9e4ff" stroke-width="3"/>
    <rect x="0" y="90" width="120" height="26" fill="#111221"/>
  </svg>`,
  castle: `<svg viewBox="0 0 120 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="120" height="116" fill="#22091b"/>
    <path d="M22 10 L32 28 L25 28 L35 44" stroke="#ff66b5" stroke-width="2.2" fill="none"/>
    <path d="M98 12 L88 30 L95 30 L85 44" stroke="#ffd84d" stroke-width="2.2" fill="none"/>
    <path d="M18 92 V42 H32 V26 H44 V42 H54 V20 L60 10 L66 20 V42 H76 V26 H88 V42 H102 V92 Z" fill="#3a1638" stroke="#110412" stroke-width="2.4"/>
    <path d="M48 92 V64 A12 12 0 0 1 72 64 V92 Z" fill="#140514"/>
    <path d="M46 58 L38 44 L54 52 Z M74 58 L82 44 L66 52 Z" fill="#ff4757"/>
    <circle cx="60" cy="66" r="11" fill="#1b071e" stroke="#ff4757" stroke-width="2"/>
    <circle cx="56" cy="65" r="2.3" fill="#ffea59"/><circle cx="64" cy="65" r="2.3" fill="#ffea59"/>
    <rect x="0" y="90" width="120" height="26" fill="#160512"/>
  </svg>`,
  epilogue: `<svg viewBox="0 0 120 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="120" height="116" fill="#2c2459"/>
    <circle cx="60" cy="66" r="36" fill="#ffd84d" opacity="0.22"/>
    <circle cx="60" cy="66" r="24" fill="#ffd84d" opacity="0.32"/>
    <path d="M26 76 L34 40 L50 56 L60 32 L70 56 L86 40 L94 76 Z" fill="#ffd84d" stroke="#593a00" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="28" y="76" width="64" height="10" rx="3" fill="#f5b82e" stroke="#593a00" stroke-width="2.4"/>
    <circle cx="60" cy="60" r="4" fill="#ff4f6d"/><circle cx="44" cy="66" r="3" fill="#4be8ff"/><circle cx="76" cy="66" r="3" fill="#5ce68a"/>
    <rect x="0" y="92" width="120" height="24" fill="#1e1740"/>
  </svg>`
};

export function renderScrollMapHtml(campaign, progress, opts = {}) {
  const compact = Boolean(opts.compact);
  const interactive = opts.interactive !== false;
  const entries = progress.visibleStages || (campaign.stages || []).map((st, idx) => ({ st, idx }));

  const clearedEntries = entries.filter(({ idx }) => progress.clearedSet.has(idx));
  const curEntry = progress.isAllCleared
    ? entries[entries.length - 1]
    : entries.find(({ idx }) => idx === progress.nextIdx) || entries[0];
  const hiddenCount = entries.filter(({ idx }) => !progress.clearedSet.has(idx) && idx !== curEntry?.idx).length;

  const rolledTopHtml = clearedEntries.length
    ? `<div class="dscroll-rolled-top">${clearedEntries
        .map(({ st, idx }) => {
          const tag = interactive ? "button" : "div";
          const attrs = interactive ? `type="button" data-camp-id="${esc(campaign.questId)}" data-stage-idx="${idx}"` : "";
          return `<${tag} class="dscroll-rolled-chip" ${attrs}><span class="dscroll-chk">✓</span><span class="dscroll-chip-lbl">${esc(st.code)}</span></${tag}>`;
        })
        .join("")}</div>`
    : "";

  const sceneSvg = SCENE_SVGS[curEntry?.st?.terrain] || SCENE_SVGS.camp;
  const sceneCls = [
    "dscroll-open-scene",
    curEntry?.st?.isBoss ? "is-boss" : "",
    curEntry?.st?.isEpilogue ? "is-epilogue" : "",
    progress.isAllCleared ? "is-victory" : ""
  ].filter(Boolean).join(" ");
  const sceneTag = interactive ? "button" : "div";
  const sceneAttrs = interactive && curEntry
    ? `type="button" data-camp-id="${esc(campaign.questId)}" data-stage-idx="${curEntry.idx}"`
    : "";
  const spotLabel = curEntry?.st?.spot || curEntry?.st?.name || "";
  const curBadge = progress.isAllCleared
    ? `✓ ${t("campaign.statusAllCleared")}`
    : `▶ ${curEntry?.st?.code || ""}`;

  const statusText = progress.isAllCleared
    ? t("campaign.statusAllCleared")
    : t("campaign.progressCount", { cur: progress.clearedCount, total: progress.total });

  const bottomCapText = hiddenCount > 0
    ? t("campaign.scrollRolledRem", { n: hiddenCount })
    : curEntry?.st?.isBoss && !progress.isAllCleared
      ? t("campaign.scrollBottomBoss")
      : t("campaign.scrollBottomEnd");

  return `<div class="dscroll-shell${compact ? " is-compact" : ""}">
    <div class="dscroll-roller top" aria-hidden="true"><span class="roller-cap"></span><span class="roller-bar"></span><span class="roller-cap"></span></div>
    <div class="dscroll-paper">
      <div class="dscroll-head">
        <div class="dscroll-kicker">${esc(t("campaign.mapHeading"))}</div>
        <div class="dscroll-progress-meta">${esc(statusText)}</div>
        <div class="dmap-bar"><div class="dmap-bar-fill" style="width:${progress.pct}%"></div></div>
      </div>
      ${rolledTopHtml}
      ${curEntry ? `<${sceneTag} class="${sceneCls}" ${sceneAttrs}>
        <div class="dscroll-scene-badge">${esc(curBadge)}</div>
        <div class="dscroll-scene-art">${sceneSvg}</div>
        <div class="dscroll-scene-spot">${esc(spotLabel)}</div>
      </${sceneTag}>` : ""}
      <div class="dscroll-bottom-seal${hiddenCount > 0 ? " is-sealed" : " is-end"}">${hiddenCount > 0 ? "🔒 " : "✦ "}${esc(bottomCapText)}</div>
    </div>
    <div class="dscroll-roller bottom" aria-hidden="true"><span class="roller-cap"></span><span class="roller-bar"></span><span class="roller-cap"></span></div>
  </div>`;
}
