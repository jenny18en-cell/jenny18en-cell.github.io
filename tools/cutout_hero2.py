"""去掉抠图残留的地面阴影（靴子下方那层灰）。"""
import cv2
import numpy as np
from PIL import Image

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = ROOT + r'\assets\avatar-hero.webp'
PREVIEW = r'C:\Users\韦祯\Downloads\cutout-new2.png'

im = cv2.imread(SRC, cv2.IMREAD_UNCHANGED)  # BGRA
h, w = im.shape[:2]
bgr = im[:, :, :3]
alpha = im[:, :, 3]

hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
sat = hsv[:, :, 1].astype(np.int16)
val = hsv[:, :, 2].astype(np.int16)

# 底部 22% 区域：低饱和、亮度在 180~232 的灰 → 判为阴影
y_start = int(h * 0.78)
region = np.zeros((h, w), bool)
region[y_start:, :] = True
shadow = region & (sat < 14) & (val > 178) & (val < 233)

alpha = alpha.copy()
alpha[shadow] = 0
# 轻轻收一下边缘
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)

out = np.dstack([bgr, alpha])
img = Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGRA2RGBA))
img.save(SRC, format='WEBP', quality=88, method=6)
img.save(PREVIEW)
print('shadow removed px:', int(shadow.sum()), 'size', img.size)
