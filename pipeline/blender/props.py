"""Hand-built props. Args: outdir sheetdir [names...]. Forward -Y, up Z, 1 unit = 5 cm. Paint lives in vertex colours, response in the material."""
import bpy, bmesh, sys, os, math, random, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdf import *
from mathutils import Vector, Matrix, Euler
outd, shd, *names = sys.argv[sys.argv.index('--') + 1:]
random.seed(4); PI = math.pi
def link(name, me, m=None, loc=(0, 0, 0), rot=(0, 0, 0), par=None):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    if m: me.materials.append(m)
    if par: o.parent = par
    return o
def empty(name, loc=(0, 0, 0), par=None): o = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(o); o.location = loc; o.parent = par; return o
def bmo(name, f, m, bevel=0, seg=3, smooth=True, angle=35, **k):
    bm = bmesh.new(); f(bm); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bevel: es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angle)]; bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40))
    return link(name, me, m, **k)
def cube(s, c=(0, 0, 0), R=None): return lambda bm: bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(c) @ (R or Matrix()) @ Matrix.Diagonal((*s, 1)))
def cylf(r, h, c=(0, 0, 0), seg=32, R=None, r2=None): return lambda bm: bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, matrix=Matrix.Translation(c) @ (R or Matrix()))
def many(*fs): return lambda bm: [f(bm) for f in fs]
def lathe(name, prof, m, seg=48, **k):
    """prof: (r, z) list."""
    def f(bm):
        rings = [[bm.verts.new((r * math.cos(2 * PI * i / seg), r * math.sin(2 * PI * i / seg), z)) for i in range(seg)] if r > 1e-4 else [bm.verts.new((0, 0, z))] for r, z in prof]
        for a, b in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg; q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]; u = []
                for v in q:
                    if v not in u: u.append(v)
                if len(u) > 2: bm.faces.new(u)
    return bmo(name, f, m, **k)
def wire(name, paths, r, m, seg=8, closed=False, **k):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(1, seg // 4 - 1 + 1); cu.use_fill_caps = True
    for p in paths:
        s = cu.splines.new('POLY'); s.points.add(len(p) - 1); s.use_cyclic_u = closed
        for q, v in zip(s.points, p): q.co = (*v, 1)
    t = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(t); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); me.name = name; me.shade_smooth(); me.materials.clear(); return link(name, me, m, **k)
def circ(r, c, n=64, ax='x'): return [(c[0], c[1] + r * math.cos(2 * PI * i / n), c[2] + r * math.sin(2 * PI * i / n)) if ax == 'x' else (c[0] + r * math.cos(2 * PI * i / n), c[1] + r * math.sin(2 * PI * i / n), c[2]) for i in range(n)]
def paint(ob, fn, name='Color'): p = co(ob); c = np.array(fn(p), np.float32); vcol(ob, name, np.concatenate([c, np.ones((len(p), 1), np.float32)], 1) if c.shape[1] == 3 else c)
def text(body, size, depth, m, **k):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = body; cu.size = size; cu.extrude = depth; cu.bevel_depth = depth * .3; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; t = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(t); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); me.materials.clear(); return link('Text', me, m, **k)
def key(par, loc, rot, s=1, name='Key'):
    k = empty(name, loc, par); k.rotation_euler = rot; br = mat('Brass', (.80, .52, .20), .28, 1)
    bmo('KeyStem', cylf(.055 * s, .55 * s, (0, 0, .27 * s), 14), br, par=k); wire('KeyWings', [[(sx * (.20 * s + .19 * s * math.cos(a)), 0, .62 * s + .17 * s * math.sin(a)) for a in [2 * PI * i / 24 for i in range(24)]] for sx in (1, -1)], .045 * s, br, 12, True, par=k); return k

# ------------------------------------------------------------------ assets
def cage():
    W, D, H = 11, 6.6, 11.5; en = mat('Enamel', (.86, .80, .68), .35); ch = mat('Chrome', (.62, .64, .68), .25, 1); r = .075
    def tray(bm):
        o = [(-W, -D), (W, -D), (W, D), (-W, D)]; bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, 0, .15)) @ Matrix.Diagonal((2 * W + .6, 2 * D + .6, .3, 1)))
        for a, b, c in (((2 * W + .9), .3, (0, -D - .3)), ((2 * W + .9), .3, (0, D + .3)), (.3, 2 * D + .9, (-W - .3, 0)), (.3, 2 * D + .9, (W + .3, 0))): bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((*c, .85)) @ Matrix.Diagonal((a, b, 1.7, 1)))
    bmo('Tray', tray, en, .09); n = lambda L, s=.72: [(-L + 2 * L * i / round(2 * L / s)) for i in range(round(2 * L / s) + 1)]; dx0, dx1, dz = 3.2, 8.4, 6.6; P = []
    for x in n(W): P.append([(x, -D, 1.6 if not (dx0 - .1 < x < dx1 + .1) else dz), (x, -D, H), (x, D, H), (x, D, 1.6)])
    for y in n(D): P += [[(s * W, y, 1.6), (s * W, y, H)] for s in (1, -1)]
    for z in (4.2, 7.8): P += [[(-W, -D, z), (dx0, -D, z)] if z < dz else [(-W, -D, z), (W, -D, z)], [(-W, D, z), (W, D, z)], [(-W, -D, z), (-W, D, z)], [(W, -D, z), (W, D, z)]]
    P += [[(dx1, -D, 4.2), (W, -D, 4.2)]]; wire('Bars', P, r, ch, 8); Fz = [[(-W, -D, z), (W, -D, z), (W, D, z), (-W, D, z)] for z in (1.7, H)]; wire('Frame', Fz, .15, ch, 8, True); wire('Frame2', [[(sx * W, sy * D, 1.6), (sx * W, sy * D, H)] for sx in (1, -1) for sy in (1, -1)] + [[(dx0, -D, 1.6), (dx0, -D, dz), (dx1, -D, dz), (dx1, -D, 1.6)]], .13, ch, 8)
    d = empty('Door', (dx0, -D - .12, 0)); w = dx1 - dx0; wire('DoorWire', [[(x, 0, 1.75), (x, 0, dz - .1)] for x in [w * i / 7 for i in range(1, 7)]] + [[(0, 0, 4.2), (w, 0, 4.2)]], r, ch, 8, par=d); wire('DoorFrame', [[(.05, 0, 1.75), (w - .05, 0, 1.75), (w - .05, 0, dz - .1), (.05, 0, dz - .1)]], .11, ch, 8, True, par=d); bmo('Latch', cube((.7, .16, .34), (w - .1, -.14, 4.2)), mat('Brass', (.80, .52, .20), .28, 1), .05, par=d)
def wheel():
    R, w = 3.0, 1.15; pl = mat('Wheel', (.80, .36, .22), .32); ch = mat('Chrome', (.62, .64, .68), .25, 1); rim = empty('Rim'); wire('Rings', [circ(R, (s * w, 0, 0)) for s in (1, -1)] + [circ(R * .52, (-w, 0, 0))], .12, pl, 12, True, par=rim)
    def rungs(bm):
        for i in range(40): a = 2 * PI * i / 40; bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Rotation(a, 4, 'X') @ Matrix.Translation((0, 0, R)) @ Matrix.Diagonal((2 * w, .26, .10, 1)))
    bmo('Rungs', rungs, pl, .03, 2, par=rim); wire('Spokes', [[(-w, .25 * math.cos(a), .25 * math.sin(a)), (-w, R * math.cos(a), R * math.sin(a))] for a in [2 * PI * i / 8 for i in range(8)]], .07, ch, 8, par=rim); bmo('Hub', cylf(.42, .34, (-w - .05, 0, 0), 28, Matrix.Rotation(PI / 2, 4, 'Y')), pl, .07, par=rim)
    st = empty('Stand'); wire('Legs', [[(-w - .35, sy * 2.2, -3.45), (-w - .42, 0, .1)] for sy in (1, -1)] + [[(-w - .35, 2.2, -3.45), (1.3, 2.2, -3.45), (1.3, -2.2, -3.45), (-w - .35, -2.2, -3.45)], [(-w - .6, 0, 0), (-w + .1, 0, 0)]], .11, ch, 10, par=st)
def house():
    wd = mat('Wood', (.62, .40, .22), .75); dk = mat('WoodDark', (.30, .15, .08), .7); w, d, h = 2.5, 2.3, 2.7
    def walls(bm):
        for i in range(6):
            z = .06 + h * (i + .5) / 6
            bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, d, z)) @ Matrix.Diagonal((2 * w + .3, .26, h / 6 - .035, 1)))
            z0, z1 = z - (h / 6 - .035) / 2, z + (h / 6 - .035) / 2; hw = lambda q: 1.12 if q < 1.35 else math.sqrt(max(0, 1.12 ** 2 - (q - 1.35) ** 2))   # front planks stop at the round doorway
            for s in (1, -1):
                pr = [(s * (w + .15), z0), (s * (w + .15), z1)] + [(s * max(hw(q), .004), q) for q in (z1 + (z0 - z1) * t / 6 for t in range(7))]; F = [bm.verts.new((x, -d - .13, q)) for x, q in pr]; B = [bm.verts.new((x, -d + .13, q)) for x, q in pr]; n = len(pr)
                bm.faces.new(F if s > 0 else F[::-1]); bm.faces.new(B[::-1] if s > 0 else B); [bm.faces.new((F[i], B[i], B[(i + 1) % n], F[(i + 1) % n]) if s < 0 else (F[(i + 1) % n], B[(i + 1) % n], B[i], F[i])) for i in range(n)]
            for x in (-w, w): bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((x, 0, z)) @ Matrix.Diagonal((.26, 2 * d - .2, h / 6 - .035, 1)))
        for y in (-d, d): v = [bm.verts.new((x, y + s, z)) for s in (-.13, .13) for x, z in ((-w - .15, h + .05), (w + .15, h + .05), (0, h + 2.1))]; [bm.faces.new([v[i] for i in f]) for f in ((0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0))]
    o = bmo('Walls', walls, wd, .035, 2); me = o.data
    wire('Arch', [[(-1.18, -d - .15, .1), (-1.18, -d - .15, 1.35)] + [(1.18 * math.cos(PI - PI * i / 20), -d - .15, 1.35 + 1.18 * math.sin(PI * i / 20)) for i in range(21)] + [(1.18, -d - .15, .1)]], .10, dk, 10)
    def roof(bm):
        a = math.atan2(2.1, w + .15); L = math.hypot(2.1, w + .15) + .55
        for s in (1, -1):
            for r in range(6):
                for c in range(9): x = L * (r + .5) / 6; off = (r % 2) * .3; y = -d - .45 + (2 * d + .9) * (c + .5) / 9 + off * .4; mt = Matrix.Translation((0, 0, h + 2.32)) @ Matrix.Rotation(s * a, 4, 'Y') @ Matrix.Translation((s * x, y, .08 - .02 * r + random.uniform(-.02, .02))) @ Matrix.Rotation(s * -.10 + random.uniform(-.02, .02), 4, 'Y') @ Matrix.Diagonal((L / 6 * 1.35, (2 * d + .9) / 9 * .95, .11, 1)); bmesh.ops.create_cube(bm, size=1, matrix=mt)
    bmo('Roof', roof, mat('Shingle', (.40, .13, .09), .7), .03, 2); bmo('Sign', cube((1.9, .14, .72), (0, -d - .30, 3.35)), mat('Paint', (.90, .82, .64), .6), .06); text('NIB', .62, .03, dk, loc=(0, -d - .39, 3.33), rot=(PI / 2, 0, 0)); bmo('Floor', cube((2 * w, 2 * d, .12), (0, 0, .06)), wd)
def slipper():
    f = lambda p: smax(smin(smin(ell(p, (0, -1.6, .95), (1.35, 1.75, 1.05)), ell(p, (0, .9, .55), (1.15, 2.3, .62)), .6), cone(p, (0, -1.4, .3), (0, 2.2, .28), 1.15, .92), .3), -smin(ell(p, (0, 1.0, 1.25), (.86, 1.75, .78)), ell(p, (0, -.4, .95), (.80, 1.2, .55)), .3), .16)
    f2 = lambda p: smax(smin(f(p), smax(ell(mir(p), (.72, -1.75, 1.95), (.42, .22, .62), rot_xyz(0, 22, 0)), -ell(mir(p), (.74, -1.95, 1.98), (.24, .16, .42), rot_xyz(0, 22, 0)), .06), .22), -(p[..., 2] - .06), .08)
    o = mesh('Plush', f2, (-1.8, -3.8, -.1), (1.8, 3.6, 2.9), .055, faces=6500); P = co(o); N = normals(o); ins = np.clip(1 - ln((P - V(0, .6, 1.0)) / V(1.02, 2.2, .9)), 0, .12) / .12; ear = np.clip(1 - ln((mir(P) - V(.74, -1.98, 1.98)) / V(.28, .22, .46)), 0, .2) / .2; pale = np.clip(np.maximum(ins, ear), 0, 1); sole = np.clip((.22 - P[:, 2]) / .1, 0, 1); vcol(o, 'Color', np.stack([pale, pale, np.clip(.75 * (1 - sole) * (1 - .55 * pale), 0, 1), sole], -1)); o.data.materials.append(mat('Plush', (.03, .03, .035), .95))
    bmo('Sole', lambda bm: [cylf(1.12, .14, (0, -1.4, .09), 40)(bm), cylf(.9, .14, (0, 2.1, .09), 40)(bm), cube((1.95, 3.5, .14), (0, .35, .09))(bm)], mat('Rubber', (.10, .09, .09), .9))
    ye = mat('SlipEye', (.93, .74, .20), .25); bk = mat('Black', (.01, .01, .012), .15); S = lambda c, r, m, n: bmo(n, lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*r, 1))), m)
    for s in (1, -1): S((s * .52, -3.02, 1.36), (.30, .17, .32), ye, 'EyeS'); S((s * .50, -3.16, 1.36), (.09, .06, .25), bk, 'Pupil')
    S((0, -3.36, .98), (.17, .10, .11), mat('Pink', (.85, .42, .45), .5), 'NoseS'); wire('Wh', [[(s * .3, -3.25, .88 - .07 * i), (s * 1.0, -3.35, .95 - .16 * i), (s * 1.6, -3.1, .98 - .25 * i)] for s in (1, -1) for i in range(3)], .022, mat('Thread', (.85, .85, .85), .7), 6)
def beetle():
    red = mat('TinRed', (.62, .06, .05), .28, .55); bk = mat('TinBlack', (.03, .035, .045), .3, .6); cr = mat('TinCream', (.88, .78, .55), .35, .2)
    sh = lambda p: smax(ell(p, (0, .15, .28), (.86, 1.12, .82)), -(p[..., 2] - .26), .05)
    for s, t in ((1, 'L'), (-1, 'R')):
        o = mesh('Wing' + t, lambda p: smax(sh(p), .018 - s * p[..., 0], .03), (-1, -1.1, .1), (1, 1.4, 1.3), .016, faces=9000); d = co(o); spots = np.min([ln((d - V(s * x, y, z)) * V(1, 1, .6)) - r for x, y, z, r in ((.42, -.25, .88, .17), (.40, .35, 1.0, .20), (.60, .85, .55, .14), (.70, .15, .55, .13))], 0); k = np.clip(spots / .02 + .5, 0, 1)[:, None]; seam = np.clip((np.abs(d[:, :1]) - .045) / .01, 0, 1); paint(o, lambda p: V(.72, .05, .03) * k * seam + V(.02, .02, .025) * (1 - k * seam)); o.data.materials.append(mat('TinPaint', (.6, .05, .04), .22, .35))
    bmo('Chassis', lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=12, radius=1, matrix=Matrix.Translation((0, .1, .24)) @ Matrix.Diagonal((.93, 1.2, .16, 1))), bk)
    hd = mesh('Head', lambda p: smin(ell(p, (0, -1.02, .46), (.52, .40, .40)), ell(p, (0, -1.32, .34), (.34, .22, .18)), .12), (-.7, -1.7, -.1), (.7, -.5, 1), .035, faces=1200); hd.data.materials.append(bk)
    for s in (1, -1): lathe('EyeRing', [(0, .10), (.10, .09), (.155, .05), (.175, 0), (.15, -.04)], cr, 24, loc=(s * .25, -1.33, .62), rot=(PI / 2 - .35, 0, s * .28)); bmo('EyeDot', lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=.075, matrix=Matrix.Translation((s * .275, -1.43, .655))), bk)
    wire('Feelers', [[(s * .18, -1.25, .78), (s * .34, -1.52, 1.10), (s * .52, -1.78, 1.18)] for s in (1, -1)], .03, bk, 8)
    for i, s in enumerate((1, -1)):
        for j in range(3): wire(f'Leg{i}{j}', [[(0, 0, 0), (s * .28, 0, .14), (s * .46, 0, -.18)]], .05, bk, 8, loc=(s * .76, -.62 + .62 * j, .24))
    key(None, (0, .55, 1.0), (-.25, 0, 0), .95)
def tinmouse():
    g = mat('TinGrey', (.45, .50, .56), .25, .7); r = mat('TinRed', (.62, .06, .05), .28, .55); bk = mat('TinBlack', (.03, .035, .045), .3, .6)
    b = mesh('Body', lambda p: smax(smin(ell(p, (0, .15, .50), (.62, .95, .60)), cone(p, (0, -.4, .45), (0, -1.15, .28), .42, .10), .25), .10 - p[..., 2], .06), (-.9, -1.5, -.1), (.9, 1.3, 1.3), .02, faces=9000); p = co(b); st = np.clip((np.abs(np.abs(p[:, 1] - .1) - .28) - .05) / .015, 0, 1)[:, None]; low = np.clip((p[:, 2:3] - .32) / .02, 0, 1); paint(b, lambda p: (V(.33, .40, .47) * st + V(.72, .55, .20) * (1 - st)) * low + V(.65, .07, .05) * (1 - low)); b.data.materials.append(mat('TinPaint', (.5, .5, .5), .22, .35))
    for s in (1, -1): lathe('Ear', [(0, .02), (.20, .03), (.27, .06), (.29, .04), (.27, .0), (0, -.02)], r, 28, loc=(s * .34, -.42, .98), rot=(PI / 2 - .1, 0, s * .35)); bmo('Eye', lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=.07, matrix=Matrix.Translation((s * .23, -.86, .52))), bk); bmo('Wheel', cylf(.26, .13, (s * .56, .45, .24), 28, Matrix.Rotation(PI / 2, 4, 'Y')), r, .03)
    bmo('Nose', lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=.09, matrix=Matrix.Translation((0, -1.24, .28))), r); wire('TailW', [[(0, 1.0 + .12 * i, .40 + .22 * math.sin(i * .7) * i / 9) for i in range(10)]], .035, mat('Leather', (.25, .11, .05), .7), 8); key(None, (.58, .1, .62), (0, PI / 2 - .2, 0), 1.0)
def hum():
    w = mat('HumShell', (.80, .81, .83), .28); d = mat('HumDark', (.035, .038, .045), .35); ring = mat('HumRing', (.05, .25, .9), .3); R = 3.4
    lathe('Base', [(0, .22), (2.9, .22), (3.2, .34), (R, .62), (R, .92), (R - .02, .98)], d, 96); lathe('Shell', [(R - .02, .98), (R, 1.02), (R - .02, 1.52), (R - .16, 1.72), (R - .45, 1.80), (2.42, 1.82), (2.40, 1.76)], w, 96); lathe('Ring', [(2.42, 1.78), (2.38, 1.83), (2.26, 1.83), (2.22, 1.78)], ring, 96)
    lid = empty('Lid', (0, 2.2, 1.76)); lathe('LidTop', [(0, .10), (1.2, .095), (1.9, .07), (2.16, .04), (2.2, 0), (2.18, -.06), (0, -.08)], w, 80, par=lid, loc=(0, -2.2, 0)); lathe('Button', [(0, .26), (.32, .25), (.42, .20), (.44, .10), (.44, .02)], mat('HumButton', (.9, .16, .08), .3), 40, par=lid, loc=(0, -2.2, .06)); lathe('ButtonWell', [(.62, .10), (.58, .125), (.50, .11), (.47, .06)], d, 40, par=lid, loc=(0, -2.2, .02)); lathe('Bin', [(0, .9), (1.9, .9), (2.1, 1.74), (2.18, 1.75)], d, 64)
    bm_ = lambda bm: [cube((.5, .5, .28), (R * 1.0 * math.sin(a), -R * math.cos(a), .78), Matrix.Rotation(a, 4, 'Z'))(bm) for a in [math.radians(x) for x in range(-84, 85, 7)]]; bmo('Bumper', bm_, d, .05, 2)
    bmo('Turret', cylf(.62, .30, (0, 1.05, 2.0), 40), d, .06); bmo('Slot', cube((1.1, .14, .16), (0, -R - .01, 1.34)), ring, .04)
    for s in (1, -1): b = empty('Brush' + ('L' if s > 0 else 'R'), (s * 2.2, -2.3, .14)); wire('Bristle', [[(0, 0, .02), (1.5 * math.cos(a + o * .06), 1.5 * math.sin(a + o * .06), -.09)] for a in (0, 2 * PI / 3, 4 * PI / 3) for o in range(-3, 4)], .022, mat('Bristle', (.12, .12, .13), .8), 6, par=b); bmo('BrushHub', cylf(.22, .12, (0, 0, .04), 20), d, .03, par=b)
    bmo('Wheels', many(*[cylf(.52, .5, (s * 2.5, .3, .5), 28, Matrix.Rotation(PI / 2, 4, 'Y')) for s in (1, -1)]), d, .06)
def trap():
    wd = mat('Wood', (.66, .47, .28), .8); st = mat('Steel', (.55, .56, .58), .35, 1); bmo('Board', cube((1.7, 3.2, .22), (0, 0, .11)), wd, .03, 2); wire('Fix', [[(-.75, 0, .27), (.75, 0, .27)], [(-.2, -.35, .25), (.2, -.35, .25), (.26, -.95, .30), (-.26, -.95, .30), (-.2, -.35, .25)]], .035, st, 8)
    wire('Spring', [[(-.62 + .42 * i / 90, .13 * math.cos(i * .62), .27 + .13 * math.sin(i * .62)) for i in range(91)], [(.62 - .42 * i / 90, .13 * math.cos(i * .62), .27 + .13 * math.sin(i * .62)) for i in range(91)]], .026, st, 8); b = empty('Bar', (0, 0, .27)); wire('BarW', [[(-.70, 0, 0), (-.70, 1.35, .02), (.70, 1.35, .02), (.70, 0, 0)]], .055, st, 10, par=b)
    c = mesh('Cheese', lambda p: np.maximum.reduce([smax(smax(np.abs(p[..., 2] - .52) - .18, np.abs(p[..., 0]) - .24, .04), np.abs(p[..., 1] + .68) - .22, .04)] + [-(ln(p - V(*h)) - r) for *h, r in ((.12, -.9, .62, .08), (-.1, -.62, .72, .09), (.25, -.6, .5, .07), (-.22, -.8, .48, .06))]), (-.4, -1.05, .2), (.4, -.3, .85), .022, faces=900); c.data.materials.append(mat('Cheese', (.95, .66, .16), .45)); text('TRAP', .34, .008, mat('Ink', (.35, .05, .04), .8), loc=(0, .85, .225), rot=(0, 0, PI))
def seed():
    s = mesh('Seed', lambda p: (lambda t: ln(np.stack([p[..., 0] / 1.0, p[..., 1] * 1.75], -1)) - np.clip(.36 * np.sqrt(np.clip(1 - ((p[..., 2] - .44) / .62) ** 2, 0, 1)) * (1 - .52 * np.clip((p[..., 2] - .3) / .8, 0, 1)), 0, 1))(0) * .55, (-.5, -.35, -.25), (.5, .35, 1.15), .018, faces=1400, snap=0); a = co(s); a[:, 2] -= a[:, 2].min(); setco(s, a); u = np.arctan2(a[:, 1] * 1.75, a[:, 0]); w = np.abs(((u / (2 * PI) * 9 + .06 * np.sin(a[:, 2] * 9)) % 1) - .5); k = np.clip((w - .20) / .05, 0, 1)[:, None]; tip = np.clip((a[:, 2:3] - 1.0) / .08, 0, 1); paint(s, lambda p: (V(.90, .83, .66) * (1 - k) + V(.045, .035, .03) * k) * (1 - tip) + V(.75, .62, .42) * tip); s.data.materials.append(mat('SeedCoat', (.9, .8, .6), .42))
def crumb():
    for i in range(3):
        r = np.random.default_rng(i); c = r.uniform(-.07, .07, (6, 3)); o = mesh(f'Crumb{i}', lambda p: np.minimum.reduce([ln(p - q.astype(np.float32)) - rr for q, rr in zip(c, r.uniform(.05, .10, 6))]) if False else np.minimum.reduce([np.max(np.abs((p - q.astype(np.float32)) @ rot_xyz(*(q * 900))), -1) * .8 + .2 * ln(p - q.astype(np.float32)) - .07 for q in c]), (-.22,) * 3, (.22,) * 3, .02, faces=220, snap=0); d = co(o); paint(o, lambda p: V(.86, .60, .30) * (.75 + .5 * np.clip(ln(p) / .14, 0, 1))[:, None]); o.data.materials.append(mat('Crumb', (.86, .6, .3), .85)); o.location.x = i * .5 - .5
def button():
    b = lathe('Button', [(0, .05), (.26, .05), (.33, .09), (.40, .11), (.46, .08), (.47, .02), (.44, -.03), (0, -.04)], mat('Brass', (.80, .52, .20), .28, 1), 40); h = bmo('cut', many(*[cylf(.055, 1, (sx * .11, sy * .11, 0), 16) for sx in (1, -1) for sy in (1, -1)]), None); m = b.modifiers.new('b', 'BOOLEAN'); m.object = h; m.solver = 'EXACT'; me = bpy.data.meshes.new_from_object(b.evaluated_get(bpy.context.evaluated_depsgraph_get())); b.modifiers.clear(); b.data = me; bpy.data.objects.remove(h); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40))
def thimble():
    st = mat('Silver', (.72, .73, .76), .3, 1); lathe('Cap', [(0, .50), (.12, .495), (.20, .46), (.245, .38), (.30, .06), (.335, .04), (.34, 0), (.31, -.01), (.285, .05), (.22, .36), (0, .44)], st, 40); bmo('Dimples', lambda bm: [bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=.016, matrix=Matrix.Translation((r * math.cos(a), r * math.sin(a), z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Diagonal((.3, 1, 1, 1))) for j in range(6) for z in [.12 + .055 * j] for r in [.300 - (z - .06) * .172] for a in [2 * PI * (i + .5 * (j % 2)) / 26 for i in range(26)]], mat('SilverDark', (.25, .26, .29), .5, 1))

# ---- the furniture of Nib's cage. Chewed places are cut out for real and show pale wood.
def chew(o, bites, pale):
    """Bites a row of small spheres (x, y, z, r) out of a wooden part."""
    h = bmo('bites', many(*[(lambda bm, c=c: bmesh.ops.create_icosphere(bm, subdivisions=2, radius=c[3], matrix=Matrix.Translation(c[:3]))) for c in bites]), pale, smooth=False); m = o.modifiers.new('b', 'BOOLEAN'); m.object = h; m.solver = 'EXACT'; m.use_self = True; m.material_mode = 'TRANSFER'; bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; bpy.data.objects.remove(h); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40)); return o
def ledge(w, d, seed, sides):
    """Shelf board, top at z = 0, with gnawed edges and two brackets. sides: 'f' front (-Y), 'l', 'r'."""
    random.seed(seed); wd, pale, st = mat('Wood', (.62, .42, .24), .75), mat('WoodPale', (.86, .70, .46), .9), mat('Chrome', (.62, .64, .68), .25, 1); o = bmo('Board', cube((w, d, .30), (0, 0, -.15)), wd, .05, 3); B = []
    for s in sides:
        L = w if s == 'f' else d
        for _ in range(int(L * 2.2)): t = random.uniform(-.46, .46) * L; r = random.uniform(.11, .21); z = random.uniform(-.05, .05); B.append((t, -d / 2 - .02, z, r) if s == 'f' else ((-1 if s == 'l' else 1) * (w / 2 + .02), t, z, r))
    chew(o, B, pale); return o, st
def ledgea(): ledge(2.6, 6.4, 3, 'l')
def ledgeb(): ledge(3.9, 2.4, 8, 'fl')
def ladder():
    """Lies along +Z; the walking side is -Y with the slats' faces at y = 0."""
    L, w = 6.3, 1.7; random.seed(6); wd, dk, pale = mat('Wood', (.62, .42, .24), .75), mat('WoodDark', (.34, .19, .10), .7), mat('WoodPale', (.86, .70, .46), .9)
    for s in (1, -1): bmo('Rail', cube((.17, .24, L), (s * (w / 2 - .02), .17, L / 2)), dk, .05, 3)
    n = 16; o = bmo('Slats', many(*[cube((w - .22 + random.uniform(-.05, .05), .13, .27), (random.uniform(-.02, .02), .065, L * (i + .5) / n), Matrix.Rotation(random.uniform(-.03, .03), 4, 'Y')) for i in range(n)]), wd, .035, 2)
    chew(o, [(random.uniform(-.55, .55), -.03, L * (i + .5) / n + random.choice((.15, -.15)), random.uniform(.06, .10)) for i in (1, 2, 4, 5, 6, 9, 11, 12, 14)], pale)
def bell():
    """Hangs from the origin. 'Clapper' swings by itself."""
    br, dk = mat('Brass', (.80, .52, .20), .28, 1), mat('Iron', (.10, .09, .09), .5, .8)
    lathe('Cup', [(0, -.16), (.10, -.16), (.20, -.20), (.27, -.30), (.30, -.46), (.34, -.62), (.44, -.76), (.50, -.82), (.49, -.86), (.43, -.82), (.31, -.64), (.27, -.46), (.24, -.32), (.16, -.24), (0, -.21)], br, 48); wire('Loop', [circ(.09, (0, 0, -.09), 24)], .03, br, 10, True)
    c = empty('Clapper', (0, 0, -.24)); wire('Rod', [[(0, 0, 0), (0, 0, -.52)]], .022, dk, 8, par=c); bmo('Drop', lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=.085, matrix=Matrix.Translation((0, 0, -.54))), dk, par=c)
def rack():
    """Wool rack: a low tray (top at z = .62) with a comb of dowels behind it."""
    wd, dk = mat('Wood', (.62, .42, .24), .75), mat('WoodDark', (.34, .19, .10), .7); w = 3.3
    bmo('Tray', many(cube((w, .95, .12), (0, 0, .56)), cube((w, .10, .15), (0, -.45, .66))), wd, .03, 2); bmo('Legs', many(*[cube((.16, .16, h), (sx * (w / 2 - .12), sy * .38, h / 2)) for sx in (1, -1) for sy, h in ((-1, .56), (1, 1.75))]), dk, .03, 2)
    bmo('Bar', cylf(.075, w - .1, (0, .38, 1.66), 16, Matrix.Rotation(PI / 2, 4, 'Y')), wd); bmo('Comb', many(*[cylf(.04, 1.05, (-w / 2 + .35 + (w - .7) * i / 8, .38, 1.14), 10) for i in range(9)]), wd)
def bottle():
    """Origin at the tip of the spout. The bottle itself is glass and made in the game."""
    st, rd = mat('Chrome', (.62, .64, .68), .22, 1), mat('Cap', (.70, .10, .07), .4); path = [(0, .02, .05), (0, .16, .22), (0, .45, .56), (0, .80, .95), (0, 1.25, 1.28), (0, 1.62, 1.42), (0, 1.80, 1.50), (0, 1.85, 1.66)]
    o = tube('Spout', path, [.135, .135, .135, .135, .14, .15, .16, .17], 20); o.data.materials.append(st); wire('Lip', [[(.135 * math.cos(a), .02 + .135 * math.sin(a) * .72, .05 - .135 * math.sin(a) * .69) for a in [2 * PI * i / 28 for i in range(28)]]], .028, st, 10, True); bmo('Ball', lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=.105, matrix=Matrix.Translation((0, 0, .035))), st)
    lathe('CapL', [(0, 1.58), (.55, 1.58), (.62, 1.64), (.66, 1.78), (.95, 1.88), (1.0, 1.94), (1.0, 2.36), (.96, 2.42), (.86, 2.42)], rd, 56, loc=(0, 1.85, 0)); bmo('Ribs', many(*[cube((.05, .06, .40), (1.0 * math.cos(a), 1.85 + 1.0 * math.sin(a), 2.15), Matrix.Rotation(a + PI / 2, 4, 'Z')) for a in [2 * PI * i / 36 for i in range(36)]]), rd, .015, 1)
    for z in (3.2, 5.2): wire('Hold', [[(1.02 * math.cos(a), 1.85 + 1.02 * math.sin(a), z) for a in [2 * PI * i / 40 for i in range(40)]]], .05, st, 8, True)
    wire('Hook', [[(s * .55, 1.0, 3.2), (s * .55, .98, 5.2), (s * .55, .85, 5.62), (s * .55, .66, 5.62), (s * .55, .62, 5.35)] for s in (1, -1)], .05, st, 8)

ALL = dict(cage=(cage, 34), wheel=(wheel, 13), house=(house, 15), slipper=(slipper, 13), beetle=(beetle, 6.5), tinmouse=(tinmouse, 6), hum=(hum, 15), trap=(trap, 7), seed=(seed, 3.2), crumb=(crumb, 3), button=(button, 2.6), thimble=(thimble, 2.2),
    ledgea=(ledgea, 16), ledgeb=(ledgeb, 11), ladder=(ladder, 17), bell=(bell, 3.6), rack=(rack, 9), bottle=(bottle, 15))
os.makedirs(outd, exist_ok=True); os.makedirs(shd, exist_ok=True)
for nm in (names or ALL):
    bpy.ops.wm.read_factory_settings(use_empty=True); f, dist = ALL[nm]; f()
    for o in bpy.context.scene.objects: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{outd}/{nm}.glb', export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
    ob = [o for o in bpy.context.scene.objects if o.type == 'MESH']; bpy.context.view_layer.update(); pts = np.array([o.matrix_world @ Vector(c) for o in ob for c in o.bound_box]); lo, hi = pts.min(0), pts.max(0); print('RESULT', nm, 'tris', sum(len(p.vertices) - 2 for o in ob for p in o.data.polygons), 'lo', lo.round(2).tolist(), 'hi', hi.round(2).tolist())
    for m in bpy.data.materials:
        if m.name in ('TinPaint', 'SeedCoat', 'Crumb', 'Plush'): a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; m.node_tree.links.new(a.outputs[0], next(n for n in m.node_tree.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled').inputs['Base Color'])
    sheet(f'{shd}/p_{nm}.png', [(.7, -1, .5)], tuple((lo + hi) / 2), dist, (420, 420))
