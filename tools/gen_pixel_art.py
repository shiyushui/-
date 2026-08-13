# -*- coding: utf-8 -*-
"""
狮鹫帝国 demo 像素美术生成器 v2
--------------------------------
运行:
    python tools/gen_pixel_art.py

输出为独立 PNG（assets/ 下按类别存放），同名同尺寸覆盖即可替换美术。
"""

import math
import os
import random

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")

# ---------------------------------------------------------------- palette
C = {
    # 草地
    "g_dark": (88, 140, 68), "g_mid": (106, 158, 82),
    "g_base": (126, 178, 96), "g_light": (150, 200, 112),
    "g_lit": (176, 220, 132),
    # 泥土路
    "d_dark": (120, 88, 58), "d_mid": (150, 112, 76),
    "d_base": (178, 138, 98), "d_light": (200, 162, 116),
    # 水
    "w_dark": (40, 92, 150), "w_mid": (58, 122, 178),
    "w_base": (78, 150, 202), "w_light": (114, 184, 226),
    "w_glint": (178, 224, 244),
    # 沙
    "sd_dark": (168, 146, 100), "sd_mid": (196, 172, 124),
    "sd_base": (222, 200, 150), "sd_light": (240, 220, 170),
    # 石料
    "st_dark": (102, 104, 114), "st_mid": (132, 134, 144),
    "st_base": (158, 160, 170), "st_light": (186, 188, 196),
    # 木材
    "wd_dark": (84, 56, 34), "wd_mid": (116, 78, 46),
    "wd_base": (148, 102, 60), "wd_light": (178, 130, 80),
    # 红瓦
    "rf_dark": (116, 38, 32), "rf_mid": (150, 50, 40),
    "rf_base": (182, 66, 52), "rf_light": (214, 94, 68),
    # 蓝瓦
    "rb_dark": (58, 72, 106), "rb_mid": (82, 98, 134),
    "rb_base": (106, 124, 162), "rb_light": (138, 156, 190),
    # 白墙
    "wh_dark": (166, 168, 176), "wh_mid": (200, 202, 208),
    "wh_base": (226, 228, 232), "wh_light": (246, 248, 252),
    # 金色
    "gd_dark": (148, 110, 38), "gd_mid": (188, 144, 54),
    "gd_base": (222, 176, 74), "gd_light": (252, 214, 122),
    # 红布
    "rc_dark": (118, 34, 30), "rc_mid": (154, 44, 38),
    "rc_base": (186, 60, 50), "rc_light": (218, 86, 66),
    # 蓝布
    "bc_dark": (38, 46, 94), "bc_mid": (56, 68, 130),
    "bc_base": (74, 88, 158), "bc_light": (102, 118, 190),
    # 绿布
    "gc_dark": (42, 94, 60), "gc_mid": (60, 120, 78),
    "gc_base": (82, 148, 98), "gc_light": (110, 178, 124),
    # 皮肤
    "sk_dark": (186, 136, 98), "sk_mid": (216, 168, 128),
    "sk_base": (238, 196, 154), "sk_light": (252, 222, 184),
    # 深棕发
    "h1_dark": (76, 50, 28), "h1_mid": (104, 70, 40),
    "h1_light": (134, 94, 56),
    # 金发
    "hb_dark": (138, 104, 50), "hb_mid": (172, 130, 64),
    "hb_light": (208, 162, 86),
    # 钢
    "ss_dark": (94, 98, 108), "ss_mid": (130, 134, 144),
    "ss_base": (164, 168, 178), "ss_light": (198, 202, 210),
    # 稻草
    "stw_dark": (162, 130, 78), "stw_mid": (192, 158, 98),
    "stw_base": (216, 184, 120), "stw_light": (240, 210, 150),
    # 树叶
    "lf_dark": (56, 108, 50), "lf_mid": (78, 138, 64),
    "lf_base": (102, 166, 82), "lf_light": (134, 198, 108),
    # 树干
    "tr_dark": (68, 46, 28), "tr_mid": (96, 66, 40),
    "tr_base": (126, 90, 54),
    "out": (30, 30, 38),
    "black": (20, 20, 26),
}


# ---------------------------------------------------------------- helpers
def new_im(w, h, rgba=True):
    if rgba:
        return Image.new("RGBA", (w, h), (0, 0, 0, 0))
    return Image.new("RGB", (w, h), (0, 0, 0))


def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        if im.mode == "RGBA" and len(c) == 3:
            c = (*c, 255)
        im.putpixel((x, y), c)


def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(im, x, y, c)


def hline(im, x0, x1, y, c):
    rect(im, x0, y, x1, y, c)


def vline(im, x, y0, y1, c):
    rect(im, x, y0, x, y1, c)


def save(sub, name, im):
    folder = os.path.join(ASSETS, sub)
    os.makedirs(folder, exist_ok=True)
    im.save(os.path.join(folder, name))
    print("wrote", os.path.join(sub, name))


def outline_sprite(im, color=C["out"]):
    w, h = im.size
    src = im.load()
    out = im.copy().load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                continue
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 0:
                    out[x, y] = (*color, 255)
                    break
    return im.copy()


def blotch(im, cx, cy, r, c):
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            d = ((x - cx) / r) ** 2 + ((y - cy) / r) ** 2
            if d <= 1:
                px(im, x, y, c)


def noise_dots(im, colors, n, seed):
    rng = random.Random(seed)
    for _ in range(n):
        px(im, rng.randrange(im.width), rng.randrange(im.height),
           rng.choice(colors))


def cluster_noise(im, colors, n, seed, rmax=2):
    rng = random.Random(seed)
    for _ in range(n):
        blotch(im, rng.randrange(im.width), rng.randrange(im.height),
               rng.randint(1, rmax), rng.choice(colors))


def ground_shadow(im, cx, cy, rw, rh, alpha=80):
    for y in range(cy - rh, cy + rh + 1):
        for x in range(cx - rw, cx + rw + 1):
            dx = (x - cx) / rw
            dy = (y - cy) / rh
            d = dx * dx + dy * dy
            if d <= 1:
                a = int(alpha * (1 - d * 0.7))
                px(im, x, y, (16, 18, 24, a))


def dotted_circle(im, cx, cy, r, c):
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            d = math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
            if r - 1 < d <= r:
                px(im, x, y, c)


def fill_circle(im, cx, cy, r, c):
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            d = math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
            if d <= r:
                px(im, x, y, c)


def darker(c, f=0.72):
    return tuple(int(ch * f) for ch in c[:3])


def lighter(c, f=1.22):
    return tuple(min(255, int(ch * f)) for ch in c[:3])


# ---------------------------------------------------------------- 边缘过渡
JAG = [4, 3, 5, 2, 4, 3, 5, 3, 4, 2, 5, 3, 4, 3, 5, 4]
JAG2 = [3, 5, 2, 4, 3, 5, 4, 3, 5, 2, 4, 3, 5, 2, 4, 3]


def grass_edge_overlay(im, mask, shore=False):
    """草地向目标 tile 内部延伸，mask: N=1 E=2 S=4 W=8"""
    for x in range(16):
        if mask & 1:
            dep = JAG[x]
            for y in range(dep + 1):
                c = C["g_base"] if y < dep else C["g_dark"]
                px(im, x, y, c)
                if shore and y == dep:
                    px(im, x, y, C["sd_light"])
        if mask & 4:
            dep = JAG2[x]
            for y in range(15 - dep, 16):
                c = C["g_base"] if y > 15 - dep else C["g_dark"]
                px(im, x, y, c)
                if shore and y == 15 - dep:
                    px(im, x, y, C["sd_light"])
    for y in range(16):
        if mask & 2:
            dep = JAG[y]
            for x in range(dep + 1):
                c = C["g_base"] if x < dep else C["g_dark"]
                px(im, x, y, c)
                if shore and x == dep:
                    px(im, x, y, C["sd_light"])
        if mask & 8:
            dep = JAG2[y]
            for x in range(15 - dep, 16):
                c = C["g_base"] if x > 15 - dep else C["g_dark"]
                px(im, x, y, c)
                if shore and x == 15 - dep:
                    px(im, x, y, C["sd_light"])


def edge_suffix(mask):
    parts = []
    for bit, ch in ((1, "n"), (2, "e"), (4, "s"), (8, "w")):
        if mask & bit:
            parts.append(ch)
    return "_" + "".join(parts) if parts else ""


def edge_variants(sub, base_name, base_fn, overlay_fn):
    for mask in range(16):
        im = new_im(16, 16, rgba=False)
        base_fn(im)
        overlay_fn(im, mask)
        save(sub, base_name + edge_suffix(mask) + ".png", im)


# ---------------------------------------------------------------- 地形瓦片
def grass_base():
    im = new_im(16, 16, rgba=False)
    rect(im, 0, 0, 15, 15, C["g_base"])
    cluster_noise(im, [C["g_mid"]], 7, 101, 2)
    cluster_noise(im, [C["g_dark"]], 4, 102, 1)
    noise_dots(im, [C["g_light"]], 9, 103)
    noise_dots(im, [C["g_lit"]], 4, 104)
    # 草叶小簇
    for sx, sy in ((3, 4), (10, 9), (13, 3), (5, 12)):
        px(im, sx, sy, C["g_dark"])
        px(im, sx + 1, sy - 1, C["g_dark"])
        px(im, sx + 1, sy, C["g_light"])
    return im


def gen_grass():
    save("tiles", "grass.png", grass_base())

    im = grass_base()
    for fx, fy in ((2, 5), (11, 12)):
        px(im, fx, fy, C["g_dark"])
        px(im, fx + 1, fy - 1, C["g_dark"])
        px(im, fx + 2, fy, C["g_dark"])
        px(im, fx + 1, fy, C["sk_base"])
        px(im, fx, fy - 1, C["wh_base"])
        px(im, fx + 2, fy - 1, C["wh_base"])
        px(im, fx + 1, fy - 2, C["gd_base"])
    save("tiles", "grass_flower.png", im)

    im = grass_base()
    for bx, by in ((4, 4), (10, 10)):
        blotch(im, bx, by, 3, C["g_mid"])
        blotch(im, bx, by - 1, 2, C["g_base"])
        blotch(im, bx - 1, by, 1, C["g_dark"])
        px(im, bx, by - 2, C["g_light"])
    save("tiles", "grass_clump.png", im)


def road_base(im):
    rect(im, 0, 0, 15, 15, C["d_base"])
    cluster_noise(im, [C["d_mid"], C["d_dark"]], 9, 111, 2)
    noise_dots(im, [C["d_light"]], 8, 112)
    # 车辙
    for rcx in (4, 11):
        vline(im, rcx, 1, 14, C["d_dark"])
        vline(im, rcx + 1, 2, 13, C["d_light"])
    # 碎石
    for sx, sy in ((2, 3), (7, 6), (13, 10), (5, 13), (9, 2)):
        px(im, sx, sy, C["st_mid"])
        px(im, sx, sy - 1, C["st_light"])
        px(im, sx + 1, sy, C["st_dark"])


def water_base(im):
    rect(im, 0, 0, 15, 15, C["w_base"])
    cluster_noise(im, [C["w_mid"], C["w_dark"]], 8, 121, 2)
    # 波光
    for y in range(2, 15, 3):
        off = (y // 3) % 2
        for x in range(1 + off, 15, 4):
            px(im, x, y, C["w_light"])
            px(im, x + 1, y, C["w_glint"])
    noise_dots(im, [C["w_dark"]], 5, 122)


def sand_base(im):
    rect(im, 0, 0, 15, 15, C["sd_base"])
    cluster_noise(im, [C["sd_mid"]], 6, 131, 2)
    noise_dots(im, [C["sd_dark"]], 7, 132)
    noise_dots(im, [C["sd_light"]], 8, 133)
    # 沙纹
    for x in range(2, 15):
        px(im, x, 4, C["sd_light"])
        px(im, x, 9, C["sd_light"])
        px(im, x + 2, 13, C["sd_mid"])


def gen_road_water_sand():
    edge_variants("tiles", "road", road_base, grass_edge_overlay)
    edge_variants("tiles", "water", water_base,
                  lambda im, m: grass_edge_overlay(im, m, shore=True))
    edge_variants("tiles", "sand", sand_base, grass_edge_overlay)


def gen_wall_floor():
    im = new_im(16, 16, rgba=False)
    rect(im, 0, 0, 15, 15, C["st_mid"])
    rows = [(0, 4), (4, 4), (8, 4), (12, 4)]
    y = 0
    for ri in range(4):
        h = rows[ri][1]
        off = 4 if ri % 2 == 1 else 0
        x = -off
        while x < 16:
            w = 4
            rect(im, x, y, min(15, x + w - 1), y + h - 1, C["st_base"])
            rect(im, x, y, min(15, x + w - 1), y, C["st_light"])
            px(im, x + 1, y + h - 1, C["st_dark"])
            px(im, x + w - 1, y + h - 1, C["st_dark"])
            x += w
        y += h
    noise_dots(im, [C["st_dark"]], 6, 141)
    noise_dots(im, [C["st_light"]], 5, 142)
    save("tiles", "wall_stone.png", im)

    im = new_im(16, 16, rgba=False)
    rect(im, 0, 0, 15, 15, C["st_dark"])
    for py in range(0, 16, 8):
        for px0 in range(0, 16, 8):
            rect(im, px0 + 1, py + 1, px0 + 7, py + 7, C["st_base"])
            hline(im, px0 + 1, px0 + 7, py + 1, C["st_light"])
            px(im, px0 + 1, py + 2, C["st_light"])
            px(im, px0 + 7, py + 7, C["st_dark"])
            noise_dots(im, [C["st_mid"], C["st_dark"]], 3, 143 + py + px0)
    save("tiles", "floor_stone.png", im)


def gen_interior_tiles():
    # 木地板
    im = new_im(16, 16, rgba=False)
    rect(im, 0, 0, 15, 15, C["wd_mid"])
    for y in range(0, 16, 4):
        hline(im, 0, 15, y + 1, C["wd_light"])
        hline(im, 0, 15, y + 3, C["wd_dark"])
    rng = random.Random(251)
    for y in range(0, 16, 4):
        seam = rng.randrange(2, 14)
        px(im, seam, y + 1, C["wd_dark"])
        px(im, seam, y + 1, C["wd_dark"])
        px(im, seam + 1, y + 1, C["wd_light"])
    noise_dots(im, [C["wd_dark"]], 8, 252)
    noise_dots(im, [C["wd_light"]], 6, 253)
    save("tiles", "floor_wood.png", im)

    # 室内墙（上半白墙裙 + 下半木护壁）
    im = new_im(16, 16, rgba=False)
    rect(im, 0, 0, 15, 15, C["wh_base"])
    noise_dots(im, [C["wh_mid"], C["wh_dark"]], 8, 254)
    hline(im, 0, 15, 8, C["st_dark"])
    hline(im, 0, 15, 9, C["st_mid"])
    rect(im, 0, 10, 15, 15, C["wd_base"])
    for x in range(0, 16, 4):
        vline(im, x, 10, 15, C["wd_dark"])
    hline(im, 0, 15, 13, C["wd_light"])
    save("tiles", "wall_int.png", im)

    # 窗户（透明精灵，叠在墙上）
    im = new_im(16, 16)
    rect(im, 2, 2, 13, 13, C["wd_dark"])
    rect(im, 3, 3, 12, 12, C["w_base"])
    px(im, 4, 4, C["w_glint"])
    px(im, 5, 4, C["w_glint"])
    vline(im, 7, 3, 12, C["wd_mid"])
    hline(im, 3, 12, 7, C["wd_mid"])
    hline(im, 1, 14, 14, C["st_base"])
    hline(im, 1, 14, 15, C["st_dark"])
    outline_sprite(im)
    save("tiles", "window_int.png", im)

    # 地毯
    im = new_im(16, 16, rgba=False)
    rect(im, 0, 0, 15, 15, C["rc_base"])
    rect(im, 1, 1, 14, 14, C["rc_dark"])
    hline(im, 0, 15, 0, C["gd_dark"])
    hline(im, 0, 15, 15, C["gd_dark"])
    vline(im, 0, 0, 15, C["gd_dark"])
    vline(im, 15, 0, 15, C["gd_dark"])
    # 菱形纹
    for y in range(3, 13):
        w = abs(y - 8)
        if w > 4:
            continue
        px(im, 8 - w, y, C["gd_base"])
        px(im, 8 + w, y, C["gd_base"])
    px(im, 8, 3, C["gd_light"])
    px(im, 8, 12, C["gd_light"])
    px(im, 4, 8, C["gd_light"]); px(im, 12, 8, C["gd_light"])
    px(im, 4, 4, C["gd_mid"]); px(im, 12, 12, C["gd_mid"])
    save("tiles", "rug.png", im)


def gen_desk():
    im = new_im(64, 40)
    ground_shadow(im, 32, 38, 28, 4, 85)
    # 桌面
    rect(im, 3, 8, 60, 21, C["wd_base"])
    hline(im, 3, 60, 8, C["wd_light"])
    hline(im, 3, 60, 9, C["wd_light"])
    hline(im, 3, 60, 21, C["wd_dark"])
    for x in range(3, 61, 4):
        px(im, x, 10, C["wd_dark"])
    # 抽屉柜
    rect(im, 5, 22, 58, 36, C["wd_mid"])
    hline(im, 5, 58, 22, C["wd_dark"])
    rect(im, 7, 24, 28, 34, C["wd_base"])
    rect(im, 35, 24, 56, 34, C["wd_base"])
    hline(im, 7, 28, 29, C["wd_dark"])
    hline(im, 35, 56, 29, C["wd_dark"])
    px(im, 17, 28, C["gd_base"]); px(im, 18, 28, C["gd_dark"])
    px(im, 45, 28, C["gd_base"]); px(im, 46, 28, C["gd_dark"])
    hline(im, 5, 58, 36, C["wd_dark"])
    # 桌面物品：公文、墨水瓶、烛台
    rect(im, 14, 11, 24, 18, C["wh_base"])
    rect(im, 15, 11, 24, 12, C["wh_light"])
    hline(im, 16, 23, 14, C["st_mid"])
    hline(im, 16, 23, 16, C["st_mid"])
    rect(im, 28, 12, 31, 17, C["black"])
    px(im, 29, 11, C["gd_base"])
    px(im, 29, 10, C["gd_light"]); px(im, 30, 10, C["rc_base"])
    rect(im, 36, 12, 39, 17, C["gd_base"])
    rect(im, 37, 11, 38, 12, C["gd_light"])
    rect(im, 44, 13, 52, 18, C["wh_base"])
    px(im, 46, 12, C["wd_dark"]); px(im, 50, 12, C["wd_dark"])
    save("buildings", "desk.png", outline_sprite(im))


def gen_chair():
    im = new_im(16, 24)
    ground_shadow(im, 8, 23, 6, 2, 60)
    # 椅背
    rect(im, 5, 1, 10, 9, C["wd_dark"])
    rect(im, 6, 2, 9, 8, C["wd_base"])
    vline(im, 7, 2, 8, C["wd_mid"])
    # 座面
    rect(im, 3, 9, 12, 13, C["wd_base"])
    hline(im, 3, 12, 9, C["wd_light"])
    hline(im, 3, 12, 13, C["wd_dark"])
    # 腿
    vline(im, 4, 13, 21, C["wd_dark"])
    vline(im, 11, 13, 21, C["wd_dark"])
    vline(im, 5, 13, 21, C["wd_base"])
    vline(im, 12, 13, 21, C["wd_base"])
    hline(im, 4, 5, 16, C["wd_mid"])
    hline(im, 11, 12, 16, C["wd_mid"])
    save("buildings", "chair.png", outline_sprite(im))


def gen_bookshelf():
    im = new_im(64, 40)
    ground_shadow(im, 32, 38, 28, 4, 80)
    rect(im, 3, 2, 60, 37, C["wd_dark"])
    rect(im, 5, 4, 58, 35, C["wd_mid"])
    hline(im, 5, 58, 5, C["wd_light"])
    rows = [
        (6, 14, 0),
        (16, 24, 1),
        (26, 34, 2),
    ]
    book_cols = [C["rc_base"], C["gc_base"], C["bc_base"], C["rb_base"], C["gd_base"], C["rc_dark"], C["gc_dark"]]
    rng = random.Random(261)
    for y0, y1, row in rows:
        x = 7
        while x < 56:
            bw = rng.randint(2, 4)
            c = rng.choice(book_cols)
            rect(im, x, y0, min(56, x + bw - 1), y1 - 2, c)
            px(im, x, y0, lighter(c))
            px(im, min(56, x + bw - 1), y1 - 2, darker(c, 0.8))
            x += bw + 1
        hline(im, 5, 58, y1, C["wd_dark"])
    save("buildings", "bookshelf.png", outline_sprite(im))


def gen_fireplace():
    im = new_im(48, 48)
    ground_shadow(im, 24, 46, 22, 4, 85)
    # 壁炉台
    rect(im, 10, 26, 37, 31, C["wd_base"])
    hline(im, 10, 37, 26, C["wd_light"])
    hline(im, 10, 37, 31, C["wd_dark"])
    # 烟囱
    rect(im, 15, 2, 32, 30, C["st_mid"])
    noise_dots(im, [C["st_base"], C["st_dark"]], 18, 271)
    hline(im, 15, 32, 2, C["st_light"])
    # 壁炉口
    rect(im, 16, 32, 31, 45, C["st_dark"])
    rect(im, 18, 34, 29, 44, C["black"])
    px(im, 18, 34, C["st_base"]); px(im, 29, 34, C["st_base"])
    # 炉火与木柴
    rect(im, 19, 40, 28, 42, C["wd_dark"])
    px(im, 20, 40, C["wd_base"]); px(im, 27, 40, C["wd_base"])
    for fy in range(36, 40):
        for fx in range(21, 27):
            if abs(fx - 24) <= (40 - fy) // 2:
                c = C["rc_base"] if fy > 37 else C["gd_base"]
                if (fx + fy) % 4 == 0:
                    c = C["gd_light"]
                px(im, fx, fy, c)
    px(im, 23, 35, C["gd_light"]); px(im, 24, 35, C["rc_light"])
    save("buildings", "fireplace.png", outline_sprite(im))


def gen_table():
    im = new_im(32, 24)
    ground_shadow(im, 16, 23, 14, 3, 70)
    rect(im, 2, 6, 29, 15, C["wd_base"])
    hline(im, 2, 29, 6, C["wd_light"])
    hline(im, 2, 29, 15, C["wd_dark"])
    for x in range(3, 30, 5):
        px(im, x, 8, C["wd_dark"])
    vline(im, 3, 15, 22, C["wd_dark"])
    vline(im, 28, 15, 22, C["wd_dark"])
    # 烛台
    rect(im, 14, 2, 17, 6, C["gd_base"])
    px(im, 15, 1, C["gd_light"]); px(im, 16, 1, C["gd_light"])
    px(im, 15, 0, C["gd_light"]); px(im, 16, 0, C["rc_base"])
    # 小碟
    rect(im, 8, 10, 12, 12, C["wh_base"])
    px(im, 9, 9, C["wh_light"])
    save("buildings", "table.png", outline_sprite(im))


def gen_sit_governor():
    im = new_im(16, 24)
    # 背面坐姿（面向办公桌，背对镜头）
    rect(im, 5, 1, 10, 8, C["h1_mid"])
    px(im, 5, 2, C["h1_light"]); px(im, 10, 2, C["h1_light"])
    px(im, 5, 3, C["h1_dark"]); px(im, 10, 3, C["h1_dark"])
    rect(im, 3, 8, 12, 14, C["bc_base"])
    vline(im, 3, 8, 13, C["bc_dark"])
    vline(im, 12, 8, 13, C["bc_dark"])
    hline(im, 3, 12, 13, C["gd_base"])
    px(im, 7, 13, C["gd_light"])
    # 双臂垂在两侧
    rect(im, 2, 9, 3, 15, C["bc_mid"])
    rect(im, 12, 9, 13, 15, C["bc_mid"])
    px(im, 2, 15, C["sk_base"]); px(im, 13, 15, C["sk_base"])
    # 腿（屈膝）
    rect(im, 4, 15, 11, 19, C["bc_dark"])
    rect(im, 3, 18, 12, 22, C["bc_dark"])
    rect(im, 3, 22, 12, 23, C["black"])
    px(im, 3, 22, C["ss_dark"]); px(im, 12, 22, C["ss_dark"])
    outline_sprite(im)
    save("characters", "sit_governor.png", im)


def gen_farm():
    im = new_im(16, 16, rgba=False)
    rect(im, 0, 0, 15, 15, C["d_dark"])
    cluster_noise(im, [C["d_mid"], C["d_base"]], 8, 151, 2)
    for y in range(2, 15, 4):
        hline(im, 1, 14, y, C["d_mid"])
        hline(im, 2, 13, y + 1, C["d_base"])
        hline(im, 1, 14, y + 2, C["d_dark"])
    noise_dots(im, [C["st_dark"]], 5, 152)
    save("tiles", "farm_tilled.png", im)

    im2 = new_im(16, 16, rgba=False)
    rect(im2, 0, 0, 15, 15, C["d_dark"])
    cluster_noise(im2, [C["d_mid"]], 6, 153, 1)
    for gx in range(2, 15, 4):
        for gy in range(2, 15, 4):
            vline(im2, gx, gy, gy + 2, C["gc_mid"])
            px(im2, gx, gy - 1, C["gc_dark"])
            px(im2, gx - 1, gy, C["gc_dark"])
            px(im2, gx + 1, gy + 1, C["gc_light"])
            px(im2, gx, gy + 3, C["gc_dark"])
    save("tiles", "farm_wheat.png", im2)

    im3 = new_im(16, 16, rgba=False)
    rect(im3, 0, 0, 15, 15, C["d_dark"])
    cluster_noise(im3, [C["d_mid"]], 6, 154, 1)
    for gx in range(2, 15, 4):
        for gy in range(2, 15, 4):
            vline(im3, gx, gy + 1, gy + 3, C["stw_mid"])
            px(im3, gx, gy - 1, C["gd_mid"])
            px(im3, gx - 1, gy, C["gd_dark"])
            px(im3, gx, gy, C["gd_light"])
            px(im3, gx + 1, gy, C["gd_base"])
            px(im3, gx, gy + 1, C["stw_dark"])
    save("tiles", "farm_wheat_ripe.png", im3)


def gen_fence():
    im = new_im(16, 16, rgba=False)
    # 横栅栏
    hline(im, 0, 15, 5, C["wd_base"])
    hline(im, 0, 15, 6, C["wd_light"])
    hline(im, 0, 15, 7, C["wd_dark"])
    hline(im, 0, 15, 10, C["wd_base"])
    hline(im, 0, 15, 11, C["wd_light"])
    hline(im, 0, 15, 12, C["wd_dark"])
    for x in (2, 6, 10, 13):
        rect(im, x, 3, x + 2, 14, C["wd_base"])
        vline(im, x, 3, 14, C["wd_dark"])
        vline(im, x + 1, 4, 13, C["wd_light"])
        px(im, x + 1, 2, C["wd_mid"])
        px(im, x + 2, 2, C["wd_dark"])
    save("tiles", "fence_h.png", im)

    im = new_im(16, 16, rgba=False)
    for x in (5, 9):
        rect(im, x, 1, x + 2, 14, C["wd_base"])
        vline(im, x, 1, 14, C["wd_dark"])
        vline(im, x + 1, 2, 13, C["wd_light"])
    hline(im, 3, 12, 4, C["wd_base"])
    hline(im, 3, 12, 5, C["wd_light"])
    hline(im, 3, 12, 6, C["wd_dark"])
    hline(im, 3, 12, 9, C["wd_base"])
    hline(im, 3, 12, 10, C["wd_light"])
    hline(im, 3, 12, 11, C["wd_dark"])
    save("tiles", "fence_v.png", im)


def gen_rock():
    im = new_im(16, 16)
    ground_shadow(im, 8, 14, 5, 2, 60)
    blotch(im, 8, 10, 6, C["st_mid"])
    blotch(im, 8, 9, 5, C["st_base"])
    blotch(im, 7, 8, 3, C["st_light"])
    px(im, 6, 7, C["st_light"])
    # 棱线
    px(im, 4, 11, C["st_dark"]); px(im, 12, 12, C["st_dark"])
    px(im, 5, 14, C["st_dark"]); px(im, 13, 9, C["st_dark"])
    vline(im, 9, 7, 11, C["st_mid"])
    # 苔藓
    px(im, 6, 10, C["gc_dark"]); px(im, 7, 11, C["gc_dark"])
    px(im, 11, 8, C["gc_dark"])
    outline_sprite(im)
    save("tiles", "rock.png", im)


def gen_bush():
    im = new_im(16, 16)
    ground_shadow(im, 8, 14, 5, 2, 60)
    blotch(im, 5, 11, 4, C["lf_dark"])
    blotch(im, 11, 10, 4, C["lf_dark"])
    blotch(im, 8, 9, 5, C["lf_mid"])
    blotch(im, 6, 8, 3, C["lf_base"])
    blotch(im, 10, 7, 3, C["lf_base"])
    px(im, 5, 7, C["lf_light"]); px(im, 9, 6, C["lf_light"])
    px(im, 12, 8, C["lf_light"]); px(im, 7, 7, C["lf_light"])
    px(im, 6, 10, C["rc_base"]); px(im, 10, 11, C["rc_base"])
    outline_sprite(im)
    save("tiles", "bush.png", im)


def tree_sprite(pine=False):
    im = new_im(32, 40)
    ground_shadow(im, 16, 38, 9, 3, 70)
    if pine:
        layers = [(9, 5), (11, 11), (13, 18)]
        for half, y0 in layers:
            for y in range(y0, y0 + 8):
                h = max(2, int(half * (1 - (y - y0) / 8)) + 1)
                for x in range(16 - h, 17 + h):
                    if (x + y) % 3 == 0:
                        c = C["lf_mid"]
                    elif (x * 2 + y) % 5 == 0:
                        c = C["lf_light"]
                    else:
                        c = C["lf_dark"]
                    px(im, x, y, c)
        # 树冠雪亮边
        for x in range(12, 21):
            px(im, x, 4, C["lf_light"])
        rect(im, 14, 26, 17, 36, C["tr_mid"])
        vline(im, 14, 26, 36, C["tr_dark"])
        vline(im, 17, 27, 36, C["tr_dark"])
        px(im, 15, 27, C["tr_base"])
    else:
        # 树冠（两团叶子）
        blotch(im, 11, 14, 7, C["lf_dark"])
        blotch(im, 21, 14, 7, C["lf_dark"])
        blotch(im, 16, 11, 9, C["lf_mid"])
        blotch(im, 12, 9, 5, C["lf_base"])
        blotch(im, 20, 8, 5, C["lf_base"])
        blotch(im, 16, 14, 6, C["lf_base"])
        noise_dots(im, [C["lf_light"]], 10, 161)
        for lx, ly in ((9, 8), (13, 5), (19, 5), (23, 9), (11, 17), (21, 17)):
            px(im, lx, ly, C["lf_light"])
        rect(im, 14, 22, 17, 36, C["tr_mid"])
        vline(im, 14, 22, 36, C["tr_dark"])
        vline(im, 17, 23, 36, C["tr_dark"])
        px(im, 15, 24, C["tr_base"])
        px(im, 14, 34, C["tr_base"]); px(im, 17, 34, C["tr_base"])
    outline_sprite(im)
    return im


def gen_trees():
    save("tiles", "tree.png", tree_sprite(False))
    save("tiles", "tree_pine.png", tree_sprite(True))


# ---------------------------------------------------------------- 建筑
WING_CROWN_8 = [
    "...gg...",
    "..gdg...",
    ".ggggg..",
    "g.grg.g.",
    "g.gdg.g.",
    ".ggggg..",
    "..ggg...",
    "...g....",
]


def emblem_mark(im, x, y, scale=1):
    for dy, row in enumerate(WING_CROWN_8):
        for dx, ch in enumerate(row):
            if ch == "g":
                rect(im, x + dx, y + dy, x + dx, y + dy, C["gd_base"])
            elif ch == "d":
                rect(im, x + dx, y + dy, x + dx, y + dy, C["gd_mid"])
            elif ch == "r":
                rect(im, x + dx, y + dy, x + dx, y + dy, C["rc_base"])


def gen_townhall():
    im = new_im(64, 80)
    ground_shadow(im, 32, 78, 28, 5, 90)
    # 台阶
    rect(im, 22, 72, 41, 75, C["st_mid"])
    rect(im, 18, 76, 45, 79, C["st_base"])
    hline(im, 22, 41, 72, C["st_light"])
    hline(im, 18, 45, 76, C["st_light"])
    # 主墙
    rect(im, 2, 36, 61, 72, C["wh_base"])
    for y in range(40, 72, 4):
        hline(im, 3, 60, y, C["wh_mid"])
    noise_dots(im, [C["wh_dark"]], 26, 201)
    # 角柱
    for cx in (2, 58):
        rect(im, cx, 36, cx + 3, 72, C["st_base"])
        vline(im, cx, 36, 72, C["st_light"])
        vline(im, cx + 3, 36, 72, C["st_dark"])
        rect(im, cx - 1, 36, cx + 4, 39, C["st_light"])
    # 一窗（左侧）
    rect(im, 7, 44, 14, 52, C["st_dark"])
    rect(im, 8, 45, 13, 51, C["rb_base"])
    px(im, 9, 46, C["w_glint"])
    vline(im, 10, 45, 51, C["st_mid"])
    hline(im, 8, 13, 48, C["st_mid"])
    # 二窗（右侧）
    rect(im, 49, 44, 56, 52, C["st_dark"])
    rect(im, 50, 45, 55, 51, C["rb_base"])
    px(im, 51, 46, C["w_glint"])
    vline(im, 52, 45, 51, C["st_mid"])
    hline(im, 50, 55, 48, C["st_mid"])
    # 大门
    rect(im, 24, 50, 39, 72, C["st_dark"])
    rect(im, 25, 51, 38, 71, C["wd_base"])
    rect(im, 25, 51, 38, 53, C["wd_dark"])
    for x in (28, 35):
        vline(im, x, 53, 71, C["wd_dark"])
        px(im, x + 1, 62, C["gd_base"])
        px(im, x + 1, 63, C["gd_dark"])
    for y in range(54, 72, 6):
        hline(im, 26, 37, y, C["wd_dark"])
    # 门楣
    rect(im, 22, 48, 41, 50, C["gd_base"])
    hline(im, 22, 41, 48, C["gd_light"])
    # 上层三角山花
    for y in range(28, 38):
        half = (y - 28) * 2 + 2
        rect(im, 32 - half, y, 31 + half, y, C["wh_base"])
    rect(im, 32 - 18, 37, 31 + 18, 39, C["rb_dark"])
    # 山花徽记
    rect(im, 27, 30, 36, 36, C["gd_dark"])
    rect(im, 28, 31, 35, 35, C["gd_base"])
    rect(im, 29, 32, 34, 34, C["rc_base"])
    emblem_mark(im, 30, 31)
    # 屋顶（蓝瓦）
    for y in range(8, 30):
        half = 8 + (y - 8) * 2
        c = C["rb_base"] if y % 2 == 0 else C["rb_mid"]
        rect(im, 32 - half, y, 31 + half, y, c)
        if y % 4 == 0:
            rect(im, 32 - half, y, 31 + half, y, C["rb_light"])
    hline(im, 8, 55, 29, C["rb_dark"])
    hline(im, 6, 57, 30, C["rb_dark"])
    rect(im, 6, 31, 57, 32, C["rb_dark"])
    # 屋脊
    hline(im, 26, 37, 7, C["gd_light"])
    hline(im, 26, 37, 8, C["gd_base"])
    px(im, 31, 5, C["gd_base"]); px(im, 32, 5, C["gd_light"])
    px(im, 31, 6, C["gd_mid"]); px(im, 32, 6, C["gd_base"])
    # 旗帜
    vline(im, 5, 6, 26, C["wd_dark"])
    rect(im, 6, 7, 12, 11, C["rc_base"])
    rect(im, 6, 12, 12, 13, C["gd_base"])
    vline(im, 58, 6, 26, C["wd_dark"])
    rect(im, 51, 7, 57, 11, C["bc_base"])
    rect(im, 51, 12, 57, 13, C["gd_base"])
    save("buildings", "townhall.png", outline_sprite(im))


def gen_market():
    im = new_im(48, 64)
    ground_shadow(im, 24, 62, 21, 4, 80)
    # 木台
    rect(im, 2, 54, 45, 62, C["wd_base"])
    hline(im, 2, 45, 54, C["wd_light"])
    hline(im, 2, 45, 62, C["wd_dark"])
    for x in range(4, 46, 6):
        vline(im, x, 55, 61, C["wd_dark"])
    # 后墙
    rect(im, 4, 20, 43, 32, C["wd_base"])
    for x in range(4, 44, 5):
        vline(im, x, 20, 32, C["wd_dark"])
    hline(im, 4, 43, 20, C["wd_light"])
    hline(im, 4, 43, 32, C["wd_dark"])
    # 挂牌
    rect(im, 15, 14, 32, 19, C["wd_mid"])
    emblem_mark(im, 21, 15)
    # 货物（柜台后）
    rect(im, 7, 33, 16, 39, C["wd_dark"])
    rect(im, 8, 34, 15, 38, C["wd_base"])
    px(im, 9, 33, C["rc_base"]); px(im, 12, 33, C["rc_base"]); px(im, 14, 33, C["rc_base"])
    px(im, 10, 32, C["rc_light"]); px(im, 13, 32, C["rc_light"])
    rect(im, 18, 34, 25, 39, C["wd_dark"])
    rect(im, 19, 35, 24, 38, C["st_base"])
    px(im, 21, 34, C["gd_base"]); px(im, 22, 34, C["gd_light"])
    rect(im, 27, 35, 34, 39, C["wd_dark"])
    px(im, 28, 34, C["gc_base"]); px(im, 31, 34, C["gc_light"])
    px(im, 33, 34, C["gc_dark"])
    rect(im, 36, 33, 40, 39, C["wd_dark"])
    px(im, 37, 32, C["wh_base"]); px(im, 39, 32, C["wh_base"])
    # 柜台
    rect(im, 4, 40, 43, 48, C["wd_base"])
    hline(im, 4, 43, 40, C["wd_light"])
    hline(im, 4, 43, 48, C["wd_dark"])
    for x in range(5, 44, 4):
        vline(im, x, 41, 47, C["wd_dark"])
    # 立柱
    vline(im, 3, 10, 53, C["wd_dark"])
    vline(im, 44, 10, 53, C["wd_dark"])
    vline(im, 4, 10, 53, C["wd_base"])
    vline(im, 45, 10, 53, C["wd_base"])
    # 顶棚
    rect(im, 0, 0, 47, 3, C["wd_base"])
    hline(im, 0, 47, 3, C["wd_dark"])
    for x in range(0, 48, 8):
        c = C["rc_base"] if (x // 8) % 2 == 0 else C["wh_base"]
        rect(im, x, 4, min(47, x + 7), 8, c)
        px(im, x, 8, c); px(im, x + 2, 8, c); px(im, x + 5, 8, c)
    hline(im, 0, 47, 9, C["rc_dark"])
    save("buildings", "market.png", outline_sprite(im))


def gen_house():
    im = new_im(32, 48)
    ground_shadow(im, 16, 46, 13, 4, 80)
    # 石基
    rect(im, 0, 42, 31, 46, C["st_mid"])
    hline(im, 0, 31, 42, C["st_light"])
    noise_dots(im, [C["st_dark"]], 6, 211)
    # 木墙
    rect(im, 1, 16, 30, 42, C["wd_base"])
    for x in range(1, 31, 4):
        vline(im, x, 17, 41, C["wd_dark"])
    hline(im, 1, 30, 16, C["wd_light"])
    hline(im, 1, 30, 41, C["wd_dark"])
    # 门
    rect(im, 12, 28, 19, 43, C["wd_dark"])
    rect(im, 13, 29, 18, 42, C["wd_base"])
    hline(im, 13, 18, 35, C["wd_dark"])
    px(im, 17, 36, C["gd_base"]); px(im, 17, 37, C["gd_mid"])
    # 窗（暖光）
    for wx in (4, 22):
        rect(im, wx, 22, wx + 5, 28, C["wd_dark"])
        rect(im, wx + 1, 23, wx + 4, 27, C["gd_base"])
        px(im, wx + 2, 24, C["gd_light"])
        vline(im, wx + 3, 23, 27, C["wd_mid"])
        hline(im, wx + 1, wx + 4, 25, C["wd_mid"])
    # 烟囱
    rect(im, 23, 0, 26, 9, C["st_base"])
    rect(im, 22, 0, 27, 2, C["st_light"])
    vline(im, 23, 0, 9, C["st_dark"])
    px(im, 24, 1, C["st_mid"])
    # 红瓦顶
    for y in range(3, 17):
        half = int((y - 3) * 0.9) + 2
        c = C["rf_base"] if y % 2 == 0 else C["rf_mid"]
        rect(im, 16 - half, y, 15 + half, y, c)
        if y % 4 == 0:
            rect(im, 16 - half, y, 15 + half, y, C["rf_light"])
    hline(im, 1, 30, 16, C["rf_dark"])
    hline(im, 0, 31, 17, C["rf_dark"])
    # 屋脊
    hline(im, 10, 21, 2, C["rf_light"])
    px(im, 15, 1, C["rf_light"]); px(im, 16, 1, C["rf_base"])
    save("buildings", "house.png", outline_sprite(im))


def gen_granary():
    im = new_im(48, 56)
    ground_shadow(im, 24, 54, 21, 4, 80)
    # 石基
    rect(im, 1, 44, 46, 53, C["st_mid"])
    hline(im, 1, 46, 44, C["st_light"])
    hline(im, 1, 46, 53, C["st_dark"])
    noise_dots(im, [C["st_dark"]], 8, 221)
    # 木墙
    rect(im, 2, 20, 45, 44, C["wd_base"])
    for x in range(2, 46, 5):
        vline(im, x, 21, 43, C["wd_dark"])
    hline(im, 2, 45, 20, C["wd_light"])
    hline(im, 2, 45, 43, C["wd_dark"])
    # 斜撑
    for x in range(8, 40, 10):
        for i in range(4):
            px(im, x + i, 22 + i, C["wd_dark"])
            px(im, x + 7 - i, 25 + i, C["wd_dark"])
    # 通风口
    for vx in (8, 36):
        rect(im, vx, 24, vx + 3, 27, C["wd_dark"])
        px(im, vx + 1, 25, C["black"])
    # 门
    rect(im, 18, 30, 29, 45, C["wd_dark"])
    rect(im, 19, 31, 28, 44, C["wd_base"])
    hline(im, 19, 28, 37, C["wd_dark"])
    px(im, 24, 38, C["gd_mid"])
    for y in range(32, 44, 4):
        px(im, 20, y, C["wd_dark"])
        px(im, 27, y, C["wd_dark"])
    # 稻草顶
    for y in range(4, 20):
        half = int((y - 4) * 0.95) + 4
        c = C["stw_base"] if y % 2 == 0 else C["stw_mid"]
        rect(im, 24 - half, y, 23 + half, y, c)
        if y % 3 == 0:
            rect(im, 24 - half, y, 23 + half, y, C["stw_light"])
    hline(im, 2, 45, 19, C["stw_dark"])
    hline(im, 0, 47, 20, C["stw_dark"])
    hline(im, 18, 29, 3, C["stw_light"])
    save("buildings", "granary.png", outline_sprite(im))


def gen_barracks():
    im = new_im(48, 56)
    ground_shadow(im, 24, 54, 21, 4, 80)
    # 石基
    rect(im, 0, 46, 47, 53, C["st_mid"])
    hline(im, 0, 47, 46, C["st_light"])
    hline(im, 0, 47, 53, C["st_dark"])
    # 石墙
    rect(im, 0, 12, 47, 46, C["st_base"])
    for y in range(16, 46, 6):
        hline(im, 1, 46, y, C["st_mid"])
    for y in range(20, 46, 12):
        for x in range(3, 46, 8):
            px(im, x, y, C["st_light"])
    noise_dots(im, [C["st_dark"]], 12, 231)
    # 射孔
    for sx in (5, 41):
        px(im, sx, 20, C["black"]); px(im, sx + 1, 20, C["black"])
        px(im, sx, 32, C["black"]); px(im, sx + 1, 32, C["black"])
    # 门
    rect(im, 17, 28, 30, 46, C["wd_dark"])
    rect(im, 18, 29, 29, 45, C["wd_base"])
    for x in range(19, 29, 4):
        vline(im, x, 30, 44, C["wd_dark"])
    rect(im, 17, 28, 30, 31, C["wd_mid"])
    px(im, 24, 37, C["gd_base"])
    # 旗
    vline(im, 23, 1, 22, C["wd_dark"])
    rect(im, 24, 2, 31, 8, C["rc_base"])
    emblem_mark(im, 26, 3)
    # 城齿
    hline(im, 0, 47, 12, C["st_dark"])
    for x in range(0, 48, 8):
        rect(im, x + 1, 3, x + 6, 11, C["st_base"])
        rect(im, x + 1, 3, x + 6, 4, C["st_light"])
        px(im, x + 2, 10, C["st_dark"])
        px(im, x + 5, 10, C["st_dark"])
    save("buildings", "barracks.png", outline_sprite(im))


def gen_chapel():
    im = new_im(48, 72)
    ground_shadow(im, 24, 70, 22, 5, 90)
    # 石基
    rect(im, 0, 64, 47, 71, C["st_mid"])
    hline(im, 0, 47, 64, C["st_light"])
    hline(im, 0, 47, 71, C["st_dark"])
    # 白墙
    rect(im, 0, 30, 47, 64, C["wh_base"])
    for y in range(36, 64, 6):
        hline(im, 1, 46, y, C["wh_mid"])
    # 角石
    for cx in (0, 44):
        rect(im, cx, 30, cx + 3, 64, C["st_base"])
        vline(im, cx, 30, 64, C["st_light"])
        vline(im, cx + 3, 30, 64, C["st_dark"])
    # 侧窗
    for wx in (6, 37):
        rect(im, wx, 44, wx + 5, 52, C["st_dark"])
        rect(im, wx + 1, 45, wx + 4, 51, C["rb_base"])
        px(im, wx + 2, 46, C["w_glint"])
        vline(im, wx + 3, 45, 51, C["st_mid"])
    # 玫瑰窗
    fill_circle(im, 24, 39, 5, C["st_dark"])
    fill_circle(im, 24, 39, 4, C["rb_base"])
    px(im, 22, 37, C["rc_base"]); px(im, 26, 37, C["gd_base"])
    px(im, 24, 41, C["rc_base"]); px(im, 24, 39, C["gd_light"])
    # 门
    rect(im, 18, 46, 29, 65, C["wd_dark"])
    rect(im, 19, 47, 28, 64, C["wd_base"])
    for y in range(50, 64, 5):
        hline(im, 20, 27, y, C["wd_dark"])
    px(im, 24, 57, C["gd_base"])
    for x in range(18, 30):
        px(im, x, 45, C["st_dark"])
    # 屋顶与尖塔
    for y in range(28, 34):
        half = int((y - 28) * 1.1) + 3
        c = C["rb_base"] if y % 2 == 0 else C["rb_mid"]
        rect(im, 24 - half, y, 23 + half, y, c)
    hline(im, 0, 47, 33, C["rb_dark"])
    hline(im, 0, 47, 34, C["rb_dark"])
    rect(im, 19, 22, 28, 28, C["wh_base"])
    for y in range(2, 22):
        half = max(2, int((y - 2) * 0.5) + 2)
        c = C["rb_base"] if y % 2 == 0 else C["rb_mid"]
        rect(im, 24 - half, y, 23 + half, y, c)
    # 十字
    vline(im, 23, 0, 1, C["gd_base"])
    vline(im, 24, 0, 1, C["gd_light"])
    hline(im, 22, 25, 0, C["gd_base"])
    save("buildings", "chapel.png", outline_sprite(im))


def gen_well():
    im = new_im(16, 24)
    ground_shadow(im, 8, 23, 6, 2, 70)
    # 石圈
    for y in range(8, 17):
        for x in range(2, 14):
            d = abs(x - 7.5) / 5.6 + abs(y - 12) / 4.4
            if 0.6 <= d <= 1:
                c = C["st_base"]
                if (x + y) % 3 == 0:
                    c = C["st_mid"]
                px(im, x, y, c)
            if d < 0.6:
                px(im, x, y, C["w_mid"])
    for x in range(2, 14, 2):
        px(im, x, 8, C["st_light"])
        px(im, x, 16, C["st_dark"])
    px(im, 7, 10, C["w_glint"]); px(im, 8, 11, C["w_glint"])
    # 木桶
    rect(im, 6, 12, 10, 17, C["wd_base"])
    hline(im, 6, 10, 13, C["wd_light"])
    hline(im, 6, 10, 16, C["wd_dark"])
    # 绳
    vline(im, 9, 7, 11, C["wd_mid"])
    px(im, 9, 12, C["gd_base"])
    # 支架与顶
    vline(im, 3, 2, 8, C["wd_dark"])
    vline(im, 4, 2, 8, C["wd_base"])
    vline(im, 11, 2, 8, C["wd_dark"])
    vline(im, 12, 2, 8, C["wd_base"])
    hline(im, 2, 13, 1, C["wd_base"])
    hline(im, 2, 13, 2, C["wd_light"])
    hline(im, 3, 12, 3, C["wd_dark"])
    save("buildings", "well.png", outline_sprite(im))


# ---------------------------------------------------------------- 角色
def char_canvas():
    return new_im(16, 32)


def draw_hair(im, colors, hat=None):
    dark, mid, light = colors
    rect(im, 5, 1, 10, 4, mid)
    px(im, 4, 2, mid); px(im, 11, 2, mid)
    px(im, 4, 3, dark); px(im, 11, 3, dark)
    px(im, 5, 5, dark); px(im, 10, 5, dark)
    px(im, 4, 4, dark); px(im, 11, 4, dark)
    px(im, 5, 2, light); px(im, 6, 2, light)
    if hat:
        brim, crown, band = hat
        rect(im, 3, 0, 12, 1, brim)
        rect(im, 2, 2, 13, 3, brim)
        rect(im, 5, 0, 10, 3, crown)
        px(im, 5, 0, light)
        if band:
            hline(im, 5, 10, 3, band)


def draw_helmet(im, plume=False):
    rect(im, 4, 0, 11, 3, C["ss_base"])
    hline(im, 5, 10, 0, C["ss_light"])
    hline(im, 4, 11, 3, C["ss_dark"])
    px(im, 4, 1, C["ss_dark"]); px(im, 11, 1, C["ss_dark"])
    if plume:
        vline(im, 7, 0, 1, C["rc_base"])
        px(im, 7, 0, C["rc_light"])
        px(im, 8, 0, C["rc_dark"])


def draw_face(im, direction, skin, hair_mid, hair_light, eye=C["black"]):
    if direction == "down":
        rect(im, 5, 4, 10, 8, skin)
        px(im, 5, 4, C["sk_dark"]); px(im, 10, 4, C["sk_dark"])
        px(im, 6, 6, eye); px(im, 9, 6, eye)
        px(im, 6, 7, skin); px(im, 9, 7, skin)
        px(im, 7, 8, C["sk_dark"]); px(im, 8, 8, C["sk_dark"])
    elif direction == "up":
        rect(im, 5, 4, 10, 8, hair_mid)
        px(im, 6, 4, hair_light); px(im, 9, 4, hair_light)
        px(im, 5, 5, darker(hair_mid)); px(im, 10, 5, darker(hair_mid))
    elif direction == "left":
        rect(im, 6, 4, 10, 8, skin)
        px(im, 6, 4, C["sk_dark"])
        px(im, 8, 6, eye)
        px(im, 9, 6, skin)
        px(im, 7, 6, C["sk_dark"])
        px(im, 6, 8, C["sk_dark"])
    else:
        rect(im, 5, 4, 9, 8, skin)
        px(im, 9, 4, C["sk_dark"])
        px(im, 7, 6, eye)
        px(im, 6, 6, skin)
        px(im, 8, 6, C["sk_dark"])
        px(im, 9, 8, C["sk_dark"])


def draw_torso(im, shirt, sleeve, trim=None, frame=0):
    rect(im, 3, 9, 12, 16, shirt)
    vline(im, 3, 9, 15, darker(shirt))
    vline(im, 12, 9, 15, darker(shirt))
    # 手臂
    lx = 2 - (1 if frame else 0)
    rx = 13 + (1 if frame else 0)
    rect(im, lx, 10, lx + 1, 15, sleeve)
    rect(im, rx, 10, rx + 1, 15, sleeve)
    px(im, lx, 16, C["sk_base"]); px(im, rx, 16, C["sk_base"])
    px(im, lx, 10, C["sk_dark"]); px(im, rx, 10, C["sk_dark"])
    # 胸前高光
    vline(im, 7, 10, 13, lighter(shirt))
    if trim:
        hline(im, 3, 12, 15, trim)
        px(im, 7, 15, C["gd_light"])


def draw_legs(im, pants, frame):
    if frame == 0:
        rect(im, 4, 17, 7, 27, pants)
        rect(im, 8, 17, 11, 27, pants)
        vline(im, 4, 17, 26, darker(pants, 0.6))
        vline(im, 11, 17, 26, darker(pants, 0.6))
        vline(im, 7, 18, 25, lighter(pants))
        rect(im, 4, 28, 7, 30, C["black"])
        rect(im, 8, 28, 11, 30, C["black"])
        px(im, 4, 28, C["ss_dark"]); px(im, 8, 28, C["ss_dark"])
    else:
        # 迈步
        rect(im, 3, 19, 6, 29, pants)
        rect(im, 8, 17, 11, 26, pants)
        vline(im, 3, 19, 28, darker(pants, 0.6))
        vline(im, 11, 17, 25, darker(pants, 0.6))
        rect(im, 3, 29, 6, 31, C["black"])
        rect(im, 8, 27, 11, 29, C["black"])
        px(im, 3, 29, C["ss_dark"]); px(im, 8, 27, C["ss_dark"])


def human_sheet(palette, name):
    sheet = new_im(32, 128)
    dirs = ["down", "left", "right", "up"]
    for di, direction in enumerate(dirs):
        for frame in range(2):
            im = char_canvas()
            draw_hair(im, palette["hair"], hat=palette.get("hat"))
            if palette.get("helmet"):
                draw_helmet(im, palette.get("plume"))
            draw_face(im, direction, palette["skin"],
                      palette["hair"][1], palette["hair"][2])
            draw_torso(im, palette["shirt"], palette.get("sleeve", palette["shirt"]),
                       trim=palette.get("trim"), frame=frame)
            draw_legs(im, palette["pants"], frame)
            outline_sprite(im)
            sheet.paste(im, (frame * 16, di * 32))
    save("characters", name, sheet)


def gen_characters():
    human_sheet(
        {"hair": (C["h1_dark"], C["h1_mid"], C["h1_light"]),
         "skin": C["sk_base"], "shirt": C["bc_base"], "sleeve": C["bc_mid"],
         "pants": C["bc_dark"], "trim": C["gd_base"]},
        "governor.png")
    human_sheet(
        {"hair": (C["h1_dark"], C["h1_mid"], C["h1_light"]),
         "skin": C["sk_base"], "shirt": C["wh_base"], "sleeve": C["wh_mid"],
         "pants": C["wd_dark"], "trim": C["gd_base"],
         "hat": (C["rc_mid"], C["rc_base"], C["gd_base"])},
        "herald.png")
    human_sheet(
        {"hair": (C["h1_dark"], C["h1_mid"], C["h1_light"]),
         "skin": C["sk_base"], "shirt": C["gc_base"], "sleeve": C["gc_mid"],
         "pants": C["wd_dark"], "trim": C["gd_mid"],
         "hat": (C["wd_dark"], C["wd_base"], None)},
        "merchant.png")
    human_sheet(
        {"hair": (C["h1_dark"], C["h1_mid"], C["h1_light"]),
         "skin": C["sk_base"], "shirt": C["sk_light"],
         "sleeve": C["sk_mid"], "pants": C["wd_dark"],
         "hat": (C["stw_dark"], C["stw_base"], C["rc_dark"])},
        "farmer.png")
    human_sheet(
        {"hair": (C["h1_dark"], C["h1_mid"], C["h1_light"]),
         "skin": C["sk_base"], "shirt": C["rc_base"], "sleeve": C["rc_mid"],
         "pants": C["ss_dark"], "trim": C["gd_base"],
         "helmet": True, "plume": True},
        "guard.png")
    human_sheet(
        {"hair": (C["hb_dark"], C["hb_mid"], C["hb_light"]),
         "skin": C["sk_base"], "shirt": C["rb_base"], "sleeve": C["rb_mid"],
         "pants": C["bc_dark"]},
        "villager.png")


# ---------------------------------------------------------------- UI
def gen_ui_icons():
    im = new_im(16, 16)
    fill_circle(im, 8, 9, 6, C["gd_base"])
    dotted_circle(im, 8, 9, 6, C["gd_dark"])
    dotted_circle(im, 8, 9, 5, C["gd_light"])
    px(im, 6, 6, C["gd_light"]); px(im, 7, 5, C["gd_light"])
    px(im, 7, 8, C["gd_dark"]); px(im, 9, 8, C["gd_dark"])
    px(im, 8, 7, C["rc_base"]); px(im, 8, 10, C["gd_mid"])
    save("ui", "icon_gold.png", im)

    im = new_im(16, 16)
    vline(im, 8, 3, 13, C["gc_dark"])
    px(im, 7, 13, C["gc_dark"]); px(im, 9, 13, C["gc_dark"])
    for x in range(5, 12):
        px(im, x, 3, C["gd_mid"])
    for x in range(4, 13):
        px(im, x, 4, C["gd_base"])
    px(im, 6, 5, C["gd_light"]); px(im, 8, 5, C["gd_mid"]); px(im, 10, 5, C["gd_light"])
    px(im, 7, 2, C["gd_light"]); px(im, 9, 2, C["gd_light"])
    px(im, 5, 4, C["gd_dark"]); px(im, 12, 4, C["gd_dark"])
    save("ui", "icon_food.png", im)

    im = new_im(16, 16)
    px(im, 8, 2, C["wh_base"])
    rect(im, 6, 3, 10, 7, C["wh_base"])
    rect(im, 5, 8, 11, 12, C["wh_base"])
    px(im, 6, 3, C["wh_light"]); px(im, 10, 3, C["wh_light"])
    px(im, 6, 8, C["wh_dark"]); px(im, 10, 8, C["wh_dark"])
    for x in range(6, 12):
        px(im, x, 13, C["wh_mid"])
    save("ui", "icon_pop.png", im)

    im = new_im(16, 16)
    for y in range(2, 12):
        for x in range(2, 14):
            dx = (x - 7.5) / 5.4
            dy = (y - 5.5) / 4.5
            if dx * dx + dy * dy <= 1:
                px(im, x, y, C["rc_base"])
    px(im, 6, 5, C["rc_light"]); px(im, 7, 4, C["rc_light"])
    px(im, 9, 4, C["rc_light"])
    px(im, 5, 8, C["rc_dark"]); px(im, 10, 8, C["rc_dark"])
    save("ui", "icon_morale.png", im)

    im = new_im(16, 16)
    rect(im, 3, 5, 12, 13, C["ss_base"])
    rect(im, 4, 2, 11, 5, C["ss_base"])
    hline(im, 5, 10, 2, C["ss_light"])
    rect(im, 3, 5, 3, 13, C["ss_light"])
    rect(im, 12, 5, 12, 13, C["ss_dark"])
    hline(im, 3, 12, 13, C["ss_dark"])
    rect(im, 6, 8, 9, 11, C["gd_base"])
    px(im, 7, 8, C["gd_light"]); px(im, 8, 11, C["rc_base"])
    save("ui", "icon_order.png", im)

    im = new_im(16, 16)
    rect(im, 2, 10, 13, 12, C["gd_base"])
    hline(im, 2, 13, 9, C["gd_dark"])
    px(im, 2, 10, C["gd_light"]); px(im, 13, 10, C["gd_light"])
    px(im, 3, 7, C["gd_base"]); px(im, 7, 4, C["gd_base"]); px(im, 12, 7, C["gd_base"])
    px(im, 3, 6, C["gd_light"]); px(im, 7, 3, C["gd_light"]); px(im, 12, 6, C["gd_light"])
    px(im, 5, 9, C["rc_base"]); px(im, 10, 9, C["rc_base"])
    px(im, 5, 10, C["rc_light"]); px(im, 10, 10, C["rc_light"])
    save("ui", "icon_favor.png", im)


def gen_emblem():
    im = new_im(32, 32)
    fill_circle(im, 16, 16, 15, C["bc_dark"])
    dotted_circle(im, 16, 16, 15, C["bc_mid"])
    dotted_circle(im, 16, 16, 13, C["gd_dark"])
    dotted_circle(im, 16, 16, 12, C["gd_base"])
    # 双翼
    wing = [
        "g....g",
        "gg..gg",
        "gggggg",
        ".gggg.",
        ".gggg.",
        "..gg..",
    ]
    for y, row in enumerate(wing):
        for x, ch in enumerate(row):
            if ch != "g":
                continue
            px(im, 4 + x, 7 + y, C["gd_base"])
            px(im, 22 - x, 7 + y, C["gd_base"])
    # 羽翼高光
    for y in (7, 9):
        px(im, 5, y, C["gd_light"]); px(im, 26, y, C["gd_light"])
        px(im, 8, y + 1, C["gd_mid"]); px(im, 23, y + 1, C["gd_mid"])
    # 王冠
    rect(im, 11, 13, 20, 20, C["gd_base"])
    hline(im, 9, 22, 20, C["gd_base"])
    hline(im, 9, 22, 21, C["gd_dark"])
    px(im, 10, 14, C["gd_light"]); px(im, 21, 14, C["gd_light"])
    px(im, 12, 11, C["gd_base"]); px(im, 16, 9, C["gd_base"]); px(im, 20, 11, C["gd_base"])
    px(im, 12, 10, C["gd_light"]); px(im, 16, 8, C["gd_light"]); px(im, 20, 10, C["gd_light"])
    px(im, 14, 14, C["rc_base"]); px(im, 18, 14, C["rc_base"])
    px(im, 14, 13, C["rc_light"]); px(im, 18, 13, C["rc_light"])
    px(im, 16, 12, C["gd_light"])
    save("ui", "emblem.png", im.resize((64, 64), Image.NEAREST))


def gen_seal():
    im = new_im(32, 32)
    fill_circle(im, 16, 16, 15, C["rc_base"])
    dotted_circle(im, 16, 16, 15, C["rc_dark"])
    dotted_circle(im, 16, 16, 14, C["rc_dark"])
    dotted_circle(im, 16, 16, 12, C["rc_dark"])
    px(im, 10, 5, C["rc_light"]); px(im, 22, 8, C["rc_light"])
    px(im, 8, 14, C["rc_light"]); px(im, 24, 20, C["rc_light"])
    wing = [
        "g....g",
        "gg..gg",
        "gggggg",
        ".gggg.",
        ".gggg.",
    ]
    for y, row in enumerate(wing):
        for x, ch in enumerate(row):
            if ch == "g":
                px(im, 9 + x, 10 + y, C["gd_base"])
                px(im, 16 - x, 10 + y, C["gd_base"])
    rect(im, 12, 15, 19, 21, C["gd_base"])
    px(im, 14, 13, C["gd_base"]); px(im, 16, 12, C["gd_base"]); px(im, 18, 13, C["gd_base"])
    px(im, 14, 12, C["gd_light"]); px(im, 16, 11, C["gd_light"]); px(im, 18, 12, C["gd_light"])
    px(im, 15, 16, C["wh_base"]); px(im, 17, 16, C["wh_base"])
    save("ui", "seal.png", im)


def main():
    random.seed(20260813)
    gen_grass()
    gen_road_water_sand()
    gen_wall_floor()
    gen_interior_tiles()
    gen_farm()
    gen_fence()
    gen_rock()
    gen_bush()
    gen_trees()
    gen_townhall()
    gen_market()
    gen_house()
    gen_granary()
    gen_barracks()
    gen_chapel()
    gen_well()
    gen_desk()
    gen_chair()
    gen_bookshelf()
    gen_fireplace()
    gen_table()
    gen_characters()
    gen_sit_governor()
    gen_ui_icons()
    gen_emblem()
    gen_seal()
    print("done.")


if __name__ == "__main__":
    main()
