/* 美术资源清单：所有图片按文件名从 assets/ 加载。
 * 想替换美术时，用同名同尺寸的 PNG 覆盖即可，无需改代码。 */
"use strict";

const ASSETS = {
  // 地形
  grass: "assets/tiles/grass.png",
  grass_flower: "assets/tiles/grass_flower.png",
  grass_clump: "assets/tiles/grass_clump.png",
  road: "assets/tiles/road.png",
  road_n: "assets/tiles/road_n.png",
  road_e: "assets/tiles/road_e.png",
  road_s: "assets/tiles/road_s.png",
  road_w: "assets/tiles/road_w.png",
  road_ne: "assets/tiles/road_ne.png",
  road_ns: "assets/tiles/road_ns.png",
  road_es: "assets/tiles/road_es.png",
  road_nes: "assets/tiles/road_nes.png",
  road_nw: "assets/tiles/road_nw.png",
  road_ew: "assets/tiles/road_ew.png",
  road_new: "assets/tiles/road_new.png",
  road_sw: "assets/tiles/road_sw.png",
  road_nsw: "assets/tiles/road_nsw.png",
  road_esw: "assets/tiles/road_esw.png",
  road_nesw: "assets/tiles/road_nesw.png",
  water: "assets/tiles/water.png",
  water_n: "assets/tiles/water_n.png",
  water_e: "assets/tiles/water_e.png",
  water_s: "assets/tiles/water_s.png",
  water_w: "assets/tiles/water_w.png",
  water_ne: "assets/tiles/water_ne.png",
  water_ns: "assets/tiles/water_ns.png",
  water_es: "assets/tiles/water_es.png",
  water_nes: "assets/tiles/water_nes.png",
  water_nw: "assets/tiles/water_nw.png",
  water_ew: "assets/tiles/water_ew.png",
  water_new: "assets/tiles/water_new.png",
  water_sw: "assets/tiles/water_sw.png",
  water_nsw: "assets/tiles/water_nsw.png",
  water_esw: "assets/tiles/water_esw.png",
  water_nesw: "assets/tiles/water_nesw.png",
  sand: "assets/tiles/sand.png",
  sand_n: "assets/tiles/sand_n.png",
  sand_e: "assets/tiles/sand_e.png",
  sand_s: "assets/tiles/sand_s.png",
  sand_w: "assets/tiles/sand_w.png",
  sand_ne: "assets/tiles/sand_ne.png",
  sand_ns: "assets/tiles/sand_ns.png",
  sand_es: "assets/tiles/sand_es.png",
  sand_nes: "assets/tiles/sand_nes.png",
  sand_nw: "assets/tiles/sand_nw.png",
  sand_ew: "assets/tiles/sand_ew.png",
  sand_new: "assets/tiles/sand_new.png",
  sand_sw: "assets/tiles/sand_sw.png",
  sand_nsw: "assets/tiles/sand_nsw.png",
  sand_esw: "assets/tiles/sand_esw.png",
  sand_nesw: "assets/tiles/sand_nesw.png",
  wall_stone: "assets/tiles/wall_stone.png",
  floor_stone: "assets/tiles/floor_stone.png",
  floor_wood: "assets/tiles/floor_wood.png",
  wall_int: "assets/tiles/wall_int.png",
  window_int: "assets/tiles/window_int.png",
  rug: "assets/tiles/rug.png",
  farm_tilled: "assets/tiles/farm_tilled.png",
  farm_wheat: "assets/tiles/farm_wheat.png",
  farm_wheat_ripe: "assets/tiles/farm_wheat_ripe.png",
  fence_h: "assets/tiles/fence_h.png",
  fence_v: "assets/tiles/fence_v.png",
  rock: "assets/tiles/rock.png",
  bush: "assets/tiles/bush.png",
  tree: "assets/tiles/tree.png",
  tree_pine: "assets/tiles/tree_pine.png",

  // 建筑
  townhall: "assets/buildings/townhall.png",
  market: "assets/buildings/market.png",
  house: "assets/buildings/house.png",
  granary: "assets/buildings/granary.png",
  barracks: "assets/buildings/barracks.png",
  chapel: "assets/buildings/chapel.png",
  well: "assets/buildings/well.png",
  desk: "assets/buildings/desk.png",
  chair: "assets/buildings/chair.png",
  bookshelf: "assets/buildings/bookshelf.png",
  fireplace: "assets/buildings/fireplace.png",
  table: "assets/buildings/table.png",

  // 角色（16x32 单元格：2列帧 × 4行方向）
  governor: "assets/characters/governor.png",
  herald: "assets/characters/herald.png",
  merchant: "assets/characters/merchant.png",
  farmer: "assets/characters/farmer.png",
  guard: "assets/characters/guard.png",
  villager: "assets/characters/villager.png",
  sit_governor: "assets/characters/sit_governor.png",

  // UI
  icon_gold: "assets/ui/icon_gold.png",
  icon_food: "assets/ui/icon_food.png",
  icon_pop: "assets/ui/icon_pop.png",
  icon_morale: "assets/ui/icon_morale.png",
  icon_order: "assets/ui/icon_order.png",
  icon_favor: "assets/ui/icon_favor.png",
  emblem: "assets/ui/emblem.png",
  seal: "assets/ui/seal.png",
};

const IMG = {};
let assetsLoaded = false;
let assetsTotal = 0;
let assetsDone = 0;
let onAssetsLoaded = null;

function loadAssets(done) {
  onAssetsLoaded = done;
  const keys = Object.keys(ASSETS);
  assetsTotal = keys.length;
  assetsDone = 0;
  for (const key of keys) {
    const img = new Image();
    img.onload = () => {
      assetsDone += 1;
      if (assetsDone === assetsTotal) {
        assetsLoaded = true;
        if (onAssetsLoaded) onAssetsLoaded();
      }
    };
    img.onerror = () => {
      console.error("图片加载失败:", ASSETS[key]);
      assetsDone += 1;
      if (assetsDone === assetsTotal) {
        assetsLoaded = true;
        if (onAssetsLoaded) onAssetsLoaded();
      }
    };
    img.src = ASSETS[key];
    IMG[key] = img;
  }
}
