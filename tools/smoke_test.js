/* 无头冒烟测试：用桩替换 DOM/Canvas，跑一遍游戏核心逻辑与渲染 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function makeEl(id) {
  const el = {
    id,
    children: [],
    _classes: new Set(),
    classList: {
      add(c) { el._classes.add(c); },
      remove(c) { el._classes.delete(c); },
      contains(c) { return el._classes.has(c); },
    },
    style: {},
    dataset: {},
    _listeners: {},
    _children: {},
    _text: "",
    get textContent() { return this._text; },
    set textContent(v) { this._text = String(v); },
    appendChild(c) { this.children.push(c); return c; },
    remove() {},
    addEventListener(type, fn) {
      (el._listeners[type] = el._listeners[type] || []).push(fn);
    },
    click() {
      (el._listeners.click || []).forEach((fn) => fn({ preventDefault() {} }));
    },
    querySelector(sel) {
      if (!el._children[sel]) el._children[sel] = makeEl(id + sel);
      return el._children[sel];
    },
    querySelectorAll() { return []; },
    set innerHTML(v) { this._html = v; },
    get innerHTML() { return this._html || ""; },
  };
  if (id === "game-canvas") el.getContext = () => ctxStub;
  return el;
}

const els = {};
const docListeners = {};
const documentStub = {
  getElementById(id) {
    if (!els[id]) els[id] = makeEl(id);
    return els[id];
  },
  addEventListener(type, fn) {
    (docListeners[type] = docListeners[type] || []).push(fn);
  },
  createElement(tag) { return makeEl("new:" + tag); },
};

const ctxStub = new Proxy({}, {
  get(t, prop) {
    if (prop === "canvas") return canvasStub;
    return () => {};
  },
  set() { return true; },
});

function canvasStub() { return ctxStub; }

class ImageStub {
  constructor() {
    this.width = 16;
    this.height = 16;
    this.src = "";
    setTimeout(() => { if (this.onload) this.onload(); }, 0);
  }
}

const sandbox = {
  console,
  setTimeout,
  clearTimeout,
  Math,
  JSON,
  Image: ImageStub,
  document: documentStub,
  window: { addEventListener() {} },
  requestAnimationFrame() {},
  performance: { now: () => Date.now() },
};
sandbox.globalThis = sandbox;

const files = [
  "js/util.js",
  "js/assets.js",
  "js/events_data.js",
  "js/map.js",
  "js/game.js",
  "js/ui.js",
  "js/main.js",
];

const src = files
  .map((f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8"))
  .join("\n;\n") +
  "\n;\nglobalThis.__api = { WORLD_W, WORLD_H, buildings, trees, isSolidAt, newGame, G, settleDay, pickEvent, applyFx, finalEvaluation, UI, update, render, enterTownhall, exitTownhall, enterDesk, intSolid, iIdx };\n";

let failed = 0;
function check(name, cond) {
  if (cond) {
    console.log("PASS:", name);
  } else {
    failed += 1;
    console.log("FAIL:", name);
  }
}

try {
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: "game-bundle.js" });
  const A = sandbox.__api;

  // 地图
  check("地图尺寸", A.WORLD_W === 80 && A.WORLD_H === 60);
  check("建筑数量 >= 12", A.buildings.length >= 12);
  check("树木数量 > 50", A.trees.length > 50);
  const spawnSolid = A.isSolidAt(40, 31);
  console.log("debug spawnSolid:", spawnSolid);
  check("玩家出生点可通行", spawnSolid === false);

  // 新开局与资源
  A.newGame();
  check("初始金币 500", A.G.state.gold === 500);
  check("初始人口 460", A.G.state.pop === 460);

  // 结算 3 天
  for (let i = 0; i < 3; i++) {
    const rows = A.settleDay();
    check(`第 ${i + 1} 天结算有收支`, rows.length >= 4);
  }
  check("结算后数值有效", A.G.state.gold !== 0);

  // 事件抽取
  const ev = A.pickEvent(A.G.rng, 4, A.G.usedEvents);
  check("能抽取事件", !!ev && ev.choices.length >= 1);
  if (ev) {
    const out = A.applyFx(ev.choices[0].fx || {});
    check("事件效果已应用", out.length >= 0);
  }

  // 结局评估
  A.G.state.day = 30;
  const fin = A.finalEvaluation();
  check("考绩结论存在", !!fin.title && !!fin.text);

  // 室内场景：进府邸 → 坐下批公文 → 出门
  A.newGame();
  A.enterTownhall();
  check("进入府邸后场景切换为室内", A.G.scene === "interior");
  check("办公桌所在格为实体", A.intSolid[A.iIdx(28, 13)] === 1);
  A.render();
  check("室内渲染一帧无异常", true);
  A.enterDesk();
  check("坐下批阅公文", A.G.sitting === true);
  els["modal-root"].querySelector("#close").click();
  check("关闭面板后离开座位", A.G.sitting === false);
  A.exitTownhall();
  check("走出府邸回到室外", A.G.scene === "outdoor");

  // 交互键位：F 键与鼠标点击
  A.newGame();
  A.G.player.x = 38.5 * 16;
  A.G.player.y = 22.5 * 16;
  (docListeners.keydown || []).forEach((fn) =>
    fn({ code: "KeyF", key: "f", preventDefault() {} }));
  check("门口区域优先进入府邸", A.G.scene === "interior");
  A.exitTownhall();

  A.G.player.x = 37.5 * 16;
  A.G.player.y = 25.5 * 16;
  (docListeners.keydown || []).forEach((fn) =>
    fn({ code: "KeyF", key: "f", preventDefault() {} }));
  check("站在敕使旁边按 F 触发对话", (els["modal-root"].innerHTML || "").includes("皇帝使者"));
  A.UI.closeModal();
  A.G.player.x = 37.5 * 16;
  A.G.player.y = 25.5 * 16;
  els["game-canvas"].click();
  check("点击画布也能触发互动", (els["modal-root"].innerHTML || "").includes("皇帝使者"));
  A.UI.closeModal();

  // 关键路径：标题 → 诏书 → 进入游戏
  A.UI.init();
  A.UI.showTitle();
  els["btn-start"].click();
  check("点击开始后出现诏书弹窗", (els["modal-root"].innerHTML || "").includes("领旨赴任"));
  els["modal-root"].querySelector("#btn-accept").click();
  check("领旨后创建游戏状态", A.G.started === true && A.G.state.day === 1);
  check("标题画面已隐藏", els["title-screen"].classList.contains("hidden"));
  check("HUD 已显示", !els["hud"].classList.contains("hidden"));

  // 主循环一次（含渲染）
  A.update(0.016);
  A.render();
  check("渲染一帧无异常", true);

  // 结束流程（day 推进）
  A.G.state.day = 29;
  A.UI.endDayFlow();
  check("第30日结算进入结局", A.G.state.day > 30 || A.G.modalOpen);
} catch (err) {
  failed += 1;
  console.error("RUNTIME ERROR:", err.stack || err);
}

console.log(failed === 0 ? "\nSMOKE TEST: ALL PASS" : `\nSMOKE TEST: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
