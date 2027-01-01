"""The cat's left foreleg alone, long, for the paw under the bed: fur skin, pads, claws, rig. Forward -Y, up Z, drawn 14 times as big in the game. Args: out.glb sheet.png"""
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdf import *
from mathutils import Vector
out, png = sys.argv[sys.argv.index('--') + 1:][:2]; bpy.ops.wm.read_factory_settings(use_empty=True)
WR, EL, SH = (0, 0, .066), (0, .56, .150), (0, 1.16, .165)   # wrist, elbow, shoulder
TOE = [(-.049, -.056, .86), (-.0205, -.078, 1), (.0205, -.080, 1), (.049, -.060, .88)]   # knuckle x, y, size; the third and second are the longest
FAN = [-.26, -.07, .07, .26]
def tip(i, s): x, y, k = TOE[i]; return (x + math.sin(FAN[i]) * s * k, y - math.cos(FAN[i]) * s * k)
def toe(p, i):
    x, y, k = TOE[i]; a, b = tip(i, .030), tip(i, .050)
    return smin(chain(p, [(x, y + .020, .046, .0195 * k), (*a, .036 * k + .001, .0215 * k), (*b, .0215 * k, .0190 * k)], .012), ell(p, (*a, .024), (.021 * k, .027 * k, .021 * k), rot_xyz(0, 0, math.degrees(-FAN[i]))), .010)
K = np.array([(.02, .082, .041), (.10, .091, .043), (.20, .105, .050), (.32, .122, .064), (.44, .138, .075), (.56, .150, .081), (.72, .156, .091), (.94, .162, .108), (1.16, .166, .120), (1.36, .170, .127)])
def soft(c):   # a smooth line through the sections of the leg
    y = np.linspace(.02, 1.36, 400); v = np.interp(y, K[:, 0], K[:, c]); w = np.hanning(61); w /= w.sum(); return np.convolve(np.pad(v, 30, mode='reflect', reflect_type='odd'), w, 'valid')
LY = np.linspace(.02, 1.36, 400); LZ, LR = soft(1), soft(2)
def arm(p):
    y = np.clip(p[..., 1], .02, 1.36); zc, r = np.interp(y, LY, LZ), np.interp(y, LY, LR); q = p - np.stack([0 * y, y, zc], -1)
    d = np.where(p[..., 1] == y, np.sqrt(q[..., 0] ** 2 * 1.08 + q[..., 2] ** 2) - r, ln(q) - r) * .96
    d = smin(d, ell(p, (0, .60, .205), (.040, .070, .035)), .05)                                                  # the point of the elbow
    d = smin(d, ell(p, (0, -.022, .046), (.052, .056, .042)), .035)                                                # back of the paw
    for x in (-.033, -.011, .011, .033): d = smin(d, cone(p, (x * .7, .02, .072), (x * 1.25, -.060, .056), .012, .0155), .016)   # the bones that fan out under the skin
    t = None
    for i in range(4): a = toe(p, i); t = a if t is None else smin(t, a, .0035)                                    # a clear cleft between the toes
    d = smin(d, t, .013); d = smin(d, chain(p, [(.040, .040, .066, .016), (.056, .016, .050, .0135)], .01), .014)     # the thumb stays up at the side
    return smax(d, -(p[..., 2] - .0015), .004)
B = mesh('Limb', arm, (-.16, -.16, -.01), (.16, 1.30, .32), .0052, faces=15000); P, N = co(B), normals(B); X, Y, Z = P.T; sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
under = sm(.014, .004, Z) * sm(.0, .03, .05 - Y) * sm(-.3, -.8, N[:, 2])
length = (.0125 + .011 * sm(-.03, .10, Y) + .016 * sm(.10, .50, Y) + .012 * sm(.10, .45, Y) * sm(.2, -.7, N[:, 2])) * (1 - .88 * under)
tuft = sum(np.exp(-(((X - .5 * (TOE[i][0] + TOE[i + 1][0])) / .006) ** 2 + ((Y + .092) / .020) ** 2)) for i in range(3)); length += .010 * np.clip(tuft, 0, 1) * (1 - under)
vcol(B, 'Color', np.stack([0 * X, 0 * X, length / .14, under], -1))
comb = np.stack([X * 1.5, -1 + 0 * Y, -.30 + 0 * Z], -1); comb -= N * (comb * N).sum(-1)[:, None]; comb /= np.maximum(ln(comb), 1e-5)[:, None]
B.data.attributes.new('_COMB', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.stack([comb[:, 0], comb[:, 2], -comb[:, 1]], -1).astype(np.float32).ravel()); B.data.materials.append(mat('Fur', (.02, .02, .024), .8))
parts = []
def part(o, m, bone): o.data.materials.clear(); o.data.materials.append(m); o['bone'] = bone; parts.append(o); return o
skin = mat('Pad', (.10, .045, .05), .55)
def pad(fn, name, lo, hi, n, bone): o = mesh(name, fn, lo, hi, .0016, faces=n); vcol(o, 'Color', np.ones((len(o.data.vertices), 4))); return part(o, skin, bone)
pad(lambda p: smin(smin(ell(p, (0, -.030, .0045), (.021, .018, .0085)), ell(p, (-.021, -.018, .0045), (.014, .017, .0080)), .010), ell(p, (.021, -.018, .0045), (.014, .017, .0080)), .010), 'Palm', (-.045, -.06, -.01), (.045, .01, .02), 900, 'hand.L')
for i in range(4):
    x, y = tip(i, .036); k = TOE[i][2]; R = rot_xyz(0, 0, math.degrees(-FAN[i])); pad(lambda p: smin(ell(p, (x, y, .0045), (.0125 * k, .0165 * k, .0085), R), ell(p, (x + math.sin(FAN[i]) * .006, y - .007, .0050), (.0085 * k, .0110 * k, .0080), R), .006), f'Pad{i}', (x - .03, y - .04, -.01), (x + .03, y + .04, .02), 420, f'toe{i}.L')
pad(lambda p: ell(p, (.004, .060, .046), (.011, .015, .012)), 'Carpal', (-.02, .03, .02), (.03, .09, .07), 200, 'fore.L')
horn = mat('Claw', (.80, .74, .62), .25)
def claw(i, x, y, z, f, k, bone):
    pts = [Vector((x + math.sin(f) * r, y - math.cos(f) * r, z - h)) for r, h in ((-.020, -.004), (-.006, -.0045), (.008, -.0025), (.020, .003), (.030, .0115), (.0365, .0215))]; o = tube(f'Claw{i}', [Vector((x, y, z)) + (q - Vector((x, y, z))) * k for q in pts], [.0052, .0056, .0050, .0040, .0025, .0005], 10); vcol(o, 'Color', np.ones((len(o.data.vertices), 4))); return part(o, horn, bone)
for i in range(4): x, y = tip(i, .044); claw(i, x, y, .030, FAN[i], TOE[i][2], f'claw{i}.L')
claw(4, .058, .012, .050, .5, .7, 'hand.L')
A = bpy.data.objects.new('Rig', bpy.data.armatures.new('Rig')); bpy.context.scene.collection.objects.link(A); bpy.context.view_layer.objects.active = A
for o in bpy.context.scene.objects: o.select_set(o == A)
bpy.ops.object.mode_set(mode='EDIT'); eb = A.data.edit_bones
def bone(n, h, t, par=None): b = eb.new(n); b.head, b.tail = h, t; b.parent = eb[par] if par else None
bone('arm.L', SH, EL); bone('fore.L', EL, WR, 'arm.L'); bone('hand.L', WR, (0, -.075, .045), 'fore.L')
for i in range(4): x, y, k = TOE[i]; bone(f'toe{i}.L', (x, y + .012, .046), (*tip(i, .05), .024), 'hand.L'); bone(f'claw{i}.L', (*tip(i, .03), .034), (*tip(i, .06), .026), f'toe{i}.L')
bpy.ops.object.mode_set(mode='OBJECT'); print('scene units', len(P))
# weights by hand: two soft joints along the leg, and each toe its own
elb = sm(EL[1] + .11, EL[1] - .11, Y); wri = sm(.075, -.005, Y); W = {'arm.L': 1 - elb, 'fore.L': elb * (1 - wri)}; dist = np.stack([toe(P, i) for i in range(4)], -1); own = np.exp(-np.maximum(dist, 0) / .0035); own /= np.maximum(own.sum(1, keepdims=True), 1e-9)
tw = np.stack([sm(TOE[i][1] + .016, TOE[i][1] - .020, Y) for i in range(4)], -1) * own * sm(.016, .004, dist.min(1))[:, None]; W['hand.L'] = elb * wri * (1 - np.clip(tw.sum(1), 0, 1))
for i in range(4): W[f'toe{i}.L'] = elb * wri * tw[:, i]
M = np.stack(list(W.values()), -1); M = np.where(M >= np.sort(M, 1)[:, -4][:, None], M, 0); M /= np.maximum(M.sum(1, keepdims=True), 1e-6)
for j, n in enumerate(W):
    g = B.vertex_groups.new(name=n)
    for i in np.nonzero(M[:, j] > .004)[0]: g.add([int(i)], float(M[i, j]), 'REPLACE')
B.parent = A; B.modifiers.new('Armature', 'ARMATURE').object = A
for o in parts: b = o['bone']; del o['bone']; o.vertex_groups.new(name=b).add(range(len(o.data.vertices)), 1, 'REPLACE'); o.parent = A; o.modifiers.new('Armature', 'ARMATURE').object = A
for o in bpy.context.scene.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_attributes=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_skins=True, export_animations=False, export_def_bones=False, export_influence_nb=4)
print('RESULT paw', len(B.data.polygons), {o.name: len(o.data.polygons) for o in parts})
if png != '-':
    next(n for n in bpy.data.materials['Fur'].node_tree.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled').inputs['Base Color'].default_value = (.16, .15, .18, 1)
    sheet(png, [(-.7, -1, .5), (0, -1, .15), (1, -.3, .25), (0, -.15, 1), (.3, -.5, -1), (-1, -.9, -.35)], (0, -.045, .045), .95, world=.8); sheet(png.replace('.png', '_long.png'), [(1, -.25, .25), (-.8, -1, .5)], (0, .55, .12), 4.4, res=(840, 420), world=.8)
if os.environ.get('BLEND_OUT'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND_OUT'])
