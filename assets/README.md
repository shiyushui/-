# 美术资源说明（重要）

本目录存放游戏全部图片资源。**所有美术都是独立 PNG 文件，不写入代码**；游戏只按文件名加载。要换美术时，用同名、同尺寸的 PNG 覆盖对应文件即可，无需改任何代码。

## 目录

```text
assets/
├─ tiles/        地形瓦片（16×16，需要无缝衔接）
├─ buildings/    建筑精灵（透明背景，底部中心为落点）
├─ characters/   角色精灵表（32×128，4 方向 × 2 帧）
└─ ui/           图标、徽记、御玺
```

## 文件清单

| 类别 | 文件 | 尺寸 | 用途 |
| --- | --- | --- | --- |
| tiles | `grass.png` | 16×16 | 草地基础瓦片（可无缝平铺） |
| tiles | `grass_flower.png` / `grass_clump.png` | 16×16 | 草地点缀变体 |
| tiles | `road*.png` | 16×16 | 土路及与草地的过渡边（后缀 n/e/s/w 表示草的来向，如 `road_ne` 表示北、东两侧接草） |
| tiles | `water*.png` | 16×16 | 池塘及岸边过渡 |
| tiles | `sand*.png` | 16×16 | 沙漠边界及过渡 |
| tiles | `wall_stone.png` / `floor_stone.png` | 16×16 | 城墙 / 石板广场 |
| tiles | `floor_wood.png` / `wall_int.png` / `window_int.png` | 16×16 | 室内木地板 / 室内墙 / 窗户（透明精灵叠在墙上） |
| tiles | `rug.png` | 16×16 | 办公室地毯 |
| tiles | `farm_tilled.png` / `farm_wheat.png` / `farm_wheat_ripe.png` | 16×16 | 耕地与作物 |
| tiles | `fence_h.png` / `fence_v.png` | 16×16 | 横 / 竖木栅栏 |
| tiles | `rock.png` / `bush.png` | 16×16 | 石头 / 草丛（透明背景精灵，实体） |
| tiles | `tree.png` / `tree_pine.png` | 32×40 | 阔叶树 / 针叶树（精灵） |
| buildings | `townhall.png` | 64×80 | 总督府 |
| buildings | `market.png` | 48×64 | 市场 |
| buildings | `house.png` | 32×48 | 民居 |
| buildings | `granary.png` | 48×56 | 官仓 |
| buildings | `barracks.png` | 48×56 | 军营 |
| buildings | `chapel.png` | 48×72 | 教堂 |
| buildings | `well.png` | 16×24 | 水井 |
| buildings | `desk.png` | 64×40 | 办公桌（处理公务） |
| buildings | `chair.png` | 16×24 | 办公椅 |
| buildings | `bookshelf.png` | 64×40 | 书架 |
| buildings | `fireplace.png` | 48×48 | 壁炉 |
| buildings | `table.png` | 32×24 | 烛台小桌 |
| characters | `governor.png` 等 6 个 | 32×128 | 角色精灵表（2 列 × 4 行） |
| characters | `sit_governor.png` | 16×24 | 总督坐姿（办公时用） |
| ui | `icon_*.png` | 16×16 | 资源图标 |
| ui | `emblem.png` | 64×64 | 狮鹫帝国徽记 |
| ui | `seal.png` | 32×32 | 御玺（诏书用） |

## 角色精灵表格式（重要）

每个角色是一个 `32×128` 的 PNG，切成 `16×32` 的格子：

```text
列:  0     1
行0  ↓-帧1 ↓-帧2
行1  ←-帧1 ←-帧2
行2  →-帧1 →-帧2
行3  ↑-帧1 ↑-帧2
```

透明背景，角色脚底对齐格子底部。生成新角色时保持这个布局即可。

## 替换规则

1. 文件名必须与清单一致（如 `assets/buildings/townhall.png`）。
2. 尺寸必须一致（瓦片 16×16、角色表 32×128 等）。
3. 建筑与角色需要透明背景；地形瓦片不需要透明。
4. 替换后刷新浏览器即可生效（无需重新生成或改代码）。

## AI 生成美术的提示词模板

生成后把图片缩放到上表要求的尺寸（用“最近邻”算法缩放以保持像素感，例如 Photoshop 的 Nearest Neighbor / 在线工具 `pixel art scaler`），命名后放入对应目录。

### 地形瓦片（例：草地）
> 16x16 pixel art seamless grass tile, Stardew Valley style, top-down 2D game, bright cheerful green, small grass tufts, flat colors with subtle dithering, no border, tileable, PNG

### 建筑（例：总督府）
> 64x80 pixel art medieval governor mansion, Stardew Valley / Animal Crossing style, top-down 2D game building, blue-grey roof with gold trim, stone walls, big wooden doors, griffin emblem above entrance, two banners, transparent background, pixel art, PNG

### 角色（例：总督）
> pixel art character sprite sheet 32x128, Stardew Valley style, 16x32 frames, 4 directions (down left right up) x 2 walk frames, noble governor in deep blue coat with gold trim, brown hair, transparent background, top-down 2D RPG, PNG

### 徽记
> 32x32 pixel art imperial griffin emblem, golden winged crown on dark blue roundel, medieval fantasy, flat pixel colors, crisp outline, upscaled 2x, PNG

提示：AI 常把“32×128 角色表”理解得不准，生成后最好人工检查格子布局；如果格子不对，用裁剪工具按 16×32 重排。

## 重新生成占位图

```bat
python tools/gen_pixel_art.py
```

会把 `assets/` 下所有占位 PNG 重新生成一遍（会覆盖同名文件）。这套占位图是程序化绘制的“可玩但朴素”版本，正式美术建议按上面的模板逐步替换。
