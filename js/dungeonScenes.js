// 8 座連貫道路地下城 25 個獨立區域動態場景編排（1:1 零變形長圖、區間道路／階梯／橋樑／通道相連、全角色怪物寶箱精準落於平地）

export const ATLAS_IDX = {
  wizard: [0, 0], bard: [1, 0], ranger: [2, 0], dwarf: [3, 0],
  scholar: [4, 0], chef: [5, 0], cleric: [6, 0], athlete: [7, 0], alchemist: [8, 0],
  chest_closed: [0, 1], chest_open: [1, 1],
  dead_slime: [2, 1], dead_goblin: [3, 1], dead_skeleton: [4, 1],
  dead_golem: [5, 1], dead_knight: [6, 1], dead_book: [7, 1], dead_boss: [8, 1],
  dragon_up: [0, 2], dragon_mid: [1, 2], dragon_dn: [2, 2],
  griffin_up: [3, 2], griffin_mid: [4, 2], griffin_dn: [5, 2],
  owl: [6, 2], goblin: [7, 2], skeleton: [8, 2]
};

export const DUNGEON_SCENES = {
  // 最終戰役序章：平原營地 → 石板城鎮 → 翡翠森林 (160×1260)
  lv3_01: {
    height: 1260, segs: 3,
    chests: [{ seg: 0, x: 122, y: 318 }, { seg: 1, x: 118, y: 684 }, { seg: 2, x: 116, y: 1096 }],
    fx: [
      { kind: "waterfall", x: 122, y: 44, w: 12, h: 20 }, { kind: "flame", x: 80, y: 148, ph: 0, big: true },
      { kind: "waterfall", x: 74, y: 518, w: 12, h: 20, c1: "#8cf2ff" },
      { kind: "waterfall", x: 26, y: 892, w: 16, h: 28, c1: "#82f6ff" }, { kind: "sparkle", x: 128, y: 1080, r: 10, col: "#66ffe8" }
    ],
    actors: [
      { kind: "char", spr: "ranger", act: "lookout", x: 44, y: 200, s: 26, ph: 0 },
      { kind: "char", spr: "chef", act: "cook", x: 114, y: 202, s: 26, ph: 5, flip: true },
      { kind: "walk", x0: 36, x1: 124, y: 262, s: 24, ph: 2 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 0, act: "hop", x: 58, y: 318, s: 26, ph: 2 },
      { kind: "char", spr: "bard", act: "music", x: 52, y: 612, s: 26, ph: 1 },
      { kind: "char", spr: "scholar", act: "read", x: 108, y: 614, s: 26, ph: 6, flip: true },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 66, y: 684, s: 26, ph: 4 },
      { kind: "owl", x0: 32, x1: 128, y: 874, amp: 4, w: 26, h: 22, ph: 3 },
      { kind: "char", spr: "cleric", act: "lantern", x: 48, y: 1018, s: 26, ph: 2 },
      { kind: "mon", spr: "goblin", dead: "dead_goblin", seg: 2, act: "guard", x: 86, y: 1054, s: 32, ph: 1 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 2, act: "hop", x: 52, y: 1098, s: 26, ph: 7 }
    ]
  },
  // 最終戰役二章：山麓驛站 → 加賀溫泉岩山 → 地底熔岩洞窟 (160×1260)
  lv3_01_c2: {
    height: 1260, segs: 3,
    chests: [{ seg: 0, x: 122, y: 308 }, { seg: 1, x: 120, y: 694 }, { seg: 2, x: 120, y: 1158 }],
    fx: [
      { kind: "steam", x: 108, y: 72, col: "#f2f4ff" }, { kind: "flame", x: 56, y: 144, ph: 1 }, { kind: "flame", x: 100, y: 144, ph: 7 },
      { kind: "steam", x: 124, y: 524, col: "#eef9ff" }, { kind: "steam", x: 136, y: 534, col: "#eef9ff" }, { kind: "flame", x: 48, y: 546, ph: 2 },
      { kind: "lava", x: 26, y: 860, w: 14, h: 64 }, { kind: "lava", x: 130, y: 860, w: 14, h: 52 },
      { kind: "flame", x: 52, y: 920, ph: 3, big: true }, { kind: "flame", x: 108, y: 920, ph: 11, big: true }
    ],
    actors: [
      { kind: "char", spr: "chef", act: "cook", x: 48, y: 222, s: 26, ph: 0 },
      { kind: "char", spr: "ranger", act: "lookout", x: 112, y: 224, s: 26, ph: 5, flip: true },
      { kind: "walk", x0: 36, x1: 124, y: 268, s: 24, ph: 2 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 0, act: "hop", x: 58, y: 308, s: 26, ph: 4 },
      { kind: "flier", prefix: "griffin", x0: 36, x1: 124, y: 444, amp: 4, w: 34, h: 26, ph: 1 },
      { kind: "char", spr: "dwarf", act: "heft", x: 50, y: 624, s: 26, ph: 0 },
      { kind: "char", spr: "alchemist", act: "cast", x: 110, y: 626, s: 26, ph: 8, flip: true },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 1, act: "breathe", x: 74, y: 694, s: 32, ph: 2 },
      { kind: "flier", prefix: "dragon", x0: 34, x1: 126, y: 882, amp: 4, w: 34, h: 26, ph: 0 },
      { kind: "walk", x0: 36, x1: 124, y: 1024, s: 24, ph: 6 },
      { kind: "mon", spr: "wyvern", dead: "dead_boss", seg: 2, act: "boss", x: 80, y: 1112, s: 42, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 46, y: 1158, s: 26, ph: 3 }
    ]
  },
  // 最終戰役三章：峽谷演武石台 → 古堡排練大廳 → 雷雲黑曜要塞 (160×1260)
  lv3_01_c3: {
    height: 1260, segs: 3,
    chests: [{ seg: 0, x: 118, y: 312 }, { seg: 1, x: 120, y: 722 }, { seg: 2, x: 122, y: 1196 }],
    fx: [
      { kind: "sparkle", x: 80, y: 68, r: 20, col: "#ffe49c" },
      { kind: "flame", x: 26, y: 808, ph: 0, big: true }, { kind: "flame", x: 134, y: 808, ph: 9, big: true },
      { kind: "flame", x: 38, y: 944, ph: 3, big: true }, { kind: "flame", x: 122, y: 944, ph: 11, big: true },
      { kind: "sparkle", x: 80, y: 872, r: 22, col: "#d9a8ff" }
    ],
    actors: [
      { kind: "flier", prefix: "griffin", x0: 34, x1: 126, y: 42, amp: 4, w: 34, h: 26, ph: 2 },
      { kind: "char", spr: "athlete", act: "lift", x: 54, y: 200, s: 28, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 106, y: 202, s: 26, ph: 6, flip: true },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 0, act: "breathe", x: 76, y: 306, s: 32, ph: 3 },
      { kind: "char", spr: "scholar", act: "read", x: 48, y: 580, s: 26, ph: 1 },
      { kind: "char", spr: "bard", act: "music", x: 112, y: 582, s: 26, ph: 7, flip: true },
      { kind: "walk", x0: 36, x1: 124, y: 648, s: 24, ph: 4 },
      { kind: "mon", spr: "skeleton", dead: "dead_skeleton", seg: 1, act: "guard", x: 68, y: 720, s: 26, ph: 2 },
      { kind: "flier", prefix: "dragon", x0: 34, x1: 126, y: 880, amp: 4, w: 34, h: 26, ph: 7 },
      { kind: "char", spr: "wizard", act: "cast", x: 48, y: 1040, s: 26, ph: 3 },
      { kind: "mon", spr: "knight", dead: "dead_knight", seg: 2, act: "breathe", x: 88, y: 1098, s: 36, ph: 1 },
      { kind: "mon", spr: "skeleton", dead: "dead_skeleton", seg: 2, act: "guard", x: 54, y: 1194, s: 26, ph: 5 }
    ]
  },
  // 最終戰役終章：魔王城王座聖堂 → 星夜燈火慶功廣場 → 晨曦傳承聖殿 (160×1260)
  lv3_01_c4: {
    height: 1260, segs: 3,
    chests: [{ seg: 0, x: 124, y: 234 }, { seg: 1, x: 122, y: 704 }, { seg: 2, x: 80, y: 1112 }],
    fx: [
      { kind: "flame", x: 36, y: 96, ph: 0, big: true }, { kind: "flame", x: 124, y: 96, ph: 5, big: true },
      { kind: "flame", x: 14, y: 154, ph: 10, big: true }, { kind: "flame", x: 146, y: 154, ph: 14, big: true },
      { kind: "flame", x: 80, y: 536, ph: 2, big: true }, { kind: "sparkle", x: 80, y: 468, r: 22, col: "#ffe88a" },
      { kind: "flame", x: 80, y: 910, ph: 3, big: true }, { kind: "sparkle", x: 80, y: 892, r: 20, col: "#fff294" }
    ],
    actors: [
      { kind: "mon", spr: "boss", dead: "dead_boss", seg: 0, act: "boss", x: 80, y: 192, s: 46, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 46, y: 282, s: 26, ph: 0 },
      { kind: "char", spr: "wizard", act: "cast", x: 80, y: 288, s: 26, ph: 6 },
      { kind: "char", spr: "cleric", act: "lantern", x: 114, y: 282, s: 26, ph: 12, flip: true },
      { kind: "char", spr: "chef", act: "cook", x: 46, y: 606, s: 26, ph: 1 },
      { kind: "char", spr: "bard", act: "music", x: 80, y: 612, s: 26, ph: 5 },
      { kind: "char", spr: "athlete", act: "lift", x: 114, y: 606, s: 28, ph: 9, flip: true },
      { kind: "walk", x0: 38, x1: 122, y: 676, s: 24, ph: 3 },
      { kind: "flier", prefix: "griffin", x0: 34, x1: 126, y: 864, amp: 4, w: 34, h: 26, ph: 4 },
      { kind: "char", spr: "scholar", act: "read", x: 46, y: 1022, s: 26, ph: 0 },
      { kind: "char", spr: "cleric", act: "lantern", x: 114, y: 1024, s: 26, ph: 6, flip: true },
      { kind: "char", spr: "ranger", act: "lookout", x: 50, y: 1152, s: 26, ph: 2 },
      { kind: "char", spr: "alchemist", act: "cast", x: 110, y: 1152, s: 26, ph: 10, flip: true }
    ]
  },
  // 賢者秘典傳承：書店城鎮 → 黃金大書庫 → 雲端大理石聖殿 (160×1260)
  lv2_02: {
    height: 1260, segs: 3,
    chests: [{ seg: 0, x: 122, y: 306 }, { seg: 1, x: 110, y: 724 }, { seg: 2, x: 122, y: 1194 }],
    fx: [
      { kind: "flame", x: 16, y: 136, ph: 1 }, { kind: "flame", x: 144, y: 136, ph: 7 },
      { kind: "flame", x: 142, y: 578, ph: 2, big: true }, { kind: "sparkle", x: 80, y: 478, r: 14, col: "#ffe985" },
      { kind: "waterfall", x: 74, y: 904, w: 12, h: 22, c1: "#78e8ff" }, { kind: "sparkle", x: 80, y: 906, r: 20, col: "#fff294" }
    ],
    actors: [
      { kind: "flier", prefix: "griffin", x0: 32, x1: 126, y: 30, amp: 3, w: 32, h: 24, ph: 2 },
      { kind: "char", spr: "scholar", act: "read", x: 50, y: 214, s: 26, ph: 0 },
      { kind: "char", spr: "bard", act: "music", x: 110, y: 216, s: 26, ph: 5, flip: true },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 0, act: "float", x: 78, y: 298, s: 26, ph: 4 },
      { kind: "char", spr: "wizard", act: "cast", x: 56, y: 574, s: 26, ph: 2 },
      { kind: "char", spr: "cleric", act: "lantern", x: 104, y: 576, s: 26, ph: 9, flip: true },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 74, y: 696, s: 26, ph: 3 },
      { kind: "walk", x0: 36, x1: 124, y: 1030, s: 24, ph: 5 },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 2, act: "float", x: 80, y: 1130, s: 38, ph: 0 },
      { kind: "char", spr: "scholar", act: "read", x: 46, y: 1194, s: 26, ph: 3 }
    ]
  },
  // 古籍共研遠征：風車草原 → 螢光翡翠洞窟 → 古樹典籍神殿 (160×1260)
  lv2_03: {
    height: 1260, segs: 3,
    chests: [{ seg: 0, x: 122, y: 302 }, { seg: 1, x: 122, y: 724 }, { seg: 2, x: 122, y: 1190 }],
    fx: [
      { kind: "sparkle", x: 92, y: 38, r: 18, col: "#fffbe0" },
      { kind: "waterfall", x: 22, y: 428, w: 16, h: 46, c1: "#72ffeb" },
      { kind: "sparkle", x: 134, y: 504, r: 10, col: "#66ffe8" },
      { kind: "sparkle", x: 80, y: 886, r: 20, col: "#ffe978" }
    ],
    actors: [
      { kind: "owl", x0: 28, x1: 130, y: 36, amp: 4, w: 26, h: 22, ph: 5 },
      { kind: "char", spr: "ranger", act: "lookout", x: 48, y: 200, s: 26, ph: 1 },
      { kind: "char", spr: "chef", act: "cook", x: 112, y: 202, s: 26, ph: 7, flip: true },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 0, act: "hop", x: 78, y: 298, s: 26, ph: 0 },
      { kind: "walk", x0: 36, x1: 124, y: 584, s: 24, ph: 2 },
      { kind: "mon", spr: "goblin", dead: "dead_goblin", seg: 1, act: "guard", x: 58, y: 694, s: 26, ph: 3 },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 1, act: "float", x: 102, y: 688, s: 26, ph: 6 },
      { kind: "char", spr: "scholar", act: "read", x: 46, y: 1022, s: 26, ph: 8 },
      { kind: "char", spr: "cleric", act: "lantern", x: 114, y: 1024, s: 26, ph: 2, flip: true },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 2, act: "float", x: 80, y: 1124, s: 40, ph: 0 }
    ]
  },
  // 魔導書庫巡禮：暮色魔導城鎮 → 紫晶洞窟 → 星海觀星聖壇 (160×1260)
  lv2_04: {
    height: 1260, segs: 3,
    chests: [{ seg: 0, x: 118, y: 302 }, { seg: 1, x: 122, y: 682 }, { seg: 2, x: 126, y: 1194 }],
    fx: [
      { kind: "sparkle", x: 80, y: 44, r: 18, col: "#ffd482" },
      { kind: "waterfall", x: 136, y: 440, w: 14, h: 28, c1: "#8be2ff" }, { kind: "sparkle", x: 80, y: 350, r: 18, col: "#e09cff" },
      { kind: "sparkle", x: 80, y: 866, r: 20, col: "#fff29e" }, { kind: "sparkle", x: 124, y: 812, r: 14, col: "#9be8ff" }
    ],
    actors: [
      { kind: "flier", prefix: "griffin", x0: 32, x1: 128, y: 36, amp: 4, w: 34, h: 26, ph: 0 },
      { kind: "char", spr: "alchemist", act: "cast", x: 54, y: 196, s: 26, ph: 4 },
      { kind: "char", spr: "scholar", act: "read", x: 106, y: 198, s: 26, ph: 2, flip: true },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 0, act: "float", x: 78, y: 294, s: 26, ph: 0 },
      { kind: "owl", x0: 34, x1: 126, y: 456, amp: 4, w: 26, h: 22, ph: 3 },
      { kind: "char", spr: "wizard", act: "cast", x: 48, y: 572, s: 26, ph: 1 },
      { kind: "mon", spr: "knight", dead: "dead_knight", seg: 1, act: "breathe", x: 100, y: 584, s: 30, ph: 6 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 64, y: 678, s: 26, ph: 4 },
      { kind: "mon", spr: "wyvern", dead: "dead_boss", seg: 2, act: "boss", x: 80, y: 1084, s: 44, ph: 0 },
      { kind: "char", spr: "bard", act: "music", x: 46, y: 1184, s: 26, ph: 2 },
      { kind: "mon", spr: "skeleton", dead: "dead_skeleton", seg: 2, act: "guard", x: 104, y: 1186, s: 26, ph: 5, flip: true }
    ]
  },
  // 18 天連續集中訓練：晨曦草原跑道 → 紅岩山道場 → 翠瀑溫泉峽谷 → 火炬競技場 (160×1680)
  lv2_05: {
    height: 1680, segs: 4,
    chests: [{ seg: 0, x: 80, y: 264 }, { seg: 1, x: 122, y: 648 }, { seg: 2, x: 122, y: 1082 }, { seg: 3, x: 122, y: 1588 }],
    fx: [
      { kind: "sparkle", x: 80, y: 30, r: 18, col: "#ffe882" }, { kind: "sparkle", x: 80, y: 450, r: 18, col: "#ffdf9e" },
      { kind: "waterfall", x: 16, y: 864, w: 20, h: 46, c1: "#86f4ff" }, { kind: "waterfall", x: 124, y: 864, w: 20, h: 46, c1: "#86f4ff" },
      { kind: "flame", x: 20, y: 926, ph: 2 }, { kind: "flame", x: 140, y: 926, ph: 8 },
      { kind: "flame", x: 22, y: 1404, ph: 0, big: true }, { kind: "flame", x: 138, y: 1404, ph: 5, big: true },
      { kind: "flame", x: 20, y: 1632, ph: 10, big: true }, { kind: "flame", x: 140, y: 1632, ph: 14, big: true },
      { kind: "sparkle", x: 28, y: 1318, r: 10, col: "#fff287" }
    ],
    actors: [
      { kind: "oval_run", cx: 80, cy: 215, rx: 62, ry: 116, s: 22, ph: 0 },
      { kind: "char", spr: "athlete", act: "lift", x: 58, y: 210, s: 28, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 102, y: 210, s: 26, ph: 8, flip: true },
      { kind: "flier", prefix: "dragon", x0: 34, x1: 126, y: 444, amp: 4, w: 34, h: 26, ph: 4 },
      { kind: "char", spr: "ranger", act: "lookout", x: 48, y: 596, s: 26, ph: 2 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 104, y: 600, s: 26, ph: 4 },
      { kind: "mon", spr: "goblin", dead: "dead_goblin", seg: 1, act: "guard", x: 76, y: 646, s: 26, ph: 7 },
      { kind: "char", spr: "chef", act: "cook", x: 48, y: 1004, s: 26, ph: 1 },
      { kind: "char", spr: "cleric", act: "lantern", x: 112, y: 1006, s: 26, ph: 6, flip: true },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 2, act: "breathe", x: 76, y: 1080, s: 32, ph: 0 },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 3, act: "breathe", x: 54, y: 1510, s: 32, ph: 3 },
      { kind: "mon", spr: "knight", dead: "dead_knight", seg: 3, act: "breathe", x: 104, y: 1510, s: 32, ph: 9, flip: true },
      { kind: "char", spr: "athlete", act: "lift", x: 80, y: 1586, s: 28, ph: 4 },
      { kind: "char", spr: "bard", act: "music", x: 44, y: 1590, s: 26, ph: 0 }
    ]
  }
};
