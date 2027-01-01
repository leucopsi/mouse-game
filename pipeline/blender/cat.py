"""Bishop the cat: body, groom masks, rig. Forward -Y, up Z, 1 unit = one body length (the game scales by about 10). Args: out.glb sheet.png"""
import bpy, bmesh, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdf import *
from mathutils import Vector
out, png = sys.argv[sys.argv.index('--') + 1:][:2]; bpy.ops.wm.read_factory_settings(use_empty=True); rng = np.random.default_rng(5)
EYE, ER = (.074, -.772, .832), .050; FP, HP = (.098, -.315, .034), (.112, .405, .034); T0, T1 = .60, 1.62; NT = 9
tailz = lambda t: .53 - .20 * t + .10 * t * t
def paw(p, c, r):
    d = ell(p, c, r)
    for i, a in enumerate((-30, -10, 10, 30)): a = math.radians(a); d = smin(d, ell(p, (c[0] + math.sin(a) * r[0] * 1.02, c[1] - math.cos(a) * r[1] * .72, c[2] - .004), (r[0] * .33, r[1] * .46, r[2] * .80)), .010)
    return d
def head(p):
    q = mir(p); d = ell(p, (0, -.655, .805), (.158, .165, .138)); d = smin(d, ell(q, (.085, -.715, .762), (.078, .085, .072)), .06); d = smin(d, ell(p, (0, -.80, .772), (.066, .062, .050)), .07); d = smin(d, ell(q, (.034, -.838, .760), (.040, .036, .032)), .03)
    d = smin(d, ell(p, (0, -.815, .722), (.040, .042, .026)), .025); d = smin(d, cone(p, (0, -.72, .885), (0, -.835, .795), .045, .024), .06); d = smin(d, ell(q, (.066, -.752, .885), (.050, .05, .020), rot_xyz(24, 22, 0)), .04)
    d = smax(d, -ell(q, (EYE[0] + .014, EYE[1] - .014, EYE[2]), (ER * 1.0,) * 3), .022); d = smax(d, -cone(q, (0, -.872, .742), (.052, -.812, .733), .006, .005), .012); return smax(d, -cone(p, (0, -.880, .775), (0, -.872, .742), .006, .005), .010)
def body(p):
    q = mir(p); d = ell(p, (0, .40, .50), (.165, .25, .19)); d = smin(d, ell(p, (0, .10, .49), (.150, .32, .165)), .14); d = smin(d, ell(p, (0, -.22, .485), (.160, .28, .205)), .12); d = smin(d, cone(p, (0, -.34, .57), (0, -.60, .77), .140, .118), .12); d = smin(d, head(p), .06)
    d = smin(d, ell(q, (.105, -.24, .44), (.075, .125, .17), rot_xyz(14, 0, 0)), .07); d = smin(d, chain(q, [(.105, -.23, .38, .072), (.104, -.17, .28, .056), (.098, -.245, .13, .040), (FP[0], -.262, .055, .040)], .04), .05)
    d = smin(d, ell(q, (.115, .37, .40), (.080, .165, .175), rot_xyz(-14, 0, 0)), .07); d = smin(d, chain(q, [(.125, .28, .31, .078), (.122, .44, .20, .046), (.115, .520, .145, .034), (HP[0], .455, .045, .036)], .035), .05)
    d = smin(d, paw(q, FP, (.050, .066, .036)), .025); d = smin(d, paw(q, HP, (.047, .078, .035)), .025)
    t = np.clip((p[..., 1] - T0) / (T1 - T0), 0, 1); c = np.stack([0 * t, T0 + t * (T1 - T0), tailz(t)], -1); return smin(d, (ln(p - c) - (.050 - .016 * t)) * .93, .07)
B = mesh('Body', body, (-.24, -.92, -.02), (.24, 1.70, .99), .0105, faces=11000); P, N = co(B), normals(B); X, Y, Z = P.T; ax = np.abs(X); sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
bib = sm(.122, .092, ln((P - V(0, -.53, .545)) * V(1.12, .62, .70)))     # the clerical patch that gave her the name
de = ln(mir(P) - V(*EYE)); length = .034 + .014 * sm(-.35, .1, Y) + .016 * sm(.45, .30, Z) * sm(-.3, 0, Y) * sm(.5, .3, Y) + .016 * np.exp(-((ax - .14) ** 2 + (Y + .66) ** 2 + (Z - .73) ** 2) / .008) + .018 * sm(.62, .75, Y)
length *= .22 + .78 * sm(-.84, -.62, Y); length *= .06 + .94 * sm(ER * 1.0, ER * 1.8, de); length *= .25 + .75 * sm(.06, .24, Z); mouth = np.exp(-((Z - .737) / .007) ** 2) * sm(-.80, -.83, Y); nose = 1 - sm(.018, .027, ln((P - V(0, -.872, .784)) * V(1, 1, 1.25))); pads = sm(.016, .006, Z); skin = np.clip(np.maximum.reduce([nose, pads, mouth]), 0, 1); length *= 1 - skin
vcol(B, 'Color', np.stack([bib, nose, length / .14, skin], -1)); comb = np.stack([X * 1.2, .9 + 0 * Y, -.45 - .3 * (Z - .4)], -1); face = sm(-.56, -.74, Y); comb = comb * (1 - face)[:, None] + np.stack([X * 4, .8 + 0 * Y, 5 * (Z - .79)], -1) * face[:, None]; leg = sm(.34, .22, Z) * sm(.62, .56, Y); comb = comb * (1 - leg)[:, None] + V(0, .25, -1) * leg[:, None]; comb -= N * (comb * N).sum(-1)[:, None]; comb /= np.maximum(ln(comb), 1e-5)[:, None]
B.data.attributes.new('_COMB', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.stack([comb[:, 0], comb[:, 2], -comb[:, 1]], -1).astype(np.float32).ravel()); B.data.materials.append(mat('Fur', (.02, .02, .024), .8))
def part(o, m, bone): o.data.materials.clear(); o.data.materials.append(m); o['bone'] = bone; parts.append(o); return o
def mirror(o, name): m = o.data.copy(); q = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(q); p = co(q); p[:, 0] *= -1; setco(q, p); m.flip_normals(); return q
parts = []; EB = V(.082, -.610, .905); ER3 = rot_xyz(-6, 20, 18)
def ear(p):
    q = (p - EB) @ ER3; u, w, v = q[..., 0], q[..., 1], q[..., 2]; h = .175; tt = np.clip(v / h, 0, 1); half = .082 * (1 - tt ** 1.35) + .004; w2 = w + .55 * u * u / .08 - .020 * tt
    o = np.maximum(np.maximum((np.abs(u) - half) * .9, np.abs(w2) - .026 * (1 - .6 * tt)), np.maximum(-v - .03, v - h)); return smax(o, -ell(np.stack([u, w2 + .030, v - .075], -1), (0, 0, 0), (.060, .030, .085)), .010)
E = mesh('Ear.L', ear, (-.04, -.78, .84), (.24, -.46, 1.14), .0055, faces=1600); d = (co(E) - EB) @ ER3; inn = sm(.0, -.012, d[:, 1] + .55 * d[:, 0] ** 2 / .08 - .02 * np.clip(d[:, 2] / .175, 0, 1)) * sm(.075, .045, np.abs(d[:, 0]) + .3 * np.clip(d[:, 2], 0, 1)); vcol(E, 'Color', np.concatenate([np.outer(1 - inn, V(.018, .017, .02)) + np.outer(inn, V(.34, .17, .16)), np.ones((len(d), 1))], 1)); EM = mat('Ear', (.03, .03, .03), .8); part(mirror(E, 'Ear.R'), EM, 'ear.R'); part(E, EM, 'ear.L')
def sphere(name, r, c, seg, rings, half=False):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); vs = [[bm.verts.new((c[0] + r * math.sin(th) * math.cos(2 * math.pi * i / seg), c[1] - r * math.cos(th), c[2] + r * math.sin(th) * math.sin(2 * math.pi * i / seg))) for i in range(seg)] for th in (math.pi * j / rings * (.5 if half else 1) for j in range(rings + 1))]
    for j in range(rings):
        for i in range(seg): bm.faces.new((vs[j][i], vs[j][(i + 1) % seg], vs[j + 1][(i + 1) % seg], vs[j + 1][i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); me.shade_smooth(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
for s, t in ((1, 'L'), (-1, 'R')):
    c = (EYE[0] * s, EYE[1], EYE[2]); e = sphere('Eye.' + t, ER, c, 40, 26); d = (co(e) - V(*c)) / ER; f = V(.34 * s, -.94, .02); f /= ln(f); r = np.cross(V(0, 0, 1), f); r /= ln(r); up = np.cross(f, r); vcol(e, 'Color', np.stack([(d @ r) * .5 + .5, (d @ up) * .5 + .5, np.clip(d @ f, 0, 1), np.ones(len(d))], -1)); part(e, mat('Eye', (.9, .55, .05), .05), 'eye.' + t)
    l = sphere('Lid.' + t, ER * 1.06, c, 24, 10, True); vcol(l, 'Color', np.tile((.02, .02, .024, 1), (len(l.data.vertices), 1))); part(l, mat('Lid', (.02, .02, .024), .8), 'lid.' + t)
W = []
for s in (1, -1):
    for k in range(10):
        r, c = k // 4, k % 4; o = Vector((s * (.036 + .010 * c), -.850 + .016 * c, .775 - .012 * r)); L = .24 + .045 * c + .03 * rng.random(); v = Vector((s, -.10 + .24 * c, .16 - .20 * r + .06 * rng.random())).normalized(); W.append(([o + v * L * (i / 9) + Vector((0, .08, -.16)) * L * (i / 9) ** 2 for i in range(10)], [.0019 * (1 - .85 * i / 9) for i in range(10)]))
    for k in range(3): o = Vector((s * (.05 + .014 * k), -.80 + .008 * k, .895)); W.append(([o + Vector((s * .05, -.03, .13)) * (i / 6) + Vector((s * .04, .05, -.01)) * (i / 6) ** 2 for i in range(7)], [.0014 * (1 - .8 * i / 6) for i in range(7)]))
wo = []
for i, (pts, rad) in enumerate(W): o = tube(f'w{i}', pts, rad, 4); n = len(pts); a = np.concatenate([np.repeat(np.arange(n) / (n - 1), 4), [0, 1]]); vcol(o, 'Color', np.stack([.9 + 0 * a, .9 + 0 * a, .92 + 0 * a, a], -1)); wo.append(o)
bpy.context.view_layer.objects.active = wo[0]
for o in bpy.context.scene.objects: o.select_set(o in wo)
bpy.ops.object.join(); WH = bpy.context.view_layer.objects.active; WH.name = 'Whiskers'; part(WH, mat('Whisker', (.9, .9, .92), .4), 'head')
A = bpy.data.objects.new('Rig', bpy.data.armatures.new('Rig')); bpy.context.scene.collection.objects.link(A); bpy.context.view_layer.objects.active = A
for o in bpy.context.scene.objects: o.select_set(o == A)
bpy.ops.object.mode_set(mode='EDIT'); eb = A.data.edit_bones
def bone(n, h, t, par=None, deform=True): b = eb.new(n); b.head, b.tail = h, t; b.use_deform = deform; b.parent = eb[par] if par else None
bone('root', (0, .4, 0), (0, .4, .1), None, False); bone('hips', (0, .36, .52), (0, .58, .53), 'root'); bone('spine1', (0, .34, .53), (0, .04, .54), 'hips'); bone('spine2', (0, .04, .54), (0, -.28, .54), 'spine1'); bone('neck', (0, -.28, .54), (0, -.52, .74), 'spine2'); bone('head', (0, -.52, .74), (0, -.84, .79), 'neck')
for s, t in ((1, 'L'), (-1, 'R')):
    x = lambda p: (p[0] * s, p[1], p[2]); bone('ear.' + t, x(EB), x(EB + V(.05, -.01, .16)), 'head'); bone('eye.' + t, x(EYE), x((EYE[0], EYE[1] - .1, EYE[2])), 'head', False); bone('lid.' + t, x(EYE), x((EYE[0], EYE[1] - .1, EYE[2])), 'head', False)
    bone('arm.' + t, x((.105, -.26, .46)), x((.104, -.165, .285)), 'spine2'); bone('fore.' + t, x((.104, -.165, .285)), x((.098, -.262, .062)), 'arm.' + t); bone('hand.' + t, x((.098, -.262, .062)), x((.098, -.37, .035)), 'fore.' + t)
    bone('thigh.' + t, x((.115, .38, .46)), x((.125, .27, .29)), 'hips'); bone('shin.' + t, x((.125, .27, .29)), x((.115, .520, .150)), 'thigh.' + t); bone('foot.' + t, x((.115, .520, .150)), x((.112, .38, .035)), 'shin.' + t)
tp = lambda k: (0, T0 + (T1 - T0) * k / NT, tailz(k / NT))
for i in range(NT): bone(f'tail{i}', tp(i), tp(i + 1), f'tail{i-1}' if i else 'hips')
bpy.ops.object.mode_set(mode='OBJECT')
for o in bpy.context.scene.objects: o.select_set(o in (B, A))
bpy.context.view_layer.objects.active = A; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for g in [g for g in B.vertex_groups if g.name.startswith('ear')]: B.vertex_groups.remove(g)
print('unweighted', sum(1 for v in B.data.vertices if not v.groups), 'of', len(B.data.vertices))
def smooth_weights(ob, it=4):
    ng = len(ob.vertex_groups); M = np.zeros((len(ob.data.vertices), ng), np.float32)
    for v in ob.data.vertices:
        for g in v.groups: M[v.index, g.group] = g.weight
    e = np.empty(len(ob.data.edges) * 2, np.int32); ob.data.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); cnt = np.bincount(e.ravel(), minlength=len(M))[:, None]
    for _ in range(it): acc = np.zeros_like(M); np.add.at(acc, e[:, 0], M[e[:, 1]]); np.add.at(acc, e[:, 1], M[e[:, 0]]); M = .5 * M + .5 * acc / np.maximum(cnt, 1)
    M = np.where(M >= np.sort(M, 1)[:, -4][:, None], M, 0); M /= np.maximum(M.sum(1, keepdims=True), 1e-6)
    for gi, g in enumerate(ob.vertex_groups):
        g.remove(range(len(M)))
        for i in np.nonzero(M[:, gi] > .004)[0]: g.add([int(i)], float(M[i, gi]), 'REPLACE')
smooth_weights(B)
for o in parts: b = o['bone']; del o['bone']; o.vertex_groups.new(name=b).add(range(len(o.data.vertices)), 1, 'REPLACE'); o.parent = A; o.modifiers.new('Armature', 'ARMATURE').object = A
for o in bpy.context.scene.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_attributes=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_skins=True, export_animations=False, export_def_bones=False, export_influence_nb=4)
print('RESULT cat', len(B.data.polygons), {o.name: len(o.data.polygons) for o in parts})
if png != '-':
    vcol(B, 'Prev', np.concatenate([V(.10, .10, .115) * (1 - skin[:, None]) * (1 - bib[:, None]) + bib[:, None] * V(.9, .88, .84) + skin[:, None] * V(.45, .25, .24), np.ones((len(P), 1))], 1))
    for m in bpy.data.materials: a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Prev' if m.name == 'Fur' else 'Color'; m.node_tree.links.new(a.outputs[0], next(n for n in m.node_tree.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled').inputs['Base Color'])
    for o in parts:
        if o.name.startswith('Lid'): o.hide_render = True
    sheet(png, [(1, -.02, .12), (.75, -1, .35), (0, -1, .1), (.3, -.2, 1)], (0, .25, .48), 7.6, world=.8); sheet(png.replace('.png', '_head.png'), [(.75, -1, .25), (0, -1, .05), (1, -.15, .1), (.5, -1, .9)], (0, -.70, .84), 1.9, world=.8)
