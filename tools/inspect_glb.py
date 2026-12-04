import bpy, os, json

SRC = r'F:\AAGPT\chat\myselfWeb\assets\weizhen-hunyuan-2m.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

info = {'objects': [], 'materials': [], 'images': []}
meshes = 0
tris = 0
for ob in bpy.context.scene.objects:
    if ob.type == 'MESH':
        meshes += 1
        tris += len(ob.data.polygons)
        bb = [ob.matrix_world @ __import__('mathutils').Vector(c) for c in ob.bound_box]
        xs = [v.x for v in bb]; ys = [v.y for v in bb]; zs = [v.z for v in bb]
        info['objects'].append({
            'name': ob.name, 'verts': len(ob.data.vertices), 'faces': len(ob.data.polygons),
            'bbox': [round(min(xs), 3), round(min(ys), 3), round(min(zs), 3), round(max(xs), 3), round(max(ys), 3), round(max(zs), 3)]
        })
for m in bpy.data.materials:
    info['materials'].append(m.name)
for im in bpy.data.images:
    info['images'].append({'name': im.name, 'size': list(im.size)})

info['mesh_count'] = meshes
info['total_faces'] = tris
print('INFO_JSON_START')
print(json.dumps(info, ensure_ascii=False, indent=1))
print('INFO_JSON_END')
