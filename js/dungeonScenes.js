// 5 座地下城 18 格點陣動態場景編排（獨立角色不重複、以原地互動為主、擊敗切換死亡、發光／開啟寶箱）

export const ATLAS_IDX = {
  // Row 0: 9 名完全不同造型角色
  wizard: [0, 0], bard: [1, 0], ranger: [2, 0], dwarf: [3, 0],
  scholar: [4, 0], chef: [5, 0], cleric: [6, 0], athlete: [7, 0], alchemist: [8, 0],
  // Row 1: 寶箱（閉合／開啟）＋ 7 種已擊敗怪物
  chest_closed: [0, 1], chest_open: [1, 1],
  dead_slime: [2, 1], dead_goblin: [3, 1], dead_skeleton: [4, 1],
  dead_golem: [5, 1], dead_knight: [6, 1], dead_book: [7, 1], dead_boss: [8, 1],
  // Row 2: 飛行動物 3 段展翅 ＋ 哥布林／骷髏
  dragon_up: [0, 2], dragon_mid: [1, 2], dragon_dn: [2, 2],
  griffin_up: [3, 2], griffin_mid: [4, 2], griffin_dn: [5, 2],
  owl: [6, 2], goblin: [7, 2], skeleton: [8, 2]
};

export const DUNGEON_SCENES = {
  lv3_01: {
    chests: [{ seg: 0, x: 128, y: 218 }, { seg: 1, x: 126, y: 274 }, { seg: 2, x: 128, y: 696 }],
    fx: [
      { kind: "waterfall", x: 118, y: 22, w: 16, h: 74 },
      { kind: "flame", x: 60, y: 35, ph: 0 },
      { kind: "flame", x: 34, y: 184, ph: 3 },
      { kind: "flame", x: 126, y: 184, ph: 9 },
      { kind: "flame", x: 78, y: 268, ph: 4, big: true },
      { kind: "lava", x: 72, y: 356, w: 10, h: 38 },
      { kind: "lava", x: 124, y: 368, w: 7, h: 24 },
      { kind: "flame", x: 30, y: 408, ph: 1, big: true },
      { kind: "flame", x: 130, y: 408, ph: 7, big: true },
      { kind: "flame", x: 34, y: 656, ph: 0, big: true },
      { kind: "flame", x: 52, y: 646, ph: 5, big: true },
      { kind: "flame", x: 108, y: 646, ph: 10, big: true },
      { kind: "flame", x: 126, y: 656, ph: 14, big: true }
    ],
    actors: [
      { kind: "char", spr: "ranger", act: "lookout", x: 42, y: 46, s: 26, ph: 0 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 0, act: "hop", x: 52, y: 218, s: 26, ph: 2 },
      { kind: "mon", spr: "goblin", dead: "dead_goblin", seg: 0, act: "guard", x: 96, y: 218, s: 26, ph: 6 },
      { kind: "char", spr: "chef", act: "cook", x: 50, y: 274, s: 26, ph: 1 },
      { kind: "char", spr: "bard", act: "music", x: 102, y: 274, s: 26, ph: 7, flip: true },
      { kind: "flier", prefix: "dragon", x0: 36, x1: 124, y: 368, amp: 5, w: 36, h: 28, ph: 0 },
      { kind: "walk", x0: 44, x1: 116, y: 414, s: 24, ph: 3 },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 1, act: "breathe", x: 52, y: 526, s: 32, ph: 2 },
      { kind: "mon", spr: "skeleton", dead: "dead_skeleton", seg: 2, act: "guard", x: 104, y: 526, s: 26, ph: 8, flip: true },
      { kind: "mon", spr: "knight", dead: "dead_knight", seg: 2, act: "breathe", x: 82, y: 588, s: 30, ph: 4 },
      { kind: "mon", spr: "boss", dead: "dead_boss", seg: 2, act: "boss", x: 80, y: 670, s: 46, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 44, y: 710, s: 26, ph: 0 },
      { kind: "char", spr: "wizard", act: "cast", x: 80, y: 714, s: 26, ph: 6 },
      { kind: "char", spr: "cleric", act: "lantern", x: 106, y: 710, s: 26, ph: 12, flip: true }
    ]
  },
  lv2_02: {
    chests: [{ seg: 0, x: 128, y: 222 }, { seg: 1, x: 126, y: 404 }, { seg: 2, x: 126, y: 694 }],
    fx: [
      { kind: "steam", x: 60, y: 14, col: "#ebe1d7" },
      { kind: "waterfall", x: 134, y: 32, w: 14, h: 58 },
      { kind: "flame", x: 40, y: 184, ph: 2 },
      { kind: "flame", x: 122, y: 184, ph: 8 },
      { kind: "flame", x: 84, y: 370, ph: 1, big: true },
      { kind: "flame", x: 36, y: 428, ph: 4 },
      { kind: "flame", x: 124, y: 428, ph: 11 },
      { kind: "waterfall", x: 75, y: 506, w: 10, h: 26 },
      { kind: "sparkle", x: 80, y: 646, r: 22, col: "#ffec82" }
    ],
    actors: [
      { kind: "flier", prefix: "griffin", x0: 36, x1: 120, y: 46, amp: 5, w: 36, h: 28, ph: 2 },
      { kind: "char", spr: "scholar", act: "read", x: 52, y: 222, s: 26, ph: 0 },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 0, act: "float", x: 96, y: 214, s: 26, ph: 4 },
      { kind: "char", spr: "wizard", act: "cast", x: 52, y: 288, s: 26, ph: 2 },
      { kind: "char", spr: "cleric", act: "lantern", x: 108, y: 288, s: 26, ph: 9, flip: true },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 54, y: 404, s: 26, ph: 3 },
      { kind: "char", spr: "chef", act: "cook", x: 94, y: 404, s: 26, ph: 7, flip: true },
      { kind: "walk", x0: 44, x1: 116, y: 558, s: 24, ph: 5 },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 2, act: "float", x: 80, y: 668, s: 38, ph: 0 },
      { kind: "char", spr: "bard", act: "music", x: 44, y: 694, s: 26, ph: 3 }
    ]
  },
  lv2_03: {
    chests: [{ seg: 0, x: 126, y: 224 }, { seg: 1, x: 124, y: 456 }, { seg: 2, x: 126, y: 626 }],
    fx: [
      { kind: "flame", x: 68, y: 36, ph: 0 },
      { kind: "waterfall", x: 96, y: 36, w: 14, h: 66, c1: "#78f8e1" },
      { kind: "waterfall", x: 116, y: 36, w: 12, h: 66, c1: "#78f8e1" },
      { kind: "sparkle", x: 44, y: 264, r: 13, col: "#5affdc" },
      { kind: "waterfall", x: 72, y: 342, w: 16, h: 46, c1: "#64ffd7" },
      { kind: "waterfall", x: 36, y: 526, w: 12, h: 58, c1: "#69ffdc" },
      { kind: "waterfall", x: 112, y: 526, w: 12, h: 58, c1: "#69ffdc" },
      { kind: "sparkle", x: 80, y: 582, r: 24, col: "#7dffc3" }
    ],
    actors: [
      { kind: "char", spr: "ranger", act: "lookout", x: 42, y: 46, s: 26, ph: 1 },
      { kind: "owl", x0: 36, x1: 126, y: 44, amp: 5, w: 26, h: 22, ph: 5 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 0, act: "hop", x: 72, y: 224, s: 26, ph: 0 },
      { kind: "mon", spr: "goblin", dead: "dead_goblin", seg: 1, act: "guard", x: 80, y: 288, s: 26, ph: 3 },
      { kind: "walk", x0: 44, x1: 116, y: 372, s: 24, ph: 2 },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 1, act: "float", x: 80, y: 434, s: 26, ph: 6 },
      { kind: "char", spr: "scholar", act: "read", x: 52, y: 456, s: 26, ph: 8 },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 2, act: "float", x: 80, y: 608, s: 40, ph: 0 },
      { kind: "char", spr: "cleric", act: "lantern", x: 44, y: 626, s: 26, ph: 2 }
    ]
  },
  lv2_04: {
    chests: [{ seg: 0, x: 126, y: 234 }, { seg: 1, x: 126, y: 446 }, { seg: 2, x: 128, y: 604 }],
    fx: [
      { kind: "sparkle", x: 80, y: 36, r: 14, col: "#d79bff" },
      { kind: "waterfall", x: 98, y: 282, w: 12, h: 62, c1: "#87dcff" },
      { kind: "waterfall", x: 116, y: 286, w: 10, h: 56, c1: "#87dcff" },
      { kind: "sparkle", x: 80, y: 512, r: 24, col: "#fff2af" },
      { kind: "sparkle", x: 80, y: 574, r: 24, col: "#91ebff" }
    ],
    actors: [
      { kind: "flier", prefix: "griffin", x0: 34, x1: 126, y: 38, amp: 5, w: 36, h: 28, ph: 0 },
      { kind: "char", spr: "alchemist", act: "cast", x: 56, y: 78, s: 26, ph: 4 },
      { kind: "mon", spr: "book", dead: "dead_book", seg: 0, act: "float", x: 54, y: 206, s: 24, ph: 0 },
      { kind: "char", spr: "scholar", act: "read", x: 84, y: 234, s: 26, ph: 2 },
      { kind: "owl", x0: 36, x1: 124, y: 336, amp: 5, w: 26, h: 22, ph: 3 },
      { kind: "mon", spr: "knight", dead: "dead_knight", seg: 1, act: "breathe", x: 80, y: 364, s: 30, ph: 6 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 56, y: 444, s: 26, ph: 4 },
      { kind: "char", spr: "wizard", act: "cast", x: 94, y: 446, s: 26, ph: 1, flip: true },
      { kind: "mon", spr: "wyvern", dead: "dead_boss", seg: 2, act: "boss", x: 80, y: 594, s: 44, ph: 0 },
      { kind: "char", spr: "bard", act: "music", x: 42, y: 604, s: 26, ph: 2 },
      { kind: "mon", spr: "skeleton", dead: "dead_skeleton", seg: 2, act: "guard", x: 80, y: 702, s: 26, ph: 5 }
    ]
  },
  lv2_05: {
    chests: [{ seg: 0, x: 128, y: 226 }, { seg: 1, x: 124, y: 290 }, { seg: 2, x: 124, y: 710 }],
    fx: [
      { kind: "waterfall", x: 128, y: 52, w: 12, h: 54 },
      { kind: "flame", x: 34, y: 194, ph: 2 },
      { kind: "flame", x: 126, y: 194, ph: 8 },
      { kind: "flame", x: 30, y: 268, ph: 3, big: true },
      { kind: "flame", x: 130, y: 268, ph: 10, big: true },
      { kind: "waterfall", x: 30, y: 314, w: 18, h: 86 },
      { kind: "steam", x: 94, y: 410, col: "#e1f8ff" },
      { kind: "steam", x: 112, y: 408, col: "#e1f8ff" },
      { kind: "flame", x: 36, y: 556, ph: 0, big: true },
      { kind: "flame", x: 124, y: 556, ph: 5, big: true },
      { kind: "flame", x: 38, y: 624, ph: 10, big: true },
      { kind: "flame", x: 122, y: 624, ph: 14, big: true },
      { kind: "sparkle", x: 80, y: 672, r: 14, col: "#fff287" }
    ],
    actors: [
      { kind: "oval_run", cx: 80, cy: 52, rx: 32, ry: 9, s: 22, ph: 0 },
      { kind: "flier", prefix: "dragon", x0: 46, x1: 128, y: 28, amp: 4, w: 34, h: 26, ph: 4 },
      { kind: "char", spr: "athlete", act: "lift", x: 60, y: 226, s: 28, ph: 0 },
      { kind: "char", spr: "dwarf", act: "heft", x: 96, y: 226, s: 26, ph: 8, flip: true },
      { kind: "char", spr: "ranger", act: "lookout", x: 64, y: 290, s: 26, ph: 2 },
      { kind: "mon", spr: "slime", dead: "dead_slime", seg: 1, act: "hop", x: 104, y: 434, s: 24, ph: 4 },
      { kind: "mon", spr: "golem", dead: "dead_golem", seg: 2, act: "breathe", x: 54, y: 610, s: 32, ph: 0 },
      { kind: "mon", spr: "knight", dead: "dead_knight", seg: 2, act: "breathe", x: 106, y: 610, s: 30, ph: 9, flip: true },
      { kind: "char", spr: "athlete", act: "lift", x: 80, y: 626, s: 26, ph: 4 },
      { kind: "char", spr: "bard", act: "music", x: 56, y: 710, s: 26, ph: 0 }
    ]
  }
};
