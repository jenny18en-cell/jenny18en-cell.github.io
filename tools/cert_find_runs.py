from PIL import Image
import numpy as np

SRC = r'F:\AAGPT\chat\myselfWeb\assets\certs\wowland-award-g07.jpg'
im = Image.open(SRC).convert('RGB')
a = np.array(im)
h, w = a.shape[:2]

# 名字行所在高度带（用前面裁切结果换算：crop y 55~105 → 695~745）
y0, y1 = 680, 760
band = a[y0:y1]
gray = band.mean(axis=2)
dark = gray < 110

cols = dark.any(axis=0)
runs = []
start = None
for x in range(w):
    if cols[x] and start is None:
        start = x
    elif not cols[x] and start is not None:
        runs.append((start, x - 1))
        start = None
if start is not None:
    runs.append((start, w - 1))

# 合并间距 < 4px 的碎段
merged = []
for r in runs:
    if merged and r[0] - merged[-1][1] <= 4:
        merged[-1] = (merged[-1][0], r[1])
    else:
        merged.append(r)

print('text runs (x0,x1,width):')
for r in merged:
    print(r, r[1] - r[0] + 1)
