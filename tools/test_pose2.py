"""在已有骨骼权重上做平滑，再渲「托脸」，看袖子是否还破。"""
import bpy
import math
import os
from mathutils import Euler

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = os.path.join(ROOT, 'assets', 'weizhen-bone.glb')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm_obj = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
mesh_obj = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
for pb in arm_obj.pose.bones:
    pb.rotation_mode = 'XYZ'
if arm_obj.animation_data:
    arm_obj.animation_data.action = None

# ---- 平滑权重 ----
bpy.context.view_layer.objects.active = mesh_obj
bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
bpy.ops.object.vertex_group_smooth(group_select_mode='ALL', factor=0.5, repeat=4, expand=0.0)
bpy.ops.object.mode_set(mode='OBJECT')
print('weights smoothed')

# ---- 姿势 ----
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

# ---- 渲染 ----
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
scene.render.filepath = os.path.join(ROOT, 'docs', 'pose-chin-smooth.png')
bpy.ops.render.render(write_still=True)
print('RENDERED smooth')
