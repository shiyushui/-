/* 世界地图：鹰牙城（80x60 格，每格 16px） */
"use strict";

const T = {
  GRASS: 0,
  GRASS_FLOWER: 1,
  GRASS_CLUMP: 2,
  ROAD: 3,
  WATER: 4,
  SAND: 5,
  WALL: 6,
  FLOOR: 7,
  FARM_TILLED: 8,
  FARM_WHEAT: 9,
  FARM_RIPE: 10,
  FENCE_H: 11,
  FENCE_V: 12,
  ROCK: 13,
  BUSH: 14,
};

const WORLD_W = 80;
const WORLD_H = 60;

const base = new Uint8Array(WORLD_W * WORLD_H);
const edgeMask = new Uint8Array(WORLD_W * WORLD_H);
const solid = new Uint8Array(WORLD_W * WORLD_H);

const buildings = [];
const trees = [];
const decor = [];

function tIdx(x, y) {
  return y * WORLD_W + x;
}

function tGet(x, y) {
  if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) return -1;
  return base[tIdx(x, y)];
}

function tSet(x, y, type) {
  base[tIdx(x, y)] = type;
}

function isGrassTile(x, y) {
  const t = tGet(x, y);
  return t === T.GRASS || t === T.GRASS_FLOWER || t === T.GRASS_CLUMP;
}

function addBuilding(b) {
  buildings.push(b);
  for (let ty = b.y; ty < b.y + b.h; ty++) {
    for (let tx = b.x; tx < b.x + b.w; tx++) {
      tSet(tx, ty, T.FLOOR);
      solid[tIdx(tx, ty)] = 1;
    }
  }
}

function addTree(tx, ty, sprite) {
  trees.push({ x: tx, y: ty, sprite: sprite || "tree" });
  solid[tIdx(tx, ty)] = 1;
}

function fillRect(x0, y0, x1, y1, type) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      tSet(x, y, type);
    }
  }
}

function buildMap() {
  // 1) 全部草地
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      tSet(x, y, T.GRASS);
    }
  }

  // 2) 主干道（南北向 x=40）与东西向过道
  for (let y = 0; y <= 54; y++) tSet(40, y, T.ROAD);
  for (let x = 30; x <= 50; x++) tSet(x, 27, T.ROAD);

  // 3) 中央广场（石板）
  fillRect(32, 24, 47, 33, T.FLOOR);

  // 4) 农田区
  for (let y = 36; y <= 44; y++) {
    for (let x = 16; x <= 25; x++) {
      const kind = (x + y) % 3;
      tSet(x, y, kind === 0 ? T.FARM_WHEAT_RIPE : kind === 1 ? T.FARM_WHEAT : T.FARM_TILLED);
    }
  }
  // 农田栅栏（南侧留门）
  for (let x = 14; x <= 27; x++) {
    tSet(x, 35, T.FENCE_H);
    if (x < 20 || x > 21) tSet(x, 45, T.FENCE_H);
  }
  for (let y = 35; y <= 45; y++) {
    tSet(14, y, T.FENCE_V);
    tSet(27, y, T.FENCE_V);
  }

  // 5) 池塘
  fillRect(58, 38, 62, 43, T.WATER);

  // 6) 南侧沙漠边界
  fillRect(0, 56, WORLD_W - 1, WORLD_H - 1, T.SAND);

  // 7) 城墙（北墙留城门，西墙、东墙）
  for (let x = 34; x <= 46; x++) {
    if (x !== 40) tSet(x, 16, T.WALL);
  }
  for (let y = 17; y <= 27; y++) {
    tSet(30, y, T.WALL);
    tSet(50, y, T.WALL);
  }

  // 8) 建筑
  addBuilding({
    id: "townhall", name: "总督府", kind: "townhall",
    x: 36, y: 18, w: 4, h: 3, sprite: "townhall",
    desc: "帝国南方行省鹰牙城总督府。晶镜通讯室的信使每日在此收发皇帝敕令。",
  });
  addBuilding({
    id: "market", name: "鹰牙市场", kind: "market",
    x: 44, y: 26, w: 3, h: 2, sprite: "market",
    desc: "南来北往的商队在市场歇脚，粮食与银冠币在这里流通。",
  });
  addBuilding({
    id: "granary", name: "官仓", kind: "granary",
    x: 44, y: 21, w: 3, h: 2, sprite: "granary",
    desc: "储备全城口粮的官仓。荒年开仓，能救一城性命。",
  });
  addBuilding({
    id: "barracks", name: "军营", kind: "barracks",
    x: 33, y: 26, w: 3, h: 2, sprite: "barracks",
    desc: "炽沙守卫第十六军团派驻鹰牙城的卫队营房。",
  });
  addBuilding({
    id: "chapel", name: "玛尔教堂", kind: "chapel",
    x: 47, y: 30, w: 3, h: 2, sprite: "chapel",
    desc: "玛尔教会在边陲的小教堂，神父为垦荒的移民祈福。",
  });
  addBuilding({
    id: "well", name: "城中井", kind: "well",
    x: 35, y: 30, w: 1, h: 1, sprite: "well",
    desc: "城中唯一的水井，清晨总排着打水的长队。",
  });

  // 民居
  const houses = [
    [27, 22], [50, 22], [26, 34], [30, 37], [49, 36], [52, 27],
  ];
  houses.forEach(([hx, hy], i) => {
    addBuilding({
      id: "house" + i, name: "民居", kind: "house",
      x: hx, y: hy, w: 2, h: 2, sprite: "house",
      desc: "移民垦荒者的木屋，烟囱里飘着晚饭的炊烟。",
    });
  });

  // 9) 树木与装饰（避开道路与功能区）
  const rng = mulberry32(20260813);
  for (let y = 2; y < WORLD_H - 2; y++) {
    for (let x = 2; x < WORLD_W - 2; x++) {
      if (!isGrassTile(x, y)) continue;
      const r = rng();
      if (r < 0.028) {
        const pine = x < 16 && y < 20;
        addTree(x, y, pine ? "tree_pine" : "tree");
      } else if (r < 0.045) {
        tSet(x, y, T.GRASS_FLOWER);
      } else if (r < 0.062) {
        tSet(x, y, T.GRASS_CLUMP);
      } else if (r < 0.070) {
        // 地面保持草地，石头作为透明精灵叠在草地上
        solid[tIdx(x, y)] = 1;
        decor.push({ x: x, y: y, sprite: "rock" });
      } else if (r < 0.080) {
        // 地面保持草地，草丛作为透明精灵叠在草地上
        solid[tIdx(x, y)] = 1;
        decor.push({ x: x, y: y, sprite: "bush" });
      }
    }
  }

  // 10) 边缘过渡（路/水/沙只对草地方向做草边）
  const edgeBits = [
    [0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8],
  ];
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const t = tGet(x, y);
      if (t !== T.ROAD && t !== T.WATER && t !== T.SAND) continue;
      let mask = 0;
      for (const [dx, dy, bit] of edgeBits) {
        const nx = x + dx;
        const ny = y + dy;
        if (isGrassTile(nx, ny)) mask |= bit;
      }
      edgeMask[tIdx(x, y)] = mask;
    }
  }

  // 11) 固体标记
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const t = tGet(x, y);
      if (t === T.WALL || t === T.WATER || t === T.ROCK ||
          t === T.FENCE_H || t === T.FENCE_V || t === T.BUSH) {
        solid[tIdx(x, y)] = 1;
      }
    }
  }
}

function isSolidAt(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return true;
  return solid[tIdx(tx, ty)] === 1;
}

function tileKey(t, mask) {
  if (t === T.ROAD) return "road" + edgeSuffix(mask);
  if (t === T.WATER) return "water" + edgeSuffix(mask);
  if (t === T.SAND) return "sand" + edgeSuffix(mask);
  const names = {
    [T.GRASS]: "grass",
    [T.GRASS_FLOWER]: "grass_flower",
    [T.GRASS_CLUMP]: "grass_clump",
    [T.WALL]: "wall_stone",
    [T.FLOOR]: "floor_stone",
    [T.FARM_TILLED]: "farm_tilled",
    [T.FARM_WHEAT]: "farm_wheat",
    [T.FARM_RIPE]: "farm_wheat_ripe",
    [T.FENCE_H]: "fence_h",
    [T.FENCE_V]: "fence_v",
  };
  return names[t] || null;
}

function edgeSuffix(mask) {
  const parts = [];
  if (mask & 1) parts.push("n");
  if (mask & 2) parts.push("e");
  if (mask & 4) parts.push("s");
  if (mask & 8) parts.push("w");
  return parts.length ? "_" + parts.join("") : "";
}

// NPC 数据（位置、行走范围、对话）
const NPCS = [
  {
    id: "herald", name: "敕使", title: "皇帝使者 · 马尔库斯",
    sprite: "herald", tx: 37, ty: 23, roam: 1, dir: "down",
    lines: [
      "敕使马尔库斯：“总督大人，晶镜通讯每旬都会转达天枢城的旨意。帝国需要鹰牙城繁荣起来。”",
      "“南方行省的赋税由包税人上缴中央，但鹰牙城是直辖总督区——你的每一枚银冠币都直接进入国库。”",
      "“马库斯陛下说：沙漠的沙暴吹不倒城墙，却吹得倒民心。请好好经营这座城。”",
    ],
  },
  {
    id: "merchant", name: "行商", title: "商队首领 · 老巴图",
    sprite: "merchant", tx: 45, ty: 28, roam: 1, dir: "left",
    lines: [
      "老巴图：“总督大人！西边来的驮队带了不少粮食，价钱好商量。”",
      "“鹰牙城要是能修好通向灰港的商道，我老巴图第一个回来开店！”",
    ],
  },
  {
    id: "guard", name: "卫队长", title: "卫队长 · 卡修斯",
    sprite: "guard", tx: 34, ty: 28, roam: 0, dir: "down",
    lines: [
      "卡修斯：“军营五十人，刀枪齐备，就等大人下令。”",
      "“沙漠边上的马贼认银不认人。城里治安，交给我们卫队。”",
    ],
  },
  {
    id: "farmer", name: "农夫", title: "田户 · 老罗德",
    sprite: "farmer", tx: 20, ty: 41, roam: 2, dir: "down",
    lines: [
      "老罗德：“开春的地刚犁好，麦子八月就能收。”",
      "“大人，只要别加太重的地租，我们愿意多种两亩荒田。”",
    ],
  },
  {
    id: "villager", name: "村民", title: "移民 · 艾拉",
    sprite: "villager", tx: 50, ty: 37, roam: 3, dir: "left",
    lines: [
      "艾拉：“我们一家是从北边逃荒来的，鹰牙城给了我们一口饭吃。”",
      "“听说沙漠那边又起了马贼……城里要是能多些巡逻就好了。”",
    ],
  },
];

const PLAYER_START = { x: 40.5 * TILE, y: 31.5 * TILE };

/* ---------------- 室内场景：总督府（B 场景） ---------------- */
const IN_W = 60;
const IN_H = 34;
const T_INT = { FLOOR: 0, WALL: 1, RUG: 2 };

const intBase = new Uint8Array(IN_W * IN_H);
const intSolid = new Uint8Array(IN_W * IN_H);
const intDecor = [];      // 叠在墙上的窗户等
const intFurniture = [];  // 家具与出口

const INT_SPAWN = { x: 30.5 * TILE, y: 32.5 * TILE };
const INT_EXIT_RECT = { x: 28, y: 33, w: 4, h: 1 };
const OUT_DOOR_SPAWN = { x: 38.5 * TILE, y: 22.5 * TILE };
const DESK_SIT = { x: 30 * TILE, y: 17 * TILE };

function iIdx(x, y) {
  return y * IN_W + x;
}

function iSet(x, y, t) {
  intBase[iIdx(x, y)] = t;
}

function addFurniture(f) {
  intFurniture.push(f);
  if (f.solid) {
    for (let ty = f.y; ty < f.y + f.h; ty++) {
      for (let tx = f.x; tx < f.x + f.w; tx++) {
        intSolid[iIdx(tx, ty)] = 1;
      }
    }
  }
}

function buildInterior() {
  intDecor.length = 0;
  intFurniture.length = 0;
  intSolid.fill(0);

  for (let y = 0; y < IN_H; y++) {
    for (let x = 0; x < IN_W; x++) {
      iSet(x, y, T_INT.FLOOR);
    }
  }
  // 外墙
  for (let x = 0; x < IN_W; x++) {
    iSet(x, 0, T_INT.WALL);
    iSet(x, IN_H - 1, T_INT.WALL);
  }
  for (let y = 1; y < IN_H - 1; y++) {
    iSet(0, y, T_INT.WALL);
    iSet(IN_W - 1, y, T_INT.WALL);
  }
  // 南墙大门缺口
  for (let x = INT_EXIT_RECT.x; x < INT_EXIT_RECT.x + INT_EXIT_RECT.w; x++) {
    iSet(x, IN_H - 1, T_INT.FLOOR);
  }
  // 地毯
  for (let y = 12; y <= 21; y++) {
    for (let x = 22; x <= 37; x++) {
      iSet(x, y, T_INT.RUG);
    }
  }
  // 窗户（叠在墙上的精灵）
  for (const wx of [10, 26, 42]) {
    intDecor.push({ x: wx, y: 0, sprite: "window_int" });
    intDecor.push({ x: wx, y: IN_H - 1, sprite: "window_int" });
  }
  // 家具
  addFurniture({
    id: "fireplace", name: "壁炉", kind: "fireplace",
    x: 26, y: 1, w: 4, h: 2, sprite: "fireplace", solid: true,
    desc: "炉火正旺。壁炉上方挂着一幅狮鹫帝国疆域舆图。",
  });
  addFurniture({
    id: "bookshelf", name: "书架", kind: "bookshelf",
    x: 55, y: 8, w: 4, h: 2, sprite: "bookshelf", solid: true,
    desc: "《行省治理录》《银冠币制考》《南疆风物志》……还有一些前任总督留下的批注。",
  });
  addFurniture({
    id: "table", name: "烛台小桌", kind: "table",
    x: 10, y: 26, w: 2, h: 2, sprite: "table", solid: true,
    desc: "烛火摇曳，守夜书吏常在这里誊抄公文。",
  });
  addFurniture({
    id: "desk", name: "办公桌", kind: "desk",
    x: 28, y: 13, w: 4, h: 3, sprite: "desk", solid: true,
    desc: "铺满案卷的办公桌。坐下来，就可以处理全城公务。",
  });
  addFurniture({
    id: "chair", name: "椅子", kind: "chair",
    x: 29, y: 16, w: 2, h: 1, sprite: "chair", solid: false,
    desc: "一把结实的木椅，椅背上磨出了光泽。",
  });
  addFurniture({
    id: "exit", name: "府邸大门", kind: "exit",
    x: INT_EXIT_RECT.x, y: INT_EXIT_RECT.y, w: INT_EXIT_RECT.w, h: INT_EXIT_RECT.h,
    sprite: null, solid: false,
    desc: "走出大门，回到鹰牙城的街道。",
  });

  // 实体标记
  for (let y = 0; y < IN_H; y++) {
    for (let x = 0; x < IN_W; x++) {
      if (intBase[iIdx(x, y)] === T_INT.WALL) intSolid[iIdx(x, y)] = 1;
    }
  }
}

function tileKeyInt(t) {
  const names = {
    [T_INT.FLOOR]: "floor_wood",
    [T_INT.WALL]: "wall_int",
    [T_INT.RUG]: "rug",
  };
  return names[t] || null;
}

function solidAt(tx, ty) {
  if (typeof G !== "undefined" && G.scene === "interior") {
    if (tx < 0 || ty < 0 || tx >= IN_W || ty >= IN_H) return true;
    return intSolid[iIdx(tx, ty)] === 1;
  }
  return isSolidAt(tx, ty);
}

// 室内 NPC：府丞（总督府的文书）
const INT_NPCS = [
  {
    id: "aide", name: "府丞", title: "府丞 · 老文书",
    sprite: "herald", tx: 25, ty: 13, roam: 2, dir: "down",
    lines: [
      "府丞：“大人，案卷已按轻重缓急分好，笔墨也备妥了。”",
      "“税赋、赈济、修城，件件都要您亲自过目——办公桌上有笔墨，批完的文书我这就誊清。”",
    ],
  },
];
