/* UI 层：HUD、标题、诏书、事件、结算、弹窗 */
"use strict";

const UI = {
  el(id) {
    return document.getElementById(id);
  },

  init() {
    this.el("btn-start").addEventListener("click", () => this.showIntro());
    this.el("btn-endday").addEventListener("click", () => this.endDayFlow());
    this.el("btn-help").addEventListener("click", () => this.showHelp());
  },

  refreshHud() {
    if (!G.state) return;
    const s = G.state;
    this.el("res-gold").textContent = fmt(s.gold);
    this.el("res-food").textContent = fmt(s.food);
    this.el("res-pop").textContent = fmt(s.pop);
    this.el("res-morale").textContent = s.morale;
    this.el("res-order").textContent = s.order;
    this.el("res-favor").textContent = s.favor;
    this.el("day-label").textContent = `帝国历210年春 第 ${s.day} 日`;
    this.el("day-progress").textContent = `（共 ${s.maxDays} 日 · ${TAX_CFG[s.taxPolicy].label} · ${s.patrol ? "巡逻中" : "未巡逻"}）`;
  },

  /* ---------- 通用模态 ---------- */
  showModal(html) {
    const root = this.el("modal-root");
    root.innerHTML = html;
    root.classList.remove("hidden");
    G.modalOpen = true;
    return root;
  },

  closeModal() {
    const root = this.el("modal-root");
    root.classList.add("hidden");
    root.innerHTML = "";
    G.modalOpen = false;
  },

  toast(msg, cls) {
    const root = this.el("toast-root");
    const div = document.createElement("div");
    div.className = "toast" + (cls ? " " + cls : "");
    div.textContent = msg;
    root.appendChild(div);
    setTimeout(() => {
      div.style.opacity = "0";
      div.style.transition = "opacity 0.4s";
      setTimeout(() => div.remove(), 420);
    }, 4200);
  },

  /* ---------- 标题 / 诏书 ---------- */
  showTitle() {
    this.el("title-screen").classList.remove("hidden");
  },

  hideTitle() {
    this.el("title-screen").classList.add("hidden");
  },

  showIntro() {
    // 先隐藏标题画面，避免覆盖弹窗
    this.hideTitle();
    const root = this.showModal(`
      <div class="modal parchment">
        <img class="seal" src="assets/ui/seal.png" alt="">
        <h2>皇帝敕令</h2>
        <div class="edict-title">帝国历210年 · 南方行省 · 鹰牙城</div>
        <div class="scroll-text">朕，狮鹫帝国第六代皇帝马库斯一世，承先帝遗泽，抚有万邦。南疆沙漠边境新拓殖民地鹰牙城，地当商道，实为帝国南门。

今特命卿为鹰牙城总督，总揽军政、司法、民政一切事务。卿当垦荒安民、通商固边，使孤城化为雄镇。

城中银冠币、粮秣、人口、民心、治安，皆系卿一身。每旬晶镜传报考功，三十日为一考期。若有懈怠，国法无情；若成能臣，朕不吝金羽勋章。

谨此。鹰羽御玺。</div>
        <div class="modal-actions">
          <button class="pixel-btn" id="btn-accept">领旨赴任</button>
        </div>
      </div>
    `);
    root.querySelector("#btn-accept").addEventListener("click", () => {
      this.closeModal();
      this.startGame();
    });
  },

  startGame() {
    newGame();
    this.hideTitle();
    this.el("hud").classList.remove("hidden");
    this.el("hint").classList.remove("hidden");
    this.refreshHud();
    this.toast("你已抵达鹰牙城。先四处走走，熟悉你的城。", "good");
    this.setHint();
  },

  setHint() {
    if (!G.state) return;
    const s = G.state;
    this.el("hint").textContent = G.scene === "interior"
      ? "总督府内 · 走到办公桌前按 F 坐下批阅公文 · 靠近大门按 F 出门"
      : `WASD / 方向键 移动 · F 互动 · 点击「结束今日」进入夜间结算 · 目标：坚持 ${s.maxDays} 日通过考绩`;
  },

  /* ---------- 对话 ---------- */
  showDialogue(name, lines) {
    let idx = 0;
    const render = () => {
      const root = this.showModal(`
        <div class="modal">
          <h2>${name}</h2>
          <div class="desc">${lines[idx]}</div>
          <div class="modal-actions">
            <button class="pixel-btn" id="btn-dlg">${idx < lines.length - 1 ? "继续" : "告辞"}</button>
          </div>
        </div>
      `);
      root.querySelector("#btn-dlg").addEventListener("click", () => {
        idx += 1;
        if (idx < lines.length) render();
        else this.closeModal();
      });
    };
    render();
  },

  /* ---------- 事件 ---------- */
  showEvent(event) {
    const root = this.showModal(`
      <div class="modal">
        <h2>⚑ ${event.title}</h2>
        <div class="desc">${event.desc}</div>
        <div class="choice-list">
          ${event.choices.map((c, i) =>
            `<button class="choice-btn" data-i="${i}">▸ ${c.label}</button>`
          ).join("")}
        </div>
      </div>
    `);
    root.querySelectorAll(".choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        chooseEventChoice(event, Number(btn.dataset.i));
      });
    });
  },

  /* ---------- 夜间结算 ---------- */
  endDayFlow() {
    if (G.modalOpen || !G.state || !G.started) return;
    const s = G.state;
    const rows = settleDay();
    const lose = checkLose();
    if (lose) {
      this.showEnding(lose);
      return;
    }

    const htmlRows = rows.map((r) => {
      const cls = r.val > 0 ? "plus" : r.val < 0 ? "minus" : "";
      return `<div class="report-row"><span>${r.label}</span><span class="${cls}">${r.val > 0 ? "+" : ""}${r.val}</span></div>`;
    }).join("");

    s.day += 1;
    if (s.day > s.maxDays) {
      this.showFinal();
      return;
    }

    const root = this.showModal(`
      <div class="modal">
        <h2>夜间结算 · 第 ${s.day - 1} 日</h2>
        <div class="report-grid">${htmlRows}</div>
        <div class="desc">第 ${s.day} 日清晨，钟声敲响，鹰牙城迎来新的一天。</div>
        <div class="modal-actions">
          <button class="pixel-btn" id="btn-nextday">开始第 ${s.day} 日</button>
        </div>
      </div>
    `);
    root.querySelector("#btn-nextday").addEventListener("click", () => {
      this.closeModal();
      this.refreshHud();
      const ev = pickEvent(G.rng, s.day, G.usedEvents);
      if (ev) {
        this.showEvent(ev);
      } else {
        this.toast("今日无事。百姓照常日出而作，日落而息。", "");
      }
      this.setHint();
    });
  },

  /* ---------- 结局 ---------- */
  showEnding(kind) {
    const s = G.state;
    const texts = {
      favor: {
        t: "革职查办",
        d: "拖欠中央贡赋、触怒圣听的消息传回天枢城。敕使快马赶到鹰牙城，当众宣读罢免诏书。你交出总督印信，被押往北方。百姓们站在路边，眼神复杂地望着囚车远去。",
      },
      morale: {
        t: "民变起于萧墙",
        d: "城中怨气如沸水翻腾。某夜，粮仓与府衙同时起火，人群举着火把涌向总督府。你的卫队放下武器——他们也是百姓的儿子。城头挂上了新的旗帜。",
      },
      order: {
        t: "马贼破城",
        d: "治安崩溃之后，马贼趁夜踏破城墙。城中火光冲天，官仓被劫掠一空。数日后，帝国平叛军抵达，鹰牙城已是一片焦土。",
      },
      pop: {
        t: "空城",
        d: "饥饿与疫病轮番洗劫，最后一批居民也离开了。鹰牙城只剩野草和风声。帝国在南疆的地图上，默默地划掉了这个名字。",
      },
    };
    const t = texts[kind] || texts.morale;
    this.showModal(`
      <div class="modal">
        <h2>结局 · ${t.t}</h2>
        <div class="end-title-bad">${t.t}</div>
        <div class="desc">${t.d}</div>
        <div class="end-score">第 ${s.day} 日 · 银冠币 ${fmt(s.gold)} · 粮食 ${fmt(s.food)} · 人口 ${s.pop}<br>民心 ${s.morale} · 治安 ${s.order} · 威望 ${s.favor}</div>
        <div class="modal-actions">
          <button class="pixel-btn" id="btn-restart">重新开始</button>
        </div>
      </div>
    `);
    this.el("modal-root").querySelector("#btn-restart").addEventListener("click", () => {
      this.closeModal();
      this.startGame();
    });
  },

  showFinal() {
    const s = G.state;
    const ev = finalEvaluation();
    const good = ev.title !== "碌碌无为 · 召回述职";
    this.showModal(`
      <div class="modal">
        <h2>考绩期满 · 第 ${s.maxDays} 日</h2>
        <div class="${good ? "end-title-good" : "end-title-bad"}">${ev.title}</div>
        <div class="desc">${ev.text}</div>
        <div class="end-score">银冠币 ${fmt(s.gold)} · 粮食 ${fmt(s.food)} · 人口 ${s.pop} · 民心 ${s.morale} · 治安 ${s.order} · 威望 ${s.favor}</div>
        <div class="modal-actions">
          <button class="pixel-btn" id="btn-restart">再治一城</button>
        </div>
      </div>
    `);
    this.el("modal-root").querySelector("#btn-restart").addEventListener("click", () => {
      this.closeModal();
      this.startGame();
    });
  },

  /* ---------- 建筑互动面板 ---------- */
  showAdminPanel(onClose) {
    const s = G.state;
    const root = this.showModal(`
      <div class="modal">
        <h2>总督府 · 办公桌</h2>
        <div class="desc">你坐在办公桌前，府丞把今天要批的公文排成一摞。</div>
        <h3>税收政策（当前：${TAX_CFG[s.taxPolicy].label}）</h3>
        <div class="choice-list">
          <button class="choice-btn" id="tax-low">轻税（田赋丁税 6%·民心日 +1）</button>
          <button class="choice-btn" id="tax-normal">中税（田赋丁税 8%·持平）</button>
          <button class="choice-btn" id="tax-heavy">重税（田赋丁税 11%·民心日 -1）</button>
        </div>
        <h3>城政</h3>
        <div class="choice-list">
          <button class="choice-btn" id="relief">开仓赈济（30 石粮食 → 民心 +3，治安 +1）</button>
          <button class="choice-btn" id="repair">修缮城墙（80 银冠币 → 治安 +4）</button>
        </div>
        <div class="desc">银库 ${fmt(s.gold)} 银冠币 · 粮仓 ${fmt(s.food)} 石 · 人口 ${s.pop}</div>
        <div class="modal-actions"><button class="pixel-btn" id="close">离开</button></div>
      </div>
    `);
    root.querySelector("#tax-low").addEventListener("click", () => setTaxPolicy("low"));
    root.querySelector("#tax-normal").addEventListener("click", () => setTaxPolicy("normal"));
    root.querySelector("#tax-heavy").addEventListener("click", () => setTaxPolicy("heavy"));
    root.querySelector("#relief").addEventListener("click", () => doRelief());
    root.querySelector("#repair").addEventListener("click", () => doRepair());
    root.querySelector("#close").addEventListener("click", () => {
      if (onClose) onClose();
      this.closeModal();
    });
  },

  showMarket() {
    const s = G.state;
    const root = this.showModal(`
      <div class="modal">
        <h2>鹰牙市场</h2>
        <div class="desc">老巴图的驼队在此摆摊。市价：买入 20 石粮 / 24 银冠币；卖出 20 石粮 / 16 银冠币。</div>
        <div class="choice-list">
          <button class="choice-btn" id="buy">买入粮食（银库 ${fmt(s.gold)} → 存粮 ${s.food}）</button>
          <button class="choice-btn" id="sell">卖出粮食（存粮 ${s.food} → 银库 ${fmt(s.gold)}）</button>
        </div>
        <div class="desc">${s.tradeBonus > 0 ? `商路兴旺：每日额外商税 +${s.tradeBonus} 银冠币。` : "商路平平：每日商税 15 银冠币。"}</div>
        <div class="modal-actions"><button class="pixel-btn" id="close">离开</button></div>
      </div>
    `);
    root.querySelector("#buy").addEventListener("click", () => buyFood());
    root.querySelector("#sell").addEventListener("click", () => sellFood());
    root.querySelector("#close").addEventListener("click", () => this.closeModal());
  },

  showGranary() {
    const s = G.state;
    const root = this.showModal(`
      <div class="modal">
        <h2>官仓</h2>
        <div class="desc">粮仓储粮 ${s.food} 石。全城每日口粮约 ${Math.round(s.pop * 0.06)} 石，田亩日收约 ${30 + s.farmBonus} 石。</div>
        <div class="choice-list">
          <button class="choice-btn" id="relief">开仓赈济（30 石 → 民心 +3，治安 +1）</button>
        </div>
        <div class="modal-actions"><button class="pixel-btn" id="close">离开</button></div>
      </div>
    `);
    root.querySelector("#relief").addEventListener("click", () => doRelief());
    root.querySelector("#close").addEventListener("click", () => this.closeModal());
  },

  showBarracks() {
    const s = G.state;
    const root = this.showModal(`
      <div class="modal">
        <h2>军营</h2>
        <div class="desc">卫队长卡修斯：“全营五十人，听候大人号令。”${s.patrol ? "（卫队正昼夜巡逻）" : "（卫队驻守营中）"}</div>
        <div class="choice-list">
          <button class="choice-btn" id="patrol">${s.patrol ? "撤回巡逻（每日治安 -1，省 12 银冠币）" : "部署昼夜巡逻（每日治安 +2，军费 24 银冠币）"}</button>
        </div>
        <div class="modal-actions"><button class="pixel-btn" id="close">离开</button></div>
      </div>
    `);
    root.querySelector("#patrol").addEventListener("click", () => togglePatrol());
    root.querySelector("#close").addEventListener("click", () => this.closeModal());
  },

  showChapel() {
    const s = G.state;
    const root = this.showModal(`
      <div class="modal">
        <h2>玛尔教堂</h2>
        <div class="desc">神父正在擦拭烛台，见你进来，弯腰行礼：“总督大人，愿北风护佑鹰牙城。”</div>
        <div class="choice-list">
          <button class="choice-btn" id="donate">捐赠 50 银冠币（民心 +4，威望 +1）</button>
        </div>
        <div class="modal-actions"><button class="pixel-btn" id="close">离开</button></div>
      </div>
    `);
    root.querySelector("#donate").addEventListener("click", () => donateChapel());
    root.querySelector("#close").addEventListener("click", () => this.closeModal());
  },

  showHelp() {
    const root = this.showModal(`
      <div class="modal">
        <h2>操作说明</h2>
        <div class="desc">
          · WASD / 方向键：移动总督
          · F：与建筑或居民互动（走近出现提示）
          · 结束今日：进行当日收支结算，进入下一天
          · 目标：治理鹰牙城 30 日，通过帝国考绩
        </div>
        <div class="desc" style="color:#a99c82">
          提示：粮仓见底会引发饥荒；治安太低马贼会破城；拖欠贡赋会失宠于皇帝。
          每日事件的选择会影响长期收支，可在总督府调整税收政策。
        </div>
        <div class="modal-actions"><button class="pixel-btn" id="close">知道了</button></div>
      </div>
    `);
    root.querySelector("#close").addEventListener("click", () => this.closeModal());
  },
};
