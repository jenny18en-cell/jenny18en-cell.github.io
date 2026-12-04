import bpy
from collections import Counter

SRC = r'F:\AAGPT\chat\myselfWeb\assets\weizhen-bone.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
mesh = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
idx_to_name = {g.index: g.name for g in mesh.vertex_groups}
counts = Counter()
for v in mesh.data.vertices:
    for g in v.groups:
        if g.weight > 0.2:
            counts[idx_to_name[g.group]] += 1
print('WEIGHT_COUNTS', dict(counts))
print('total verts', len(mesh.data.vertices))
