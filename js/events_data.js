/* 每日政务事件库（数据驱动，后续可随意增删） */
"use strict";

const EVENTS = [
  {
    id: "desert_caravan",
    title: "沙漠商队",
    desc: "一支从沙漠绿洲赶来的驼队抵达城门，驮着 200 石粮食，请求入城交易。卫队长询问是否放行。",
    weight: 3,
    minDay: 2,
    choices: [
      {
        label: "放行并免入市税",
        text: "驼队感恩戴德，商贩在城门口支起摊子，市场空前热闹。",
        fx: { food: 30, morale: 2, tradeBonus: 8 },
      },
      {
        label: "放行但收取入市税",
        text: "驼队照章纳税，国库入账，商贩虽嘟囔几句也照常开市。",
        fx: { gold: 60, food: 40, morale: 1 },
      },
      {
        label: "拒绝商队入城",
        text: "驼队绕城而去。商人们私下传言鹰牙城排外，集市冷清了许多。",
        fx: { morale: -3, tradeBonus: -4 },
      },
    ],
  },
  {
    id: "refugees",
    title: "北方流民",
    desc: "北方荒年，一百二十名流民拖家带口逃到城下，祈求收留。城门口哭声一片。",
    weight: 3,
    minDay: 3,
    choices: [
      {
        label: "接纳并安置流民",
        text: "流民进城开荒做工，城中多了人气，也多了几张吃饭的嘴。",
        fx: { pop: 120, food: -60, gold: -20, morale: 4, order: -2 },
      },
      {
        label: "只收壮劳力",
        text: "老弱被拒之门外，青壮入城编入劳役。流民感激之余带着怨气。",
        fx: { pop: 60, food: -30, morale: -1 },
      },
      {
        label: "关闭城门",
        text: "城门紧闭。夜里有人听见墙外婴儿的哭声，城中气氛凝重。",
        fx: { morale: -5, favor: 2 },
      },
    ],
  },
  {
    id: "bandits",
    title: "马贼夜袭",
    desc: "斥候飞报：一股沙漠马贼正沿干河床向鹰牙城移动，大约百骑。城头瞭望手已看见火把。",
    weight: 3,
    minDay: 4,
    choices: [
      {
        label: "卫队出击迎战",
        text: "卡修斯带队出击，战至天明击退马贼。军饷与抚恤支出一笔，但城中人心大定。",
        fx: { gold: -50, order: 3, morale: 2 },
      },
      {
        label: "重金求和",
        text: "马贼收了买路钱满意离去。城中保住了，但军士们憋屈得紧。",
        fx: { gold: -120, order: -1, morale: -2 },
      },
      {
        label: "固守不出",
        text: "马贼洗劫了城外两座粮垛后退走。城民抱怨卫队怯战。",
        fx: { order: -4, food: -40, morale: -3 },
      },
    ],
  },
  {
    id: "plague",
    title: "热病蔓延",
    desc: "入夏后城中不少人发热咳嗽，医馆的大夫说这是时疫之兆，再拖恐要传遍全城。",
    weight: 2,
    minDay: 5,
    choices: [
      {
        label: "封城隔离、施药赈济",
        text: "疫情被控制在城西。虽有人病故，但全城幸免于难。",
        fx: { gold: -80, pop: -30, morale: 1, order: 1 },
      },
      {
        label: "讳疾不报、听之任之",
        text: "疫情如野火般蔓延，秋前夺走了上百条性命，哭声传遍街巷。",
        fx: { pop: -90, morale: -6, favor: -3 },
      },
    ],
  },
  {
    id: "drought",
    title: "春旱",
    desc: "开春至今滴雨未下，麦苗发黄。老罗德跪在田埂上，说再旱下去，秋粮要减半。",
    weight: 2,
    minDay: 6,
    choices: [
      {
        label: "组织民夫引渠灌溉",
        text: "从东河引水入渠，麦苗缓过一口气。渠工辛苦，但家家念你的好。",
        fx: { gold: -40, farmBonus: 6, morale: 1 },
      },
      {
        label: "上奏请中央调粮",
        text: "天枢城调来八十石粮，但朝中有人认为你无能。",
        fx: { food: 80, favor: -3 },
      },
      {
        label: "听天由命",
        text: "夏末麦田枯黄一片，农人怨声载道。",
        fx: { farmBonus: -4, morale: -2 },
      },
    ],
  },
  {
    id: "imperial_tax",
    title: "中央催缴贡赋",
    desc: "晶镜通讯传来皇帝敕令：南方防务吃紧，着鹰牙城速缴贡赋一百五十银冠币入国库。",
    weight: 2,
    minDay: 4,
    choices: [
      {
        label: "足额缴纳",
        text: "银箱押送北上。天枢城来信嘉许，说你堪当大任。",
        fx: { gold: -150, favor: 6 },
      },
      {
        label: "陈情减半",
        text: "户部勉强准了减半之请，但御前的风评降了几分。",
        fx: { gold: -80, favor: -4 },
      },
      {
        label: "抗命不缴",
        text: "敕使脸色铁青，当即动用晶镜上奏。此事怕是要记入考功簿。",
        fx: { favor: -10 },
      },
    ],
  },
  {
    id: "merchant_guild",
    title: "商行请愿",
    desc: "老巴图带着几个商人代表求见：只要减免商税一年，金湾的商路就能打通，货物会翻倍流入。",
    weight: 2,
    minDay: 5,
    choices: [
      {
        label: "准奏，减税一年",
        text: "驼队与商船闻讯而至，市集日日喧闹，税收长流水。",
        fx: { tradeBonus: 10, morale: 2 },
      },
      {
        label: "维持现税不变",
        text: "商人们摇头散去，市面维持原样。户部文书对你颇为赞许。",
        fx: { morale: -2, favor: 1 },
      },
    ],
  },
  {
    id: "church_donation",
    title: "教堂募捐",
    desc: "玛尔教堂年久漏雨，神父登门募捐，说圣殿若倾，民心无所依托。",
    weight: 2,
    minDay: 3,
    choices: [
      {
        label: "慷慨解囊",
        text: "教堂焕然一新。神父在礼拜日为你诵经祈福，信徒们交口称赞。",
        fx: { gold: -60, morale: 4, favor: 1 },
      },
      {
        label: "略表心意",
        text: "捐了一笔小钱，神父道谢离去。",
        fx: { gold: -20, morale: 1 },
      },
      {
        label: "婉言谢绝",
        text: "神父叹了口气。有信徒在酒馆嘀咕总督不信神明。",
        fx: { morale: -2 },
      },
    ],
  },
  {
    id: "wall_repair",
    title: "城墙告急",
    desc: "北墙砖石松动，两处豁口能望见城外荒野。若马贼由此突入，后果不堪设想。",
    weight: 2,
    minDay: 8,
    choices: [
      {
        label: "拨款雇匠修缮",
        text: "石匠夜以继日补好了豁口，城墙焕然一新。",
        fx: { gold: -100, order: 5 },
      },
      {
        label: "征发民夫修城",
        text: "城墙修好了，但农忙时节强征劳力，农人颇有微词。",
        fx: { gold: -30, morale: -3, order: 3 },
      },
      {
        label: "暂缓再说",
        text: "豁口还在，夜里巡逻的卫兵总要多看两眼。",
        fx: { order: -3 },
      },
    ],
  },
  {
    id: "griffin_festival",
    title: "狮鹫节",
    desc: "帝国历三月，狮鹫节。传说当年皇帝陛下的先祖骑狮鹫飞越鹰牙山，此地才得名。全城翘首以盼。",
    weight: 2,
    minDay: 7,
    choices: [
      {
        label: "大办庆典",
        text: "灯火通明，酒肉飘香，歌舞达旦。人们说这是鹰牙城立城以来最热闹的一夜。",
        fx: { gold: -80, morale: 6, favor: 2 },
      },
      {
        label: "小规模庆祝",
        text: "广场上点起篝火，孩子们举着狮鹫风筝满街跑。",
        fx: { gold: -30, morale: 3 },
      },
      {
        label: "一切从简",
        text: "节日无声无息地过了，人们有些失望。",
        fx: { gold: 10, morale: -1 },
      },
    ],
  },
  {
    id: "sandstorm",
    title: "沙暴来袭",
    desc: "南天黄沙蔽日，一场沙暴正扑向城郊农田与草场。",
    weight: 2,
    minDay: 9,
    choices: [
      {
        label: "组织抢收与加固",
        text: "全城男女齐上阵，抢回大半庄稼，田埂也压上了石条。",
        fx: { gold: -20, farmBonus: 4, morale: 1 },
      },
      {
        label: "紧闭门窗自保",
        text: "沙暴过境后满城黄尘，好在人畜无恙。",
        fx: { order: 1, morale: -1 },
      },
      {
        label: "无所作为",
        text: "庄稼被风沙埋了大半，农人欲哭无泪。",
        fx: { farmBonus: -6, morale: -3 },
      },
    ],
  },
  {
    id: "desert_rumor",
    title: "细作传闻",
    desc: "有商贩报告：沙丘后有几个部族营地灯火彻夜不熄，似在集结人马。",
    weight: 2,
    minDay: 10,
    choices: [
      {
        label: "加强城防戒备",
        text: "城头加派双岗，军民枕戈待旦，秩序井然。",
        fx: { gold: -40, order: 4 },
      },
      {
        label: "派斥候深入探明",
        text: "斥候带回的情报详实有功，呈报中央后陛下赞赏有加。",
        fx: { gold: -60, order: 2, favor: 2 },
      },
      {
        label: "斥其危言耸听",
        text: "一个月后风平浪静，但卫队上下觉得你太过轻慢。",
        fx: { order: -4, favor: -1 },
      },
    ],
  },
  {
    id: "trade_boom",
    title: "商路贯通",
    desc: "通往灰港的商道终于打通！第一支满载货物的驮队出现在官道上，商税与关税滚滚而来。",
    weight: 1,
    minDay: 12,
    choices: [
      {
        label: "亲自迎接商队",
        text: "总督亲迎，商人们受宠若惊。鹰牙城好客之名传遍商道。",
        fx: { gold: 120, tradeBonus: 4, morale: 2, favor: 1 },
      },
    ],
  },
];

function pickEvent(rng, day, usedIds) {
  const pool = EVENTS.filter((e) => {
    if (e.minDay && day < e.minDay) return false;
    if (e.once && usedIds.has(e.id)) return false;
    return true;
  });
  if (!pool.length) return null;
  const total = pool.reduce((s, e) => s + (e.weight || 1), 0);
  let r = rng() * total;
  for (const e of pool) {
    r -= e.weight || 1;
    if (r <= 0) return e;
  }
  return pool[pool.length - 1];
}
