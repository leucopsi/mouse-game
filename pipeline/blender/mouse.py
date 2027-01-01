"""Builds the hero mouse body, rig, groom masks and accessories. Forward is -Y, up Z, 1 unit = 5 cm. Args: out.glb sheet.png"""
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdf import *
from mathutils import Vector
out, png = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(3)

EYE, ER = (.158, -.785, .665), .083                       # eye centre (left) and radius
HAND, FOOT = (.155, -.33, .035), (.215, .28, .03)

def head(p):
    q = mir(p)
    d = ell(p, (0, -.63, .615), (.245, .275, .235))                       # cranium
    d = smin(d, ell(p, (0, -.56, .70), (.19, .20, .165)), .10)            # crown
    d = smin(d, cone(p, (0, -.74, .575), (0, -1.0, .515), .165, .062), .13)  # muzzle
    d = smin(d, ell(q, (.075, -.905, .505), (.075, .095, .062)), .06)     # whisker pads
    d = smin(d, ell(q, (.135, -.70, .505), (.115, .15, .10)), .09)        # cheeks
    d = smin(d, ell(p, (0, -.87, .447), (.062, .10, .04)), .05)           # chin
    d = smin(d, ell(q, (.125, -.775, .745), (.07, .085, .032), rot_xyz(20, 25, 0)), .06)   # brow ridge
    d = smax(d, -ell(q, (EYE[0] + .035, EYE[1] - .02, EYE[2]), (ER * 1.02,) * 3), .035)    # eye socket
    mouth = cone(q, (0, -1.0, .468), (.075, -.86, .452), .010, .008)
    d = smax(d, -mouth, .022)
    d = smax(d, -cone(p, (0, -1.07, .50), (0, -1.02, .462), .010, .008), .02)              # philtrum
    return d

def body(p):
    q = mir(p)
    d = ell(p, (0, .40, .415), (.335, .40, .335))                          # hips
    d = smin(d, ell(p, (0, .08, .44), (.315, .40, .32)), .18)              # loin
    d = smin(d, ell(p, (0, -.22, .425), (.262, .32, .285)), .16)           # ribcage
    d = smin(d, cone(p, (0, -.28, .47), (0, -.56, .59), .235, .20), .14)   # neck
    d = smin(d, ell(p, (0, .15, .27), (.25, .42, .17)), .12)               # belly
    d = smin(d, head(p), .09)
    d = smin(d, ell(q, (.215, .36, .30), (.145, .245, .225), rot_xyz(-18, 0, 0)), .10)     # haunch
    d = smin(d, chain(q, [(.25, .20, .20, .10), (.225, .47, .10, .056), (.218, .42, .055, .046)], .05), .07)   # shank
    d = smin(d, chain(q, [(.155, -.24, .36, .115), (.185, -.17, .20, .072), (.16, -.29, .085, .047), (.156, -.31, .055, .042)], .05), .07)  # arm
    d = smin(d, cone(p, (0, .70, .36), (0, .88, .31), .10, .045), .09)     # tail root
    return d

def paw(p, c, toes, palm, length, spread, r, curl=.35):
    """Small hand or foot: palm plus slightly bent digits with pads. Points forward (-Y)."""
    d = ell(p, c, palm); n = len(toes)
    for i, t in enumerate(toes):
        a = math.radians(t); L = length * (1 - .13 * abs(i - (n - 1) / 2)); bx, by = c[0] + math.sin(a) * palm[0] * .72, c[1] - math.cos(a) * palm[1] * .78
        k = (bx + math.sin(a) * L * .55 * spread, by - math.cos(a) * L * .55, c[2] + .012); e = (bx + math.sin(a) * L * spread, by - math.cos(a) * L, c[2] - .012)
        d = smin(d, chain(p, [(bx, by, c[2], r), (*k, r * .92), (*e, r * .95)], .01), .014); d = smin(d, ell(p, (e[0], e[1], e[2] - .002), (r * 1.18, r * 1.3, r)), .01)
    return d
hand = lambda p: smin(paw(p, HAND, (-38, -13, 12, 38), (.046, .052, .024), .085, 1.15, .0145), cone(p, (HAND[0], HAND[1] + .02, .07), HAND, .036, .03), .03)
foot = lambda p: smin(paw(p, FOOT, (-30, -14, 0, 14, 30), (.045, .075, .022), .10, 1.1, .0155), chain(p, [(.217, .44, .06, .040), (FOOT[0], FOOT[1] + .06, .035, .034)], .02), .035)

# ---------------------------------------------------------------- body mesh + groom
B = mesh('Body', body, (-.46, -1.12, -.02), (.46, .98, .98), .0125, faces=9000)
P, N = co(B), normals(B); X, Y, Z = P.T; ax = np.abs(X); sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
# coat: colour runs from nose to tail; cream chin, cheeks, chest and belly with a wandering edge; a blaze that fades out before the crown
wob = .026 * np.sin(8.3 * Y + 5 * X + 2) + .018 * np.sin(17 * Y - 9 * X + .7) + .012 * np.sin(31 * Y + 13 * X)
blaze = lambda w: (1 - sm(.35 * w, w, ax * (1 + 6 * wob))) * sm(-.44, -.60, Y) * sm(.50, .57, Z)
under = 1 - sm(.26, .42, Z + .10 * sm(0, .6, Y) + wob); cheeks = (1 - sm(.45, .56, Z + .7 * wob)) * sm(-.36, -.62, Y)
nib = np.clip(np.maximum.reduce([blaze(.075 + .035 * sm(-.78, -.98, Y)), under, cheeks]), 0, 1)
dot = np.clip(np.maximum.reduce([blaze(.085 + .05 * sm(-.75, -.98, Y)), under * .95, cheeks]), 0, 1)
de = ln(mir(P) - V(EYE[0], EYE[1], EYE[2])); length = .062 + .030 * sm(-.45, .1, Y) + .022 * (1 - sm(.25, .45, Z)) * sm(-.3, .1, Y) + .022 * np.exp(-((ax - .17) ** 2 + (Y + .62) ** 2 + (Z - .5) ** 2) / .012)
length *= .30 + .70 * sm(-.98, -.62, Y); length *= .12 + .88 * sm(ER * .95, ER * 1.75, de); length *= .22 + .78 * sm(.05, .22, Z); length *= 1 - .85 * sm(.74, .86, Y) * (1 - sm(.36, .44, Z)); length *= sm(-1.06, -1.0, Y) * .9 + .1
nose = 1 - sm(.045, .066, ln((P - V(0, -1.045, .528)) * V(1, 1, 1.2))); skin = np.maximum.reduce([nose, 1 - sm(.045, .085, Z), .8 * sm(.80, .88, Y)]); length *= 1 - skin
vcol(B, 'Color', np.stack([nib, dot, length / .14, skin], -1))
# comb: back along the body, down the flanks, projected on the surface; stored as UV pair (azimuth around the normal frame is rebuilt in the shader)
comb = np.stack([X * .9, .85 + 0 * Y, -.55 - .2 * (Z - .4)], -1); face = sm(-.5, -.75, Y); comb = comb * (1 - face)[:, None] + np.stack([X * 3.0, .9 + 0 * Y, .35 * np.sign(Z - .56) * np.minimum(1, np.abs(Z - .56) * 6)], -1) * face[:, None]
comb -= N * (comb * N).sum(-1)[:, None]; comb /= np.maximum(ln(comb), 1e-5)[:, None]
at = B.data.attributes.new('_COMB', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', np.stack([comb[:, 0], comb[:, 2], -comb[:, 1]], -1).astype(np.float32).ravel())   # already in glTF axes
B.data.materials.append(mat('Fur', (.62, .30, .13), .8))

# ---------------------------------------------------------------- skin parts
SK = mat('Skin', (.86, .50, .46), .48, Subsurface_Weight=.0)
def part(ob, m, bone, col=None): ob.data.materials.append(m); ob['bone'] = bone; return ob
def mirror(ob, name):
    m = ob.data.copy(); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); p = co(o); p[:, 0] *= -1; setco(o, p); m.flip_normals(); return o
parts = []
for nm, fn, lo, hi, f in (('Hand', hand, (.03, -.52, -.01), (.28, -.24, .12), 1300), ('Foot', foot, (.08, .04, -.01), (.36, .50, .12), 1500)):
    o = mesh(nm + '.L', fn, lo, hi, .0045, faces=f); p = co(o); s = .5 + .5 * np.clip((p[:, 2] - .02) / .05, 0, 1); tip = np.clip((HAND[1] - .06 - p[:, 1]) / .06, 0, 1) if nm == 'Hand' else np.clip((FOOT[1] - .09 - p[:, 1]) / .06, 0, 1)
    vcol(o, 'Color', np.stack([.90 + .08 * s, .56 + .14 * s - .08 * tip, .52 + .13 * s - .06 * tip, 0 * s + 1], -1)); part(o, SK, nm.lower() + '.L'); parts += [o, part(mirror(o, nm + '.R'), SK, nm.lower() + '.R')]; parts[-1].data.materials.pop(index=1)

# ears: cupped, thick rim, a fold at the base; inner side carries veins through vertex colour
def ear():
    nu, nv = 30, 14; vs, fs, cs = [], [], []
    for side in (0, 1):
        for j in range(nv + 1):
            t = j / nv
            for i in range(nu):
                a = 2 * math.pi * i / nu; r = t ** .85; w, h = .205, .245; x, z = math.cos(a) * r * w * (1 - .22 * max(0, -math.sin(a)) * r), math.sin(a) * r * h + h * .86
                cup = .085 * (1 - r * r) + .035 * math.cos(a * 2) * r * r; fold = .05 * math.exp(-((x + .05) / .05) ** 2) * max(0, 1 - z / .22); y = cup + fold * .6; rim = .012 + .010 * math.exp(-((r - .97) / .10) ** 2); y += (-rim if side == 0 else rim) * (1 - .92 * (r > .999))
                vs.append((x, y, z)); vein = .5 + .5 * math.sin(a * 9 + 3 * math.sin(r * 5)); cs.append((.93 - .10 * (1 - r), .52 + .10 * r - .04 * vein * (1 - r), .50 + .10 * r - .03 * vein * (1 - r), 1) if side == 0 else (.72, .42, .34, 1))
    for side in (0, 1):
        o = side * (nv + 1) * nu
        for j in range(nv):
            for i in range(nu): a, b, c, d = o + j * nu + i, o + j * nu + (i + 1) % nu, o + (j + 1) * nu + (i + 1) % nu, o + (j + 1) * nu + i; fs.append((a, b, c, d) if side == 0 else (d, c, b, a))
    o2 = (nv + 1) * nu; fs += [(nv * nu + i, nv * nu + (i + 1) % nu, o2 + nv * nu + (i + 1) % nu, o2 + nv * nu + i)[::1] for i in range(nu)]
    me = bpy.data.meshes.new('Ear.L'); me.from_pydata(vs, [], fs); me.validate(); ob = bpy.data.objects.new('Ear.L', me); bpy.context.scene.collection.objects.link(ob); vcol(ob, 'Color', cs)
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); me.shade_smooth(); return ob
EARB = Vector((.135, -.545, .785)); E = ear(); R = rot_xyz(-14, 30, 24); setco(E, co(E) @ R.T + V(*EARB)); part(E, mat('Ear', (.9, .55, .5), .55), 'ear.L'); parts += [E, part(mirror(E, 'Ear.R'), bpy.data.materials['Ear'], 'ear.R')]; parts[-1].data.materials.pop(index=1)

# eyes: sphere with an iris ring in vertex colour; lid: a slightly larger half shell rotated by the game
def sphere(name, r, c, seg=28, rings=18, half=False):
    vs, fs = [], []
    for j in range(rings + 1):
        th = math.pi * j / rings * (.5 if half else 1)
        for i in range(seg): ph = 2 * math.pi * i / seg; vs.append((c[0] + r * math.sin(th) * math.cos(ph), c[1] - r * math.cos(th), c[2] + r * math.sin(th) * math.sin(ph)))
    for j in range(rings):
        for i in range(seg): a, b = j * seg + i, j * seg + (i + 1) % seg; fs.append((a, b, b + seg, a + seg))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); me.shade_smooth(); return ob
for s, tag in ((1, 'L'), (-1, 'R')):
    c = (EYE[0] * s, EYE[1], EYE[2]); e = sphere('Eye.' + tag, ER, c, 64, 40); p = co(e) - V(*c); d = p / ER; look = V(.62 * s, -.78, .08); look /= ln(look); a = (d @ look); iris = sm(.60, .74, a); pup = sm(.80, .84, a); col = np.outer(1 - iris, V(.012, .008, .006)) + np.outer(iris * (1 - pup), V(.16, .065, .02)) + np.outer(pup, V(.002, .002, .003)); vcol(e, 'Color', np.concatenate([col, np.ones((len(d), 1))], 1))
    part(e, mat('Eye', (.01, .008, .006), .04), 'eye.' + tag); parts.append(e)
    l = sphere('Lid.' + tag, ER * 1.07, c, 24, 9, True); vcol(l, 'Color', np.tile((.42, .19, .085, 1), (len(l.data.vertices), 1))); part(l, mat('Lid', (.42, .19, .085), .8), 'lid.' + tag); parts.append(l)
NO = mesh('Nose', lambda p: smax(smin(ell(p, (0, -1.052, .533), (.040, .030, .027)), ell(mir(p), (.022, -1.045, .525), (.021, .026, .020)), .02), -ell(mir(p), (.030, -1.070, .521), (.009, .012, .006)), .010), (-.07, -1.10, .48), (.07, -1.0, .58), .003, faces=700); vcol(NO, 'Color', np.tile((.93, .47, .47, 1), (len(NO.data.vertices), 1))); parts.append(part(NO, mat('Nose', (.93, .47, .47), .28), 'head'))

# tail: tapered, fine rings, relaxed S
tn = 72; tp = [(.05 * math.sin(t * 5) * t, .84 + 1.55 * t, .30 - .255 * min(1, t * 2.6) ** .8 + .02 * t) for t in (i / (tn - 1) for i in range(tn))]; TL = tube('Tail', tp, [.047 * (1 - .82 * (i / (tn - 1)) ** .9) for i in range(tn)], 12, lambda i: 1 + .05 * (i % 2)); tt = np.clip((co(TL)[:, 1] - .84) / 1.55, 0, 1); vcol(TL, 'Color', np.stack([.80 + .12 * tt, .46 + .10 * tt, .42 + .10 * tt, 1 + 0 * tt], -1)); part(TL, SK, 'tail'); parts.append(TL)

# whiskers: 9 a side plus brow hairs, as thin tapered tubes; colour alpha = distance from root for the game's sway
W = []
for s in (1, -1):
    for k in range(9):
        row, colm = k // 3, k % 3; o = Vector((s * (.070 + .012 * colm), -.965 + .040 * colm, .535 - .026 * row)); L = .50 + .11 * colm + .05 * rng.random(); dirv = Vector((s * (1.0), -.18 + .42 * colm + .1 * rng.random(), .32 - .34 * row + .08 * rng.random())).normalized(); n = 9
        W.append(([o + dirv * L * (t := i / (n - 1)) + Vector((0, .10 * t * t, -.10 * t * t)) * L for i in range(n)], [.0044 * (1 - .85 * i / (n - 1)) for i in range(n)]))
    for k in range(2): o = Vector((s * (.13 + .02 * k), -.80 + .03 * k, .765)); W.append(([o + Vector((s * .10, -.04, .20)) * (i / 5) + Vector((s * .03, .06, 0)) * (i / 5) ** 2 for i in range(6)], [.0024 * (1 - .85 * i / 5) for i in range(6)]))
wo = []
for i, (pts, rad) in enumerate(W): o = tube(f'w{i}', pts, rad, 4); n = len(pts); a = np.concatenate([np.repeat(np.arange(n) / (n - 1), 4), [0, 1]]); vcol(o, 'Color', np.stack([.95 + 0 * a, .93 + 0 * a, .88 + 0 * a, a], -1)); wo.append(o)
bpy.context.view_layer.objects.active = wo[0]
for o in bpy.context.scene.objects: o.select_set(o in wo)
bpy.ops.object.join(); WH = bpy.context.view_layer.objects.active; WH.name = 'Whiskers'; parts.append(part(WH, mat('Whisker', (.95, .93, .88), .35), 'head'))

# ---------------------------------------------------------------- armature
A = bpy.data.objects.new('Rig', bpy.data.armatures.new('Rig')); bpy.context.scene.collection.objects.link(A); bpy.context.view_layer.objects.active = A; bpy.ops.object.mode_set(mode='EDIT'); eb = A.data.edit_bones
def bone(n, h, t, par=None, deform=True): b = eb.new(n); b.head, b.tail = h, t; b.use_deform = deform; b.parent = eb[par] if par else None; return b
bone('root', (0, .4, 0), (0, .4, .1), deform=False); bone('hips', (0, .45, .42), (0, .70, .38), 'root'); bone('spine1', (0, .42, .44), (0, .10, .47), 'hips'); bone('spine2', (0, .10, .47), (0, -.20, .46), 'spine1'); bone('neck', (0, -.20, .46), (0, -.47, .56), 'spine2'); bone('head', (0, -.47, .56), (0, -.98, .53), 'neck')
for s, t in ((1, 'L'), (-1, 'R')):
    x = lambda p: (p[0] * s, p[1], p[2])
    bone('ear.' + t, x(EARB), x((.27, -.55, 1.12)), 'head'); bone('eye.' + t, x(EYE), x((EYE[0], EYE[1] - .1, EYE[2])), 'head', False); bone('lid.' + t, x(EYE), x((EYE[0], EYE[1] - .1, EYE[2])), 'head', False)
    bone('arm.' + t, x((.15, -.25, .38)), x((.185, -.17, .20)), 'spine2'); bone('fore.' + t, x((.185, -.17, .20)), x((.157, -.31, .055)), 'arm.' + t); bone('hand.' + t, x((.157, -.31, .055)), x((.155, -.43, .03)), 'fore.' + t)
    bone('thigh.' + t, x((.19, .42, .36)), x((.255, .20, .20)), 'hips'); bone('shin.' + t, x((.255, .20, .20)), x((.22, .47, .08)), 'thigh.' + t); bone('foot.' + t, x((.22, .47, .08)), x((.215, .18, .03)), 'shin.' + t)
NT = 9
for i in range(NT): f = lambda k: tp[min(tn - 1, round(k * (tn - 1) / NT))]; bone(f'tail{i}', f(i), f(i + 1), f'tail{i-1}' if i else 'hips')
bpy.ops.object.mode_set(mode='OBJECT')
for o in bpy.context.scene.objects: o.select_set(o in (B, A))
bpy.context.view_layer.objects.active = A; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for g in [g for g in B.vertex_groups if g.name.startswith(('hand', 'ear'))]: B.vertex_groups.remove(g)
nw = sum(1 for v in B.data.vertices if not v.groups); print('unweighted', nw, 'of', len(B.data.vertices))
def smooth_weights(ob, it=3):
    ng = len(ob.vertex_groups); Wm = np.zeros((len(ob.data.vertices), ng), np.float32)
    for v in ob.data.vertices:
        for g in v.groups: Wm[v.index, g.group] = g.weight
    e = np.empty(len(ob.data.edges) * 2, np.int32); ob.data.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); cnt = np.bincount(e.ravel(), minlength=len(Wm))[:, None]
    for _ in range(it): acc = np.zeros_like(Wm); np.add.at(acc, e[:, 0], Wm[e[:, 1]]); np.add.at(acc, e[:, 1], Wm[e[:, 0]]); Wm = .5 * Wm + .5 * acc / np.maximum(cnt, 1)
    top = np.sort(Wm, 1)[:, -4][:, None]; Wm = np.where(Wm >= top, Wm, 0); Wm /= np.maximum(Wm.sum(1, keepdims=True), 1e-6)
    for gi, g in enumerate(ob.vertex_groups):
        g.remove(range(len(Wm)))
        for i in np.nonzero(Wm[:, gi] > .004)[0]: g.add([int(i)], float(Wm[i, gi]), 'REPLACE')
smooth_weights(B)
for o in parts:
    b = o['bone']; del o['bone']
    if b == 'tail':
        s = np.clip((co(o)[:, 1] - .84) / 1.55, 0, 1) * NT - .5; i0 = np.clip(np.floor(s), 0, NT - 1).astype(int); fr = np.clip(s - i0, 0, 1); gs = [o.vertex_groups.new(name=f'tail{i}') for i in range(NT)]
        for v in range(len(s)): gs[i0[v]].add([v], float(1 - fr[v]), 'ADD'); gs[min(NT - 1, i0[v] + 1)].add([v], float(fr[v]), 'ADD')
    else: o.vertex_groups.new(name=b).add(range(len(o.data.vertices)), 1, 'REPLACE')
    o.parent = A; m = o.modifiers.new('Armature', 'ARMATURE'); m.object = A

os.makedirs(os.path.dirname(out), exist_ok=True)
for o in bpy.context.scene.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_attributes=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_skins=True, export_animations=False, export_def_bones=False, export_influence_nb=4)
print('RESULT body', len(B.data.polygons), 'parts', {o.name: len(o.data.polygons) for o in parts})
if png != '-':   # preview: vertex colours, no fur
    cm = np.where(nib[:, None] > .5, V(.85, .80, .72), V(.50, .22, .08)) * (1 - skin[:, None]) + skin[:, None] * V(.9, .5, .47); vcol(B, 'Prev', np.concatenate([cm, np.ones((len(cm), 1))], 1))
    for m in bpy.data.materials:
        a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Prev' if m.name == 'Fur' else 'Color'; m.node_tree.links.new(a.outputs[0], next(n for n in m.node_tree.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled').inputs['Base Color'])
    for o in parts:
        if o.name.startswith('Lid'): o.hide_render = True
    sheet(png, [(1, -.02, .12), (.75, -1, .35), (0, -1, .1), (.3, -.2, 1), (-.9, .9, .5), (.6, -1, -.15), (0, 1, .3), (-1, -.4, .2)], (0, -.02, .48), 5.2); 
    sheet(png.replace('.png', '_head.png'), [(.75, -1, .25), (0, -1, .05), (1, -.15, .1), (.5, -1, .9)], (0, -.72, .66), 2.4)
