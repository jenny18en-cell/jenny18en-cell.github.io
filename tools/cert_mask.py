"""给「最佳方案奖」证书上除韦祯以外的队友名字打码（马赛克）。"""
from PIL import Image
import numpy as np

SRC = r'F:\AAGPT\chat\myselfWeb\assets\certs\wowland-award-g07.jpg'
OUT = SRC
PREVIEW = r'C:\Users\韦祯\Downloads\cert-masked-preview.png'

im = Image.open(SRC).convert('RGB')
a = np.array(im)

# 名字行：y 680~760；要打码的区间（不含韦祯 690~766）
mask_boxes = [
    (278, 380),    # 陈嘉贝
    (412, 517),    # 胡君豪
    (548, 653),    # 石伊宁
    (786, 927),    # 朱古诗尧
]
y0, y1 = 693, 749
BLOCK = 11

out = a.copy()
for (x0, x1) in mask_boxes:
    region = im.crop((x0, y0, x1, y1))
    small = region.resize((max(1, (x1 - x0) // BLOCK), max(1, (y1 - y0) // BLOCK)), Image.BILINEAR)
    blocky = small.resize((x1 - x0, y1 - y0), Image.NEAREST)
    out[y0:y1, x0:x1] = np.array(blocky)

Image.fromarray(out).save(OUT, quality=86, optimize=True)
Image.fromarray(out).crop((150, 640, 1050, 780)).save(PREVIEW)
print('masked. preview saved.')
