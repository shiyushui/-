/* 入口：输入、主循环、渲染 */
"use strict";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const keys = {};
let lastT = 0;

const DIR_ROWS = { down: 0, left: 1, right: 2, up: 3 };

document.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
    e.preventDefault();
  }
  keys[e.code] = true;
  if (e.code === "KeyF" && G.started && !G.modalOpen) {
    interact();
  }
});

document.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

// 鼠标点击也可互动（与按 F 等效）
canvas.addEventListener("click", () => {
  if (G.started && !G.modalOpen) {
    interact();
  }
});

window.addEventListener("blur", () => {
  for (const k in keys) keys[k] = false;
});

function collides(px, py) {
  const hw = 4;
  const top = py - 13;
  const bottom = py - 1;
  const left = px - hw;
  const right = px + hw;
  const corners = [
    [left, top], [right, top], [left, bottom], [right, bottom],
  ];
  for (const [cx, cy] of corners) {
    if (solidAt(Math.floor(cx / TILE), Math.floor(cy / TILE))) return true;
  }
  return false;
}

function updatePlayer(dt) {
  const p = G.player;
  let dx = 0;
  let dy = 0;
  if (keys.KeyW || keys.ArrowUp) dy -= 1;
  if (keys.KeyS || keys.ArrowDown) dy += 1;
  if (keys.KeyA || keys.ArrowLeft) dx -= 1;
  if (keys.KeyD || keys.ArrowRight) dx += 1;

  const moving = dx !== 0 || dy !== 0;
  if (moving) {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    const speed = 78;
    const nx = p.x + dx * speed * dt;
    if (!collides(nx, p.y)) p.x = nx;
    const ny = p.y + dy * speed * dt;
    if (!collides(p.x, ny)) p.y = ny;
    if (Math.abs(dx) > Math.abs(dy)) p.dir = dx < 0 ? "left" : "right";
    else p.dir = dy < 0 ? "up" : "down";
  }
  p.moving = moving;
  if (moving) {
    p.animT += dt;
    p.frame = Math.floor(p.animT * 7) % 2;
  } else {
    p.frame = 0;
    p.animT = 0;
  }
}

function update(dt) {
  if (!G.started) return;
  G.timeOfDay = (G.timeOfDay + dt / 240) % 1;

  if (!G.modalOpen) {
    updatePlayer(dt);
  }
  updateNpcs(dt);

  const p = G.player;
  if (G.scene === "interior") {
    G.cam.x = 0;
    G.cam.y = 0;
  } else {
    G.cam.x = clamp(p.x - VIEW_W / 2, 0, WORLD_W * TILE - VIEW_W);
    G.cam.y = clamp(p.y - VIEW_H / 2, 0, WORLD_H * TILE - VIEW_H);
  }

  // 互动提示
  const it = findInteraction();
  const hintEl = UI.el("interact-hint");
  if (it) {
    const label = (it.type === "building" && it.obj.kind === "townhall")
      ? "按 F 进入总督府"
      : "按 F 与「" + it.obj.name + "」互动";
    hintEl.textContent = label;
    hintEl.classList.remove("hidden");
  } else {
    hintEl.classList.add("hidden");
  }
}

/* ---------- 渲染 ---------- */
function drawChar(img, dir, frame, x, y) {
  const sx = frame * 16;
  const sy = DIR_ROWS[dir] * 32;
  ctx.drawImage(img, sx, sy, 16, 32, x - 8, y - 32, 16, 32);
}

function renderOutdoor() {
  const cam = G.cam;
  const x0 = Math.max(0, Math.floor(cam.x / TILE));
  const y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(WORLD_W - 1, Math.ceil((cam.x + VIEW_W) / TILE));
  const y1 = Math.min(WORLD_H - 1, Math.ceil((cam.y + VIEW_H) / TILE));

  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = tGet(tx, ty);
      const key = tileKey(t, edgeMask[tIdx(tx, ty)]);
      const img = IMG[key];
      if (!img) continue;
      ctx.drawImage(img, tx * TILE - cam.x, ty * TILE - cam.y);
    }
  }

  // 按地面 y 排序绘制精灵（树、建筑、NPC、玩家）
  const items = [];
  for (const tr of trees) {
    items.push({
      y: (tr.y + 1) * TILE,
      draw: () => ctx.drawImage(
        IMG[tr.sprite],
        tr.x * TILE + 8 - 16 - cam.x,
        (tr.y + 1) * TILE - 40 - cam.y,
      ),
    });
  }
  for (const d of decor) {
    items.push({
      y: (d.y + 1) * TILE,
      draw: () => {
        const img = IMG[d.sprite];
        if (!img) return;
        ctx.drawImage(
          img,
          d.x * TILE + 8 - img.width / 2 - cam.x,
          (d.y + 1) * TILE - img.height - cam.y,
        );
      },
    });
  }
  for (const b of buildings) {
    items.push({
      y: (b.y + b.h) * TILE,
      draw: () => {
        const img = IMG[b.sprite];
        ctx.drawImage(
          img,
          (b.x + b.w / 2) * TILE - img.width / 2 - cam.x,
          (b.y + b.h) * TILE - img.height - cam.y,
        );
      },
    });
  }
  for (const n of G.npcs) {
    const moving = !!n.target;
    if (moving) {
      n.animT = (n.animT || 0) + 1 / 30;
      n.frame = Math.floor(n.animT) % 2;
    } else {
      n.frame = 0;
    }
    items.push({
      y: n.y,
      draw: () => drawChar(IMG[n.sprite], n.dir, n.frame, n.x - cam.x, n.y - cam.y),
    });
  }
  if (G.player) {
    const p = G.player;
    items.push({
      y: p.y,
      draw: () => drawChar(IMG.governor, p.dir, p.frame, p.x - cam.x, p.y - cam.y),
    });
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();

  drawTimeTint();
}

function renderInterior() {
  const cam = G.cam;
  for (let ty = 0; ty < IN_H; ty++) {
    for (let tx = 0; tx < IN_W; tx++) {
      const key = tileKeyInt(intBase[iIdx(tx, ty)]);
      const img = IMG[key];
      if (!img) continue;
      ctx.drawImage(img, tx * TILE - cam.x, ty * TILE - cam.y);
    }
  }
  const items = [];
  for (const d of intDecor) {
    items.push({
      y: (d.y + 1) * TILE,
      draw: () => {
        const img = IMG[d.sprite];
        if (!img) return;
        ctx.drawImage(img, d.x * TILE - cam.x, (d.y + 1) * TILE - img.height - cam.y);
      },
    });
  }
  for (const f of intFurniture) {
    if (!f.sprite) continue;
    items.push({
      y: (f.y + f.h) * TILE,
      draw: () => {
        const img = IMG[f.sprite];
        ctx.drawImage(
          img,
          (f.x + f.w / 2) * TILE - img.width / 2 - cam.x,
          (f.y + f.h) * TILE - img.height - cam.y,
        );
      },
    });
  }
  for (const n of G.intNpcs) {
    const moving = !!n.target;
    if (moving) {
      n.animT = (n.animT || 0) + 1 / 30;
      n.frame = Math.floor(n.animT) % 2;
    } else {
      n.frame = 0;
    }
    items.push({
      y: n.y,
      draw: () => drawChar(IMG[n.sprite], n.dir, n.frame, n.x - cam.x, n.y - cam.y),
    });
  }
  if (G.player) {
    const p = G.player;
    if (G.sitting) {
      items.push({
        y: p.y,
        draw: () => {
          const img = IMG.sit_governor;
          if (img) ctx.drawImage(img, p.x - 8 - cam.x, p.y - img.height - cam.y);
        },
      });
    } else {
      items.push({
        y: p.y,
        draw: () => drawChar(IMG.governor, p.dir, p.frame, p.x - cam.x, p.y - cam.y),
      });
    }
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
}

function render() {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#1a1c22";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (G.scene === "interior") {
    renderInterior();
  } else {
    renderOutdoor();
  }
}

function drawTimeTint() {
  const t = G.timeOfDay * 24;
  let r = 0, g = 0, b = 0, a = 0;
  if (t >= 5 && t < 8) {
    const k = (t - 5) / 3;
    r = 255; g = 170; b = 90; a = 0.10 + 0.08 * (1 - k);
  } else if (t >= 17 && t < 20) {
    const k = (t - 17) / 3;
    r = 255; g = 120; b = 50; a = 0.10 + 0.12 * k;
  } else if (t >= 20 || t < 5) {
    r = 18; g = 28; b = 78;
    a = t >= 20 ? 0.42 + (t - 20) * 0.06 : 0.55 - t * 0.03;
  }
  if (a > 0) {
    ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(0.62, a).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function loop(ts) {
  const dt = Math.min(0.05, (ts - lastT) / 1000 || 0.016);
  lastT = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

function boot() {
  UI.init();
  buildMap();
  buildInterior();
  loadAssets(() => {
    UI.showTitle();
    requestAnimationFrame((ts) => {
      lastT = ts;
      requestAnimationFrame(loop);
    });
  });
}

boot();
