"""混元模型 -> 网页可用骨骼动画 GLB（手动按区域算权重，自动权重在这个网格上会失败）"""
import bpy
import math
import os
from mathutils import Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'weizhen-hunyuan-v2.glb')
OUT = os.path.join(ROOT, 'assets', 'weizhen-bone.glb')
PREVIEW = os.path.join(ROOT, 'docs', 'preview-bone.png')
TARGET_FACES = 250000

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
mesh_obj = next(o for o in bpy.context.scene.objects if o.type == 'MESH')

# 0) 统一身高到 1.145，复用调好的骨骼坐标
bbox_max_z = max((mesh_obj.matrix_world @ v.co).z for v in mesh_obj.data.vertices)
s_scale = 1.145 / max(bbox_max_z, 1e-6)
mesh_obj.scale = (s_scale, s_scale, s_scale)
bpy.context.view_layer.objects.active = mesh_obj
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
print('scaled by', round(s_scale, 4), 'height now', round(bbox_max_z * s_scale, 3))

# 1) 减面
mod = mesh_obj.modifiers.new('dec', 'DECIMATE')
mod.ratio = TARGET_FACES / len(mesh_obj.data.polygons)
bpy.context.view_layer.objects.active = mesh_obj
bpy.ops.object.modifier_apply(modifier=mod.name)
print('faces', len(mesh_obj.data.polygons))

# 2) 只留 base color 贴图
for m in bpy.data.materials:
    if not m.use_nodes:
        continue
    nt = m.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf:
        continue
    for link in list(nt.links):
        if link.to_node == bsdf and link.from_node and link.from_node.type == 'TEX_IMAGE':
            if link.to_socket.name != 'Base Color':
                nt.links.remove(link)
    bsdf.inputs['Roughness'].default_value = 0.62
    bsdf.inputs['Metallic'].default_value = 0.0

# 找出真正连在 Base Color 上的贴图，其它全删
keep_imgs = set()
for m in bpy.data.materials:
    if not m.use_nodes:
        continue
    nt = m.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf:
        continue
    for link in nt.links:
        if link.to_node == bsdf and link.to_socket.name == 'Base Color' and link.from_node.type == 'TEX_IMAGE' and link.from_node.image:
            keep_imgs.add(link.from_node.image)
print('base color images', [i.name for i in keep_imgs])
for img in list(bpy.data.images):
    if img.name == 'Render Result':
        continue
    if img not in keep_imgs:
        bpy.data.images.remove(img)
# 用预处理过的 3K 锐化贴图替换原始 2K，人物更清晰
PREP = os.path.join(ROOT, 'tools', '_basecolor_3k.jpg')
if os.path.exists(PREP):
    prep_img = bpy.data.images.load(PREP)
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        nt = m.node_tree
        for n in nt.nodes:
            if n.type == 'TEX_IMAGE' and n.image in keep_imgs:
                n.image = prep_img
    for img in list(bpy.data.images):
        if img is prep_img or img.name == 'Render Result':
            continue
        bpy.data.images.remove(img)
    keep_imgs = {prep_img}
    print('using prepared texture', prep_img.size)
else:
    for img in keep_imgs:
        if img.size[0] > 2048:
            img.scale(2048, 2048)
            print('texture scaled to', img.size)

# 3) 骨骼
bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
arm_obj = bpy.context.object
arm_obj.name = 'rig'
arm_obj.data.name = 'rig'
eb = arm_obj.data.edit_bones
for b in list(eb):
    eb.remove(b)

BONES = []


def bone(name, head, tail, parent=None, connect=False):
    b = eb.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    if parent:
        b.parent = eb[parent]
        b.use_connect = connect
    BONES.append((name, Vector(head), Vector(tail)))
    return b


bone('root', (0, 0, 0.0), (0, 0, 0.10))
bone('hips', (0, 0, 0.42), (0, 0, 0.55), 'root')
bone('spine', (0, 0, 0.55), (0, 0, 0.66), 'hips', True)
bone('chest', (0, 0, 0.66), (0, 0, 0.75), 'spine', True)
bone('neck', (0, 0, 0.75), (0, 0, 0.80), 'chest', True)
bone('head', (0, 0, 0.80), (0, 0, 1.10), 'neck', True)
bone('arm.upper.L', (0.105, 0, 0.72), (0.175, 0, 0.57), 'chest')
bone('arm.lower.L', (0.175, 0, 0.57), (0.215, 0, 0.44), 'arm.upper.L', True)
bone('hand.L', (0.215, 0, 0.44), (0.225, 0, 0.40), 'arm.lower.L', True)
bone('arm.upper.R', (-0.105, 0, 0.72), (-0.175, 0, 0.57), 'chest')
bone('arm.lower.R', (-0.175, 0, 0.57), (-0.215, 0, 0.44), 'arm.upper.R', True)
bone('hand.R', (-0.215, 0, 0.44), (-0.225, 0, 0.40), 'arm.lower.R', True)
bone('leg.L', (0.07, 0, 0.42), (0.07, 0, 0.22), 'hips')
bone('foot.L', (0.07, 0, 0.22), (0.07, -0.08, 0.04), 'leg.L', True)
bone('leg.R', (-0.07, 0, 0.42), (-0.07, 0, 0.22), 'hips')
bone('foot.R', (-0.07, 0, 0.22), (-0.07, -0.08, 0.04), 'leg.R', True)

bpy.ops.object.mode_set(mode='OBJECT')

# 4) 手动权重（按区域 + 相邻过渡）
groups = {}
for name, _, _ in BONES:
    groups[name] = mesh_obj.vertex_groups.new(name=name)


def seg_dist(p, a, b):
    ab = b - a
    denom = ab.dot(ab) or 1e-6
    t = max(0.0, min(1.0, (p - a).dot(ab) / denom))
    return (p - (a + ab * t)).length


BONE_SEG = {name: (h, t) for name, h, t in BONES}


def add(idx, name, w):
    if w <= 0.001:
        return
    groups[name].add([idx], w, 'REPLACE')


mw = mesh_obj.matrix_world
for v in mesh_obj.data.vertices:
    p = mw @ v.co
    x, z = p.x, p.z
    ax = abs(x)
    side = 'L' if x >= 0 else 'R'
    w = {}

    if z >= 0.78:
        w['head'] = 1.0
    elif z >= 0.72:
        t = (z - 0.72) / 0.06
        w['head'] = t
        w['neck'] = 1 - t
    elif ax > 0.135 and 0.36 <= z < 0.78:
        # 手臂：按高度分上臂/前臂/手
        if z >= 0.62:
            t = min(1.0, (z - 0.62) / 0.10)
            w['arm.upper.' + side] = 1.0
            w['chest'] = 0.25 * t
        elif z >= 0.50:
            t = (z - 0.50) / 0.12
            w['arm.upper.' + side] = t
            w['arm.lower.' + side] = 1 - t
        elif z >= 0.42:
            t = (z - 0.42) / 0.08
            w['arm.lower.' + side] = t
            w['hand.' + side] = 1 - t
        else:
            w['hand.' + side] = 1.0
    elif z >= 0.60:
        t = min(1.0, (z - 0.60) / 0.10)
        w['chest'] = 0.65 + 0.35 * t
        w['spine'] = 0.35 * (1 - t)
    elif z >= 0.48:
        t = (z - 0.48) / 0.12
        w['spine'] = t
        w['hips'] = 1 - t
    elif z >= 0.40:
        w['hips'] = 1.0
    elif z >= 0.24:
        t = (z - 0.24) / 0.16
        w['leg.' + side] = 0.75 + 0.25 * t
        w['hips'] = 0.25 * (1 - t)
    elif z >= 0.10:
        w['leg.' + side] = 1.0
    else:
        t = min(1.0, z / 0.10)
        w['foot.' + side] = 1 - t
        w['leg.' + side] = t

    total = sum(w.values()) or 1.0
    for name, weight in w.items():
        add(v.index, name, weight / total)

mod_arm = mesh_obj.modifiers.new('Armature', 'ARMATURE')
mod_arm.object = arm_obj
mesh_obj.parent = arm_obj

for pb in arm_obj.pose.bones:
    pb.rotation_mode = 'XYZ'

# 5) 动画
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

new_action('Idle')
N = 96
for f in range(1, N + 1, 8):
    t = (f - 1) / N * math.tau
    br = math.sin(t)
    key(pb['hips'], f, loc=(0, 0, br * 0.008))
    key(pb['chest'], f, rot=(br * 1.4, 0, 0))
    key(pb['head'], f, rot=(-br * 1.6, math.sin(t * 0.5) * 2.0, 0))
    key(pb['arm.upper.L'], f, rot=(0, 0, -math.sin(t) * 1.6))
    key(pb['arm.upper.R'], f, rot=(0, 0, math.sin(t) * 1.6))

new_action('Hi')
W = 56
for f in range(1, W + 1, 3):
    p = (f - 1) / W
    up = min(1.0, p / 0.22) if p < 0.78 else max(0.0, (1 - p) / 0.22)
    swing = math.sin(p * math.tau * 1.8) * 8 * up
    key(pb['arm.upper.R'], f, rot=(0, 0, (-46 - swing) * up))
    key(pb['arm.lower.R'], f, rot=(0, 0, -10 * up))
    key(pb['head'], f, rot=(0, 0, (-7) * up))
    key(pb['chest'], f, rot=(0, 0, 2.5 * up))

new_action('Jump')
J = 40
for f in range(1, J + 1, 2):
    p = (f - 1) / J
    if p < 0.18:
        h = -0.06 * (p / 0.18)
    elif p < 0.55:
        q = (p - 0.18) / 0.37
        h = -0.06 + 0.34 * math.sin(q * math.pi / 2)
    elif p < 0.8:
        q = (p - 0.55) / 0.25
        h = 0.28 * (1 - q)
    else:
        q = (p - 0.8) / 0.2
        h = -0.07 * math.sin(q * math.pi)
    key(pb['root'], f, loc=(0, 0, h))
    key(pb['leg.L'], f, rot=(-9 * math.sin(p * math.pi), 0, 0))
    key(pb['leg.R'], f, rot=(-9 * math.sin(p * math.pi), 0, 0))
    key(pb['arm.upper.L'], f, rot=(0, 0, 14 * math.sin(p * math.pi)))
    key(pb['arm.upper.R'], f, rot=(0, 0, -14 * math.sin(p * math.pi)))
    key(pb['head'], f, rot=(3 * math.sin(p * math.pi), 0, 0))

arm_obj.animation_data.action = bpy.data.actions['Idle']
bpy.context.scene.frame_start = 1
bpy.context.scene.frame_end = 96

# 6) 导出
bpy.context.scene.render.image_settings.file_format = 'JPEG'
bpy.context.scene.render.image_settings.quality = 92
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format='GLB',
    export_animations=True,
    export_animation_mode='ACTIONS',
    export_apply=False,
    export_yup=True,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
)
print('EXPORTED', OUT, round(os.path.getsize(OUT) / 1024 / 1024, 2), 'MB')

# 7) 预览：待机 / 挥手 / 跳跃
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
scene.cycles.samples = 20
scene.cycles.device = 'CPU'
scene.render.resolution_x = 560
scene.render.resolution_y = 800

for act_name, frame in [('Idle', 24), ('Hi', 26), ('Jump', 26)]:
    arm_obj.animation_data.action = bpy.data.actions[act_name]
    scene.frame_set(frame)
    scene.render.filepath = os.path.join(ROOT, 'docs', 'preview-%s.png' % act_name.lower())
    bpy.ops.render.render(write_still=True)
    print('RENDERED', act_name)
