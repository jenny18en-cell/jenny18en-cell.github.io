"""把 UV 图集里的黑色空隙用周围颜色补上，消除渲染黑点。"""
import cv2
import numpy as np
from PIL import Image

SRC = r'C:\Users\韦祯\Downloads\basecolor.jpg'
OUT = r'F:\AAGPT\chat\myselfWeb\tools\_basecolor_padded.jpg'

img = np.array(Image.open(SRC).convert('RGB'))
bgr = img[:, :, ::-1].copy()
mask = (bgr.max(axis=2) < 14).astype(np.uint8)
print('gutter ratio', round(float(mask.mean()), 4))
filled = cv2.inpaint(bgr, mask, 4, cv2.INPAINT_TELEA)
# 再做一次 1px 的膨胀覆盖残余边缘
k = np.ones((3, 3), np.uint8)
dil = cv2.dilate(filled, k)
m2 = (filled.max(axis=2) < 14).astype(np.uint8)
filled = np.where(m2[..., None] > 0, dil, filled)
Image.fromarray(filled[:, :, ::-1]).save(OUT, quality=92)
print('saved', OUT)
