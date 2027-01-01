"""Signed-distance modelling helpers for headless Blender 5.2 (numpy + OpenVDB)."""
import bpy, numpy as np, openvdb as vdb, math
from mathutils import Vector

def V(*a): return np.array(a, np.float32)
def ln(p): return np.sqrt((p * p).sum(-1))

def rot_xyz(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = *(f(math.radians(a)) for a in (rx,) for f in (math.cos, math.sin)), *(f(math.radians(ry)) for f in (math.cos, math.sin)), *(f(math.radians(rz)) for f in (math.cos, math.sin))
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(np.float32)

def ell(p, c, r, R=None):
    q = p - V(*c)
    if R is not None: q = q @ R
    r = V(*r); k0 = ln(q / r); k1 = ln(q / (r * r))
    return np.where(k1 > 1e-6, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -r.min())

def cone(p, a, b, ra, rb):
    """Round cone between a and b."""
    a, b = V(*a), V(*b); ba = b - a; pa = p - a; h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return ln(pa - h[..., None] * ba) - (ra + (rb - ra) * h)

def chain(p, pts, k=.03):
    """Smooth union of round cones through (x, y, z, r) points."""
    d = None
    for a, b in zip(pts, pts[1:]):
        c = cone(p, a[:3], b[:3], a[3], b[3]); d = c if d is None else smin(d, c, k)
    return d

def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def mir(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q

def grad(fn, p, e=2e-3):
    g = np.stack([fn(p + V(*(e if i == j else 0 for j in range(3)))) - fn(p - V(*(e if i == j else 0 for j in range(3)))) for i in range(3)], -1)
    return g / np.maximum(ln(g), 1e-9)[..., None]

def mesh(name, fn, lo, hi, voxel, faces=None, snap=3):
    """Polygonise fn on a grid; optional QuadriFlow to `faces`; then snap vertices to the true surface."""
    lo, hi = V(*lo), V(*hi); n = np.ceil((hi - lo) / voxel).astype(int) + 1; vol = np.empty(n, np.float32)
    ys, zs = lo[1] + voxel * np.arange(n[1], dtype=np.float32), lo[2] + voxel * np.arange(n[2], dtype=np.float32); Y, Z = np.meshgrid(ys, zs, indexing='ij')
    for i in range(n[0]): vol[i] = fn(np.stack([np.full_like(Y, lo[0] + i * voxel), Y, Z], -1))
    g = vdb.FloatGrid(1.0); g.copyFromArray(np.clip(vol, -voxel * 6, voxel * 6)); pts, quads = g.convertToQuads(0.0)
    me = bpy.data.meshes.new(name); me.from_pydata((pts * voxel + lo).tolist(), [], quads[:, ::-1].tolist()); me.validate(); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if faces:
        relax(ob, 4)                       # evens out the tiny edges that make QuadriFlow reject volume meshes
        for o in bpy.context.selected_objects: o.select_set(False)
        bpy.context.view_layer.objects.active = ob; ob.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')   # QuadriFlow refuses the mesh without this
        r = bpy.ops.object.quadriflow_remesh(mode='FACES', target_faces=faces, use_mesh_symmetry=False, seed=1); me = ob.data
        if 'FINISHED' not in r: raise RuntimeError(f'quad remesh failed on {name}')
    if snap:
        p = co(ob)
        for _ in range(snap): p = p - grad(fn, p) * fn(p)[..., None] * .9
        setco(ob, p)
    me.shade_smooth(); return fix_normals(ob, fn)

def relax(ob, it):
    me = ob.data; p = co(ob); e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); n = np.bincount(e.ravel(), minlength=len(p))[:, None]
    for _ in range(it): a = np.zeros_like(p); np.add.at(a, e[:, 0], p[e[:, 1]]); np.add.at(a, e[:, 1], p[e[:, 0]]); p = .4 * p + .6 * a / np.maximum(n, 1)
    setco(ob, p)

def fix_normals(ob, fn):
    """Make face winding agree with the outward gradient."""
    me = ob.data; me.update(); nf = len(me.polygons); c = np.empty(nf * 3, np.float32); nn = np.empty(nf * 3, np.float32); me.polygons.foreach_get('center', c); me.polygons.foreach_get('normal', nn)
    if (grad(fn, c.reshape(-1, 3)) * nn.reshape(-1, 3)).sum(-1).mean() < 0: me.flip_normals()
    return ob

def co(ob):
    a = np.empty(len(ob.data.vertices) * 3, np.float32); ob.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def setco(ob, p): ob.data.vertices.foreach_set('co', np.asarray(p, np.float32).ravel()); ob.data.update()
def normals(ob):
    a = np.empty(len(ob.data.vertices) * 3, np.float32); ob.data.vertices.foreach_get('normal', a); return a.reshape(-1, 3)

def vcol(ob, name, rgba):
    at = ob.data.color_attributes.get(name) or ob.data.color_attributes.new(name, 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.asarray(rgba, np.float32).ravel())

def tube(name, pts, radii, seg=10, ring=None, closed_tip=True):
    """Swept tube through pts with per-point radius. ring(i) optionally modulates radius."""
    pts = [Vector(p) for p in pts]; vs, fs = [], []; up = Vector((0, 0, 1)); prev = None
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        u = (prev - t * prev.dot(t)).normalized() if prev else t.cross(up if abs(t.z) < .95 else Vector((1, 0, 0))).normalized(); w = t.cross(u); prev = u
        r = radii[i] * (ring(i) if ring else 1)
        for s in range(seg): a = 2 * math.pi * s / seg; vs.append(p + (u * math.cos(a) + w * math.sin(a)) * r)
    for i in range(len(pts) - 1):
        for s in range(seg): a, b = i * seg + s, i * seg + (s + 1) % seg; fs.append((a, b, b + seg, a + seg))
    if closed_tip: vs += [pts[0], pts[-1]]; n = len(vs); fs += [((s + 1) % seg, s, n - 2) for s in range(seg)] + [((len(pts) - 1) * seg + s, (len(pts) - 1) * seg + (s + 1) % seg, n - 1) for s in range(seg)]
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs], [], fs); me.validate(); me.shade_smooth(); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob

def mat(name, col, rough=.6, metal=0, **kw):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); b = next(n for n in m.node_tree.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m

def sheet(path, views, target, dist, res=(420, 420), lens=70, world=.35):
    """EEVEE contact sheet from several view directions (x, y, z); writes one PNG."""
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.view_transform = 'AgX'
    w = sc.world or bpy.data.worlds.new('W'); sc.world = w; next(n for n in w.node_tree.nodes if n.bl_idname == 'ShaderNodeBackground').inputs[0].default_value = (world * .8, world * .9, world * 1.1, 1)
    for nm, e, loc in (('K', 5, (3, -4, 5)), ('R', 4, (-3, 4, 3))):
        if nm not in bpy.data.objects:
            l = bpy.data.lights.new(nm, 'SUN'); l.energy = e; l.angle = .2; o = bpy.data.objects.new(nm, l); sc.collection.objects.link(o); o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.objects.get('Cam') or bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    cam.data.lens = lens; sc.camera = cam; ims = []
    for i, d in enumerate(views):
        d = Vector(d).normalized(); cam.location = Vector(target) + d * dist; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); f = f'{path}.{i}.png'; sc.render.filepath = f; bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(f); a = np.empty(res[0] * res[1] * 4, np.float32); im.pixels.foreach_get(a); ims.append(a.reshape(res[1], res[0], 4)); bpy.data.images.remove(im)
        import os; os.remove(f)
    cols = min(4, len(ims)); rows = -(-len(ims) // cols); S = np.zeros((rows * res[1], cols * res[0], 4), np.float32)
    for i, a in enumerate(ims): r, c = rows - 1 - i // cols, i % cols; S[r * res[1]:(r + 1) * res[1], c * res[0]:(c + 1) * res[0]] = a
    out = bpy.data.images.new('S', S.shape[1], S.shape[0]); out.pixels.foreach_set(S.ravel()); out.filepath_raw = path; out.file_format = 'PNG'; out.save()
