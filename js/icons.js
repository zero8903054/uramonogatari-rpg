// 兵科章同風格・純向量幾何 UI 圖示庫（fill="currentColor"）

const wrapSvg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="currentColor">${body}</g></svg>`;

const SWORD = `<polygon points="50,6 57,20 55,66 45,66 43,20"/><rect x="33" y="66" width="34" height="7" rx="1.5"/><rect x="46.5" y="73" width="7" height="14"/><polygon points="50,94 56,87 50,82 44,87"/>`;

const RAW_ICONS = {
  guild: `<path d="M50 4 L52.4 10.2 L58.6 12.6 L52.4 15 L50 21.2 L47.6 15 L41.4 12.6 L47.6 10.2 Z"/><path fill-rule="evenodd" d="M18 30 L28 30 L28 40 L37 40 L37 26 L46 26 L46 36 L54 36 L54 26 L63 26 L63 40 L72 40 L72 30 L82 30 L82 88 L18 88 Z M38 88 L38 66 C38 58 43.2 53 50 53 C56.8 53 62 58 62 66 L62 88 Z M26 48 L33 48 L33 58 L26 58 Z M67 48 L74 48 L74 58 L67 58 Z"/><rect x="12" y="88" width="76" height="6" rx="1.5"/>`,
  awaken: `<path fill-rule="evenodd" d="M50 8 L92 50 L50 92 L8 50 Z M50 18 L82 50 L50 82 L18 50 Z"/><path d="M50 24 L55.5 44.5 L76 50 L55.5 55.5 L50 76 L44.5 55.5 L24 50 L44.5 44.5 Z"/>`,
  shield: `<path fill-rule="evenodd" d="M50 8 L86 22 L86 52 C86 73 70 86 50 94 C30 86 14 73 14 52 L14 22 Z M50 17 L77 27.5 L77 51 C77 67.5 64.8 78 50 84.5 C35.2 78 23 67.5 23 51 L23 27.5 Z"/><path d="M50 29 L54.2 44.8 L70 49 L54.2 53.2 L50 69 L45.8 53.2 L30 49 L45.8 44.8 Z"/>`,
  scroll: `<path fill-rule="evenodd" d="M22 14 L82 14 C88 14 92 18 92 24 C92 30 88 34 82 34 L78 34 L78 78 C78 85 72 90 65 90 L18 90 C12 90 8 85.5 8 80 C8 74.5 12 70 18 70 L22 70 Z M32 24 L68 24 L68 78 L32 78 Z"/><rect x="39" y="34" width="22" height="5.5" rx="1"/><rect x="39" y="46" width="22" height="5.5" rx="1"/><rect x="39" y="58" width="15" height="5.5" rx="1"/>`,
  shop: `<polygon points="50,8 90,34 10,34"/><path d="M14 38 L86 38 L82 49 C78 49 74 46 72 43 C70 46 66 49 62 49 C58 49 54 46 50 43 C46 46 42 49 38 49 C34 49 30 46 28 43 C26 46 22 49 18 49 Z"/><path fill-rule="evenodd" d="M20 53 L80 53 L80 86 L20 86 Z M40 86 L40 64 L60 64 L60 86 Z"/><rect x="12" y="86" width="76" height="6" rx="1.5"/>`,
  archive: `<path d="M26 38 L6 28 L10 38 L26 44 Z"/><path d="M26 48 L11 44 L15 53 L26 54 Z"/><path d="M74 38 L94 28 L90 38 L74 44 Z"/><path d="M74 48 L89 44 L85 53 L74 54 Z"/><path fill-rule="evenodd" d="M50 18 A28 28 0 1 0 50 74 A28 28 0 1 0 50 18 Z M50 26 A20 20 0 1 1 50 66 A20 20 0 1 1 50 26 Z"/><path d="M50 32 L53.2 42.8 L64 46 L53.2 49.2 L50 60 L46.8 49.2 L36 46 L46.8 42.8 Z"/><polygon points="36,75 47,75 42,92 31,87"/><polygon points="64,75 53,75 58,92 69,87"/>`,
  theme_dq: `<g transform="rotate(45 50 50)">${SWORD}</g><g transform="rotate(-45 50 50)">${SWORD}</g>`,
  theme_parchment: `<path d="M84 12 C62 14 42 28 28 52 L20 74 L12 88 L26 80 L48 72 C70 58 84 38 84 12 Z M44 58 L35 63 L40 54 L66 28 L70 32 Z"/><rect x="14" y="84" width="72" height="6" rx="1.5"/>`,
  sound_on: `<polygon points="14,38 34,38 56,18 56,82 34,62 14,62"/><path d="M67 34 C74 40 74 60 67 66 L62 61 C66.5 56.5 66.5 43.5 62 39 Z"/><path d="M77 22 C90 34 90 66 77 78 L72 73 C81.5 63.5 81.5 36.5 72 27 Z"/>`,
  sound_off: `<polygon points="12,38 32,38 54,18 54,82 32,62 12,62"/><polygon points="65,33 72,26 80,34 88,26 95,33 87,41 95,49 88,56 80,48 72,56 65,49 73,41" transform="translate(-4, 9)"/>`,
  play: `<polygon points="24,14 84,50 24,86 34,50"/>`,
  prev: `<polygon points="74,16 24,50 74,84 60,50"/>`,
  next: `<polygon points="26,16 76,50 26,84 40,50"/>`,
  reset: `<path d="M50 14 A36 36 0 1 1 20 70 L29 64 A25 25 0 1 0 50 25 L50 36 L26 20 L50 4 Z"/>`,
  copy: `<path fill-rule="evenodd" d="M34 12 L84 12 L84 72 L34 72 Z M43 21 L75 21 L75 63 L43 63 Z"/><path d="M16 28 L27 28 L27 79 L68 79 L68 88 L16 88 Z"/><rect x="49" y="30" width="20" height="5"/><rect x="49" y="40" width="20" height="5"/><rect x="49" y="50" width="13" height="5"/>`,
  edit: `<polygon points="72,12 88,28 34,82 14,86 18,66"/><rect x="14" y="88" width="72" height="5"/>`,
  dice: `<path fill-rule="evenodd" d="M14 14 L86 14 L86 86 L14 86 Z M23 23 L77 23 L77 77 L23 77 Z"/><polygon points="35,28 41,35 35,42 29,35"/><polygon points="65,28 71,35 65,42 59,35"/><polygon points="50,43 56,50 50,57 44,50"/><polygon points="35,58 41,65 35,72 29,65"/><polygon points="65,58 71,65 65,72 59,65"/>`,
  lock: `<path d="M31 44 L31 32 C31 20 39.5 12 50 12 C60.5 12 69 20 69 32 L69 44 L60 44 L60 32 C60 25.5 55.6 21 50 21 C44.4 21 40 25.5 40 32 L40 44 Z"/><path fill-rule="evenodd" d="M20 44 L80 44 L80 88 L20 88 Z M50 54 L56 64 L53 76 L47 76 L44 64 Z"/>`,
  alert: `<path fill-rule="evenodd" d="M50 8 L92 50 L50 92 L8 50 Z M45 27 L55 27 L53 56 L47 56 Z M50 63 L56 69 L50 75 L44 69 Z"/>`,
  clock: `<rect x="22" y="10" width="56" height="8" rx="1.5"/><rect x="22" y="82" width="56" height="8" rx="1.5"/><path fill-rule="evenodd" d="M30 18 L70 18 C70 36 58 46 54 50 C58 54 70 64 70 82 L30 82 C30 64 42 54 46 50 C42 46 30 36 30 18 Z M38 24 C38 35 46 43 50 47 C54 43 62 35 62 24 Z M50 53 C46 57 38 65 38 76 L62 76 C62 65 54 57 50 53 Z"/><polygon points="42,74 58,74 50,62"/>`,
  star: `<path d="M50 6 L59.5 40.5 L94 50 L59.5 59.5 L50 94 L40.5 59.5 L6 50 L40.5 40.5 Z"/>`,
  star_empty: `<path fill-rule="evenodd" d="M50 6 L59.5 40.5 L94 50 L59.5 59.5 L50 94 L40.5 59.5 L6 50 L40.5 40.5 Z M50 22 L44.5 44.5 L22 50 L44.5 55.5 L50 78 L55.5 55.5 L78 50 L55.5 44.5 Z"/>`,
  crown: `<polygon points="12,74 18,32 37,52 50,20 63,52 82,32 88,74"/><rect x="14" y="79" width="72" height="9" rx="2"/>`,
  trophy: `<path fill-rule="evenodd" d="M26 14 L74 14 L74 40 C74 56 64 66 50 68 C36 66 26 56 26 40 Z M50 24 L53.2 33.8 L63 37 L53.2 40.2 L50 50 L46.8 40.2 L37 37 L46.8 33.8 Z"/><path d="M26 22 L10 22 L10 36 C10 47 17 54 27 54 L27 46 C21 46 18 42 18 36 L18 30 L26 30 Z"/><path d="M74 22 L90 22 L90 36 C90 47 83 54 73 54 L73 46 C79 46 82 42 82 36 L82 30 L74 30 Z"/><rect x="44" y="66" width="12" height="14"/><path d="M30 80 L70 80 L76 90 L24 90 Z"/>`,
  coop: `<path fill-rule="evenodd" d="M34 18 L58 27 L58 52 C58 67 47 77 34 83 C21 77 10 67 10 52 L10 27 Z M34 26 L50 32 L50 51 C50 62 42 69 34 74 C26 69 18 62 18 51 L18 32 Z"/><path fill-rule="evenodd" d="M66 18 L90 27 L90 52 C90 67 79 77 66 83 C53 77 42 67 42 52 L42 27 Z M66 26 L82 32 L82 51 C82 62 74 69 66 74 C58 69 50 62 50 51 L50 32 Z"/><path d="M50 37 L53 46 L62 49 L53 52 L50 61 L47 52 L38 49 L47 46 Z"/>`,
  flame: `<path fill-rule="evenodd" d="M52 8 C64 24 78 38 78 58 C78 76 66 90 50 90 C34 90 22 76 22 58 C22 44 30 33 38 25 C37 35 41 42 46 44 C44 31 46 18 52 8 Z M50 50 C43 58 40 65 40 71 C40 77 44.5 82 50 82 C55.5 82 60 77 60 71 C60 64 56 57 50 50 Z"/>`,
  spark: `<path d="M44 12 L50 36 L74 42 L50 48 L44 72 L38 48 L14 42 L38 36 Z"/><path d="M76 54 L79.5 67.5 L93 71 L79.5 74.5 L76 88 L72.5 74.5 L59 71 L72.5 67.5 Z"/><path d="M26 64 L28.5 73.5 L38 76 L28.5 78.5 L26 88 L23.5 78.5 L14 76 L23.5 73.5 Z"/>`,
  camera: `<path fill-rule="evenodd" d="M34 18 L66 18 L71 28 L88 28 L88 82 L12 82 L12 28 L29 28 Z M50 37 A18 18 0 1 0 50 73 A18 18 0 1 0 50 37 Z"/><circle cx="50" cy="55" r="9"/>`,
  upload: `<polygon points="50,12 78,42 60,42 60,68 40,68 40,42 22,42"/><path d="M14 66 L24 66 L24 78 L76 78 L76 66 L86 66 L86 88 L14 88 Z"/>`,
  witness: `<path fill-rule="evenodd" d="M50 10 L86 28 L86 72 L50 90 L14 72 L14 28 Z M50 20 L77 33.5 L77 66.5 L50 80 L23 66.5 L23 33.5 Z"/><polygon points="34,51 45,62 68,37 62,31 45,50 40,45"/>`,
  relay: `<polygon points="10,36 58,36 58,20 90,46 58,72 58,56 10,56"/><polygon points="10,64 46,64 46,74 10,74"/><path d="M22 18 L24.5 25.5 L32 28 L24.5 30.5 L22 38 L19.5 30.5 L12 28 L19.5 25.5 Z"/>`,
  book: `<path fill-rule="evenodd" d="M12 18 L46 24 L46 84 L12 78 Z M20 31 L38 34 L38 40 L20 37 Z M20 45 L38 48 L38 54 L20 51 Z M20 59 L34 61.5 L34 67.5 L20 65 Z"/><path fill-rule="evenodd" d="M88 18 L54 24 L54 84 L88 78 Z M62 34 L80 31 L80 37 L62 40 Z M62 48 L80 45 L80 51 L62 54 Z M62 61.5 L76 59 L76 65 L62 67.5 Z"/><polygon points="48,22 52,22 52,86 48,86"/>`,
  check: `<polygon points="14,52 24,42 42,60 76,22 86,32 42,80"/>`,
  bulb: `<path fill-rule="evenodd" d="M50 10 C32 10 20 23 20 40 C20 52 28 60 34 68 L66 68 C72 60 80 52 80 40 C80 23 68 10 50 10 Z M50 22 L54 36 L68 40 L54 44 L50 58 L46 44 L32 40 L46 36 Z"/><rect x="35" y="73" width="30" height="7" rx="1.5"/><polygon points="39,84 61,84 55,92 45,92"/>`,
  medal: `<polygon points="28,8 44,8 50,34 34,34"/><polygon points="72,8 56,8 50,34 66,34"/><path fill-rule="evenodd" d="M50 32 A30 30 0 1 0 50 92 A30 30 0 1 0 50 32 Z M50 40 A22 22 0 1 1 50 84 A22 22 0 1 1 50 40 Z"/><path d="M50 46 L54 58 L66 62 L54 66 L50 78 L46 66 L34 62 L46 58 Z"/>`,
  wave: `<path d="M10 64 C24 30 48 16 74 22 C60 28 54 38 60 46 C66 54 78 52 88 44 C82 68 62 82 38 82 C24 82 14 74 10 64 Z"/><path d="M72 10 L75 18 L83 21 L75 24 L72 32 L69 24 L61 21 L69 18 Z"/>`,
  onsen: `<path d="M32 54 C24 42 36 32 30 18 L39 18 C45 32 33 42 41 54 Z"/><path d="M47 52 C39 38 53 28 47 12 L56 12 C62 28 48 38 56 52 Z"/><path d="M62 54 C54 42 66 32 60 18 L69 18 C75 32 63 42 71 54 Z"/><path fill-rule="evenodd" d="M12 62 C12 56 29 52 50 52 C71 52 88 56 88 62 L88 76 C88 85 71 90 50 90 C29 90 12 85 12 76 Z M22 64 C22 67 35 70 50 70 C65 70 78 67 78 64 C78 61 65 58 50 58 C35 58 22 61 22 64 Z"/>`,
  hero_mark: `<path d="M50 8 L64 36 L92 50 L64 64 L50 92 L36 64 L8 50 L36 36 Z"/>`
};

export const UI_ICONS = Object.fromEntries(
  Object.entries(RAW_ICONS).map(([k, v]) => [k, wrapSvg(v)])
);

export function uiIcon(name, extraClass = "") {
  const cls = extraClass ? `ui-ic ${extraClass}` : "ui-ic";
  return `<span class="${cls}" aria-hidden="true">${UI_ICONS[name] || UI_ICONS.star}</span>`;
}

export function hydrateStaticIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach((el) => {
    el.innerHTML = UI_ICONS[el.getAttribute("data-icon")] || UI_ICONS.star;
  });
}
