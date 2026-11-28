#!/usr/bin/env python3
"""Paint clinical plates the image model would not draw.

Materials are procedural, with only tiny homogeneous grain patches
sampled from the generated gouache plates (inner-thigh skin, towel,
cream wall). No patient photographs are used, and no scene crop is
wrapped — that is what tiled stirrups and a face onto the first Look.
Proportions: term BPD 9.5 cm, perineal body 4 cm, term girl 49.1 cm,
head ~1/4 stretched length and ~1/3 of the flexed pose.
"""

from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/nurse/plates"
RNG = np.random.default_rng(20261128)

W, H = 1152, 864
PX_CM = 260 / 9.5  # Look scale: occiput 260 px = 9.5 cm


def load(name: str) -> Image.Image:
    return Image.open(OUT / name).convert("RGB")


def to_arr(im: Image.Image) -> np.ndarray:
    return np.asarray(im, dtype=np.float32) / 255.0


def to_img(arr: np.ndarray) -> Image.Image:
    return Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8))


def blur(arr: np.ndarray, r: int) -> np.ndarray:
    if r <= 0:
        return arr
    return to_arr(to_img(arr).filter(ImageFilter.BoxBlur(r)))


def residual_patch(im: Image.Image, box: tuple[int, int, int, int]) -> tuple[np.ndarray, np.ndarray]:
    """Mean colour and high-pass brush tooth of a tight crop.

    Subtract a heavy blur so lighting and form do not tile when the
    patch is repeated. Only the fine gouache grain remains.
    """
    a = to_arr(im.crop(box))
    mean = a.mean(axis=(0, 1))
    rad = max(6, min(a.shape[0], a.shape[1]) // 3)
    low = blur(a, rad)
    grain = a - low
    return mean, grain


def sample_tex(tex: np.ndarray, u: np.ndarray, v: np.ndarray) -> np.ndarray:
    h, w = tex.shape[:2]
    x = np.mod(u, 1.0) * (w - 1)
    y = np.mod(v, 1.0) * (h - 1)
    x0 = np.floor(x).astype(np.int32)
    y0 = np.floor(y).astype(np.int32)
    x1 = np.minimum(x0 + 1, w - 1)
    y1 = np.minimum(y0 + 1, h - 1)
    fx = (x - x0)[..., None]
    fy = (y - y0)[..., None]
    c00, c10, c01, c11 = tex[y0, x0], tex[y0, x1], tex[y1, x0], tex[y1, x1]
    return (c00 * (1 - fx) + c10 * fx) * (1 - fy) + (c01 * (1 - fx) + c11 * fx) * fy


def material(mean: np.ndarray, grain: np.ndarray, u: np.ndarray, v: np.ndarray, scale: float = 1.0) -> np.ndarray:
    """Deprecated wrap; kept for call-site compatibility. Use noisy()."""
    return noisy(mean, u.shape if u.ndim == 2 else u.shape[:2])


def noisy(mean: np.ndarray, shape: tuple[int, int], amount: float = 0.02) -> np.ndarray:
    n = RNG.normal(0, amount, (*shape, 3)).astype(np.float32)
    n = blur(n, 1)
    return np.clip(np.asarray(mean, dtype=np.float32) + n, 0, 1)


def ellipse_d(yy, xx, cy, cx, ry, rx) -> np.ndarray:
    return np.sqrt(((yy - cy) / ry) ** 2 + ((xx - cx) / rx) ** 2)


def rot(yy, xx, cy, cx, ang):
    c, s = math.cos(ang), math.sin(ang)
    dy, dx = yy - cy, xx - cx
    return dy * c + dx * s + cy, -dy * s + dx * c + cx


def shade(ny, nx, light=(-0.35, -0.72), ambient=0.58, gain=0.46) -> np.ndarray:
    ly, lx = light
    n = math.hypot(ly, lx)
    ly, lx = ly / n, lx / n
    nz = np.sqrt(np.clip(1 - np.clip(ny, -1, 1) ** 2 - np.clip(nx, -1, 1) ** 2, 0, 1))
    ndot = np.clip(-ny * ly - nx * lx + 0.5 * nz, 0, 1)
    return ambient + gain * ndot


def smin(a, b, k=0.12):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return a * h + b * (1 - h) - k * h * (1 - h)


def soft_mask(d, width=0.04) -> np.ndarray:
    return np.clip((1.0 - d) / width, 0, 1)


def blob(yy, xx, cy, cx, ry, rx) -> np.ndarray:
    return np.exp(-(((yy - cy) / ry) ** 2 + ((xx - cx) / rx) ** 2))


def finish(arr: np.ndarray, grain: np.ndarray | None = None) -> np.ndarray:
    # Grain is never tiled over the whole plate: a wrapped patch painted
    # a checkerboard across Look, clamp and the vessel gloves.
    soft = blur(arr, 1)
    out = 0.86 * arr + 0.14 * soft
    out = 0.9 * out + 0.1 * (np.round(out * 26) / 26)
    out = np.clip(out + RNG.normal(0, 0.007, out.shape).astype(np.float32), 0, 1)
    return out


class Mats:
    def __init__(self) -> None:
        lith = load("lithotomy-frame.jpg")
        # Tight, homogeneous crops only — inspected on a grid.
        self.skin_mean, self.skin_grain = residual_patch(lith, (260, 220, 330, 300))
        self.skin_r_mean, self.skin_r_grain = residual_patch(lith, (850, 220, 920, 300))
        self.towel_mean, self.towel_grain = residual_patch(lith, (510, 455, 665, 555))
        self.wall_mean, self.wall_grain = residual_patch(lith, (470, 20, 850, 140))
        self.drape_mean, self.drape_grain = residual_patch(lith, (510, 455, 665, 555))
        # Glove colour from a tight ivory patch on the left hand.
        self.glove_mean, self.glove_grain = residual_patch(lith, (230, 530, 330, 630))
        self.lith = lith


def paint_look(m: Mats, mode: str = "crowning") -> np.ndarray:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx = W / 2.0
    head_cy, rx_head, ry_head = 345.0, 130.0, 158.0
    fourchette_y = head_cy + ry_head - 6
    anus_y = fourchette_y + 4.0 * PX_CM

    wall = material(m.wall_mean, m.wall_grain, xx / 380, yy / 200, 0.8)
    drape = material(m.drape_mean if m.drape_mean[1] > 0.35 else m.towel_mean, m.drape_grain, xx / 220, yy / 180, 0.9)
    top = np.clip((120 - yy) / 130.0, 0, 1)[..., None]
    canvas = wall * top + drape * (1 - top)

    # Towel along the lower edge, slightly curved under the perineum.
    towel = material(m.towel_mean, m.towel_grain, xx / 240, (yy - 680) / 160, 1.0)
    curve = 715 + 16 * np.cos((xx - cx) / 240.0)
    towel_a = np.clip((yy - curve) / 36.0, 0, 1)[..., None]
    canvas = canvas * (1 - towel_a) + towel * towel_a

    def thigh(side: float):
        ang = -0.40 * side
        tcy, tcx, ry, rx = 440.0, cx + side * 305.0, 400.0, 235.0
        ryy, rxx = rot(yy, xx, tcy, tcx, ang)
        d = ellipse_d(ryy, rxx, tcy, tcx, ry, rx)
        ny = (ryy - tcy) / (ry * ry)
        nx = (rxx - tcx) / (rx * rx)
        nlen = np.sqrt(ny * ny + nx * nx) + 1e-6
        ny, nx = ny / nlen, nx / nlen
        c, s = math.cos(-ang), math.sin(-ang)
        return d, ny * c + nx * s, -ny * s + nx * c

    dL, nLy, nLx = thigh(-1)
    dR, nRy, nRx = thigh(1)
    dBl = ellipse_d(yy, xx, 290, cx - 155, 210, 175)
    dBr = ellipse_d(yy, xx, 290, cx + 155, 210, 175)
    dP = ellipse_d(yy, xx, (fourchette_y + anus_y) * 0.5, cx, 68, 96)
    dM = ellipse_d(yy, xx, head_cy - ry_head - 36, cx, 86, 124)
    body_d = dL
    for d in (dR, dBl, dBr, dP, dM):
        body_d = smin(body_d, d, 0.08)
    body_a = soft_mask(body_d, 0.035)

    ny = np.where(dL < dR, nLy, nRy)
    nx = np.where(dL < dR, nLx, nRx)
    sh = shade(ny, nx)[..., None]
    u = xx / 260.0 + 0.08 * nx
    v = yy / 240.0 + 0.08 * ny
    skin_l = material(m.skin_mean, m.skin_grain, u, v, 1.1)
    skin_r = material(m.skin_r_mean, m.skin_r_grain, u + 0.4, v + 0.2, 1.1)
    mix = np.clip(0.5 + (xx - cx) / 520.0, 0, 1)[..., None]
    skin = skin_l * (1 - mix) + skin_r * mix
    # Stretched perineum: paler, tauter, a little shinier.
    peri = np.clip(1.2 - dP, 0, 1)[..., None]
    pale = np.array([0.92, 0.80, 0.73], dtype=np.float32)
    skin = skin * (1 - 0.32 * peri) + pale * (0.32 * peri)
    skin = skin * (0.44 + 0.70 * sh)
    warm = np.array([0.50, 0.20, 0.16], dtype=np.float32)
    term = np.clip(1 - np.abs(sh - 0.64) / 0.16, 0, 1)
    skin = np.clip(skin + warm * term * 0.05, 0, 1)
    canvas = canvas * (1 - body_a[..., None]) + skin * body_a[..., None]

    # Natal cleft, a soft midline crease down to the anus.
    cleft = blob(yy, xx, (fourchette_y + anus_y) / 2 + 16, cx, 88, 15)
    cleft = cleft * (yy > fourchette_y - 8)
    canvas = canvas * (1 - 0.30 * cleft[..., None])

    if mode == "crowning":
        hd = ellipse_d(yy, xx, head_cy, cx, ry_head, rx_head)
        head_a = soft_mask(hd, 0.03)
        hair = np.zeros((H, W, 3), dtype=np.float32)
        hair[:] = (0.08, 0.055, 0.045)
        # Irregular wet-hair strokes, not a regular fan.
        stroke = Image.new("L", (W, H), 0)
        sd = ImageDraw.Draw(stroke)
        for _ in range(700):
            ang = float(RNG.uniform(-math.pi, math.pi))
            r0 = float(RNG.uniform(0.02, 0.92))
            r1 = min(0.99, r0 + float(RNG.uniform(0.06, 0.22)))
            jitter = float(RNG.uniform(-0.28, 0.28))
            x0 = cx + rx_head * r0 * math.cos(ang)
            y0 = head_cy + ry_head * r0 * math.sin(ang)
            x1 = cx + rx_head * r1 * math.cos(ang + jitter)
            y1 = head_cy + ry_head * r1 * math.sin(ang + jitter)
            sd.line([(x0, y0), (x1, y1)], fill=int(RNG.integers(140, 255)), width=int(RNG.integers(2, 5)))
        sm = np.array(stroke.filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32) / 255.0
        hair = hair * (0.72 + 0.28 * (1.0 - sm)[..., None]) + np.array([0.16, 0.12, 0.10]) * (0.25 * sm[..., None])
        spec = blob(yy, xx, head_cy - 42, cx - 38, 42, 30) * np.clip(1.05 - hd, 0, 1)
        hair = hair + spec[..., None] * np.array([0.18, 0.16, 0.14])
        fleck = (RNG.random((H, W)) > 0.996).astype(np.float32)
        fleck = np.array(Image.fromarray((fleck * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)), dtype=np.float32) / 255.0
        fleck = fleck * np.clip(1.0 - hd, 0, 1) * head_a
        hair = np.clip(hair + fleck[..., None] * np.array([0.42, 0.39, 0.33]), 0, 1)
        canvas = canvas * (1 - head_a[..., None]) + hair * head_a[..., None]

        # Stretched mucosal ring.
        ring = np.clip((hd - 0.93) / 0.15, 0, 1) * np.clip((1.15 - hd) / 0.15, 0, 1)
        ring = ring * (0.8 + 0.4 * np.clip((yy - (head_cy + 30)) / 150.0, 0, 1))
        mucosa = np.array([0.70, 0.30, 0.34], dtype=np.float32)
        deep = np.array([0.42, 0.13, 0.16], dtype=np.float32)
        shine = np.clip(0.6 - hd, 0, 1)
        col = deep * (1 - 0.35 * shine[..., None]) + mucosa * (0.5 + 0.5 * shine[..., None])
        canvas = canvas * (1 - ring[..., None] * 0.9) + col * (ring[..., None] * 0.9)
        four = blob(yy, xx, fourchette_y, cx, 15, 26)
        canvas = canvas * (1 - 0.3 * four[..., None]) + np.array([0.76, 0.46, 0.48]) * (0.3 * four[..., None])
    else:
        opening = ellipse_d(yy, xx, head_cy + 18, cx, 68, 52)
        open_a = soft_mask(opening, 0.07)
        canvas = canvas * (1 - open_a[..., None] * 0.82) + np.array([0.24, 0.11, 0.13]) * (open_a[..., None] * 0.82)
        rim = np.clip((opening - 0.86) / 0.18, 0, 1) * np.clip((1.14 - opening) / 0.18, 0, 1)
        canvas = canvas * (1 - rim[..., None] * 0.78) + np.array([0.68, 0.30, 0.34]) * (rim[..., None] * 0.78)

    # Anus, small, pouting, in the cleft, 4 cm below the fourchette.
    ad = ellipse_d(yy, xx, anus_y, cx, 15, 12)
    anus_a = soft_mask(ad, 0.12)
    pout = ellipse_d(yy, xx, anus_y, cx, 23, 19)
    pout_r = np.clip((pout - 0.55) / 0.28, 0, 1) * np.clip((1.14 - pout) / 0.28, 0, 1)
    canvas = canvas * (1 - pout_r[..., None] * 0.68) + np.array([0.46, 0.24, 0.22]) * (pout_r[..., None] * 0.68)
    canvas = canvas * (1 - anus_a[..., None]) + np.array([0.26, 0.11, 0.10]) * anus_a[..., None]

    if mode in ("liquor", "separation"):
        pad = material(np.array([0.93, 0.91, 0.87]), m.wall_grain, xx / 300, (yy - 620) / 200, 0.6)
        pad_d = ellipse_d(yy, xx, 758, cx + 36, 88, 255)
        pad_a = soft_mask(pad_d, 0.055) * np.clip((yy - 640) / 28.0, 0, 1)
        canvas = canvas * (1 - pad_a[..., None] * 0.95) + pad * (pad_a[..., None] * 0.95)
        wet = blob(yy, xx, 738, cx + 8, 48, 136) * pad_a
        liquor = np.array([0.78, 0.74, 0.60], dtype=np.float32)
        canvas = canvas * (1 - 0.42 * wet[..., None]) + liquor * (0.42 * wet[..., None])
        gloss = blob(yy, xx, 722, cx - 18, 16, 58) * pad_a
        canvas = np.clip(canvas + gloss[..., None] * 0.16, 0, 1)

    if mode == "separation":
        # Lengthening cord hanging from the introitus; a modest gush on the pad.
        for t in np.linspace(0, 1, 60):
            px = cx + 10 * math.sin(t * 5.5)
            py = head_cy + 20 + t * 300
            d = np.sqrt((xx - px) ** 2 + (yy - py) ** 2)
            a = np.clip((13 - d) / 2.6, 0, 1) * np.clip((700 - py) / 30.0 + 1, 0, 1)
            col = np.array([0.74, 0.81, 0.78], dtype=np.float32)
            # Vessel hint
            if 4 < d.min() or True:
                canvas = canvas * (1 - a[..., None] * 0.9) + col * (a[..., None] * 0.9)
        gush = blob(yy, xx, 720, 610, 38, 88)
        canvas = canvas * (1 - 0.42 * gush[..., None]) + np.array([0.52, 0.12, 0.14]) * (0.42 * gush[..., None])

    return np.clip(canvas, 0, 1)


def add_side_gloves(base: np.ndarray, m: Mats) -> np.ndarray:
    """Paint simple ivory gloves at the lower corners, not covering the signs."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    canvas = base.copy()

    def hand(cx, cy, ang, flip=1.0):
        ryy, rxx = rot(yy, xx, cy, cx, ang)
        # Palm
        d = ellipse_d(ryy, rxx, cy, cx, 90, 60)
        # Fingers as four small capsules pointing inward.
        for i, off in enumerate((-36, -12, 12, 36)):
            fy, fx = rot(yy, xx, cy - 70, cx + off * flip, ang - 0.05 * i * flip)
            d = smin(d, ellipse_d(fy, fx, cy - 70, cx + off * flip, 55, 16), 0.08)
        a = soft_mask(d, 0.05)
        # Stay off the midline anatomy.
        a = a * (np.abs(xx - W / 2) > 210)
        a = a * (yy > 500)
        col = material(m.glove_mean, m.glove_grain, xx / 180, yy / 180, 0.8)
        sh = shade((yy - cy) / 80.0, (xx - cx) / 60.0)[..., None]
        col = col * (0.7 + 0.35 * sh)
        return a, col

    for cx, cy, ang, flip in ((130, 680, 0.35, 1), (1020, 680, -0.35, -1)):
        a, col = hand(cx, cy, ang, flip)
        canvas = canvas * (1 - a[..., None] * 0.92) + col * (a[..., None] * 0.92)
    return canvas


def paint_newborn(w=860, h=540, pose: str = "lie") -> Image.Image:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # Scale: 7.8 px/cm. Head height 12.5 cm = 97.5 px. Flexed visible ~ head/0.33 ≈ 295 px.
    if pose == "lie":
        hx, hy, hrx, hry = 230.0, 250.0, 74.0, 98.0
        # Trunk centre to the right of a short neck.
        tx, ty, trx, try_ = 400.0, 268.0, 125.0, 72.0
        hipx, hipy = 545.0, 295.0
    elif pose == "show":
        hx, hy, hrx, hry = 430.0, 175.0, 80.0, 104.0
        tx, ty, trx, try_ = 430.0, 330.0, 95.0, 112.0
        hipx, hipy = 430.0, 455.0
    else:
        hx, hy, hrx, hry = 430.0, 165.0, 82.0, 106.0
        tx, ty, trx, try_ = 430.0, 335.0, 92.0, 118.0
        hipx, hipy = 430.0, 460.0

    def ell(cy, cx, ry, rx, ang=0.0):
        ryy, rxx = rot(yy, xx, cy, cx, ang)
        return ellipse_d(ryy, rxx, cy, cx, ry, rx)

    parts = [
        ell(hy, hx, hry, hrx),
        ell((hy + hry * 0.75 + ty - try_ * 0.6) / 2, (hx * 0.45 + tx * 0.55) if pose == "lie" else hx, 24, 30),
        ell(ty, tx, try_, trx),
    ]
    if pose == "lie":
        parts += [
            ell(ty + 18, tx - 95, 22, 52, 0.75),
            ell(ty + 28, tx + 15, 20, 56, -0.65),
            ell(hipy + 8, hipx, 40, 48),
            ell(hipy + 40, hipx + 36, 26, 58, 0.95),
            ell(hipy + 40, hipx - 28, 28, 60, -0.9),
            ell(hipy + 78, hipx + 18, 14, 26, 0.2),
            ell(hipy + 78, hipx - 55, 14, 28, -0.15),
        ]
    elif pose == "show":
        parts += [
            ell(ty + 16, tx - 95, 22, 52, 0.9),
            ell(ty + 16, tx + 95, 22, 52, -0.9),
            ell(hipy + 8, hipx, 36, 50),
            ell(hipy + 42, hipx - 52, 26, 58, 1.05),
            ell(hipy + 42, hipx + 52, 26, 58, -1.05),
        ]
    else:
        parts += [
            ell(ty + 16, tx - 88, 24, 50, -0.7),
            ell(ty + 16, tx + 88, 24, 50, 0.7),
            ell(hipy - 16, hipx - 32, 34, 38),
            ell(hipy - 16, hipx + 32, 34, 38),
            ell(hipy + 42, hipx - 55, 26, 58, 1.0),
            ell(hipy + 42, hipx + 55, 26, 58, -1.0),
        ]
    d = parts[0]
    for p_ in parts[1:]:
        d = np.minimum(d, p_)

    alpha = soft_mask(d, 0.045)
    # Approximate normals from the SDF gradient.
    gy, gx = np.gradient(d)
    nlen = np.sqrt(gy * gy + gx * gx) + 1e-6
    sh = shade(gy / nlen, gx / nlen, ambient=0.62, gain=0.42)[..., None]
    skin = np.array([0.90, 0.70, 0.60], dtype=np.float32)
    col = skin * (0.55 + 0.55 * sh)
    # Mottling
    mot = 0.5 + 0.5 * np.sin(xx / 17.0 + yy / 23.0) * np.sin(xx / 29.0)
    col = col * (1 - 0.08 * mot[..., None]) + np.array([0.78, 0.48, 0.46]) * (0.08 * mot[..., None])
    arr = np.zeros((h, w, 4), dtype=np.float32)
    arr[:, :, :3] = col
    arr[:, :, 3] = alpha

    # Hair on the upper scalp.
    hd = ell(hy, hx, hry, hrx)
    hair_m = soft_mask(hd, 0.05) * np.clip((hy + 8 - yy) / (hry * 0.9), 0, 1)
    hair_col = np.array([0.10, 0.06, 0.05], dtype=np.float32)
    arr[:, :, :3] = arr[:, :, :3] * (1 - hair_m[..., None] * 0.92) + hair_col * (hair_m[..., None] * 0.92)
    spec = blob(yy, xx, hy - 28, hx - 16, 18, 22) * hair_m
    arr[:, :, :3] = np.clip(arr[:, :, :3] + spec[..., None] * 0.16, 0, 1)

    if pose != "skin":
        # Closed puffy lids and a crying mouth — a just-born face, not a smile.
        for sign in (-1.0, 1.0):
            ed = ellipse_d(yy, xx, hy + 10, hx + sign * 22, 5, 11)
            ea = soft_mask(ed, 0.18) * soft_mask(hd, 0.1)
            arr[:, :, :3] = arr[:, :, :3] * (1 - ea[..., None] * 0.5) + np.array([0.38, 0.22, 0.20]) * (ea[..., None] * 0.5)
        md = ellipse_d(yy, xx, hy + 44, hx + (10 if pose == "lie" else 0), 15, 17)
        ma = soft_mask(md, 0.12) * soft_mask(hd, 0.1)
        arr[:, :, :3] = arr[:, :, :3] * (1 - ma[..., None]) + np.array([0.46, 0.16, 0.18]) * ma[..., None]
        td = ellipse_d(yy, xx, hy + 48, hx + (10 if pose == "lie" else 0), 6, 8)
        ta = soft_mask(td, 0.2) * ma
        arr[:, :, :3] = arr[:, :, :3] * (1 - ta[..., None] * 0.75) + np.array([0.72, 0.34, 0.36]) * (ta[..., None] * 0.75)

    # Vernix flecks in creases
    vern = (RNG.random((h, w)) > 0.987).astype(np.float32)
    vern = np.array(Image.fromarray((vern * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)), dtype=np.float32) / 255.0
    vern = vern * alpha
    arr[:, :, :3] = np.clip(arr[:, :, :3] + vern[..., None] * np.array([0.32, 0.30, 0.25]), 0, 1)

    if pose == "lie":
        # Thick cord from the umbilicus, one continuous tube (not a chain of discs).
        ux, uy = tx + 8, ty + 12
        # Closest distance to a slightly sagging segment.
        x1, y1 = ux + 200, uy + 70
        vx, vy = x1 - ux, y1 - uy
        t = np.clip(((xx - ux) * vx + (yy - uy) * vy) / (vx * vx + vy * vy), 0, 1)
        px, py = ux + t * vx, uy + t * vy + 16 * np.sin(t * math.pi)
        dist = np.sqrt((xx - px) ** 2 + (yy - py) ** 2)
        ca = np.clip((12.5 - dist) / 2.2, 0, 1)
        jelly = np.array([0.72, 0.80, 0.76], dtype=np.float32) * (0.7 + 0.3 * (1 - (dist / 13) ** 2)[..., None])
        stripe = np.exp(-((dist - 0) ** 2) / 20) * np.exp(-(((yy - py) + 3) / 5) ** 2)
        jelly = jelly * (1 - 0.35 * stripe[..., None]) + np.array([0.48, 0.16, 0.26]) * (0.35 * stripe[..., None])
        # Paint cord on top where it is in front of the body, allow alpha.
        new_a = np.clip(arr[:, :, 3] + ca * (1 - arr[:, :, 3]), 0, 1)
        rgb = arr[:, :, :3] * (1 - ca[..., None]) + jelly * ca[..., None]
        arr[:, :, :3] = rgb
        arr[:, :, 3] = new_a

    arr[:, :, :3] = np.clip(arr[:, :, :3] + RNG.normal(0, 0.01, arr[:, :, :3].shape).astype(np.float32) * arr[:, :, 3:4], 0, 1)
    arr[:, :, :3] *= arr[:, :, 3:4]
    return Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")


def paint_clamp(m: Mats) -> Image.Image:
    w, h = 1920, 960
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    umb_x, cord_y, px_cm = 384.0, 496.0, 160.0

    wall = material(m.wall_mean, m.wall_grain, xx / 400, yy / 280, 0.7)
    drape = material(m.towel_mean, m.towel_grain, xx / 280, yy / 220, 0.8)
    # Soft split: cream left (abdomen side), teal right.
    split = np.clip((xx - 700) / 400.0, 0, 1)[..., None]
    canvas = wall * (1 - 0.35 * split) + drape * (0.55 * split) * 0 + wall * (1 - split * 0.15) + drape * (split * 0.35)

    # Soft abdomen dome on the left, umbilicus at the marked x.
    abd = ellipse_d(yy, xx, 520, 250, 300, 300)
    abd_a = soft_mask(abd, 0.04)
    ny, nx = (yy - 520) / 300.0, (xx - 250) / 300.0
    skin = np.array([0.90, 0.70, 0.60], dtype=np.float32) * (0.5 + 0.55 * shade(ny, nx)[..., None])
    # Fine brush tooth only, scaled so it cannot tile as a patch.
    skin = np.clip(skin + RNG.normal(0, 0.015, skin.shape).astype(np.float32), 0, 1)
    canvas = canvas * (1 - abd_a[..., None]) + np.clip(skin, 0, 1) * abd_a[..., None]

    # Umbilicus
    base = blob(yy, xx, cord_y, umb_x, 26, 30)
    canvas = canvas * (1 - 0.55 * base[..., None]) + np.array([0.50, 0.28, 0.26]) * (0.55 * base[..., None])

    half = 56.0  # visual thickness compromise
    sag = 5 * np.sin((xx - umb_x) / 240.0)
    cy = cord_y + sag
    dist = np.abs(yy - cy)
    in_x = (xx >= umb_x) & (xx <= w - 48)
    cord_a = np.clip((half + 2 - dist) / 3.0, 0, 1) * in_x
    prof = np.clip(1 - (dist / (half + 1)) ** 2, 0, 1)
    jelly = np.array([0.76, 0.84, 0.82], dtype=np.float32) * (0.62 + 0.42 * prof[..., None])
    stripe = np.exp(-((yy - (cy - 8)) / 9.0) ** 2) * in_x * 0.5
    jelly = jelly * (1 - stripe[..., None] * 0.45) + np.array([0.50, 0.18, 0.28]) * (stripe[..., None] * 0.45)
    hi = np.exp(-((yy - (cy - 22)) / 7.0) ** 2) * in_x * 0.32
    jelly = np.clip(jelly + hi[..., None] * 0.18, 0, 1)
    canvas = canvas * (1 - cord_a[..., None]) + jelly * cord_a[..., None]

    canvas = finish(np.clip(canvas, 0, 1), m.wall_grain)
    im = to_img(canvas)
    draw = ImageDraw.Draw(im)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 28)
        font_s = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)
    except OSError:
        font = font_s = ImageFont.load_default()
    ruler_y0, ruler_y1 = 630, 720
    # Ruler plate
    draw.rectangle([umb_x - 12, ruler_y0, umb_x + 9.6 * px_cm, ruler_y1], fill=(245, 238, 214))
    for cm in range(0, 10):
        x = umb_x + cm * px_cm
        long = cm % 5 == 0
        color = (20, 90, 70) if cm in (0, 5) else (40, 40, 36)
        draw.line([(x, ruler_y0 + 8), (x, ruler_y1 - 8)], fill=color, width=3 if long else 2)
        if long:
            label = "umbilicus" if cm == 0 else f"{cm} cm"
            draw.text((x + 6, ruler_y0 + 40), label, fill=color, font=font_s)
    x25 = umb_x + 2.5 * px_cm
    draw.line([(x25, 430), (x25, ruler_y1)], fill=(16, 100, 75), width=2)
    draw.text((x25 + 10, 398), "2.5 cm  ·  clamp from here, or further along", fill=(16, 80, 60), font=font)
    draw.text((48, 36), "Clamp on the baby’s side of the cord", fill=(40, 44, 48), font=font)
    return im


def paint_vessels(m: Mats) -> Image.Image:
    w, h = W, H
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    canvas = material(m.towel_mean, m.towel_grain, xx / 260, yy / 220, 0.9)
    canvas = canvas * 0.85 + m.wall_mean * 0.15

    cx, cy, r = 576, 430, 210
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    face = soft_mask(d, 0.03)
    jelly = np.array([0.85, 0.88, 0.84], dtype=np.float32)
    # Subtle jelly mottling, procedural.
    mot = 0.5 + 0.5 * np.sin(xx / 22.0) * np.sin(yy / 19.0)
    col = jelly * (0.88 + 0.12 * mot[..., None]) * (0.9 + 0.1 * (1 - d)[..., None])
    canvas = canvas * (1 - face[..., None]) + col * face[..., None]
    rim = np.clip((d - 0.88) / 0.1, 0, 1) * np.clip((1.05 - d) / 0.1, 0, 1)
    canvas = canvas * (1 - rim[..., None] * 0.45) + np.array([0.68, 0.58, 0.54]) * (rim[..., None] * 0.45)

    def vessel(vx, vy, rx, ry, color):
        nonlocal canvas
        vd = ellipse_d(yy, xx, vy, vx, ry, rx)
        a = soft_mask(vd, 0.08) * face
        lum = 0.72 + 0.28 * np.clip(1 - vd, 0, 1)
        canvas = canvas * (1 - a[..., None]) + (np.array(color) * lum[..., None]) * a[..., None]
        # Lumen highlight
        hi = ellipse_d(yy, xx, vy - ry * 0.2, vx - rx * 0.15, ry * 0.35, rx * 0.35)
        ha = soft_mask(hi, 0.2) * a
        canvas = canvas + ha[..., None] * 0.08

    vessel(cx - 18, cy - 28, 50, 44, (0.46, 0.12, 0.18))
    vessel(cx + 72, cy + 42, 24, 22, (0.54, 0.15, 0.20))
    vessel(cx - 82, cy + 56, 22, 20, (0.52, 0.14, 0.20))
    return to_img(finish(np.clip(canvas, 0, 1), m.towel_grain))


def paint_placenta(m: Mats) -> Image.Image:
    w, h = W, H
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    canvas = material(m.wall_mean, m.wall_grain, xx / 300, yy / 240, 0.8)
    # Steel tray hint
    tray = ellipse_d(yy, xx, 500, 576, 340, 400)
    tray_a = soft_mask(tray, 0.03) * np.clip((1.2 - tray) / 0.6, 0, 1)
    steel = np.array([0.72, 0.74, 0.75], dtype=np.float32)
    canvas = canvas * (1 - tray_a[..., None] * 0.7) + steel * (tray_a[..., None] * 0.7)

    bag_d = ellipse_d(yy, xx, 430, 576, 295, 250)
    bag_a = soft_mask(bag_d, 0.04)
    bag = np.array([0.80, 0.87, 0.89], dtype=np.float32)
    canvas = canvas * (1 - bag_a[..., None] * 0.32) + bag * (bag_a[..., None] * 0.32)

    pd = ellipse_d(yy, xx, 445, 560, 175, 198)
    pa = soft_mask(pd, 0.05) * bag_a
    # Cotyledons: many soft lobes, not a regular sine grid.
    mot = np.zeros((h, w), dtype=np.float32)
    for i, (lx, ly, s) in enumerate([(0, 0, 1), (40, -30, 0.8), (-50, 20, 0.85), (30, 50, 0.7), (-40, -40, 0.75), (70, 10, 0.65), (-20, 60, 0.7)]):
        mot = np.maximum(mot, blob(yy, xx, 445 + ly, 560 + lx, 55 * s, 60 * s))
    red = np.array([0.52, 0.14, 0.14], dtype=np.float32) * (0.7 + 0.4 * mot[..., None])
    canvas = canvas * (1 - pa[..., None] * 0.92) + np.clip(red, 0, 1) * (pa[..., None] * 0.92)
    mem = np.clip((pd - 0.7) / 0.25, 0, 1) * np.clip((1.05 - pd) / 0.2, 0, 1) * bag_a
    canvas = canvas * (1 - mem[..., None] * 0.5) + np.array([0.80, 0.60, 0.58]) * (mem[..., None] * 0.5)
    # Cord insertion and a short stump
    ins = blob(yy, xx, 400, 540, 22, 22)
    canvas = canvas * (1 - 0.5 * ins[..., None]) + np.array([0.55, 0.32, 0.32]) * (0.5 * ins[..., None])
    x0, y0, x1, y1 = 540, 400, 620, 300
    vx, vy = x1 - x0, y1 - y0
    t = np.clip(((xx - x0) * vx + (yy - y0) * vy) / (vx * vx + vy * vy), 0, 1)
    px, py = x0 + t * vx, y0 + t * vy
    dist = np.sqrt((xx - px) ** 2 + (yy - py) ** 2)
    ca = np.clip((11 - dist) / 2.2, 0, 1) * bag_a
    canvas = canvas * (1 - ca[..., None] * 0.85) + np.array([0.74, 0.80, 0.78]) * (ca[..., None] * 0.85)
    # Bag zip / label rectangle, unreadable.
    return to_img(finish(np.clip(canvas, 0, 1), m.wall_grain))


def composite_birth(m: Mats, look: np.ndarray, baby_lie: Image.Image, baby_show: Image.Image, baby_skin: Image.Image) -> None:
    ask = load("ask.jpg")
    palpate = load("drug-palpate.jpg")

    # Time: look plate + the clock from Ask, framed so it is an obvious target.
    clock = ask.crop((430, 40, 620, 230)).resize((210, 210), Image.Resampling.LANCZOS)
    time_im = to_img(look).copy()
    frame = Image.new("RGB", (230, 230), (236, 230, 214))
    time_im.paste(frame, (18, 18))
    time_im.paste(clock, (28, 28))
    time_im.save(OUT / "birth-time.jpg", quality=92)

    # Baby on the abdomen (neck check). Use the palpation plate as the bed.
    belly = palpate.copy().resize((W, H), Image.Resampling.LANCZOS).convert("RGBA")
    lie = baby_lie.resize((820, 520), Image.Resampling.LANCZOS)
    belly.paste(lie, (180, 200), lie)
    belly.convert("RGB").save(OUT / "birth-baby.jpg", quality=92)

    # Shown to the mother: Ask bedside, baby in the foreground, in scale.
    show = ask.copy().convert("RGBA")
    sh = baby_show.resize((480, 580), Image.Resampling.LANCZOS)
    show.paste(sh, (80, 280), sh)
    show.convert("RGB").save(OUT / "birth-show.jpg", quality=92)

    # Skin: baby back on a painted drape, no marks.
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    drape = material(m.towel_mean, m.towel_grain, xx / 240, yy / 200, 0.9)
    canvas = to_img(finish(drape, m.towel_grain)).convert("RGBA")
    sk = baby_skin.resize((680, 760), Image.Resampling.LANCZOS)
    canvas.paste(sk, (236, 50), sk)
    canvas.convert("RGB").save(OUT / "birth-skin.jpg", quality=92)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    m = Mats()
    print("skin mean", m.skin_mean, "towel", m.towel_mean, "drape", m.drape_mean, "glove", m.glove_mean)

    print("look…")
    look = paint_look(m, "crowning")
    # Gloves omitted: they read as pasted blobs and hid the perineum.
    look = finish(look, m.skin_grain)
    to_img(look).save(OUT / "look.jpg", quality=92)

    print("liquor…")
    liquor = finish(paint_look(m, "liquor"), m.skin_grain)
    to_img(liquor).save(OUT / "birth-liquor.jpg", quality=92)

    print("separation…")
    sep = finish(paint_look(m, "separation"), m.skin_grain)
    to_img(sep).save(OUT / "separation.jpg", quality=92)

    print("newborn…")
    baby_lie = paint_newborn(pose="lie")
    baby_show = paint_newborn(pose="show")
    baby_skin = paint_newborn(pose="skin")
    baby_lie.save(OUT / "baby-lie.png")
    baby_show.save(OUT / "baby-show.png")
    baby_skin.save(OUT / "baby-skin.png")

    print("birth…")
    composite_birth(m, look, baby_lie, baby_show, baby_skin)

    print("clamp…")
    paint_clamp(m).save(OUT / "clamp.jpg", quality=92)

    print("vessels…")
    paint_vessels(m).save(OUT / "vessels.jpg", quality=92)

    print("placenta…")
    paint_placenta(m).save(OUT / "placenta.jpg", quality=92)
    print("done")


if __name__ == "__main__":
    main()
