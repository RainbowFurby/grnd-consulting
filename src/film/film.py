"""Renders the homepage film: pages leave a bill book, pass a scanner and settle into colour stacks.
   python film.py land|port WIDTH HEIGHT SAMPLES OUTDIR TOTAL frame,frame,...
   Add the word "loop" at the end to render the drifting papers shown before scrolling; its first frame is the film's first frame."""
import bpy, math, random, sys, os
import numpy as np
from mathutils import Vector, Euler, Quaternion
V,W,H,SAMP,OUT,TOTAL=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5],int(sys.argv[6])
LOOP=sys.argv[-1]=='loop'
if LOOP: sys.argv.pop()
FR=[int(x) for x in sys.argv[7].split(',')] if len(sys.argv)>7 else list(range(TOTAL))
LAND=V=='land'; HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; r=sc.render; r.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SAMP; sc.cycles.use_denoising=True
sc.cycles.max_bounces=6; r.use_persistent_data=True; r.resolution_x,r.resolution_y=W,H
sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=-.6
pages=bpy.data.images.load(HERE+'/pages.png'); marks=bpy.data.images.load(HERE+'/marks.png'); marks.colorspace_settings.name='Non-Color'
def lin(h): return [((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (1,3,5)]+[1]
def paper(col):
    m=bpy.data.materials.new('p'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; N.clear()
    out=N.new('ShaderNodeOutputMaterial'); t=N.new('ShaderNodeTexImage'); t.image=pages; k=N.new('ShaderNodeTexImage'); k.image=marks
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=lin(col); L.new(t.outputs[0],mx.inputs[6])
    info=N.new('ShaderNodeObjectInfo'); sep=N.new('ShaderNodeSeparateColor'); L.new(info.outputs['Color'],sep.inputs[0])
    f=N.new('ShaderNodeMath'); f.operation='MULTIPLY'; L.new(sep.outputs[0],f.inputs[0]); L.new(k.outputs[0],f.inputs[1])
    rm=N.new('ShaderNodeMix'); rm.data_type='RGBA'; rm.blend_type='MULTIPLY'; rm.inputs[0].default_value=1; rm.inputs[7].default_value=lin('#ff6a55'); L.new(t.outputs[0],rm.inputs[6]); red=N.new('ShaderNodeMix'); red.data_type='RGBA'; L.new(rm.outputs[2],red.inputs[7]); L.new(f.outputs[0],red.inputs[0]); L.new(mx.outputs[2],red.inputs[6])
    d=N.new('ShaderNodeBsdfPrincipled'); d.inputs['Roughness'].default_value=.62; d.inputs['Specular IOR Level'].default_value=.25
    tr=N.new('ShaderNodeBsdfTranslucent'); s=N.new('ShaderNodeMixShader'); s.inputs[0].default_value=.45
    L.new(red.outputs[2],d.inputs[0]); L.new(red.outputs[2],tr.inputs[0]); L.new(d.outputs[0],s.inputs[1]); L.new(tr.outputs[0],s.inputs[2]); L.new(s.outputs[0],out.inputs[0]); return m
C=[paper(c) for c in ('#ffffff','#ffd21f','#ff5f95','#3f9dff')]
def plain(col,rough=.6,emit=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value=lin(col); b.inputs['Roughness'].default_value=rough
    if emit: b.inputs['Emission Color'].default_value=lin(col); b.inputs['Emission Strength'].default_value=emit
    return m
PW,PH=1.5,2.06
class Sheet:
    def __init__(s,mat,doc,th=0,seed=0,nx=26,ny=34):
        X,Y=np.meshgrid((np.arange(nx+1)/nx-.5)*PW,(np.arange(ny+1)/ny-.5)*PH); s.X,s.Y=X.ravel(),Y.ravel(); s.th,s.seed=th,seed
        fs=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
        me=bpy.data.meshes.new('s'); me.from_pydata(np.c_[s.X,s.Y,s.X*0].tolist(),[],fs); l=me.uv_layers.new()
        vi=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',vi)
        l.data.foreach_set('uv',np.c_[(doc%3+s.X[vi]/PW+.5)/3,(1-doc//3+s.Y[vi]/PH+.5)/2].ravel()); me.polygons.foreach_set('use_smooth',[True]*len(fs)); me.materials.append(mat)
        s.o=bpy.data.objects.new('s',me); s.o.rotation_mode='QUATERNION'; sc.collection.objects.link(s.o)
    def bend(s,k,rip):
        c,n=math.cos(s.th),math.sin(s.th); u=s.X*c+s.Y*n; w=-s.X*n+s.Y*c
        if abs(k)>1e-4: U=np.sin(u*k)/k; z=(1-np.cos(u*k))/k
        else: U,z=u,u*0
        z=z+rip*np.sin(w*2.6+s.seed)*(.4+abs(u))
        s.o.data.vertices.foreach_set('co',np.c_[U*c-w*n,U*n+w*c,z].ravel()); s.o.data.update()
def box(sz,loc,mat,rz=0,bev=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=(0,0,rz)); o=bpy.context.object; o.scale=sz; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; o.data.materials.append(mat); return o
def look(o,loc,tgt): o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
random.seed(11)
prof=[(-30,0),(8,0)]+[(8+9*math.sin(a*math.pi/24),9-9*math.cos(a*math.pi/24)) for a in range(1,13)]+[(17,60)]
me=bpy.data.meshes.new('f'); me.from_pydata([p for y,z in prof for p in ((-60,y,z),(60,y,z))],[],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(prof)-1)]); me.materials.append(plain('#f0f1f5',.55))
for p in me.polygons: p.use_smooth=True
fo=bpy.data.objects.new('f',me); fo.visible_shadow=False; sc.collection.objects.link(fo)
# ---- the bill book
B=Vector((2.35,-.35,0)) if LAND else Vector((.15,1.7,0)); rz=.38 if LAND else .3
box((PW+.1,PH+.1,.05),B+Vector((0,0,.025)),plain('#14172a',.45),rz)
for k in range(64):
    s=Sheet(C[(63-k)%4],0,nx=1,ny=1); s.o.location=B+Vector((random.uniform(-.008,.008),random.uniform(-.008,.008),.055+k*.0068)); s.o.rotation_quaternion=Euler((0,0,rz+random.uniform(-.008,.008))).to_quaternion()
red=plain('#e8301f',.4); off=Vector((-math.sin(rz),math.cos(rz),0))*(PH/2-.02); box((PW+.1,.2,.5),B+off+Vector((0,0,.25)),red,rz)
top=.055+64*.0068
# ---- the scanner
G=Vector((-.75,-1.1,2.0)) if LAND else Vector((0,-1.0,2.5)); yaw=-.75 if LAND else -.4; n=Vector((math.sin(yaw),-math.cos(yaw),0))
gate=bpy.data.objects.new('g',None); sc.collection.objects.link(gate); gate.location=G; gate.rotation_euler=(0,0,yaw)
glow=plain('#ff2a1a',.4,2.2); GW,GH,T=2.05,2.6,.075
for w,h,x,z in ((GW,T,0,GH/2),(GW,T,0,-GH/2),(T,GH,GW/2,0),(T,GH,-GW/2,0)):
    o=box((w+T,T,h if h!=T else T),(x,0,z),glow,0,.03); o.parent=gate
qG=Euler((math.pi/2,0,yaw)).to_quaternion()
# ---- the moving pages
PER=8; N=PER*4; docs=[0,5,3,4,2,1]; S=[]
HX=[-5.2,-3.45,-1.7,.05]
def home(c,j):
    if LAND: x,y,a=HX[c],-.35,0
    else: x,y,a=(-.92,.92)[c%2],(-1.15,-3.6)[c//2],0
    return Vector((x,y,.02+j*.05)),a
desk=[(-.2,-1.5,-.35),(.75,-2.3,.2),(4.6,-1.6,-.25),(3.6,-2.45,.55)] if LAND else [(-1.35,.1,.3),(1.35,-.35,-.3),(-1.5,2.6,.6),(1.75,2.5,-.5)]
fill=[]
for i in range(N):
    c=i%4; d=docs[random.randrange(6)] if i>2 else i; s=Sheet(C[c],d,random.uniform(-.8,.8),i); s.c=c; s.i=i; s.doc=d
    if i>=N-4:
        x,y,a=desk[i-(N-4)]; s.t=None; s.p0=Vector((x,y,.012)); s.q0=Euler((0,0,a)).to_quaternion(); s.k0=.16; s.rip=.012; s.begin=.10+.05*(i-(N-4))
    else:
        t=(i+.6)/(N-4); s.t=t; s.ang=-1.2+i*2.05; s.rad=(.12+1.5*t**.75)*(1 if LAND else .62); sp=.25+t*1.0; s.z=top+.2+t*(4.6 if LAND else 1.75)
        s.q0=Euler((1.05*min(1,t*2.5)+random.uniform(-.7,.7)*sp,random.uniform(-.8,.8)*sp,rz+random.uniform(-1.1,1.1)*sp)).to_quaternion(); s.k0=random.choice([-1,1])/random.uniform(1.0,2.1); s.rip=.05
        s.begin=.09+(1-t)*.47
    s.wob=random.random()*6.28; S.append(s)
order=[sorted([s for s in S if s.c==c],key=lambda s:s.begin) for c in range(4)]
for c in range(4):
    for j,s in enumerate(order[c]):
        s.h,a=home(c,j); s.qh=Euler((0,0,a+random.uniform(-.02,.02))).to_quaternion(); s.fill=[]
        for f in range(1,5):
            if j==0 and f>1: break
            q=Sheet(C[c],s.doc,nx=1,ny=1); q.o.location=s.h-Vector((random.uniform(-.01,.01),random.uniform(-.01,.01),f*.01)); q.o.rotation_mode='QUATERNION'; q.o.rotation_quaternion=s.qh; s.fill.append(q.o)
ss=lambda x:(lambda v:v*v*(3-2*v))(min(1,max(0,x))); part=lambda p,a,b:min(1,max(0,(p-a)/(b-a)))
DUR=.36
def cat(P,T,x):
    j=max(0,min(len(T)-2,sum(x>=t for t in T)-1)); u=(x-T[j])/(T[j+1]-T[j]); h=T[j+1]-T[j]
    def tan(m):
        if m==0 : return (P[1]-P[0])/(T[1]-T[0])*.4
        if m==len(P)-1: return (P[m]-P[m-1])/(T[m]-T[m-1])*.25
        return (P[m+1]-P[m-1])/(T[m+1]-T[m-1])
    a,b=P[j],P[j+1]; u2,u3=u*u,u*u*u
    return a*(2*u3-3*u2+1)+tan(j)*h*(u3-2*u2+u)+b*(-2*u3+3*u2)+tan(j+1)*h*(u3-u2)
def drift(s,t):
    """Offsets that start and end at zero, so the loop is seamless and meets the film."""
    w=lambda k,ph:math.sin(2*math.pi*k*t+ph)-math.sin(ph); q=s.wob
    return dict(a=.34*w(1,q*.35),z=.17*w(1,q*1.7)+.05*w(2,q),x=.26*w(1,q*2.3)+.09*w(2,q*1.3),y=.24*w(1,q*3.1)+.07*w(2,q*.7),r=.16*w(1,q*1.1),k=.28*w(1,q*2.9)+.12*w(2,q*1.9),lift=.5-.5*math.cos(2*math.pi*(t+0)))
def pose(p,t=0):
    for s in S:
        d=drift(s,t)
        x=part(p,s.begin,s.begin+DUR)
        if s.t is None: st=s.p0; q0=s.q0; dk=.1*d['lift']*(1+math.sin(s.wob)*.5)
        else:
            dk=d['k']*s.k0; a=s.ang+p*1.5+d['a']; lift=p*(1.0 if LAND else .9)*(.3+s.t)
            st=B+Vector((math.cos(a)*s.rad+.25*s.t,(.5 if LAND else .1)+math.sin(a)*s.rad*.75+s.t*(.9 if LAND else .3),s.z+lift+d['z']*(.35+s.t)))
            q0=Euler((d['x']*(.3+s.t),d['y']*(.3+s.t),d['r'])).to_quaternion()@Euler((math.sin(p*7+s.wob)*.25-math.sin(s.wob)*.25,math.cos(p*6+s.wob)*.2-math.cos(s.wob)*.2,p*.8)).to_quaternion()@s.q0
        pts=[st,G-n*1.5,G+n*1.3,s.h+Vector((0,-.2,1.5)),s.h]
        s.o.location=cat(pts,[0,.36,.56,.8,1],x) if x>0 else st
        q=q0.slerp(qG,ss(x/.36)) if x<.5 else qG.slerp(s.qh,ss((x-.54)/.38)); s.o.rotation_quaternion=q
        k=s.k0*(1-ss(x/.4)*.88) if x<.5 else s.k0*(.12+.45*math.sin(math.pi*part(x,.5,.97)))*(1-ss((x-.9)/.1))
        if x==0: k+=dk
        s.bend(k if x<1 else 0,s.rip*(1-ss(x/.4)))
        s.o.color=(ss((x-.44)/.05),0,0,1)
        for f in s.fill: f.hide_render=x<.985
    g=ss(part(p,.05,.15))*(1-ss(part(p,.84,.92))); gate.scale=(max(.001,g),)*3
    for ch in gate.children: ch.hide_render=g<.01
sun=bpy.data.lights.new('s','SUN'); sun.energy=3; sun.angle=.045; sun.color=(1,.93,.82); so=bpy.data.objects.new('s',sun); look(so,(-6,-3.2,7.5),(0,0,0)); sc.collection.objects.link(so)
a=bpy.data.lights.new('a','AREA'); a.size=5; a.energy=420; a.color=(.82,.9,1); ao=bpy.data.objects.new('a',a); look(ao,(-5,-5,6),(2,0,2)); sc.collection.objects.link(ao)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.84,.88,1,1); bg.inputs[1].default_value=.75
cam=bpy.data.cameras.new('c'); cam.lens=46; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.dof.use_dof=True; cam.dof.aperture_fstop=2.2
CAM=[(0,(-.3,-10.6,4.3),(.15,0,1.95)),(.45,(-1.2,-13.0,5.2),(-1.0,0,1.75)),(1,(-1.3,-12.6,7.8),(-1.3,0,1.2))] if LAND else [(0,(0,-11.5,4.9),(0,0,3.75)),(.45,(0,-12.6,5.4),(0,0,2.5)),(1,(0,-10.8,9.9),(0,-.7,.75))]
os.makedirs(OUT,exist_ok=True); r.image_settings.file_format='PNG'
for f in FR:
    p=0 if LOOP else f/(TOTAL-1); pose(p,f/TOTAL if LOOP else 0); j=0 if p<CAM[1][0] else 1; u=ss(part(p,CAM[j][0],CAM[j+1][0]))
    u=part(p,0,1); A,M,E=[(Vector(c[1]),Vector(c[2])) for c in CAM]; e1=ss(part(p,0,.55)); e2=ss(part(p,.45,1))
    loc=A[0].lerp(M[0],e1).lerp(E[0],e2); tg=A[1].lerp(M[1],e1).lerp(E[1],e2); look(co,loc,tg); cam.dof.focus_distance=(Vector((tg.x,-.8,tg.z))-loc).length
    path=f'{OUT}/{f:03d}.png'
    if os.path.exists(path): continue
    r.filepath=path; bpy.ops.render.render(write_still=True)
