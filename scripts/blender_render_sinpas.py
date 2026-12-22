import bpy
import bmesh
import json
import math
import os
from mathutils import Vector

ROOT = "/home/pc/Desktop/sinaps"
PLAN_PATH = os.path.join(ROOT, "src/data/plans/3S.json")
FURN_PATH = os.path.join(ROOT, "src/data/plans/3S.furniture.json")
TEX_DIR = os.path.join(ROOT, "public/textures")
HDRI_PATH = os.path.join(ROOT, "public/hdri/sky.hdr")
CITY_IMG = os.path.join(ROOT, "public/renders/exterior/aerial.jpg")
FURN_DIR = os.path.join(ROOT, "public/models/furniture")
OUT_PANO_DIR = os.path.join(ROOT, "public/panoramas")
os.makedirs(OUT_PANO_DIR, exist_ok=True)

FURN_SIZES_MM = {
    "bed_double": (1600, 2000),
    "bed_single": (900, 2000),
    "nightstand": (450, 400),
    "wardrobe": (1800, 600),
    "dresser": (1200, 450),
    "desk": (1200, 1050),
    "sofa_3": (2200, 950),
    "sofa_2": (1700, 900),
    "armchair": (800, 800),
    "coffee_table": (1100, 600),
    "side_table": (450, 450),
    "tv_unit": (1600, 400),
    "rug": (2000, 1400),
    "dining_4": (1200, 1700),
    "dining_6": (1800, 1700),
    "dining_2": (750, 1550),
    "kitchen_line": (2400, 600),
    "fridge": (600, 650),
    "bath": (1700, 750),
    "shower": (900, 900),
    "wc": (400, 650),
    "basin": (600, 450),
    "washer": (600, 600),
    "shelves": (1200, 400),
    "shoe_cabinet": (1000, 350),
    "bench": (1000, 400),
    "lounge_chair": (650, 650),
    "cafe_table": (550, 550),
    "plant_l": (700, 700),
    "plant_m": (500, 500),
    "plant_s": (350, 350),
    "floor_lamp": (400, 400),
}

GLTF_MODELS = {
    "sofa": os.path.join(FURN_DIR, "sofa_02/sofa_02_1k.gltf"),
    "armchair": os.path.join(FURN_DIR, "modern_arm_chair_01/modern_arm_chair_01_1k.gltf"),
    "coffee": os.path.join(FURN_DIR, "modern_coffee_table_01/modern_coffee_table_01_1k.gltf"),
    "dining_table": os.path.join(FURN_DIR, "dining_table/dining_table_1k.gltf"),
    "dining_chair": os.path.join(FURN_DIR, "dining_chair_02/dining_chair_02_1k.gltf"),
    "cabinet": os.path.join(FURN_DIR, "modern_wooden_cabinet/modern_wooden_cabinet_1k.gltf"),
    "lamp": os.path.join(FURN_DIR, "modern_ceiling_lamp_01/modern_ceiling_lamp_01_1k.gltf"),
    "side_table": os.path.join(FURN_DIR, "side_table_01/side_table_01_1k.gltf"),
    "vase": os.path.join(FURN_DIR, "ceramic_vase_01/ceramic_vase_01_1k.gltf"),
    "plant1": os.path.join(FURN_DIR, "potted_plant_01/potted_plant_01_1k.gltf"),
    "plant2": os.path.join(FURN_DIR, "potted_plant_02/potted_plant_02_1k.gltf"),
}

# Clear default scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Configure Cycles CPU + OpenImageDenoise + AgX (zero VRAM conflict, crisp photorealistic raytracing!)
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 48
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.03
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 3
scene.cycles.transmission_bounces = 4

scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass
scene.view_settings.exposure = 0.25

# World Sky HDRI
world = bpy.data.worlds.new("SinpasSky")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs["Strength"].default_value = 1.65
w_env = wn.new("ShaderNodeTexEnvironment")
w_env.image = bpy.data.images.load(HDRI_PATH)
wl.new(w_env.outputs["Color"], w_bg.inputs["Color"])
wl.new(w_bg.outputs["Background"], w_out.inputs["Surface"])


# Helper: Create PBR material from Poly Haven texture set
def make_pbr_mat(name, folder=None, prefix=None, res="1k", scale=0.6, tint=(1, 1, 1, 1), rough=0.5, metal=0.0, use_diff=True, normal_str=0.45):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal

    if folder and prefix:
        tc = nodes.new("ShaderNodeTexCoord")
        mp = nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (scale, scale, scale)
        links.new(tc.outputs["Object"], mp.inputs["Vector"])

        diff_path = os.path.join(TEX_DIR, folder, f"{prefix}_diffuse_{res}.jpg")
        norm_path = os.path.join(TEX_DIR, folder, f"{prefix}_nor_gl_{res}.jpg")
        rough_path = os.path.join(TEX_DIR, folder, f"{prefix}_rough_{res}.jpg")

        if use_diff and os.path.exists(diff_path):
            tex_d = nodes.new("ShaderNodeTexImage")
            tex_d.image = bpy.data.images.load(diff_path)
            tex_d.projection = "BOX"
            tex_d.projection_blend = 0.2
            links.new(mp.outputs["Vector"], tex_d.inputs["Vector"])
            mix = nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 1.0
            mix.inputs[7].default_value = tint
            links.new(tex_d.outputs["Color"], mix.inputs[6])
            links.new(mix.outputs[2], bsdf.inputs["Base Color"])
        else:
            bsdf.inputs["Base Color"].default_value = tint

        if os.path.exists(rough_path):
            tex_r = nodes.new("ShaderNodeTexImage")
            tex_r.image = bpy.data.images.load(rough_path)
            tex_r.image.colorspace_settings.name = "Non-Color"
            tex_r.projection = "BOX"
            links.new(mp.outputs["Vector"], tex_r.inputs["Vector"])
            links.new(tex_r.outputs["Color"], bsdf.inputs["Roughness"])

        if os.path.exists(norm_path):
            tex_n = nodes.new("ShaderNodeTexImage")
            tex_n.image = bpy.data.images.load(norm_path)
            tex_n.image.colorspace_settings.name = "Non-Color"
            tex_n.projection = "BOX"
            links.new(mp.outputs["Vector"], tex_n.inputs["Vector"])
            nmap = nodes.new("ShaderNodeNormalMap")
            nmap.inputs["Strength"].default_value = normal_str
            links.new(tex_n.outputs["Color"], nmap.inputs["Color"])
            links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    else:
        bsdf.inputs["Base Color"].default_value = tint

    return mat


def make_emissive_mat(name, color=(1.0, 0.84, 0.58, 1.0), strength=6.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = color
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


def make_glass_mat(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.94, 0.97, 1.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.03
    bsdf.inputs["Transmission Weight"].default_value = 0.92
    bsdf.inputs["IOR"].default_value = 1.48
    return mat


MATS = {
    "oak": make_pbr_mat("OakFloor", "laminate_floor", "laminate_floor", "2k", 0.52, (0.98, 0.88, 0.72, 1), 0.42, normal_str=0.5),
    "marble": make_pbr_mat("MarbleHall", "marble_01", "marble_01", "1k", 0.55, (0.97, 0.95, 0.91, 1), 0.25, normal_str=0.25),
    "tile": make_pbr_mat("BathTile", "grey_tiles", "grey_tiles", "1k", 0.75, (0.93, 0.90, 0.86, 1), 0.38, normal_str=0.35),
    "terrace": make_pbr_mat("Terrace", "patio_tiles", "patio_tiles", "1k", 0.55, (0.93, 0.91, 0.88, 1), 0.65, normal_str=0.4),
    "wall": make_pbr_mat("PlasterWall", "grey_plaster", "grey_plaster", "1k", 0.8, (0.93, 0.90, 0.85, 1), 0.82, use_diff=False, normal_str=0.18),
    "ceiling": make_pbr_mat("Ceiling", tint=(0.96, 0.95, 0.93, 1), rough=0.88),
    "walnut": make_pbr_mat("Walnut", "mocha_oak_veneer", "mocha_oak_veneer", "1k", 0.85, (0.72, 0.56, 0.42, 1), 0.38, normal_str=0.35),
    "white_oak": make_pbr_mat("WhiteOak", "white_oak_veneer", "white_oak_veneer", "1k", 0.85, (0.92, 0.80, 0.65, 1), 0.42, normal_str=0.35),
    "linen": make_pbr_mat("CreamLinen", "rough_linen", "rough_linen", "1k", 1.8, (0.88, 0.84, 0.78, 1), 0.9, use_diff=False, normal_str=0.55),
    "sage": make_pbr_mat("SageFabric", "rough_linen", "rough_linen", "1k", 1.8, (0.36, 0.44, 0.32, 1), 0.9, use_diff=False, normal_str=0.5),
    "ochre": make_pbr_mat("OchrePillow", "rough_linen", "rough_linen", "1k", 1.8, (0.76, 0.52, 0.20, 1), 0.88, use_diff=False, normal_str=0.5),
    "kitchen_white": make_pbr_mat("KitchenWhite", tint=(0.95, 0.94, 0.91, 1), rough=0.28),
    "dark_stone": make_pbr_mat("DarkStone", tint=(0.11, 0.11, 0.12, 1), rough=0.22, metal=0.05),
    "dark_metal": make_pbr_mat("DarkMetal", tint=(0.12, 0.13, 0.14, 1), rough=0.32, metal=0.82),
    "brass": make_pbr_mat("Brass", tint=(0.82, 0.64, 0.34, 1), rough=0.24, metal=0.92),
    "chrome": make_pbr_mat("Chrome", tint=(0.85, 0.87, 0.89, 1), rough=0.14, metal=0.95),
    "ceramic": make_pbr_mat("Ceramic", tint=(0.97, 0.96, 0.94, 1), rough=0.14),
    "glass": make_glass_mat("WindowGlass"),
    "led": make_emissive_mat("WarmLED", (1.0, 0.83, 0.56, 1.0), 8.5),
    "spot": make_emissive_mat("CeilSpot", (1.0, 0.92, 0.78, 1.0), 12.0),
    "curtain": make_pbr_mat("CurtainSheer", "rough_linen", "rough_linen", "1k", 2.0, (0.94, 0.92, 0.88, 1), 0.92, use_diff=False, normal_str=0.35),
}


def add_box(name, cx, cy, cz, sx, sy, sz, mat, rot_z=0.0, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, cy, cz))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (sx, sy, sz)
    obj.rotation_euler = (0.0, 0.0, rot_z)
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 3
    obj.data.materials.append(mat)
    return obj


def add_poly_slab(name, pts_2d, z0, z1, mat):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    bm = bmesh.new()
    verts_b = [bm.verts.new((x, y, z0)) for x, y in pts_2d]
    verts_t = [bm.verts.new((x, y, z1)) for x, y in pts_2d]
    bm.faces.new(verts_b[::-1])
    bm.faces.new(verts_t)
    n = len(pts_2d)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((verts_b[i], verts_b[ni], verts_t[ni], verts_t[i]))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    return obj


# Load exact Sinpaş S 3S floorplan
plan = json.load(open(PLAN_PATH))
furn = json.load(open(FURN_PATH))
W = plan["bbox_mm"][2]
H = plan["bbox_mm"][3]


# Convert scan mm (xs, ys) -> Blender world meters (x right, y forward/-z, z up)
def to_bl(xs, ys):
    dx = H - ys
    dy = xs
    return (dx - H / 2.0) / 1000.0, -(dy - W / 2.0) / 1000.0


def point_in_poly(px, py, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > py) != (yj > py)) and (px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi):
            inside = not inside
        j = i
    return inside


def open_rect(run, span, wall):
    if run == "x":
        return (min(span), min(wall), max(span), max(wall))
    return (min(wall), min(span), max(wall), max(span))


def in_rect(px, py, r):
    return r[0] <= px <= r[2] and r[1] <= py <= r[3]


def dedupe(vals, eps=6.0):
    out = []
    for v in sorted(vals):
        if not out or v - out[-1] > eps:
            out.append(v)
    return out


# Build exact orthogonal cell grid walls
xs_list, ys_list = [], []
for poly in [plan["outline"]["polygon"]] + [r["polygon"] for r in plan["rooms"]] + [s["polygon"] for s in plan.get("shafts", [])] + [c["polygon"] for c in plan.get("columns", [])]:
    for px, py in poly:
        xs_list.append(px)
        ys_list.append(py)

door_rects = [(d, open_rect(d["run"], d["span"], d["wall"])) for d in plan["doors"]]
win_rects = [(w, open_rect(w["run"], w["span"], w["wall"])) for w in plan["windows"]]
for _, r in door_rects + win_rects:
    xs_list.extend([r[0], r[2]])
    ys_list.extend([r[1], r[3]])

xs = dedupe(xs_list)
ys = dedupe(ys_list)

WALL_H = 3.30
SILL_H = 0.86
WIN_TOP = 2.70
DOOR_H = 2.10
PARAPET_H = 1.00

# Floors & Ceiling
outline_bl = [to_bl(px, py) for px, py in plan["outline"]["polygon"]]
add_poly_slab("BaseSlab", outline_bl, -0.25, -0.005, MATS["marble"])
add_poly_slab("Ceiling", outline_bl, WALL_H, WALL_H + 0.18, MATS["ceiling"])

for r in plan["rooms"]:
    pts = [to_bl(px, py) for px, py in r["polygon"]]
    if r["loggia"]:
        fmat = MATS["terrace"]
    elif r["wet"] or "mətbəx" in r["name_az"].lower():
        fmat = MATS["tile"]
    elif r["living"]:
        fmat = MATS["oak"]
    else:
        fmat = MATS["marble"]
    add_poly_slab(f"Floor_{r['id']}", pts, -0.005, 0.004, fmat)

    # Coffered LED ceiling + warm area light in each room
    rxs = [p[0] for p in pts]
    rys = [p[1] for p in pts]
    rcx, rcy = (min(rxs) + max(rxs)) / 2.0, (min(rys) + max(rys)) / 2.0
    rw, rd = max(0.6, max(rxs) - min(rxs) - 0.55), max(0.6, max(rys) - min(rys) - 0.55)
    if r["living"]:
        add_box(f"Tray_{r['id']}", rcx, rcy, WALL_H - 0.05, rw, rd, 0.07, MATS["ceiling"])
        add_box(f"LED1_{r['id']}", rcx, rcy + rd / 2 + 0.02, WALL_H - 0.02, rw, 0.02, 0.02, MATS["led"])
        add_box(f"LED2_{r['id']}", rcx, rcy - rd / 2 - 0.02, WALL_H - 0.02, rw, 0.02, 0.02, MATS["led"])
        add_box(f"LED3_{r['id']}", rcx + rw / 2 + 0.02, rcy, WALL_H - 0.02, 0.02, rd, 0.02, MATS["led"])
        add_box(f"LED4_{r['id']}", rcx - rw / 2 - 0.02, rcy, WALL_H - 0.02, 0.02, rd, 0.02, MATS["led"])

    if not r["loggia"]:
        bpy.ops.object.light_add(type="AREA", location=(rcx, rcy, WALL_H - 0.14))
        lt = bpy.context.active_object
        lt.data.energy = 110.0 if r["living"] else 65.0
        lt.data.color = (1.0, 0.90, 0.76)
        lt.data.shape = "RECTANGLE"
        lt.data.size = min(1.8, rw * 0.7)
        lt.data.size_y = min(1.8, rd * 0.7)

# Walls, Windows, Parapets, Door Lintels
for i in range(len(xs) - 1):
    for j in range(len(ys) - 1):
        x0, x1, y0, y1 = xs[i], xs[i + 1], ys[j], ys[j + 1]
        if x1 - x0 < 12 or y1 - y0 < 12:
            continue
        mx, my = (x0 + x1) / 2.0, (y0 + y1) / 2.0
        if not point_in_poly(mx, my, plan["outline"]["polygon"]):
            continue

        p0, p1 = to_bl(x0, y0), to_bl(x1, y1)
        cx, cy = (p0[0] + p1[0]) / 2.0, (p0[1] + p1[1]) / 2.0
        sx, sy = abs(p1[0] - p0[0]), abs(p1[1] - p0[1])

        in_solid = any(point_in_poly(mx, my, s["polygon"]) for s in plan.get("shafts", [])) or any(
            point_in_poly(mx, my, c["polygon"]) for c in plan.get("columns", [])
        )
        if in_solid:
            add_box("Solid", cx, cy, WALL_H / 2.0, sx, sy, WALL_H, MATS["wall"])
            continue
        if any(point_in_poly(mx, my, r["polygon"]) for r in plan["rooms"]):
            continue

        m_win = next((w for w, rect in win_rects if in_rect(mx, my, rect)), None)
        if m_win:
            if m_win["kind"] == "parapet":
                add_box("ParapetGlass", cx, cy, PARAPET_H / 2.0, sx, sy * 0.2, PARAPET_H, MATS["glass"])
                add_box("ParapetRail", cx, cy, PARAPET_H + 0.025, sx, sy * 0.4, 0.05, MATS["dark_metal"])
            else:
                add_box("SillWall", cx, cy, SILL_H / 2.0, sx, sy, SILL_H, MATS["wall"])
                add_box("WinHeader", cx, cy, WIN_TOP + (WALL_H - WIN_TOP) / 2.0, sx, sy, WALL_H - WIN_TOP, MATS["wall"])
                add_box("WinFrameB", cx, cy, SILL_H + 0.03, sx, sy * 0.5, 0.06, MATS["dark_metal"])
                add_box("WinGlass", cx, cy, (SILL_H + WIN_TOP) / 2.0, sx * 0.94, sy * 0.15, WIN_TOP - SILL_H, MATS["glass"])
            continue

        m_door = next((d for d, rect in door_rects if in_rect(mx, my, rect)), None)
        if m_door:
            add_box("DoorHeader", cx, cy, DOOR_H + (WALL_H - DOOR_H) / 2.0, sx, sy, WALL_H - DOOR_H, MATS["wall"])
            if m_door["kind"] == "entrance":
                add_box("EntranceDoor", cx, cy, DOOR_H / 2.0, sx, sy * 0.35, DOOR_H, MATS["walnut"])
            continue

        add_box("Wall", cx, cy, WALL_H / 2.0, sx, sy, WALL_H, MATS["wall"])
        add_box("Plintus", cx, cy, 0.045, sx + 0.016, sy + 0.016, 0.09, MATS["ceiling"])


# Import real high-poly Poly Haven GLTF models
def place_gltf(key, cx, cy, fit_w=None, fit_d=None, fit_h=None, base_z=0.0, rot_z=0.0):
    path = GLTF_MODELS.get(key)
    if not path or not os.path.exists(path):
        return
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new_objs = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new_objs if o.type == "MESH"]
    if not meshes:
        return
    # Parent to empty
    parent = bpy.data.objects.new(f"Inst_{key}", None)
    scene.collection.objects.link(parent)
    for o in new_objs:
        if o.parent is None:
            o.parent = parent
    bpy.context.view_layer.update()

    # Compute world bbox
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for m in meshes:
        for corner in m.bound_box:
            wc = m.matrix_world @ Vector(corner)
            min_v.x, min_v.y, min_v.z = min(min_v.x, wc.x), min(min_v.y, wc.y), min(min_v.z, wc.z)
            max_v.x, max_v.y, max_v.z = max(max_v.x, wc.x), max(max_v.y, wc.y), max(max_v.z, wc.z)

    size = max_v - min_v
    center = (min_v + max_v) / 2.0
    s = 1.0
    if fit_h and size.z > 0.001:
        s = fit_h / size.z
    elif fit_w and fit_d and size.x > 0.001 and size.y > 0.001:
        s = min(fit_w / size.x, fit_d / size.y)
    elif fit_w and size.x > 0.001:
        s = fit_w / size.x

    parent.scale = (s, s, s)
    parent.rotation_euler = (0.0, 0.0, rot_z)
    # Offset children so center.x/y = 0 and min_z = 0 in local space
    for o in new_objs:
        if o.parent == parent:
            o.location.x -= center.x
            o.location.y -= center.y
            o.location.z -= min_v.z
    parent.location = (cx, cy, base_z)


# Place all furniture items from 3S.furniture.json!
for it in furn["items"]:
    t = it["type"]
    dw, dd = FURN_SIZES_MM.get(t, (600, 600))
    w_mm = it.get("w", dw)
    d_mm = it.get("d", dd)
    rot_deg = it.get("rot", 0)
    rad = math.radians(rot_deg)
    bw = w_mm * abs(math.cos(rad)) + d_mm * abs(math.sin(rad))
    bd = w_mm * abs(math.sin(rad)) + d_mm * abs(math.cos(rad))
    sx_c = it["x"] if "x" in it else it.get("x0", 0) + bw / 2.0
    sy_c = it["y"] if "y" in it else it.get("y0", 0) + bd / 2.0
    cx, cy = to_bl(sx_c, sy_c)
    w, d = w_mm / 1000.0, d_mm / 1000.0
    rz = -math.pi / 2.0 - rad

    if t in ("sofa_3", "sofa_2"):
        place_gltf("sofa", cx, cy, fit_w=w, fit_d=d, rot_z=rz)
    elif t in ("armchair", "lounge_chair"):
        place_gltf("armchair", cx, cy, fit_w=w, fit_d=d, rot_z=rz)
    elif t == "coffee_table":
        place_gltf("coffee", cx, cy, fit_w=w, fit_d=d, rot_z=rz)
    elif t in ("side_table", "cafe_table", "nightstand"):
        place_gltf("side_table", cx, cy, fit_w=w, fit_d=d, rot_z=rz)
    elif t in ("tv_unit", "dresser", "shoe_cabinet"):
        place_gltf("cabinet", cx, cy, fit_w=w, fit_d=d, rot_z=rz)
        if t == "tv_unit":
            add_box("OLED_TV", cx, cy, 1.32, w * 0.8, 0.04, 0.8, MATS["dark_metal"], rot_z=rz)
    elif t in ("dining_4", "dining_2"):
        place_gltf("dining_table", cx, cy, fit_w=w, fit_d=d * 0.54, rot_z=rz)
        place_gltf("lamp", cx, cy, fit_h=1.0, base_z=2.3, rot_z=rz)
        offsets = [(-w * 0.25, -d * 0.34, 0), (w * 0.25, -d * 0.34, 0), (-w * 0.25, d * 0.34, math.pi), (w * 0.25, d * 0.34, math.pi)] if t == "dining_4" else [(0, -d * 0.34, 0), (0, d * 0.34, math.pi)]
        for ox, oy, cr in offsets:
            wx = cx + ox * math.cos(rz) - oy * math.sin(rz)
            wy = cy + ox * math.sin(rz) + oy * math.cos(rz)
            place_gltf("dining_chair", wx, wy, fit_h=0.84, rot_z=rz + cr)
    elif t in ("plant_l", "plant_m", "plant_s"):
        h_p = 1.45 if t == "plant_l" else 1.05 if t == "plant_m" else 0.72
        place_gltf("plant2" if t == "plant_m" else "plant1", cx, cy, fit_h=h_p, rot_z=rz)
    elif t == "kitchen_line":
        add_box("KitchenLow", cx, cy, 0.44, w, d, 0.86, MATS["kitchen_white"], rot_z=rz, bevel=0.01)
        add_box("KitchenTop", cx, cy, 0.88, w + 0.02, d + 0.02, 0.04, MATS["dark_stone"], rot_z=rz, bevel=0.005)
        add_box("KitchenUp", cx, cy, 1.92, w, d * 0.55, 0.84, MATS["kitchen_white"], rot_z=rz, bevel=0.01)
        add_box("KitchenLED", cx, cy, 1.48, w - 0.1, 0.03, 0.02, MATS["led"], rot_z=rz)
    elif t == "fridge":
        add_box("Fridge", cx, cy, 1.01, w, d, 2.02, MATS["chrome"], rot_z=rz, bevel=0.018)
    elif t in ("bed_double", "bed_single"):
        add_box("BedBase", cx, cy, 0.20, w, d, 0.34, MATS["linen"], rot_z=rz, bevel=0.04)
        add_box("BedDuvet", cx, cy, 0.44, w - 0.04, d - 0.14, 0.22, MATS["ceramic"], rot_z=rz, bevel=0.06)
        add_box("BedThrow", cx, cy, 0.49, w + 0.04, d * 0.3, 0.15, MATS["sage"], rot_z=rz, bevel=0.04)
    elif t == "wardrobe":
        add_box("Wardrobe", cx, cy, 1.22, w, d, 2.44, MATS["kitchen_white"], rot_z=rz, bevel=0.01)
    elif t == "bath":
        add_box("Bath", cx, cy, 0.28, w, d, 0.56, MATS["ceramic"], rot_z=rz, bevel=0.08)
    elif t == "basin":
        add_box("Vanity", cx, cy, 0.52, w, d, 0.54, MATS["walnut"], rot_z=rz, bevel=0.015)
        add_box("MirrorLED", cx, cy, 1.54, w * 0.85, 0.04, 0.82, MATS["led"], rot_z=rz)
    elif t == "wc":
        add_box("WC", cx, cy, 0.36, w, d, 0.65, MATS["ceramic"], rot_z=rz, bevel=0.05)
    elif t == "washer":
        add_box("Washer", cx, cy, 0.42, w, d, 0.84, MATS["ceramic"], rot_z=rz, bevel=0.015)
    elif t == "rug":
        add_box("Rug", cx, cy, 0.008, w, d, 0.016, MATS["linen"], rot_z=rz, bevel=0.004)

# Real Photorealistic Sumqayıt Cityscape Cylinder outside the apartment windows!
if os.path.exists(CITY_IMG):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=55.0, depth=34.0, end_fill_type="NOTHING", location=(0, 0, 3.5))
    cyl = bpy.context.active_object
    cyl.name = "SumqayitCityHorizon"
    cmat = bpy.data.materials.new("CityMat")
    cmat.use_nodes = True
    nt = cmat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 1.25
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(CITY_IMG)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (3.0, 1.0, 1.0)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    cyl.data.materials.append(cmat)

# Warm Sun Light streaming diagonally through the apartment windows
bpy.ops.object.light_add(type="SUN", location=(10, 10, 14))
sun = bpy.context.active_object
sun.data.energy = 4.2
sun.data.color = (1.0, 0.91, 0.78)
sun.data.angle = math.radians(2.5)
sun.rotation_euler = (math.radians(52), math.radians(12), math.radians(-38))

# Setup 360° Equirectangular Panoramic Camera
cam_data = bpy.data.cameras.new("PanoCam")
cam_data.type = "PANO"
cam_data.panorama_type = "EQUIRECTANGULAR"
cam_obj = bpy.data.objects.new("PanoCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj
cam_obj.rotation_euler = (math.pi / 2.0, 0.0, 0.0)

scene.render.resolution_x = 2048
scene.render.resolution_y = 1024
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 92

# Exact 3S room camera coordinates in Blender space (x, y = -z_threejs, z = 1.55m eye height)
PANO_SHOTS = {
    "living": (1.50, 1.60, 1.55),
    "kitchen": (1.80, -0.45, 1.55),
    "loggia": (-2.25, 4.15, 1.55),
    "bedroom": (1.35, -3.35, 1.55),
    "bathroom": (-2.85, -1.55, 1.55),
    "lobby": (-2.15, -3.95, 1.55),
}

for name, (px, py, pz) in PANO_SHOTS.items():
    cam_obj.location = (px, py, pz)
    scene.render.filepath = os.path.join(OUT_PANO_DIR, f"{name}.jpg")
    print(f"Rendering Cycles RTX 360° panorama: {name} at {(px, py, pz)}...")
    bpy.ops.render.render(write_still=True)

print("ALL 6 BLENDER CYCLES 360° PANORAMAS RENDERED SUCCESSFULLY!")
