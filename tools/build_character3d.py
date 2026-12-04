"""在 Blender 里程序化生成「韦祯」的 Q 版 3D 角色：网格 + 骨骼 + 三段动画，导出 GLB。

用法：
  blender -b -P tools/build_character3d.py

坐标：Z 向上，角色面朝 -Y。
"""
import bpy
import bmesh
import math
import os
from mathutils import Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_GLB = os.path.join(ROOT, 'assets', 'weizhen-rig.glb')
OUT_BLEND = os.path.join(ROOT, 'tools', 'weizhen-rig.blend')
FACE_TEX = os.path.join(ROOT, 'assets', 'avatar-face.png')
PREVIEW = os.path.join(ROOT, 'docs', 'preview-3d.png')


def srgb(r, g, b):
    def f(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), 1.0)


# ---------------- 场景清理 ----------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------------- 材质 ----------------
def mat(name, color, rough=0.6, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    return m


M_SKIN = mat('skin', srgb(240, 205, 188), 0.62)
M_SWEATER = mat('sweater', srgb(245, 240, 230), 0.78)
M_SKIRT = mat('skirt', srgb(120, 86, 68), 0.62)
M_HAIR = mat('hair', srgb(38, 33, 36), 0.42)
M_BOOT = mat('boot', srgb(250, 248, 245), 0.5)
M_EYE = mat('eye', srgb(250, 250, 250), 0.35)


# ---------------- 网格工具 ----------------
def add_obj(mesh_data, name, material):
    obj = bpy.data.objects.new(name, mesh_data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def uv_sphere(name, radius, location, scale=(1, 1, 1), material=M_SKIN, seg=48, ring=28):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=radius, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def capsule(name, p0, p1, radius, material, seg=24):
    p0 = Vector(p0)
    p1 = Vector(p1)
    vec = p1 - p0
    length = vec.length
    mid = (p0 + p1) * 0.5
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=20, radius=1.0, location=mid)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (radius, radius, length * 0.5 + radius * 0.75)
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = vec.to_track_quat('Z', 'Y')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.data.materials.append(material)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def cone(name, r1, r2, depth, location, material, seg=48):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2, depth=depth, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def rounded_box(name, size, location, material, bevel=0.03, segments=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    mod = obj.modifiers.new('bevel', 'BEVEL')
    mod.width = bevel
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(material)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


parts = []  # (object, bone_name)

# ---------------- 身体 ----------------
BOOT_L = rounded_box('boot.L', (0.16, 0.25, 0.15), (0.085, -0.03, 0.075), M_BOOT, bevel=0.02)
BOOT_R = rounded_box('boot.R', (0.16, 0.25, 0.15), (-0.085, -0.03, 0.075), M_BOOT, bevel=0.02)
LEG_L = capsule('leg.L', (0.085, 0, 0.14), (0.085, 0, 0.55), 0.052, M_SKIN)
LEG_R = capsule('leg.R', (-0.085, 0, 0.14), (-0.085, 0, 0.55), 0.052, M_SKIN)

SKIRT = cone('skirt', 0.30, 0.19, 0.24, (0, 0, 0.60), M_SKIRT)
TORSO = capsule('torso', (0, 0, 0.64), (0, 0, 1.00), 0.215, M_SWEATER)
TORSO.scale = (1.0, 0.82, 1.0)
bpy.context.view_layer.objects.active = TORSO
bpy.ops.object.transform_apply(scale=True)

NECK = capsule('neck', (0, 0, 1.00), (0, 0, 1.10), 0.055, M_SKIN)
HEAD = uv_sphere('head', 0.30, (0, 0, 1.33), scale=(1.0, 0.94, 1.03))

ARM_UP_L = capsule('arm.upper.L', (0.195, 0, 0.96), (0.255, -0.02, 0.80), 0.062, M_SWEATER)
ARM_LOW_L = capsule('arm.lower.L', (0.255, -0.02, 0.80), (0.275, -0.06, 0.655), 0.055, M_SWEATER)
HAND_L = uv_sphere('hand.L', 0.055, (0.278, -0.07, 0.62), scale=(1, 1.1, 1.05), material=M_SKIN)
ARM_UP_R = capsule('arm.upper.R', (-0.195, 0, 0.96), (-0.255, -0.02, 0.80), 0.062, M_SWEATER)
ARM_LOW_R = capsule('arm.lower.R', (-0.255, -0.02, 0.80), (-0.275, -0.06, 0.655), 0.055, M_SWEATER)
HAND_R = uv_sphere('hand.R', 0.055, (-0.278, -0.07, 0.62), scale=(1, 1.1, 1.05), material=M_SKIN)

# ---------------- 头发 ----------------
HAIR_CAP = uv_sphere('hair.cap', 0.315, (0, 0.005, 1.335), scale=(1.0, 0.98, 1.02), material=M_HAIR, seg=48, ring=28)


def cut_face_opening(obj, center, radius):
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    to_del = []
    for f in bm.faces:
        c = f.calc_center_median()
        rel = (c - Vector(center))
        # 正面下半部挖开（面朝 -Y），保留头顶的头发
        if rel.y < -0.02 and rel.z < 0.10:
            to_del.append(f)
    bmesh.ops.delete(bm, geom=to_del, context='FACES')
    bm.to_mesh(me)
    bm.free()
    me.update()


cut_face_opening(HAIR_CAP, (0, 0, 1.335), 0.315)

HAIR_BACK = uv_sphere('hair.back', 0.30, (0, 0.075, 1.17), scale=(1.02, 0.62, 1.22), material=M_HAIR)
HAIR_SIDE_L = uv_sphere('hair.side.L', 0.145, (0.235, -0.02, 1.20), scale=(0.55, 0.85, 1.55), material=M_HAIR)
HAIR_SIDE_R = uv_sphere('hair.side.R', 0.145, (-0.235, -0.02, 1.20), scale=(0.55, 0.85, 1.55), material=M_HAIR)

# 刘海底座（挡住额头）
FRINGE = uv_sphere('hair.fringe', 0.30, (0, -0.175, 1.455), scale=(1.0, 0.42, 0.30), material=M_HAIR)

# ---------------- 脸（贴图面片） ----------------
def face_plate():
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=24, y_subdivisions=24, size=1.0, location=(0, 0, 0))
    obj = bpy.context.object
    obj.name = 'face'
    bpy.ops.object.mode_set(mode='OBJECT')
    sx, sy = 0.255, 0.265
    R = 0.30
    for v in obj.data.vertices:
        x = v.co.x * sx
        z = v.co.y * sy
        d = math.sqrt(max(R * R - x * x, 0.0001))
        v.co = Vector((x, -(d) + 0.004, z))
    obj.location = (0, 0, 1.315)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    # UV 0..1
    uv = obj.data.uv_layers.new(name='UVMap')
    for loop in obj.data.loops:
        co = obj.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = ((co.x / (2 * sx)) + 0.5, (co.z - (1.315 - sy)) / (2 * sy))
    m = bpy.data.materials.new('face')
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(FACE_TEX)
    tex.interpolation = 'Cubic'
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    bsdf.inputs['Roughness'].default_value = 0.55
    try:
        m.blend_method = 'BLEND'
    except Exception:
        pass
    obj.data.materials.append(m)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


FACE = face_plate()

for obj, bone in [
    (BOOT_L, 'foot.L'), (BOOT_R, 'foot.R'),
    (LEG_L, 'leg.L'), (LEG_R, 'leg.R'),
    (SKIRT, 'hips'), (TORSO, 'spine'), (NECK, 'neck'), (HEAD, 'head'),
    (HAIR_CAP, 'head'), (HAIR_BACK, 'head'), (HAIR_SIDE_L, 'head'), (HAIR_SIDE_R, 'head'), (FRINGE, 'head'),
    (FACE, 'head'),
    (ARM_UP_L, 'arm.upper.L'), (ARM_LOW_L, 'arm.lower.L'), (HAND_L, 'hand.L'),
    (ARM_UP_R, 'arm.upper.R'), (ARM_LOW_R, 'arm.lower.R'), (HAND_R, 'hand.R'),
]:
    parts.append((obj, bone))

# ---------------- 骨骼 ----------------
bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
arm_obj = bpy.context.object
arm_obj.name = 'rig'
arm = arm_obj.data
arm.name = 'rig'
eb = arm.edit_bones
for b in list(eb):
    eb.remove(b)


def bone(name, head, tail, parent=None, connect=False):
    b = eb.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    if parent:
        b.parent = eb[parent]
        b.use_connect = connect
    return b


bone('root', (0, 0, 0.0), (0, 0, 0.18))
bone('hips', (0, 0, 0.52), (0, 0, 0.70), 'root')
bone('spine', (0, 0, 0.70), (0, 0, 0.92), 'hips', True)
bone('chest', (0, 0, 0.92), (0, 0, 1.02), 'spine', True)
bone('neck', (0, 0, 1.02), (0, 0, 1.12), 'chest', True)
bone('head', (0, 0, 1.12), (0, 0, 1.52), 'neck', True)
bone('arm.upper.L', (0.19, 0, 0.96), (0.255, -0.02, 0.80), 'chest')
bone('arm.lower.L', (0.255, -0.02, 0.80), (0.275, -0.06, 0.655), 'arm.upper.L', True)
bone('hand.L', (0.275, -0.06, 0.655), (0.28, -0.08, 0.585), 'arm.lower.L', True)
bone('arm.upper.R', (-0.19, 0, 0.96), (-0.255, -0.02, 0.80), 'chest')
bone('arm.lower.R', (-0.255, -0.02, 0.80), (-0.275, -0.06, 0.655), 'arm.upper.R', True)
bone('hand.R', (-0.275, -0.06, 0.655), (-0.28, -0.08, 0.585), 'arm.lower.R', True)
bone('leg.L', (0.085, 0, 0.55), (0.085, 0, 0.14), 'hips')
bone('foot.L', (0.085, 0, 0.14), (0.085, -0.14, 0.06), 'leg.L', True)
bone('leg.R', (-0.085, 0, 0.55), (-0.085, 0, 0.14), 'hips')
bone('foot.R', (-0.085, 0, 0.14), (-0.085, -0.14, 0.06), 'leg.R', True)

bpy.ops.object.mode_set(mode='OBJECT')

# ---------------- 蒙皮（刚性权重） ----------------
for obj, bname in parts:
    vg = obj.vertex_groups.new(name=bname)
    vg.add([v.index for v in obj.data.vertices], 1.0, 'REPLACE')
    mod = obj.modifiers.new('Armature', 'ARMATURE')
    mod.object = arm_obj
    obj.parent = arm_obj

for pb in arm_obj.pose.bones:
    pb.rotation_mode = 'XYZ'

# ---------------- 动画 ----------------
def key(pb, frame, loc=None, rot=None):
    if loc is not None:
        pb.location = Vector(loc)
        pb.keyframe_insert('location', frame=frame)
    if rot is not None:
        pb.rotation_euler = Euler([math.radians(a) for a in rot], 'XYZ')
        pb.keyframe_insert('rotation_euler', frame=frame)


def new_action(name):
    act = bpy.data.actions.new(name)
    arm_obj.animation_data_create()
    arm_obj.animation_data.action = act
    return act


pb = arm_obj.pose.bones

# --- idle：呼吸 + 轻微点头 ---
act = new_action('Idle')
N = 96
for f in range(1, N + 1, 8):
    t = (f - 1) / N * math.tau
    br = math.sin(t)
    key(pb['hips'], f, loc=(0, 0, br * 0.008))
    key(pb['chest'], f, rot=(br * 1.2, 0, 0))
    key(pb['head'], f, rot=(-br * 1.4, math.sin(t * 0.5) * 1.6, 0))
    key(pb['arm.upper.L'], f, rot=(0, 0, -math.sin(t) * 1.5))
    key(pb['arm.upper.R'], f, rot=(0, 0, math.sin(t) * 1.5))

# --- wave：抬手挥一挥 ---
act = new_action('Wave')
W = 48
for f in range(1, W + 1, 4):
    p = (f - 1) / W
    up = min(1.0, p / 0.22) if p < 0.85 else max(0.0, (1 - p) / 0.15)
    swing = math.sin(p * math.tau * 2.2) * 18 * up
    key(pb['arm.upper.R'], f, rot=(0, 0, -78 * up))
    key(pb['arm.lower.R'], f, rot=(0, 0, (-18 + swing) * up))
    key(pb['hand.R'], f, rot=(0, 0, swing * 0.6))
    key(pb['head'], f, rot=(0, 0, 5 * up))
    key(pb['chest'], f, rot=(0, 0, -2 * up))

# --- jump：屈膝、起跳、落地 ---
act = new_action('Jump')
J = 36
for f in range(1, J + 1, 2):
    p = (f - 1) / J
    if p < 0.18:
        h = -0.05 * (p / 0.18)
        s = 1 - 0.06 * (p / 0.18)
    elif p < 0.55:
        q = (p - 0.18) / 0.37
        h = -0.05 + (0.26 + 0.05) * math.sin(q * math.pi / 2)
        s = 0.94 + 0.10 * math.sin(q * math.pi)
    elif p < 0.78:
        q = (p - 0.55) / 0.23
        h = 0.21 * (1 - q)
        s = 1.0
    else:
        q = (p - 0.78) / 0.22
        h = -0.06 * math.sin(q * math.pi)
        s = 1.0
    key(pb['root'], f, loc=(0, 0, h))
    key(pb['hips'], f, rot=(0, 0, 0))
    key(pb['leg.L'], f, rot=(-8 * math.sin(p * math.pi), 0, 0))
    key(pb['leg.R'], f, rot=(-8 * math.sin(p * math.pi), 0, 0))
    key(pb['arm.upper.L'], f, rot=(0, 0, 12 * math.sin(p * math.pi)))
    key(pb['arm.upper.R'], f, rot=(0, 0, -12 * math.sin(p * math.pi)))

# 默认播放 Idle
arm_obj.animation_data.action = bpy.data.actions['Idle']
scene.frame_start = 1
scene.frame_end = 96

# ---------------- 导出 ----------------
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format='GLB',
    export_animations=True,
    export_animation_mode='ACTIONS',
    export_apply=True,
    export_yup=True,
)
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
print('EXPORTED', OUT_GLB)

# ---------------- 预览渲染 ----------------
bpy.ops.object.empty_add(location=(0, 0, 0.86))
TARGET_OBJ = bpy.context.object
bpy.ops.object.camera_add(location=(0, -3.3, 1.25))
cam = bpy.context.object
_track = cam.constraints.new('TRACK_TO')
_track.target = TARGET_OBJ
_track.track_axis = 'TRACK_NEGATIVE_Z'
_track.up_axis = 'UP_Y'
scene.camera = cam
bpy.ops.object.light_add(type='AREA', location=(-1.6, -2.2, 2.4))
light = bpy.context.object
light.data.energy = 220
light.data.size = 2.2
bpy.ops.object.light_add(type='AREA', location=(1.8, -1.4, 1.4))
fill = bpy.context.object
fill.data.energy = 80
fill.data.size = 2.0

scene.render.engine = 'CYCLES'
scene.cycles.samples = 32
scene.cycles.use_denoising = False
scene.cycles.device = 'CPU'
scene.render.resolution_x = 700
scene.render.resolution_y = 900
scene.render.film_transparent = False
scene.world = bpy.data.worlds.new('w')
scene.world.color = (0.13, 0.10, 0.14)
scene.render.filepath = PREVIEW
bpy.ops.render.render(write_still=True)
print('PREVIEW', PREVIEW)

