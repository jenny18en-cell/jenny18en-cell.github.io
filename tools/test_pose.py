"""测试「托脸」姿势：不同轴组合各渲一张，挑最像的。"""
import bpy
import math
import os
from mathutils import Vector, Euler

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = os.path.join(ROOT, 'assets', 'weizhen-bone.glb')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# 找到骨架和网格
arm_obj = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
mesh_obj = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
for pb in arm_obj.pose.bones:
    pb.rotation_mode = 'XYZ'

# 清掉已有动画，手动摆姿势
if arm_obj.animation_data:
    arm_obj.animation_data.action = None
for pb in arm_obj.pose.bones:
    pb.rotation_euler = Euler((0, 0, 0), 'XYZ')
    pb.location = Vector((0, 0, 0))

POSES = {
    'chin-A': {
        'arm.upper.R': (-35, 0, 40),
        'arm.lower.R': (-95, 0, 0),
        'hand.R': (0, 0, 0),
        'head': (4, 0, -6),
    },
    'chin-B': {
        'arm.upper.R': (0, -30, 55),
        'arm.lower.R': (0, 0, -105),
        'hand.R': (0, 0, -10),
        'head': (4, 0, -7),
    },
    'chin-C': {
        'arm.upper.R': (-45, 0, 30),
        'arm.lower.R': (-110, 0, -20),
        'hand.R': (10, 0, 0),
        'head': (5, 0, -5),
    },
}

# 场景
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

for name, pose in POSES.items():
    for pb in arm_obj.pose.bones:
        pb.rotation_euler = Euler((0, 0, 0), 'XYZ')
    for bone_name, deg in pose.items():
        pb = arm_obj.pose.bones.get(bone_name)
        if pb:
            pb.rotation_euler = Euler([math.radians(a) for a in deg], 'XYZ')
    bpy.context.view_layer.update()
    scene.render.filepath = os.path.join(ROOT, 'docs', 'pose-%s.png' % name)
    bpy.ops.render.render(write_still=True)
    print('RENDERED', name)
