"""渲染 weizhen-bone.glb 的 Idle / Hi / Jump 三个瞬间，检查姿势和穿模。"""
import bpy
import os

ROOT = r'F:\AAGPT\chat\myselfWeb'
SRC = os.path.join(ROOT, 'assets', 'weizhen-bone.glb')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm_obj = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
print('actions', [a.name for a in bpy.data.actions])

bpy.ops.object.empty_add(location=(0, 0, 0.62))
target = bpy.context.object
bpy.ops.object.camera_add(location=(0, -2.6, 0.9))
cam = bpy.context.object
con = cam.constraints.new('TRACK_TO')
con.target = target
con.track_axis = 'TRACK_NEGATIVE_Z'
con.up_axis = 'UP_Y'
bpy.context.scene.camera = cam
bpy.ops.object.light_add(type='AREA', location=(0, -2.2, 2.2))
bpy.context.object.data.energy = 500
bpy.context.object.data.size = 2.6

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 20
scene.cycles.device = 'CPU'
scene.render.resolution_x = 560
scene.render.resolution_y = 800
scene.world = bpy.data.worlds.new('w')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.92, 0.92, 0.92, 1)

if not arm_obj.animation_data:
    arm_obj.animation_data_create()

for name, frame in [('Idle', 20), ('Hi', 26), ('Jump', 26)]:
    act = bpy.data.actions.get(name)
    if not act:
        print('missing', name)
        continue
    arm_obj.animation_data.action = act
    scene.frame_set(frame)
    scene.render.filepath = os.path.join(ROOT, 'docs', 'v2-%s.png' % name.lower())
    bpy.ops.render.render(write_still=True)
    print('RENDERED', name)
