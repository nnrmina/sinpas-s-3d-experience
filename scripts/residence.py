"""Run with node scripts/build-residences.mjs. All coordinates are in metres."""
import bpy, json, math, sys, os
from pathlib import Path
from mathutils import Vector, Matrix
from math import sin,cos,pi
root=Path.cwd()
code=sys.argv[-1]
apt=json.loads((root/'blender'/f'{code}.json').read_text())
out=root/'src/data/residences'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.getenv('BAKE_SAMPLES','64'))
scene.cycles.max_bounces=5
scene.cycles.diffuse_bounces=4
scene.cycles.sample_clamp_indirect=6
scene.cycles.use_denoising=True
scene.world=bpy.data.worlds.new('Caspian daylight')
scene.world.use_nodes=True
sky=scene.world.node_tree.nodes.get('Background')
sky.inputs[0].default_value=(.8,.89,1,1)
sky.inputs[1].default_value=1.4
mats={}
for key,hexval in dict(wall='e9dfd0',ceiling='faf5eb',oakFloor='b39270',tileFloor='ddcdb7',stoneFloor='ddd4c4',terraceFloor='c3b7a6',boucleBeige='e7d8bf',cognac='9e6645',bedFrame='bca88d',darkWood='462a1c',walnut='815638',brass='ba874f',travertine='dcc7ab',linenLight='f3eada',kitchenWhite='d8cabc',darkMetal='2a2624',stone='cebca2').items():
    mat=bpy.data.materials.new(key)
    mat.diffuse_color=tuple((x/255)**2.2 for x in bytes.fromhex(hexval))+(1,)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=mat.diffuse_color
    bs.inputs['Roughness'].default_value=.32 if key=='brass' else .73
    bs.inputs['Metallic'].default_value=.83 if key=='brass' else 0
    mats[key]=mat
shell=[]; pieces=[]; proxies=[]
def mesh(name,vertices,faces,key,items):
    m=bpy.data.meshes.new(name)
    m.from_pydata(vertices,[],faces)
    m.update()
    o=bpy.data.objects.new(name,m)
    scene.collection.objects.link(o)
    m.materials.append(mats[key])
    items.append(o)
    return o
def cube(key,center,sz,items,bevel=0,angle=0,label=''):
    x,y,z=[v*.5 for v in sz]
    verts=[(a*x,b*y,c*z) for c in (-1,1) for b in (-1,1) for a in (-1,1)]
    o=mesh(label or key,verts,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],key,items)
    o.location=center
    o.rotation_euler.z=angle
    if bevel:
        mod=o.modifiers.new('Eased corners','BEVEL')
        mod.width=bevel;mod.segments=5;mod.harden_normals=True
        for f in o.data.polygons:f.use_smooth=True
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def panel(points,height,key,down=False):
    pts=[(x,-z,height) for x,z in points]
    area=sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(pts,pts[1:]+pts[:1]))
    if (area<0)!=down:pts.reverse()
    return mesh(key,pts,[list(range(len(pts)))],key,shell)
def area(name,xyz,watts,size,color=(1,.76,.51),aim=(0,0,-1)):
    light=bpy.data.lights.new(name,'AREA')
    light.energy=watts;light.shape='DISK';light.size=size;light.color=color
    o=bpy.data.objects.new(name,light)
    scene.collection.objects.link(o)
    o.location=xyz
    o.rotation_euler=Vector(aim).to_track_quat('-Z','Y').to_euler()
for r in apt['rooms']:
    x,z=r['center']
    panel(r['points'],.002,r['floorKind']+'Floor')
    if r['floorKind']!='terrace':
        area('Diffused ceiling',(x,-z,3.07),max(22,r['area']*3.8),min(2.1,r['area']**.5*.56))
panel(apt['outlinePoints'],3.3,'ceiling',True)
# Extract the exposed boundary of the union of the plan's wall cells.
# Merge coplanar strips so adjacent wall cells share one continuous bake.
def walls_from_boxes(boxes):
    axes=[sorted(set(round(b[i],5) for b in boxes for i in (j,j+3))) for j in range(3)]
    solid=set()
    from itertools import product
    for b in boxes:
        solid.update(product(*(range(v.index(round(b[i],5)),v.index(round(b[i+3],5))) for i,v in enumerate(axes))))
    faces=[];verts=[]
    for axis in range(3):
        u=(axis+1)%3; v=(axis+2)%3
        for sign in [-1,1]:
            planes={}
            for cell in solid:
                neighbor=list(cell);neighbor[axis]+=sign
                if tuple(neighbor) in solid:continue
                planes.setdefault(cell[axis]+int(sign>0),set()).add((cell[u],cell[v]))
            for level,grid in sorted(planes.items()):
                while grid:
                    left,bottom=min(grid)
                    right=left+1
                    while (right,bottom) in grid:right+=1
                    top=bottom+1
                    while all((i,top) in grid for i in range(left,right)):top+=1
                    grid.difference_update(product(range(left,right),range(bottom,top)))
                    face=[]
                    for i,j in [(left,bottom),(right,bottom),(right,top),(left,top)]:
                        p=[0]*3
                        p[axis]=axes[axis][level];p[u]=axes[u][i];p[v]=axes[v][j]
                        face.append(len(verts));verts.append(p)
                    faces.append(face if sign==1 else face[::-1])
    mesh('Walls',verts,faces,'wall',shell)
boxes=[]

for w in apt['walls']:
    x,y=w['cx'],-w['cz']
    sx,sy=w['sx'],w['sz']
    for lo,hi in {'window':[(0,.19),(2.7,3.3)],'solid':[(0,3.3)],'door':[(2.1,3.3)],'parapet':[]}[w['kind']]:
        boxes.append((x-sx/2,y-sy/2,lo,x+sx/2,y+sy/2,hi))
    if w['kind']=='window':
        aim=(0,-math.copysign(1,y),-.26) if sx>sy else (-math.copysign(1,x),0,-.26)
        area('Window softbox',(x,y,1.86),110*max(sx,sy),min(1.65,max(sx,sy)),(1,.94,.84),aim)
    if w.get('doorKind')=='entrance':
        cube('walnut',(x,y,1.05),(sx,sy,2.1),proxies)
walls_from_boxes(boxes)
assets={}
def asset(name,center,rot,wide=None,deep=None,height=None):
    if name not in assets:
        path=next((root/'public/models/furniture'/name).glob('*.gltf'))
        before=set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(path))
        bpy.context.view_layer.update()
        meshes=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
        corners=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
        lo=Vector([min(p[i] for p in corners) for i in range(3)])
        hi=Vector([max(p[i] for p in corners) for i in range(3)])
        offset=(lo+hi)/2;offset.z=lo.z
        assets[name]=(hi-lo,[(o.data,Matrix.Translation(-offset)@o.matrix_world) for o in meshes])
        for o in meshes:bpy.data.objects.remove(o,do_unlink=True)
    sz,parts=assets[name]
    scale=height/sz.z if height else min(wide/sz.x,deep/sz.y)
    tr=Matrix.Translation(center)@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(scale,4)
    for data,matrix in parts:
        ob=bpy.data.objects.new(name,data)
        scene.collection.objects.link(ob)
        ob.matrix_world=tr@matrix

for f in apt['furniture']:
    w,d,a,t=f['w'],f['d'],f['rotY'],f['type']
    def local(x,z,h):return (f['cx']+cos(a)*x+sin(a)*z,-f['cz']+sin(a)*x-cos(a)*z,h)
    def part(key,x,z,h,W,D,H,b=0,proxy=False):
        return cube(key,local(x,z,h),(W,D,H),proxies if proxy else pieces,b,a,t+'_'+key)
    if t.startswith('sofa') or 'chair' in t:
        arm=.105 if 'chair' in t else .17
        fabric='cognac' if 'chair' in t else 'boucleBeige'
        part('darkWood',0,0,.092,w-.085,d-.12,.108,.024)
        part(fabric,0,0,.218,w,.985*d,.214,.066)
        for side in [-1,1]:
            part(fabric,side*(w-arm)/2,0,.449,arm,.994*d,.482,arm*.43)
        part(fabric,0,-d/2+.09,.576,w-.065,.16,.595,.065)
        count=3 if t=='sofa_3' else 2 if t=='sofa_2' else 1
        span=(w-2*arm)/count
        for i in range(count):
            x=(i-(count-1)/2)*span
            part(fabric,x,.07,.397,span-.005,d-.12,.2,.085,True)
            back=part(fabric,x,-d/2+.16,.665,span-.004,.26,.64,.106,True)
            back.rotation_euler.x=-.14
        pillow=part('linenLight',w/2-arm-.21,-d/2+.39,.68,.43,.18,.42,.087,True)
        pillow.rotation_euler.x=-.34
        pillow.rotation_euler.y=.13
        if t.startswith('sofa'):area('Reading light',local(w/2+.14,-d*.05,1.5),12,.33,(1,.57,.25))
    elif t.startswith('bed'):
        part('darkWood',0,0,.052,w-.12,d-.15,.092,.018)
        part('bedFrame',0,0,.218,w,d,.304,.044)
        n=round(w/.154)
        for i in range(n):
            width=(w+.09)/n
            part('bedFrame',(i-(n-1)*.5)*width,-d/2+.07,.68,width-.002,.15,1.24,.045)
        part('linenLight',0,.07,.5,w,d-.16,.26,.06,True)
        for sign in ([-1,1] if w>1.2 else [0]):
            pillow=part('linenLight',sign*w*.23,-d/2+.36,.84,min(.74,w*.7),.22,.51,.1,True)
            pillow.rotation_euler.x=-.38
    elif t=='coffee_table':
        part('darkWood',0,0,.04,w*.89,d*.9,.069,.023)
        part('travertine',0,0,.2365,w,d,.372,.09)
    elif t=='wardrobe':
        part('walnut',0,0,1.21,w, d,2.42,.012)
        n=max(2,round(w/.5))
        for i in range(n):
            x=(i-(n-1)/2)*w/n
            part('walnut',x,d/2+.013,1.23,w/n-.006,.026,2.35,.004)
            part('brass',x+(-1 if i%2 else 1)*(w/n/2-.045),d/2+.047,1.17,.013,.039,.68,.005)
    elif t=='kitchen_line':
        part('darkWood',0,-.022,.065,w-.04,d-.05,.13,.007)
        part('walnut',0,-.012,.48,w,d-.024,.76,.008)
        n=max(3,round(w/.55))
        for i in range(n):
            x=(i-(n-1)/2)*w/n
            part('walnut',x,d/2-.01,.48,w/n-.004,.025,.75,.003)
            part('kitchenWhite',x,-d*.18,1.96,w/n-.004,d*.56,.92,.006)
        part('travertine',0,0,.88,w+.02,d+.02,.044,.007)
        area('Undercabinet',local(0,0,1.46),16,.54)
    elif t in ('dining_4','dining_2'):
        asset('dining_table',local(0,0,0),a,w,d*.54)
        for x in ([-.25*w,.25*w] if t=='dining_4' else [0]):
            for sign in [-1,1]:
                asset('dining_chair_02',local(x,sign*d*.34,0),a+(pi if sign>0 else 0),height=.84)
        asset('modern_ceiling_lamp_01',local(0,0,2.25),a,height=1.05)
    elif t in ('side_table','cafe_table'):
        asset('side_table_01',local(0,0,0),a,height=.495)
        asset('ceramic_vase_01',local(0,0,.495),a,height=.18)
    elif t.startswith('plant'):
        asset('potted_plant_01',local(0,0,0),a,height=.7 if t=='plant_s' else 1.55)
    elif t in ('dresser','shoe_cabinet','tv_unit'):
        asset('modern_wooden_cabinet',local(0,0,0),a,w,d)
        if t=='tv_unit':part('darkMetal',0,-d/2+.05,1.32,w*.82,.03,.82,.006,True)
    elif t!='rug':
        height={'fridge':2,'tv_unit':.54,'nightstand':.51,'plant_m':.46,'plant_l':.52}.get(t,.75)
        part('walnut',0,0,height/2,w,d,height,0,True)
        if t=='nightstand':area('Bedside',local(0,.07,.774),6,.24,(1,.58,.28))
def select(objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
select(shell)
bpy.ops.object.join()
base=shell[0]
base.name='Architecture'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
base.data.uv_layers.new(name='Radiance')
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.quads_convert_to_tris(quad_method='BEAUTY',ngon_method='BEAUTY')
bpy.ops.uv.smart_project(angle_limit=.9,island_margin=.003,margin_method='FRACTION')
bpy.ops.object.mode_set(mode='OBJECT')
size=int(os.getenv('BAKE_SIZE','1024'))
img=bpy.data.images.new(code+'_GI',width=size,height=size,float_buffer=True)
for m in base.data.materials:
    node=m.node_tree.nodes.new('ShaderNodeTexImage')
    node.image=img
    m.node_tree.nodes.active=node
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3,margin_type='EXTEND')
import numpy as np
pixels=np.empty(size*size*4,dtype=np.float32)
img.pixels.foreach_get(pixels)
pixels=pixels.reshape(size,size,4)
print('Radiance',np.percentile(pixels[:,:,:3],[5,25,50,75,95,99]),flush=True)
# Encode irradiance with a two-stop headroom for highlights.
for _ in range(2):
    for axis in (0,1):
        pixels=(2*pixels+np.roll(pixels,1,axis)+np.roll(pixels,-1,axis))*.25
pixels[:,:,:3]=np.clip(pixels[:,:,:3]/4,0,1)
pixels[:,:,3]=1
img.pixels.foreach_set(pixels.ravel())
# Web atlas is 8-bit sRGB, retaining full float data for the Blender source.
web=bpy.data.images.new(code+'_web',width=size,height=size,alpha=False,float_buffer=False)
web.pixels.foreach_set(pixels.ravel())
web.file_format='PNG'
web.filepath_raw=str(out/f'{code}.png')
web.save()
img.pack()
bpy.context.preferences.filepaths.save_version=0
select([base]+pieces)
bpy.ops.export_scene.gltf(filepath=str(out/f'{code}.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_texcoords=True,export_normals=True,export_materials='EXPORT')
# Keep editable Blender materials separate from the web runtime's PBR library.
for key,folder,scale in [('walnut','mocha_oak_veneer',1.1),('oakFloor','laminate_floor',2.8),
                         ('tileFloor','grey_tiles',1.3),('stoneFloor','marble_01',1.8),
                         ('travertine','grey_plaster',.6),('wall','grey_plaster',1.8),
                         ('bedFrame','rough_linen',.55),('boucleBeige','rough_linen',.55),
                         ('cognac','rough_linen',.6),('linenLight','rough_linen',.6)]:
    mat=mats[key]; nodes=mat.node_tree.nodes; link=mat.node_tree.links.new
    xyz=nodes.new('ShaderNodeTexCoord');xyz.location=(-900,0)
    tex=nodes.new('ShaderNodeTexImage');tex.location=(-660,0)
    tex.image=bpy.data.images.load(str(next((root/'public/textures'/folder).glob('*diffuse*'))),check_existing=True)
    tex.projection='BOX';tex.projection_blend=.15
    mapping=nodes.new('ShaderNodeVectorMath');mapping.operation='SCALE';mapping.inputs['Scale'].default_value=1/scale
    link(xyz.outputs['Object'],mapping.inputs[0]);link(mapping.outputs[0],tex.inputs[0])
    surface=nodes.get('Principled BSDF')
    mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.location=(-260,180)
    mix.inputs[0].default_value=.18 if folder in ['rough_linen','grey_plaster'] else .72
    mix.inputs[1].default_value=mat.diffuse_color
    link(tex.outputs[0],mix.inputs[2]);link(mix.outputs[0],surface.inputs['Base Color'])
    bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.24;bump.inputs['Distance'].default_value=.006
    link(tex.outputs[0],bump.inputs['Height']);link(bump.outputs[0],surface.inputs['Normal'])
for i,stop in enumerate(apt['views']):
    camera=bpy.data.cameras.new(stop['id'])
    camera.lens=21
    ob=bpy.data.objects.new(stop['id'],camera)
    scene.collection.objects.link(ob)
    def point(p):return Vector((p[0],-p[2],p[1]))
    ob.location=point(stop['position'])
    ob.rotation_euler=(point(stop['target'])-ob.location).to_track_quat('-Z','Y').to_euler()
    if i==0:scene.camera=ob

bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender'/f'{code}.blend'),compress=True)
