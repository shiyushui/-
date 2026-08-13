/* 游戏状态与核心逻辑：资源、昼夜结算、事件、互动 */
"use strict";

const G = {
  state: null,
  player: null,
  npcs: [],
  cam: { x: 0, y: 0 },
  timeOfDay: 0.32, // 0..1，一天约 4 分钟
  rng: mulberry32(20260813),
  usedEvents: new Set(),
  started: false,
  modalOpen: false,
  scene: "outdoor",
  sitting: false,
  intNpcs: [],
};

const TAX_CFG = {
  low: { label: "轻税", rate: 0.6, goldRate: 0.06, morale: 1 },
  normal: { label: "中税", rate: 1.0, goldRate: 0.08, morale: 0 },
  heavy: { label: "重税", rate: 1.4, goldRate: 0.11, morale: -1 },
};

function newGame() {
  G.state = {
    day: 1,
    maxDays: 30,
    gold: 500,
    food: 300,
    pop: 460,
    morale: 60,
    order: 55,
    favor: 60,
    taxPolicy: "normal",
    patrol: false,
    tradeBonus: 0,
    farmBonus: 0,
    history: [],
    ending: null,
  };
  G.usedEvents = new Set();
  G.player = {
    x: PLAYER_START.x,
    y: PLAYER_START.y,
    dir: "down",
    moving: false,
    frame: 0,
    animT: 0,
  };
  G.npcs = NPCS.map((n) => ({
    id: n.id,
    name: n.name,
    title: n.title,
    sprite: n.sprite,
    lines: n.lines.slice(),
    x: (n.tx + 0.5) * TILE,
    y: (n.ty + 0.5) * TILE,
    roam: n.roam,
    dir: n.dir || "down",
    target: null,
    waitT: 0,
  }));
  G.timeOfDay = 0.32;
  G.started = true;
  G.modalOpen = false;
  G.scene = "outdoor";
  G.sitting = false;
  G.intNpcs = INT_NPCS.map((n) => ({
    id: n.id,
    name: n.name,
    title: n.title,
    sprite: n.sprite,
    lines: n.lines.slice(),
    x: (n.tx + 0.5) * TILE,
    y: (n.ty + 0.5) * TILE,
    roam: n.roam,
    dir: n.dir || "down",
    target: null,
    waitT: 0,
  }));
}

function clampRes() {
  const s = G.state;
  s.gold = clampInt(s.gold, -99999, 99999);
  s.food = clampInt(s.food, 0, 9999);
  s.pop = clampInt(s.pop, 0, 9999);
  s.morale = clampInt(s.morale, 0, 100);
  s.order = clampInt(s.order, 0, 100);
  s.favor = clampInt(s.favor, 0, 100);
  s.tradeBonus = Math.max(0, Math.round(s.tradeBonus));
  s.farmBonus = Math.max(0, Math.round(s.farmBonus));
}

/* ---------------- 每日结算 ---------------- */
function settleDay() {
  const s = G.state;
  const tax = TAX_CFG[s.taxPolicy];
  const rows = [];
  const addRow = (label, val) => rows.push({ label, val });

  const taxIncome = Math.round(s.pop * tax.goldRate);
  const tradeIncome = 15 + s.tradeBonus;
  const farmOut = 30 + s.farmBonus;
  const garrisonCost = s.patrol ? 18 : 12;
  const upkeep = 10;
  const foodUse = Math.round(s.pop * 0.06);

  addRow("田赋与丁税", taxIncome);
  addRow("市集商税", tradeIncome);
  addRow("军饷支出", -garrisonCost);
  addRow("城政维护", -upkeep);
  addRow("粮仓入库", farmOut);
  addRow("全城口粮", -foodUse);
  if (s.patrol) addRow("治安巡逻", -6);

  s.gold += taxIncome + tradeIncome - garrisonCost - upkeep - (s.patrol ? 6 : 0);
  s.food += farmOut - foodUse;

  // 缺粮惩罚
  if (s.food < 0) {
    s.food = 0;
    const lost = Math.max(8, Math.round(s.pop * 0.04));
    s.pop -= lost;
    s.morale -= 5;
    addRow("饥荒减员", -lost);
  }

  // 欠国库惩罚
  if (s.gold < 0) {
    s.favor -= 3;
    addRow("拖欠中央贡赋", -3);
  }

  // 民心与治安漂移
  const orderDrift = (s.patrol ? 2 : -1) + (s.order < 30 ? -1 : 0);
  const moraleDrift = Math.round((s.order - 45) * 0.15) + (s.food <= 20 ? -2 : 0) + tax.morale;
  if (s.gold >= 200) s.favor += 1;
  s.order = clampInt(s.order + orderDrift, 0, 100);
  s.morale = clampInt(s.morale + moraleDrift, 0, 100);
  s.favor = clampInt(s.favor, 0, 100);

  clampRes();
  s.history.push({
    day: s.day,
    gold: s.gold,
    food: s.food,
    pop: s.pop,
    morale: s.morale,
    order: s.order,
    favor: s.favor,
  });
  return rows;
}

function checkLose() {
  const s = G.state;
  if (s.favor <= 0) return "favor";
  if (s.morale <= 0) return "morale";
  if (s.order <= 0) return "order";
  if (s.pop <= 0) return "pop";
  return null;
}

function finalEvaluation() {
  const s = G.state;
  let title, text;
  if (s.favor >= 75 && s.morale >= 65 && s.order >= 60) {
    title = "帝国能臣 · 金羽勋章";
    text = "三十日考绩期满，天枢城御前议政：鹰牙城税赋充盈、民心安定、边备森严。马库斯一世亲赐金羽勋章，敕书称你“以一人之城，固帝国南疆”。据说皇城中已在传抄你的治城方略。";
  } else if (s.favor >= 60 && s.morale >= 50) {
    title = "干练总督";
    text = "考绩评语“中上”。鹰牙城在沙暴与流民之间立住了脚，市集有了模样，城墙加高了一尺。陛下准你续任一年，并许诺增拨一笔筑城银。";
  } else if (s.favor >= 40) {
    title = "平庸守臣";
    text = "考绩评语“中平”。城还在，税也交得出，但鹰牙城既没繁荣起来，也没彻底烂掉。敕使转达陛下口谕：再观一季，勿负圣恩。";
  } else {
    title = "碌碌无为 · 召回述职";
    text = "考绩评语“下”。鹰牙城民生凋敝，边防懈怠。敕使到城那天，城门上的旗帜都褪了色。你被召回天枢城述职，等待你的多半是削职与流放，或是更糟的结局。";
  }
  return { title, text };
}

/* ---------------- 效果结算 ---------------- */
function applyFx(fx, out) {
  const s = G.state;
  const list = out || [];
  if (fx.gold) { s.gold += fx.gold; list.push(`银冠币 ${fx.gold > 0 ? "+" : ""}${fx.gold}`); }
  if (fx.food) { s.food += fx.food; list.push(`粮食 ${fx.food > 0 ? "+" : ""}${fx.food}`); }
  if (fx.pop) { s.pop += fx.pop; list.push(`人口 ${fx.pop > 0 ? "+" : ""}${fx.pop}`); }
  if (fx.morale) { s.morale += fx.morale; list.push(`民心 ${fx.morale > 0 ? "+" : ""}${fx.morale}`); }
  if (fx.order) { s.order += fx.order; list.push(`治安 ${fx.order > 0 ? "+" : ""}${fx.order}`); }
  if (fx.favor) { s.favor += fx.favor; list.push(`威望 ${fx.favor > 0 ? "+" : ""}${fx.favor}`); }
  if (fx.tradeBonus) { s.tradeBonus += fx.tradeBonus; list.push(`商路 ${fx.tradeBonus > 0 ? "+" : ""}${fx.tradeBonus}/日`); }
  if (fx.farmBonus) { s.farmBonus += fx.farmBonus; list.push(`农耕 ${fx.farmBonus > 0 ? "+" : ""}${fx.farmBonus}/日`); }
  clampRes();
  return list;
}

function chooseEventChoice(event, index) {
  const choice = event.choices[index];
  const effects = applyFx(choice.fx || {});
  G.usedEvents.add(event.id);
  UI.closeModal();
  UI.toast(choice.text, effects.length ? "good" : "");
  if (effects.length) UI.toast("效果：" + effects.join("，"), "");
  UI.refreshHud();
}

/* ---------------- 互动 ---------------- */
function findInteraction() {
  const p = G.player;
  const px = p.x;
  const py = p.y;
  let best = null;
  let bestD = 40 * 40;

  if (G.scene === "interior") {
    for (const f of intFurniture) {
      const cx = (f.x + f.w / 2) * TILE;
      const cy = (f.y + f.h / 2) * TILE;
      const d = dist2(px, py, cx, cy);
      const rx = (f.w * TILE) / 2 + 26;
      const ry = (f.h * TILE) / 2 + 26;
      if (Math.abs(px - cx) <= rx && Math.abs(py - cy) <= ry) {
        if (d < bestD) {
          bestD = d;
          best = { type: "furniture", obj: f };
        }
      }
    }
    for (const n of G.intNpcs) {
      const d = dist2(px, py, n.x, n.y);
      if (d < bestD) {
        bestD = d;
        best = { type: "npc", obj: n };
      }
    }
    return best;
  }

  // 总督府门口优先：站在门口区域时，按 F 直接进府（不被敕使 NPC 抢占）
  const doorZone = { x: 36, y: 21, w: 4, h: 2 };
  const dzx = px - (doorZone.x + doorZone.w / 2) * TILE;
  const dzy = py - (doorZone.y + doorZone.h / 2) * TILE;
  if (Math.abs(dzx) <= (doorZone.w * TILE) / 2 + 6 &&
      Math.abs(dzy) <= (doorZone.h * TILE) / 2 + 6) {
    const townhall = buildings.find((b) => b.id === "townhall");
    if (townhall) return { type: "building", obj: townhall };
  }

  for (const b of buildings) {
    const cx = (b.x + b.w / 2) * TILE;
    const cy = (b.y + b.h / 2) * TILE;
    const d = dist2(px, py, cx, cy);
    const rx = (b.w * TILE) / 2 + 26;
    const ry = (b.h * TILE) / 2 + 26;
    if (Math.abs(px - cx) <= rx && Math.abs(py - cy) <= ry) {
      if (d < bestD) {
        bestD = d;
        best = { type: "building", obj: b };
      }
    }
  }
  for (const n of G.npcs) {
    const d = dist2(px, py, n.x, n.y);
    if (d < bestD) {
      bestD = d;
      best = { type: "npc", obj: n };
    }
  }
  return best;
}

function interact() {
  const it = findInteraction();
  if (!it) return;
  if (it.type === "npc") {
    const n = it.obj;
    const dx = G.player.x - n.x;
    n.dir = Math.abs(dx) > 2 ? (dx < 0 ? "left" : "right") : (G.player.y < n.y ? "up" : "down");
    UI.showDialogue(n.name + " · " + n.title, n.lines);
  } else if (it.type === "furniture") {
    interactFurniture(it.obj);
  } else {
    interactBuilding(it.obj);
  }
}

function interactFurniture(f) {
  switch (f.kind) {
    case "desk":
      enterDesk();
      break;
    case "exit":
      exitTownhall();
      break;
    default:
      UI.showDialogue(f.name, [f.desc]);
  }
}

function interactBuilding(b) {
  switch (b.kind) {
    case "townhall":
      enterTownhall();
      break;
    case "market":
      UI.showMarket();
      break;
    case "granary":
      UI.showGranary();
      break;
    case "barracks":
      UI.showBarracks();
      break;
    case "chapel":
      UI.showChapel();
      break;
    default:
      UI.showDialogue(b.name, [b.desc]);
  }
}

/* ---------------- 场景切换 ---------------- */
function enterTownhall() {
  G.scene = "interior";
  G.sitting = false;
  G.player.x = INT_SPAWN.x;
  G.player.y = INT_SPAWN.y;
  G.player.dir = "up";
  G.player.frame = 0;
  UI.refreshHud();
  UI.toast("你推门走进总督府。府丞迎上来问安。", "good");
  UI.setHint();
}

function exitTownhall() {
  G.scene = "outdoor";
  G.sitting = false;
  G.player.x = OUT_DOOR_SPAWN.x;
  G.player.y = OUT_DOOR_SPAWN.y;
  G.player.dir = "down";
  G.player.frame = 0;
  UI.toast("你走出府邸，回到鹰牙城的街道。", "");
  UI.setHint();
}

function enterDesk() {
  G.sitting = true;
  G.player.x = DESK_SIT.x;
  G.player.y = DESK_SIT.y;
  G.player.dir = "up";
  G.player.frame = 0;
  UI.showAdminPanel(() => {
    G.sitting = false;
  });
}

/* ---------------- NPC 漫步 ---------------- */
function updateNpcs(dt) {
  const speed = 10;
  const active = G.scene === "interior" ? G.intNpcs : G.npcs;
  for (const n of active) {
    if (!n.target) {
      n.waitT -= dt;
      if (n.waitT <= 0) {
        const rng = G.rng;
        if (n.roam > 0) {
          const r = n.roam;
          const tx = n.x + Math.round((rng() * 2 - 1) * r) * TILE;
          const ty = n.y + Math.round((rng() * 2 - 1) * r) * TILE;
          const cx = clamp(tx, 2 * TILE, (WORLD_W - 2) * TILE);
          const cy = clamp(ty, 2 * TILE, (WORLD_H - 2) * TILE);
          if (!solidAt(Math.floor(cx / TILE), Math.floor(cy / TILE))) {
            n.target = { x: cx, y: cy };
          }
        }
        n.waitT = 2 + G.rng() * 4;
      }
      continue;
    }
    const dx = n.target.x - n.x;
    const dy = n.target.y - n.y;
    const d = Math.hypot(dx, dy);
    if (d < 2) {
      n.target = null;
      continue;
    }
    const step = Math.min(d, speed * dt);
    const nx = n.x + (dx / d) * step;
    const ny = n.y + (dy / d) * step;
    if (solidAt(Math.floor(nx / TILE), Math.floor(ny / TILE))) {
      n.target = null;
      continue;
    }
    n.x = nx;
    n.y = ny;
    if (Math.abs(dx) > Math.abs(dy)) n.dir = dx < 0 ? "left" : "right";
    else n.dir = dy < 0 ? "up" : "down";
  }
}

/* ---------------- 操作按钮 ---------------- */
function setTaxPolicy(policy) {
  const s = G.state;
  s.taxPolicy = policy;
  UI.toast("税收政策调整为：" + TAX_CFG[policy].label, "");
  UI.refreshHud();
}

function doRelief() {
  const s = G.state;
  if (s.food < 30) {
    UI.toast("粮仓存粮不足 30 石，无法开仓。", "bad");
    return;
  }
  s.food -= 30;
  s.morale = clampInt(s.morale + 3, 0, 100);
  s.order = clampInt(s.order + 1, 0, 100);
  UI.toast("开仓赈济：民心 +3，治安 +1。", "good");
  UI.refreshHud();
}

function doRepair() {
  const s = G.state;
  if (s.gold < 80) {
    UI.toast("府库不足 80 银冠币。", "bad");
    return;
  }
  s.gold -= 80;
  s.order = clampInt(s.order + 4, 0, 100);
  UI.toast("拨款修缮城墙：治安 +4。", "good");
  UI.refreshHud();
}

function togglePatrol() {
  const s = G.state;
  s.patrol = !s.patrol;
  UI.toast(s.patrol ? "卫队开始昼夜巡逻（每日治安 +2，军费 24 银冠币）。" : "卫队撤回营房（每日治安 -1）。", s.patrol ? "good" : "");
  UI.refreshHud();
}

function buyFood() {
  const s = G.state;
  const cost = 24;
  if (s.gold < cost) {
    UI.toast("银库不足。", "bad");
    return;
  }
  s.gold -= cost;
  s.food += 20;
  UI.toast("购入粮食 20 石，花费 24 银冠币。", "good");
  UI.refreshHud();
}

function sellFood() {
  const s = G.state;
  if (s.food < 20) {
    UI.toast("存粮不足 20 石。", "bad");
    return;
  }
  s.food -= 20;
  s.gold += 16;
  UI.toast("出售粮食 20 石，入账 16 银冠币。", "good");
  UI.refreshHud();
}

function donateChapel() {
  const s = G.state;
  if (s.gold < 50) {
    UI.toast("银库不足。", "bad");
    return;
  }
  s.gold -= 50;
  s.morale = clampInt(s.morale + 4, 0, 100);
  s.favor = clampInt(s.favor + 1, 0, 100);
  UI.toast("向教堂捐赠：民心 +4，威望 +1。", "good");
  UI.refreshHud();
}
