import io
import json
import os
import struct
from PIL import Image, ImageFilter

ROOT = r'F:\AAGPT\chat\myselfWeb'
d = open(os.path.join(ROOT, 'assets', 'weizhen-hunyuan-v2.glb'), 'rb').read()
clen, _ = struct.unpack('<II', d[12:20])
j = json.loads(d[20:20 + clen].decode('utf-8'))
bo = 20 + clen + 8
ti = None
for m in j.get('materials', []):
    pbr = m.get('pbrMetallicRoughness', {})
    if 'baseColorTexture' in pbr:
        ti = pbr['baseColorTexture']['index']
        break
bv = j['bufferViews'][j['images'][j['textures'][ti]['source']]['bufferView']]
src = d[bo + bv.get('byteOffset', 0): bo + bv.get('byteOffset', 0) + bv['byteLength']]
im = Image.open(io.BytesIO(src)).convert('RGB')

out = os.path.join(ROOT, 'tools', '_basecolor_3k.jpg')
im = im.resize((2560, 2560), Image.LANCZOS)
im = im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=70, threshold=3))
im.save(out, format='JPEG', quality=92, optimize=True, subsampling=2)
print('texture', im.size, round(os.path.getsize(out) / 1024), 'KB')
