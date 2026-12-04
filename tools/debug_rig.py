import bpy, os
from mathutils import Vector

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = os.path.join(ROOT, 'assets', 'weizhen-hunyuan-2m.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
mesh_obj = next(o for o in bpy.context.scene.objects if o.type == 'MESH')

mod = mesh_obj.modifiers.new('dec', 'DECIMATE')
mod.ratio = 60000 / len(mesh_obj.data.polygons)
bpy.context.view_layer.objects.active = mesh_obj
bpy.ops.object.modifier_apply(modifier=mod.name)
print('faces after decimate', len(mesh_obj.data.polygons))

bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
arm_obj = bpy.context.object
arm_obj.name = 'rig'
eb = arm_obj.data.edit_bones
for b in list(eb):
    eb.remove(b)
def bone(name, head, tail, parent=None, connect=False):
    b = eb.new(name); b.head = Vector(head); b.tail = Vector(tail)
    if parent:
        b.parent = eb[parent]; b.use_connect = connect
bone('root', (0,0,0), (0,0,0.12))
bone('hips', (0,0,0.42), (0,0,0.55), 'root')
bone('spine', (0,0,0.55), (0,0,0.66), 'hips', True)
bone('chest', (0,0,0.66), (0,0,0.75), 'spine', True)
bone('neck', (0,0,0.75), (0,0,0.80), 'chest', True)
bone('head', (0,0,0.80), (0,0,1.10), 'neck', True)
bone('arm.upper.L', (0.105,0,0.72), (0.175,0,0.57), 'chest')
bone('arm.lower.L', (0.175,0,0.57), (0.215,0,0.44), 'arm.upper.L', True)
bone('hand.L', (0.215,0,0.44), (0.225,0,0.39), 'arm.lower.L', True)
bone('arm.upper.R', (-0.105,0,0.72), (-0.175,0,0.57), 'chest')
bone('arm.lower.R', (-0.175,0,0.57), (-0.215,0,0.44), 'arm.upper.R', True)
bone('hand.R', (-0.215,0,0.44), (-0.225,0,0.39), 'arm.lower.R', True)
bone('leg.L', (0.07,0,0.42), (0.07,0,0.22), 'hips')
bone('foot.L', (0.07,0,0.22), (0.07,-0.08,0.04), 'leg.L', True)
bone('leg.R', (-0.07,0,0.42), (-0.07,0,0.22), 'hips')
bone('foot.R', (-0.07,0,0.22), (-0.07,-0.08,0.04), 'leg.R', True)
bpy.ops.object.mode_set(mode='OBJECT')

bpy.ops.object.select_all(action='DESELECT')
mesh_obj.select_set(True)
arm_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj
res = bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('parent_set', res)
print('parent', mesh_obj.parent.name if mesh_obj.parent else None, 'parent_type', mesh_obj.parent_type)
print('modifiers', [(m.name, m.type, getattr(m, 'object', None).name if getattr(m, 'object', None) else None) for m in mesh_obj.modifiers])
print('vertex_groups', len(mesh_obj.vertex_groups), [g.name for g in mesh_obj.vertex_groups][:20])
# 检查有多少顶点有组
counts = sum(1 for v in mesh_obj.data.vertices if len(v.groups) > 0)
print('verts with weights', counts, '/', len(mesh_obj.data.vertices))
print('armature object type', arm_obj.type, 'bones', len(arm_obj.data.bones))
