// 8 座地下城 25 個獨立區域動態場景編排（零重複地貌、全角色／怪物／寶箱精準落於平地、擊敗切換死亡＋開啟發光寶箱）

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
  // 最終戰役序章：平原營地 → 石板城鎮 → 翡翠森林 (160×780)
  lv3_01: {
    height: 780, segs: 3,
    chests: [{ seg: 0, x: 126, y: 236 }, { seg: 1, x: 124, y: 492 }, { seg: 2, x: 114, y: 738 }],
    fx: [
      { kind: "waterfall", x: 132, y: 38, w: 12, h: 18 }, { kind: "flame", x: 88, y: 90, ph: 0, big: true },
      { kind: "waterfall", x: 76, y: 318, w: 10, h: 22, c1: "#8cf2ff" },
      { kind: "flame", x: 48, y: 354, ph: 2 }, { kind: "flame", x: 110, y: 354, ph: 8 },
      { kind: "waterfall", x: 40, y: 596, w: 20, h: 14, c1: "#82f6ff" }, { kind: "sparkle", x: 144, y: 624, r: 8, col: "#66ffe8" }
    ],
    actors: [
      { kind: "char", spr: "ranger", act: "lookout", x: 44, y: 132, s: 26, ph: 0 },
      { kind: "char", spr: "chef", act: "cook", x: 114, y: 134, s: 26, ph: 5, flip: true },
      { kind: "walk", x0: 36, x1: 124, y: 194, s: 24, ph: 2 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 0, act: "hop", x: 56, y: 236, s: 26, ph: 2 },
      { kind: "char", spr: "bard", act: "music", x: 50, y: 428, s: 26, ph: 1 },
      { kind: "char", spr: "scholar", act: "read", x: 108, y: 432, s: 26, ph: 6, flip: true },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 68, y: 488, s: 26, ph: 4 },
      { kind: "owl", x0: 32, x1: 128, y: 552, amp: 4, w: 26, h: 22, ph: 3 },
      { kind: "char", spr: "cleric", act: "lantern", x: 48, y: 674, s: 26, ph: 2 },
      { kind: "mon", spr: "goblin", dead: "dead_goblin", seg: 2, act: "guard", x: 84, y: 710, s: 32, ph: 1 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 2, act: "hop", x: 52, y: 744, s: 26, ph: 7 }
    ]
  },
  // 最終戰役二章：山麓驛站 → 加賀溫泉岩山 → 地底熔岩洞窟 (160×780)
  lv3_01_c2: {
    height: 780, segs: 3,
    chests: [{ seg: 0, x: 124, y: 242 }, { seg: 1, x: 122, y: 484 }, { seg: 2, x: 128, y: 754 }],
    fx: [
      { kind: "steam", x: 34, y: 18, col: "#f2f4ff" }, { kind: "flame", x: 22, y: 78, ph: 1 }, { kind: "flame", x: 64, y: 84, ph: 7 },
      { kind: "waterfall", x: 96, y: 334, w: 10, h: 22, c1: "#9af4ff" },
      { kind: "steam", x: 86, y: 362, col: "#eef9ff" }, { kind: "steam", x: 116, y: 360, col: "#eef9ff" },
      { kind: "flame", x: 20, y: 346, ph: 2 }, { kind: "flame", x: 52, y: 346, ph: 8 },
      { kind: "lava", x: 44, y: 572, w: 14, h: 36 }, { kind: "lava", x: 116, y: 554, w: 10, h: 36 },
      { kind: "flame", x: 12, y: 574, ph: 3, big: true }, { kind: "flame", x: 148, y: 586, ph: 11, big: true }
    ],
    actors: [
      { kind: "char", spr: "chef", act: "cook", x: 48, y: 168, s: 26, ph: 0 },
      { kind: "char", spr: "ranger", act: "lookout", x: 110, y: 170, s: 26, ph: 5, flip: true },
      { kind: "walk", x0: 36, x1: 124, y: 214, s: 24, ph: 2 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 0, act: "hop", x: 56, y: 242, s: 26, ph: 4 },
      { kind: "flier", prefix: "griffin", x0: 38, x1: 128, y: 284, amp: 4, w: 34, h: 26, ph: 1 },
      { kind: "char", spr: "dwarf", act: "heft", x: 48, y: 428, s: 26, ph: 0 },
      { kind: "char", spr: "alchemist", act: "cast", x: 110, y: 430, s: 26, ph: 8, flip: true },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 1, act: "breathe", x: 74, y: 490, s: 32, ph: 2 },
      { kind: "flier", prefix: "dragon", x0: 34, x1: 126, y: 566, amp: 4, w: 34, h: 26, ph: 0 },
      { kind: "walk", x0: 36, x1: 124, y: 688, s: 24, ph: 6 },
      { kind: "mon", spr: "wyvern", dead: "dead_boss", seg: 2, act: "boss", x: 80, y: 742, s: 42, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 42, y: 762, s: 26, ph: 3 }
    ]
  },
  // 最終戰役三章：峽谷演武石台 → 古堡排練大廳 → 雷雲黑曜要塞 (160×780)
  lv3_01_c3: {
    height: 780, segs: 3,
    chests: [{ seg: 0, x: 126, y: 236 }, { seg: 1, x: 124, y: 496 }, { seg: 2, x: 124, y: 758 }],
    fx: [
      { kind: "sparkle", x: 80, y: 44, r: 20, col: "#ffe49c" },
      { kind: "flame", x: 14, y: 322, ph: 0 }, { kind: "flame", x: 60, y: 326, ph: 5 },
      { kind: "flame", x: 100, y: 326, ph: 9 }, { kind: "flame", x: 146, y: 322, ph: 14 },
      { kind: "flame", x: 40, y: 634, ph: 0, big: true }, { kind: "flame", x: 120, y: 634, ph: 9, big: true },
      { kind: "sparkle", x: 80, y: 546, r: 28, col: "#d9a8ff" }
    ],
    actors: [
      { kind: "flier", prefix: "griffin", x0: 30, x1: 130, y: 28, amp: 4, w: 34, h: 26, ph: 2 },
      { kind: "char", spr: "athlete", act: "lift", x: 48, y: 170, s: 28, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 112, y: 172, s: 26, ph: 6, flip: true },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 0, act: "breathe", x: 76, y: 232, s: 32, ph: 3 },
      { kind: "char", spr: "scholar", act: "read", x: 46, y: 426, s: 26, ph: 1 },
      { kind: "char", spr: "bard", act: "music", x: 114, y: 428, s: 26, ph: 7, flip: true },
      { kind: "walk", x0: 36, x1: 124, y: 462, s: 24, ph: 4 },
      { kind: "mon", spr: "skeleton", dead: "dead_skeleton", seg: 1, act: "guard", x: 68, y: 496, s: 26, ph: 2 },
      { kind: "flier", prefix: "dragon", x0: 34, x1: 126, y: 552, amp: 4, w: 34, h: 26, ph: 7 },
      { kind: "char", spr: "wizard", act: "cast", x: 46, y: 706, s: 26, ph: 3 },
      { kind: "mon", spr: "knight", dead: "dead_knight", seg: 2, act: "breathe", x: 88, y: 718, s: 36, ph: 1 },
      { kind: "mon", spr: "skeleton", dead: "dead_skeleton", seg: 2, act: "guard", x: 56, y: 758, s: 26, ph: 5 }
    ]
  },
  // 最終戰役終章：魔王城王座聖堂 → 星夜燈火慶功廣場 → 晨曦傳承聖殿 (160×780)
  lv3_01_c4: {
    height: 780, segs: 3,
    chests: [{ seg: 0, x: 134, y: 196 }, { seg: 1, x: 126, y: 498 }, { seg: 2, x: 80, y: 730 }],
    fx: [
      { kind: "flame", x: 14, y: 92, ph: 0, big: true }, { kind: "flame", x: 34, y: 92, ph: 5, big: true },
      { kind: "flame", x: 126, y: 92, ph: 10, big: true }, { kind: "flame", x: 146, y: 92, ph: 14, big: true },
      { kind: "flame", x: 80, y: 362, ph: 2, big: true }, { kind: "flame", x: 46, y: 356, ph: 6 }, { kind: "flame", x: 114, y: 356, ph: 12 },
      { kind: "sparkle", x: 80, y: 288, r: 24, col: "#ffe88a" },
      { kind: "flame", x: 80, y: 604, ph: 3, big: true }, { kind: "sparkle", x: 80, y: 582, r: 20, col: "#fff294" }
    ],
    actors: [
      { kind: "mon", spr: "boss", dead: "dead_boss", seg: 0, act: "boss", x: 80, y: 166, s: 46, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 42, y: 232, s: 26, ph: 0 },
      { kind: "char", spr: "wizard", act: "cast", x: 80, y: 238, s: 26, ph: 6 },
      { kind: "char", spr: "cleric", act: "lantern", x: 114, y: 232, s: 26, ph: 12, flip: true },
      { kind: "char", spr: "chef", act: "cook", x: 44, y: 432, s: 26, ph: 1 },
      { kind: "char", spr: "bard", act: "music", x: 80, y: 438, s: 26, ph: 5 },
      { kind: "char", spr: "athlete", act: "lift", x: 116, y: 432, s: 28, ph: 9, flip: true },
      { kind: "walk", x0: 36, x1: 124, y: 490, s: 24, ph: 3 },
      { kind: "flier", prefix: "griffin", x0: 32, x1: 128, y: 544, amp: 4, w: 34, h: 26, ph: 4 },
      { kind: "char", spr: "scholar", act: "read", x: 46, y: 690, s: 26, ph: 0 },
      { kind: "char", spr: "cleric", act: "lantern", x: 114, y: 692, s: 26, ph: 6, flip: true },
      { kind: "char", spr: "ranger", act: "lookout", x: 52, y: 754, s: 26, ph: 2 },
      { kind: "char", spr: "alchemist", act: "cast", x: 108, y: 754, s: 26, ph: 10, flip: true }
    ]
  },
  // 賢者秘典傳承：書店城鎮 → 黃金大書庫 → 雲端大理石聖殿 (160×780)
  lv2_02: {
    height: 780, segs: 3,
    chests: [{ seg: 0, x: 128, y: 236 }, { seg: 1, x: 124, y: 494 }, { seg: 2, x: 128, y: 760 }],
    fx: [
      { kind: "flame", x: 10, y: 96, ph: 1 }, { kind: "flame", x: 144, y: 96, ph: 7 },
      { kind: "flame", x: 80, y: 384, ph: 2, big: true }, { kind: "sparkle", x: 80, y: 336, r: 16, col: "#ffe985" },
      { kind: "waterfall", x: 74, y: 582, w: 12, h: 22, c1: "#78e8ff" }, { kind: "sparkle", x: 80, y: 548, r: 20, col: "#fff294" }
    ],
    actors: [
      { kind: "flier", prefix: "griffin", x0: 30, x1: 120, y: 26, amp: 3, w: 32, h: 24, ph: 2 },
      { kind: "char", spr: "scholar", act: "read", x: 50, y: 178, s: 26, ph: 0 },
      { kind: "char", spr: "bard", act: "music", x: 110, y: 180, s: 26, ph: 5, flip: true },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 0, act: "float", x: 78, y: 230, s: 26, ph: 4 },
      { kind: "char", spr: "wizard", act: "cast", x: 48, y: 438, s: 26, ph: 2 },
      { kind: "char", spr: "cleric", act: "lantern", x: 112, y: 440, s: 26, ph: 9, flip: true },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 76, y: 492, s: 26, ph: 3 },
      { kind: "walk", x0: 36, x1: 124, y: 686, s: 24, ph: 5 },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 2, act: "float", x: 80, y: 736, s: 38, ph: 0 },
      { kind: "char", spr: "scholar", act: "read", x: 40, y: 762, s: 26, ph: 3 }
    ]
  },
  // 古籍共研遠征：風車草原 → 螢光翡翠洞窟 → 古樹典籍神殿 (160×780)
  lv2_03: {
    height: 780, segs: 3,
    chests: [{ seg: 0, x: 124, y: 224 }, { seg: 1, x: 126, y: 492 }, { seg: 2, x: 128, y: 756 }],
    fx: [
      { kind: "sparkle", x: 98, y: 50, r: 18, col: "#fffbe0" },
      { kind: "waterfall", x: 70, y: 296, w: 20, h: 56, c1: "#72ffeb" },
      { kind: "sparkle", x: 26, y: 354, r: 10, col: "#66ffe8" }, { kind: "sparkle", x: 136, y: 362, r: 10, col: "#66ffe8" },
      { kind: "sparkle", x: 80, y: 588, r: 18, col: "#ffe978" }
    ],
    actors: [
      { kind: "owl", x0: 28, x1: 130, y: 28, amp: 4, w: 26, h: 22, ph: 5 },
      { kind: "char", spr: "ranger", act: "lookout", x: 48, y: 166, s: 26, ph: 1 },
      { kind: "char", spr: "chef", act: "cook", x: 110, y: 168, s: 26, ph: 7, flip: true },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 0, act: "hop", x: 78, y: 224, s: 26, ph: 0 },
      { kind: "walk", x0: 36, x1: 124, y: 424, s: 24, ph: 2 },
      { kind: "mon", spr: "goblin", dead: "dead_goblin", seg: 1, act: "guard", x: 58, y: 486, s: 26, ph: 3 },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 1, act: "float", x: 102, y: 482, s: 26, ph: 6 },
      { kind: "char", spr: "scholar", act: "read", x: 44, y: 686, s: 26, ph: 8 },
      { kind: "char", spr: "cleric", act: "lantern", x: 116, y: 688, s: 26, ph: 2, flip: true },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 2, act: "float", x: 80, y: 744, s: 40, ph: 0 }
    ]
  },
  // 魔導書庫巡禮：暮色魔導城鎮 → 紫晶洞窟 → 星海觀星聖壇 (160×780)
  lv2_04: {
    height: 780, segs: 3,
    chests: [{ seg: 0, x: 124, y: 236 }, { seg: 1, x: 122, y: 498 }, { seg: 2, x: 130, y: 756 }],
    fx: [
      { kind: "flame", x: 56, y: 104, ph: 1 }, { kind: "flame", x: 104, y: 104, ph: 7 }, { kind: "sparkle", x: 20, y: 102, r: 8, col: "#84e8ff" },
      { kind: "waterfall", x: 68, y: 314, w: 22, h: 28, c1: "#8be2ff" }, { kind: "sparkle", x: 80, y: 294, r: 18, col: "#e09cff" },
      { kind: "sparkle", x: 80, y: 552, r: 20, col: "#fff29e" }, { kind: "sparkle", x: 106, y: 584, r: 16, col: "#9be8ff" }
    ],
    actors: [
      { kind: "flier", prefix: "griffin", x0: 30, x1: 130, y: 28, amp: 4, w: 34, h: 26, ph: 0 },
      { kind: "char", spr: "alchemist", act: "cast", x: 48, y: 176, s: 26, ph: 4 },
      { kind: "char", spr: "scholar", act: "read", x: 110, y: 178, s: 26, ph: 2, flip: true },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 0, act: "float", x: 78, y: 232, s: 26, ph: 0 },
      { kind: "owl", x0: 34, x1: 126, y: 294, amp: 4, w: 26, h: 22, ph: 3 },
      { kind: "char", spr: "wizard", act: "cast", x: 48, y: 430, s: 26, ph: 1 },
      { kind: "mon", spr: "knight", dead: "dead_knight", seg: 1, act: "breathe", x: 98, y: 440, s: 30, ph: 6 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 66, y: 496, s: 26, ph: 4 },
      { kind: "mon", spr: "wyvern", dead: "dead_boss", seg: 2, act: "boss", x: 80, y: 714, s: 44, ph: 0 },
      { kind: "char", spr: "bard", act: "music", x: 42, y: 756, s: 26, ph: 2 },
      { kind: "mon", spr: "skeleton", dead: "dead_skeleton", seg: 2, act: "guard", x: 104, y: 758, s: 26, ph: 5, flip: true }
    ]
  },
  // 18 天連續集中訓練：晨曦草原跑道 → 紅岩山道場 → 翠瀑溫泉峽谷 → 火炬競技場 (160×1040)
  lv2_05: {
    height: 1040, segs: 4,
    chests: [{ seg: 0, x: 80, y: 184 }, { seg: 1, x: 126, y: 474 }, { seg: 2, x: 126, y: 758 }, { seg: 3, x: 126, y: 1014 }],
    fx: [
      { kind: "sparkle", x: 80, y: 30, r: 18, col: "#ffe882" }, { kind: "sparkle", x: 80, y: 306, r: 24, col: "#ffdf9e" },
      { kind: "waterfall", x: 70, y: 526, w: 20, h: 64, c1: "#86f4ff" },
      { kind: "steam", x: 42, y: 604, col: "#e6fbff" }, { kind: "steam", x: 116, y: 602, col: "#e6fbff" },
      { kind: "flame", x: 16, y: 612, ph: 2 }, { kind: "flame", x: 144, y: 612, ph: 8 },
      { kind: "flame", x: 14, y: 886, ph: 0, big: true }, { kind: "flame", x: 50, y: 886, ph: 5, big: true },
      { kind: "flame", x: 110, y: 886, ph: 10, big: true }, { kind: "flame", x: 146, y: 886, ph: 14, big: true },
      { kind: "sparkle", x: 80, y: 832, r: 12, col: "#fff287" }
    ],
    actors: [
      { kind: "oval_run", cx: 80, cy: 157, rx: 67, ry: 52, s: 22, ph: 0 },
      { kind: "char", spr: "athlete", act: "lift", x: 56, y: 158, s: 28, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 104, y: 158, s: 26, ph: 8, flip: true },
      { kind: "flier", prefix: "dragon", x0: 32, x1: 128, y: 296, amp: 4, w: 34, h: 26, ph: 4 },
      { kind: "char", spr: "ranger", act: "lookout", x: 48, y: 412, s: 26, ph: 2 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 104, y: 416, s: 26, ph: 4 },
      { kind: "mon", spr: "goblin", dead: "dead_goblin", seg: 1, act: "guard", x: 76, y: 472, s: 26, ph: 7 },
      { kind: "char", spr: "chef", act: "cook", x: 48, y: 698, s: 26, ph: 1 },
      { kind: "char", spr: "cleric", act: "lantern", x: 112, y: 700, s: 26, ph: 6, flip: true },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 2, act: "breathe", x: 76, y: 756, s: 32, ph: 0 },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 3, act: "breathe", x: 54, y: 958, s: 32, ph: 3 },
      { kind: "mon", spr: "knight", dead: "dead_knight", seg: 3, act: "breathe", x: 104, y: 958, s: 32, ph: 9, flip: true },
      { kind: "char", spr: "athlete", act: "lift", x: 80, y: 1014, s: 28, ph: 4 },
      { kind: "char", spr: "bard", act: "music", x: 40, y: 1016, s: 26, ph: 0 }
    ]
  }
};
