"""试验：用 envelope 权重重新蒙皮，再渲托脸。"""
import bpy
import math
import os
from mathutils import Vector, Euler

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = os.path.join(ROOT, 'assets', 'weizhen-hunyuan-2m.glb')
TARGET_FACES = 400000

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
mesh_obj = next(o for o in bpy.context.scene.objects if o.type == 'MESH')

mod = mesh_obj.modifiers.new('dec', 'DECIMATE')
mod.ratio = TARGET_FACES / len(mesh_obj.data.polygons)
bpy.context.view_layer.objects.active = mesh_obj
bpy.ops.object.modifier_apply(modifier=mod.name)

# 骨骼
bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
arm_obj = bpy.context.object
arm_obj.name = 'rig'
eb = arm_obj.data.edit_bones
for b in list(eb):
    eb.remove(b)

RADII = {}


def bone(name, head, tail, parent=None, connect=False, r=0.055, hr=None):
    b = eb.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    b.head_radius = hr or r
    b.tail_radius = r
    b.envelope_distance = 0.03
    if parent:
        b.parent = eb[parent]
        b.use_connect = connect
    RADII[name] = r
    return b


bone('root', (0, 0, 0.0), (0, 0, 0.10), r=0.02)
bone('hips', (0, 0, 0.42), (0, 0, 0.55), 'root', r=0.16)
bone('spine', (0, 0, 0.55), (0, 0, 0.66), 'hips', True, r=0.17)
bone('chest', (0, 0, 0.66), (0, 0, 0.75), 'spine', True, r=0.16)
bone('neck', (0, 0, 0.75), (0, 0, 0.80), 'chest', True, r=0.06)
bone('head', (0, 0, 0.80), (0, 0, 1.10), 'neck', True, r=0.22)
bone('arm.upper.L', (0.105, 0, 0.72), (0.175, 0, 0.57), 'chest', r=0.062)
bone('arm.lower.L', (0.175, 0, 0.57), (0.215, 0, 0.44), 'arm.upper.L', True, r=0.055)
bone('hand.L', (0.215, 0, 0.44), (0.225, 0, 0.40), 'arm.lower.L', True, r=0.05)
bone('arm.upper.R', (-0.105, 0, 0.72), (-0.175, 0, 0.57), 'chest', r=0.062)
bone('arm.lower.R', (-0.175, 0, 0.57), (-0.215, 0, 0.44), 'arm.upper.R', True, r=0.055)
bone('hand.R', (-0.215, 0, 0.44), (-0.225, 0, 0.40), 'arm.lower.R', True, r=0.05)
bone('leg.L', (0.07, 0, 0.42), (0.07, 0, 0.22), 'hips', r=0.06)
bone('foot.L', (0.07, 0, 0.22), (0.07, -0.08, 0.04), 'leg.L', True, r=0.07)
bone('leg.R', (-0.07, 0, 0.42), (-0.07, 0, 0.22), 'hips', r=0.06)
bone('foot.R', (-0.07, 0, 0.22), (-0.07, -0.08, 0.04), 'leg.R', True, r=0.07)

bpy.ops.object.mode_set(mode='OBJECT')

# envelope 蒙皮
bpy.ops.object.select_all(action='DESELECT')
mesh_obj.select_set(True)
arm_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.parent_set(type='ARMATURE_ENVELOPE')
print('envelope ok, groups', len(mesh_obj.vertex_groups))

for pb in arm_obj.pose.bones:
    pb.rotation_mode = 'XYZ'
if arm_obj.animation_data:
    arm_obj.animation_data.action = None

POSE = {
    'arm.upper.R': (-45, 0, 30),
    'arm.lower.R': (-110, 0, -20),
    'hand.R': (10, 0, 0),
    'head': (5, 0, -5),
}
for pb in arm_obj.pose.bones:
    pb.rotation_euler = Euler((0, 0, 0), 'XYZ')
for name, deg in POSE.items():
    pb = arm_obj.pose.bones.get(name)
    if pb:
        pb.rotation_euler = Euler([math.radians(a) for a in deg], 'XYZ')
bpy.context.view_layer.update()

bpy.ops.object.empty_add(location=(0, 0, 0.62))
target = bpy.context.object
bpy.ops.object.camera_add(location=(0, -2.6, 0.9))
cam = bpy.context.object
con = cam.constraints.new('TRACK_TO')
con.target = target
con.track_axis = 'TRACK_NEGATIVE_Z'
con.up_axis = 'UP_Y'
bpy.context.scene.camera = cam
bpy.ops.object.light_add(type='AREA', location=(-1.4, -2.0, 2.0))
bpy.context.object.data.energy = 400
bpy.context.object.data.size = 2.0
bpy.ops.object.light_add(type='AREA', location=(1.6, -1.2, 1.2))
bpy.context.object.data.energy = 150
bpy.context.object.data.size = 1.6

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 16
scene.cycles.device = 'CPU'
scene.render.resolution_x = 520
scene.render.resolution_y = 760
scene.render.filepath = os.path.join(ROOT, 'docs', 'pose-envelope.png')
bpy.ops.render.render(write_still=True)
print('RENDERED envelope')
