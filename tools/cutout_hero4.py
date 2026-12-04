"""末处理：保留人物 + 脚下近身接触阴影，裁掉左侧拖出来的地面投影。"""
import cv2
import numpy as np
from PIL import Image

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = ROOT + r'\docs\avatar-src\gen-08-clean.png'
OUT = ROOT + r'\assets\avatar-hero.webp'
PREVIEW = r'C:\Users\韦祯\Downloads\cutout-final.png'

bgr = cv2.imread(SRC, cv2.IMREAD_UNCHANGED)[:, :, :3]
h, w = bgr.shape[:2]
f = bgr.astype(np.float32)

border = np.concatenate([
    f[:12].reshape(-1, 3), f[-12:].reshape(-1, 3),
    f[:, :12].reshape(-1, 3), f[:, -12:].reshape(-1, 3),
])
bg = np.median(border, axis=0)
lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
bg_lab = cv2.cvtColor(np.uint8([[bg]]), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32)
dist = np.linalg.norm(lab - bg_lab, axis=2)

mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
mask[dist < 3.0] = cv2.GC_BGD
mask[dist > 14.0] = cv2.GC_FGD
sure_fg = (mask == cv2.GC_FGD).astype(np.uint8)
sure_bg = (mask == cv2.GC_BGD).astype(np.uint8)
mask[cv2.dilate(sure_fg, np.ones((9, 9), np.uint8)) > 0] = cv2.GC_PR_FGD
mask[sure_bg > 0] = cv2.GC_BGD
mask[cv2.erode(sure_fg, np.ones((5, 5), np.uint8)) > 0] = cv2.GC_FGD

bgm = np.zeros((1, 65), np.float64)
fgm = np.zeros((1, 65), np.float64)
cv2.grabCut(bgr, mask, None, bgm, fgm, 6, cv2.GC_INIT_WITH_MASK)
fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))

n, labels, stats, _ = cv2.connectedComponentsWithStats((fg > 0).astype(np.uint8), connectivity=8)
if n > 1:
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    fg = np.where(labels == keep, 255, 0).astype(np.uint8)

inv = (fg == 0).astype(np.uint8)
n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
holes = np.zeros_like(fg)
for i in range(1, n2):
    if st2[i, cv2.CC_STAT_AREA] < 8000:
        holes[lab2 == i] = 255
fg[holes > 0] = 255
fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))

alpha = cv2.GaussianBlur(fg, (5, 5), 0).astype(np.float32) / 255.0

# 裁到内容边界
ys, xs = np.where(alpha > 0.05)
y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
pad = 6
y0, x0 = max(0, y0 - pad), max(0, x0 - pad)
y1, x1 = min(h - 1, y1 + pad), min(w - 1, x1 + pad)
alpha = alpha[y0:y1 + 1, x0:x1 + 1]
bgr = bgr[y0:y1 + 1, x0:x1 + 1]
H, W = alpha.shape

# 靴子大约在画面下方 62%~x 之间；只保留中间这一列的底部，去掉左侧拖影
yy = np.broadcast_to((np.arange(H)[:, None] / H), (H, W))
xx = np.broadcast_to((np.arange(W)[None, :] / W), (H, W))
bottom = yy > 0.86
keep_x = (xx > 0.43) & (xx < 0.88)
fade = np.clip((xx - 0.41) / 0.03, 0, 1) * np.clip((0.90 - xx) / 0.03, 0, 1)
band = np.ones_like(alpha)
band[bottom] = (keep_x[bottom] * fade[bottom]).astype(np.float32)
alpha = alpha * band

rgba = np.dstack([bgr, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])
img = Image.fromarray(cv2.cvtColor(rgba, cv2.COLOR_BGRA2RGBA))

target_h = 1100
img = img.resize((int(round(img.width * target_h / img.height)), target_h), Image.LANCZOS)
img.save(OUT, format='WEBP', quality=88, method=6)
img.save(PREVIEW)
print('saved', img.size)
