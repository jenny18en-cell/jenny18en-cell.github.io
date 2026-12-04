"""精确去掉地面阴影：阴影偏冷（B>=R），靴子是暖白（R>B）。"""
import cv2
import numpy as np
from PIL import Image

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = ROOT + r'\assets\avatar-hero.webp'
PREVIEW = r'C:\Users\韦祯\Downloads\cutout-new3.png'

im = cv2.imread(SRC, cv2.IMREAD_UNCHANGED)
h, w = im.shape[:2]
b, g, r = im[:, :, 0].astype(np.int16), im[:, :, 1].astype(np.int16), im[:, :, 2].astype(np.int16)
alpha = im[:, :, 3].copy()

region = np.zeros((h, w), bool)
region[int(h * 0.72):, :] = True

cool = (b - r) >= 2
bright = (r > 150) & (g > 150) & (b > 150)
lowvar = (np.abs(r - g) < 10) & (np.abs(g - b) < 14)
shadow = region & cool & bright & lowvar

alpha[shadow] = 0
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)

out = np.dstack([im[:, :, 0], im[:, :, 1], im[:, :, 2], alpha])
img = Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGRA2RGBA))
img.save(SRC, format='WEBP', quality=88, method=6)
img.save(PREVIEW)
print('shadow px removed:', int(shadow.sum()))
