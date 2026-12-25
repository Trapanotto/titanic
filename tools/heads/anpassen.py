# Fits the MakeHuman head to one of the portraits and bakes one skin for it.
# blender -b --python anpassen.py -- face
import bpy, sys, os, json, math, pickle
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bl_ext.user_default.mpfb.services import HumanService, TargetService, LocationService
import os; W = os.environ['TITANIC_HEADS'].rstrip('/') + '/'
ID = int(sys.argv[sys.argv.index('--')+1])
WHO = {
 0: dict(age=.62, muscle=.55, weight=.52, skin='middleage_caucasian_male', t={'nose/nose-hump-incr':.25,'head/head-back-scale-depth-incr':.3,'chin/chin-prominent-incr':.25}),
 1: dict(age=.45, muscle=.42, weight=.48, gender=0., skin='young_caucasian_female', t={'head/head-back-scale-depth-incr':.2}),
 2: dict(age=.45, muscle=.55, weight=.48, skin='young_caucasian_male', t={'head/head-back-scale-depth-incr':.25}),
 3: dict(age=.6, muscle=.6, weight=.55, skin='middleage_caucasian_male', t={'head/head-back-scale-depth-incr':.3,'chin/chin-prominent-incr':.2}),
 4: dict(age=.6, muscle=.7, weight=.5, skin='middleage_caucasian_male', t={'head/head-back-scale-depth-incr':.25,'chin/chin-prominent-incr':.2}),
 5: dict(age=.8, muscle=.5, weight=.58, skin='old_caucasian_male', t={'head/head-back-scale-depth-incr':.3}),
}[ID]
D = LocationService.get_user_data(); M = LocationService.get_mpfb_data()
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
mac = TargetService.get_default_macro_info_dict()
mac.update(gender=WHO.get('gender',1.), age=WHO['age'], muscle=WHO['muscle'], weight=WHO['weight'], proportions=.6, height=.5); mac['race']=dict(asian=0.,caucasian=1.,african=0.)
b = HumanService.create_human(scale=.1, macro_detail_dict=mac)
T = lambda n: os.path.join(M,'targets',n+'.target.gz')
for n,v in WHO['t'].items(): TargetService.load_target(b, T(n), weight=v, name=n.split('/')[1])
def mix(extra=()):
    ks=b.data.shape_keys.key_blocks; n=len(b.data.vertices)
    base=np.empty(n*3); ks[0].data.foreach_get('co',base); out=base.copy(); q=np.empty(n*3)
    for k in ks[1:]:
        if k.value and not k.name.startswith('X-'): k.data.foreach_get('co',q); out+=k.value*(q-base)
    for name,v in extra: ks['X-'+name].data.foreach_get('co',q); out+=v*(q-base)
    return out.reshape(-1,3)
U='expression/units/caucasian/'
def face_unit(n): TargetService.load_target(b, T(U+n), weight=0., name='X-'+n)
units=['eye-left-closure','eye-right-closure','mouth-corner-puller','mouth-open','eyebrows-left-up','eyebrows-right-up','eyebrows-left-inner-up','eyebrows-right-inner-up']
for n in units: face_unit(n)
P0=mix()
morph={'blink':[(units[0],1),(units[1],1)],'smile':[(units[2],1)],'open':[(units[3],1)],'brow':[(units[4],1),(units[5],1)]}
D0={k:mix(v)-P0 for k,v in morph.items()}
for k,v in D0.items(): print('MORPH',k,np.abs(v).max())
grp={g.name:g.index for g in b.vertex_groups}
member={}
for v in b.data.vertices:
    for g in v.groups: member.setdefault(g.group,[]).append(v.index)
G=lambda n: np.array(member[grp[n]])
body=np.zeros(len(P0),bool); body[G('body')]=True
# assets first, so that they can be carried along; positions by their own mapping
assets={}
def fit(kind,path):
    o=HumanService.add_mhclo_asset(os.path.join(D,path), b, asset_type=kind, subdiv_levels=0, set_up_rigging=False)
    return o
objs={'eyes':fit('Eyes','eyes/high-poly/high-poly.mhclo'),'lashes':fit('Eyelashes','eyelashes/eyelashes02/eyelashes02.mhclo'),'teeth':fit('Teeth','teeth/teeth_base/teeth_base.mhclo')}
def co(o):
    a=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',a); a=a.reshape(-1,3)
    return (np.array(o.matrix_world)[:3,:3]@a.T).T+np.array(o.matrix_world)[:3,3]
A={k:co(o) for k,o in objs.items()}
lift=1.6305-A['eyes'][:,2].mean() if ID else 0.; P0[:,2]+=lift; print('HEBEN',lift)
for v in A.values(): v[:,2]+=lift
print('ASSET',{k:(len(v),v.min(0).round(3).tolist(),v.max(0).round(3).tolist()) for k,v in A.items()})
# --- key points
lm=json.load(open(W+'landmarks.json')); C=np.array(lm['v'])*.01; C=np.stack([C[:,0],-C[:,2],C[:,1]],1); px=np.array(lm['uv'][ID],float)
key={}
for s,(a,c,up,lo) in {'l':(263,362,386,374),'r':(33,133,159,145)}.items():
    l1=P0[G(f'helper-{s}-eyelashes-1')]; l2=P0[G(f'helper-{s}-eyelashes-2')]; al=np.vstack([l1,l2])
    # roots of the lashes lie on the lid: the rearmost points
    key[a]=al[np.argmax(np.abs(al[:,0]))]; key[c]=al[np.argmin(np.abs(al[:,0]))]
    u_,l_=(l1,l2) if l1[:,2].mean()>l2[:,2].mean() else (l2,l1)
    mid=(key[a][0]+key[c][0])/2
    for i,q in ((up,u_),(lo,l_)):
        n=q[np.argsort(np.abs(q[:,0]-mid))[:6]]; key[i]=n[np.argmax(n[:,1])]
# The opening between the lids: where a ray from the front meets the eyeball.
_pl=[list(p.vertices) for p in b.data.polygons if all(body[i] for i in p.vertices)]
_bt=BVHTree.FromPolygons([Vector(v) for v in P0],_pl); _et=BVHTree.FromPolygons([Vector(v) for v in A['eyes']],[list(p.vertices) for p in objs['eyes'].data.polygons])
def open_at(x,z):
    o=Vector((x,-.4,z)); d=Vector((0,1,0)); e=_et.ray_cast(o,d); h=_bt.ray_cast(o,d)
    return e[0] is not None and (h[0] is None or e[3]<h[3])
def skin_at(x,z):
    h=_bt.ray_cast(Vector((x,-.4,z)),Vector((0,1,0))); return np.array(h[0])
for sg,(ou,inn,up,lo) in {1:(263,362,386,374),-1:(33,133,159,145)}.items():
    xs=np.arange(.008,.062,.0004); ez=A['eyes'][:,2].mean(); zs=np.arange(ez-.025,ez+.025,.0004); see=np.array([[open_at(sg*x,z) for x in xs] for z in zs])
    col=np.where(see.any(0))[0]; row=np.where(see.any(1))[0]; print('LID',sg,xs[col[[0,-1]]],zs[row[[0,-1]]])
    for k,i,st in ((inn,col[0],-2),(ou,col[-1],2)):
        z=zs[np.where(see[:,i])[0]].mean(); key[k]=skin_at(sg*xs[i+st],z)
    m=(col[0]+col[-1])//2; r=np.where(see[:,m])[0]; key[up]=skin_at(sg*xs[m],zs[r[-1]+2]); key[lo]=skin_at(sg*xs[m],zs[r[0]-2])
lips=np.array([i for i in G('lips') if body[i]]); L=P0[lips]
key[61]=L[np.argmin(L[:,0])]; key[291]=L[np.argmax(L[:,0])]
c=L[np.abs(L[:,0])<.004]; key[0]=c[np.argmax(c[:,2]-.4*c[:,1])]; key[17]=c[np.argmin(c[:,2]+.6*c[:,1])]
mid=P0[body&(np.abs(P0[:,0])<.002)&(P0[:,1]<-.06)&(P0[:,2]>1.38)]
key[1]=mid[np.argmin(mid[:,1])]
br=mid[(mid[:,2]>key[1][2]+.02)&(mid[:,2]<key[1][2]+.06)]; key[168]=br[np.argmax(br[:,1])]
ch=mid[(mid[:,2]<key[17][2]-.01)&(mid[:,2]>key[17][2]-.055)]; key[152]=ch[np.argmin(ch[:,1]*.8+ch[:,2])]
for k,v in key.items(): print('KEY',k,v.round(4).tolist(),px[k].tolist())
def rbf(src,val,lam):
    r=np.linalg.norm(src[:,None]-src[None],axis=2); n=len(src); K=np.zeros((n+4,n+4)); K[:n,:n]=-r-lam*np.eye(n)*1.0
    K[:n,:n]=r; K[:n,:n][np.diag_indices(n)]=-lam; H=np.hstack([np.ones((n,1)),src]); K[:n,n:]=H; K[n:,:n]=H.T
    w=np.linalg.solve(K,np.vstack([val,np.zeros((4,val.shape[1]))]))
    def f(q):
        out=np.empty((len(q),val.shape[1]))
        for i in range(0,len(q),4000):
            z=q[i:i+4000]; d=np.linalg.norm(z[:,None]-src[None],axis=2); out[i:i+4000]=d@w[:n]+np.hstack([np.ones((len(z),1)),z])@w[n:]
        return out
    return f
kid=sorted(key); KP=np.array([key[k] for k in kid])
# rough similarity, then a bent fit of the canonical face to the MakeHuman one
f=rbf(C[kid],KP,.0005); Q=f(C)
polys=[list(p.vertices) for p in b.data.polygons if all(body[i] for i in p.vertices) and min(P0[i][2] for i in p.vertices)>1.36 and max(abs(P0[i][0]) for i in p.vertices)<.2]
tree=BVHTree.FromPolygons([Vector(v) for v in P0],[p for p in polys if sum(P0[i][1] for i in p)/len(p)<.03])
S=Q.copy()
for i,q in enumerate(Q):
    h,n,_,d=tree.find_nearest(Vector(q)); S[i]=h if h is not None else q
for i,k in enumerate(kid): S[k]=KP[i]
print('SNAP',np.linalg.norm(S-Q,axis=1).mean(),np.linalg.norm(S-Q,axis=1).max())
# --- portrait scale from the points that are certain
sel=[33,133,362,263,61,291,152,1,168]; a=[];y=[]
for k in sel: a+= [[px[k][0],0,1,0],[0,-px[k][1],0,1]]; y+=[S[k][0],S[k][2]]
scale,_,_,_=np.linalg.lstsq(np.array([[r[0]+r[1],r[2],r[3]] for r in a]),np.array(y),rcond=None); s,tx,tz=scale
print('SCALE',s,tx,tz)
target=np.stack([px[:,0]*s+tx,-px[:,1]*s+tz],1)
dl=np.zeros((468,3)); dl[:,0]=target[:,0]-S[:,0]; dl[:,2]=target[:,1]-S[:,2]
print('DELTA mean/max mm',(np.linalg.norm(dl,axis=1).mean()*1000).round(1),(np.linalg.norm(dl,axis=1).max()*1000).round(1))
bodyp=np.array(sorted({i for p in polys for i in p})); q=P0[bodyp]
far=q[(q[:,1]>.0)|(q[:,2]<key[152][2]-.045)]; far=far[::max(1,len(far)//160)]
_,uq=np.unique(S.round(4),axis=0,return_index=True)
F=rbf(np.vstack([S[uq],far]),np.vstack([dl[uq],np.zeros((len(far),3))]),.004)
warp=lambda p: p+F(p)
P1=P0.copy(); P1[bodyp]=warp(P0[bodyp])
D1={k:np.zeros_like(P0) for k in D0}
for k,v in D0.items():
    m=bodyp[np.abs(v[bodyp]).max(1)>1e-5]; D1[k][m]=warp(P0[m]+v[m])-P1[m]
out={}
for n in ('lashes','teeth'): out[n]=warp(A[n])
E=A['eyes']; e=np.empty_like(E); eyec={}
for sgn in (1,-1):
    m=E[:,0]*sgn>0; c=(E[m].min(0)+E[m].max(0))/2; ks=(263,362) if sgn>0 else (33,133)
    front=c+np.array([0,-.012,0]); mv=warp(front[None])[0]-front; w0=abs(S[ks[0]][0]-S[ks[1]][0]); 
    e[m]=E[m]+mv; eyec[sgn]=(c+mv).tolist()
out['eyes']=e
print('EYES',eyec)
faces=polys; loopuv=[]; uvl=b.data.uv_layers[0].data
for p in b.data.polygons:
    if all(body[i] for i in p.vertices) and min(P0[i][2] for i in p.vertices)>1.36 and max(abs(P0[i][0]) for i in p.vertices)<.2: loopuv.append([tuple(uvl[l].uv) for l in p.loop_indices])
def dump(o): return dict(f=[list(p.vertices) for p in o.data.polygons], uv=[[tuple(o.data.uv_layers[0].data[l].uv) for l in p.loop_indices] for p in o.data.polygons])
# Every head in the frame of the first one: same height of the eyes, same length from there to the chin.
if ID:
    R0=pickle.load(open(W+'bilder/fit0.pkl','rb')); mark=lambda t,S_: ((t[33,1]+t[263,1])/2,(t[33,1]+t[263,1])/2-t[152,1],(S_[33,1]+S_[263,1])/2)
    z0,l0,y0_=mark(R0['land'],R0['S']); z1,l1_,y1_=mark(target,S); k=l0/l1_; off=np.array([0,y0_-k*y1_,z0-k*z1]); to=lambda p: p*k+off
    P1=to(P1); D1={a:v*k for a,v in D1.items()}; out={a:to(v) for a,v in out.items()}; S=to(S); s*=k; tx*=k; tz=tz*k+off[2]; target=np.stack([px[:,0]*s+tx,-px[:,1]*s+tz],1); print('RAHMEN',k,off)
# weights of the lashes to the lid: nearest body point
import pickle
pickle.dump(dict(P=P1,P0=P0,D=D1,faces=faces,uv=loopuv,assets={k:dict(co=out[k],raw=A[k],**dump(o)) for k,o in objs.items()},eyec=eyec,key={k:S[k] for k in range(468)},px=px,scale=(s,tx,tz),scalp=[i for i in G('scalp') if body[i]],ears=[i for i in G('ears') if body[i]],lips=lips.tolist(),skin=WHO['skin'],land=target,S=S),open(W+f'bilder/fit{ID}.pkl','wb'))
print('FERTIG')
