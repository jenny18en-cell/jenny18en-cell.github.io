"""把四张新截图整理成作品区素材：去浏览器边框、统一尺寸、转 jpg。"""
import os
from PIL import Image

ROOT = r'F:\AAGPT\chat\myselfWeb'
A = r'C:\Users\韦祯\AppData\Roaming\dsh-desktop\harness\attachments\v1\objects'
OUT = os.path.join(ROOT, 'assets', 'gallery')

jobs = [
    # (源文件, 输出名, 顶部裁掉像素, 最大宽)
    (os.path.join(A, '30', '30794361d40f59463428d76698881af9ab10d642fa21282f41ce6670a42cf770'), 'haohao-poster.jpg', 0, 900),
    (os.path.join(A, '6a', '6abc3ac0daa18811d525e9f413a6235e840f1b0b3d6f63a33199c5920546786d'), 'game-ice-level.jpg', 0, 700),
    (os.path.join(A, 'ca', 'cac110a8e399a30994872ab474b30ad2c3aaef3174fa1e756b63c1a3e321c552'), 'workbench-home.jpg', 18, 1200),
    (os.path.join(A, '58', '58da04a4b5beb2f106a626b1f65007cc8b7b3500a8cd101911c420416c9e2672'), 'workbench-story.jpg', 18, 1200),
]

for src, name, crop_top, max_w in jobs:
    if not os.path.exists(src):
        print('MISSING', src)
        continue
    im = Image.open(src).convert('RGB')
    if crop_top:
        im = im.crop((0, crop_top, im.width, im.height))
    if im.width > max_w:
        im = im.resize((max_w, int(round(im.height * max_w / im.width))), Image.LANCZOS)
    out = os.path.join(OUT, name)
    im.save(out, quality=87, optimize=True)
    print('saved', name, im.size, round(os.path.getsize(out) / 1024), 'KB')
