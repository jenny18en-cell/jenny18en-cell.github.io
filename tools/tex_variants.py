"""生成不同尺寸/质量的锐化贴图，比较体积，挑一个。"""
import io
import json
import os
import struct
from PIL import Image, ImageFilter

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = os.path.join(ROOT, 'assets', 'weizhen-hunyuan-v2.glb')

d = open(SRC, 'rb').read()
clen, _ = struct.unpack('<II', d[12:20])
j = json.loads(d[20:20 + clen].decode('utf-8'))
bin_off = 20 + clen + 8
tex_index = None
for m in j.get('materials', []):
    pbr = m.get('pbrMetallicRoughness', {})
    if 'baseColorTexture' in pbr:
        tex_index = pbr['baseColorTexture']['index']
        break
bv = j['bufferViews'][j['images'][j['textures'][tex_index]['source']]['bufferView']]
src = d[bin_off + bv.get('byteOffset', 0): bin_off + bv.get('byteOffset', 0) + bv['byteLength']]
base = Image.open(io.BytesIO(src)).convert('RGB')

variants = [
    ('2k_q95', 2048, 95, 0),
    ('25k_q92', 2560, 92, 0),
    ('3k_q88', 3072, 88, 2),
]
for name, size, q, subs in variants:
    im = base.resize((size, size), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=110, threshold=2))
    out = os.path.join(ROOT, 'tools', '_tex_%s.jpg' % name)
    im.save(out, format='JPEG', quality=q, optimize=True, subsampling=subs)
    print(name, round(os.path.getsize(out) / 1024), 'KB')
