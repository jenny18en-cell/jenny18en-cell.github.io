"""从原始 68MB 模型里取出 4K 基础色贴图，锐化后压成 3K，供绑骨导出时使用。"""
import io
import json
import struct
import os
from PIL import Image, ImageFilter

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = os.path.join(ROOT, 'assets', 'weizhen-hunyuan-v2.glb')
OUT = os.path.join(ROOT, 'tools', '_basecolor_3k.jpg')

d = open(SRC, 'rb').read()
clen, ctype = struct.unpack('<II', d[12:20])
j = json.loads(d[20:20 + clen].decode('utf-8'))
bin_off = 20 + clen + 8

# 找 base color：材质里 pbrMetallicRoughness.baseColorTexture
tex_index = None
for m in j.get('materials', []):
    pbr = m.get('pbrMetallicRoughness', {})
    if 'baseColorTexture' in pbr:
        tex_index = pbr['baseColorTexture']['index']
        break
if tex_index is None:
    raise SystemExit('no baseColorTexture')

image_index = j['textures'][tex_index]['source']
img_def = j['images'][image_index]
bv = j['bufferViews'][img_def['bufferView']]
start = bin_off + bv.get('byteOffset', 0)
data = d[start:start + bv['byteLength']]
im = Image.open(io.BytesIO(data)).convert('RGB')
print('source texture', im.size, img_def.get('mimeType'), round(len(data) / 1024), 'KB')

# 3K + 锐化
target = 3072
im = im.resize((target, target), Image.LANCZOS)
im = im.filter(ImageFilter.UnsharpMask(radius=1.3, percent=115, threshold=2))
im.save(OUT, format='JPEG', quality=93, optimize=True, subsampling=0)
print('saved', OUT, im.size, round(os.path.getsize(OUT) / 1024), 'KB')
