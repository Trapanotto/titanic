# Skin, hair, beard, lashes and eyes of one head, packed for the ship.  -- id
import bpy, sys, pickle, json, struct, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import os; W = os.environ['TITANIC_HEADS'].rstrip('/') + '/'; ID=int(sys.argv[sys.argv.index('--')+1]); CHILD=ID==6; R=pickle.load(open(W+f'bilder/fit{1 if CHILD else ID}.pkl','rb'))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ansatz.py')).read()); rng=np.random.default_rng(1912+ID)
sm=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1)); nr=lambda v: v/(np.linalg.norm(v)+1e-12)
LADY=ID==1
if CHILD:
    # Rounder cheeks, a short soft lower face, a small nose and a high forehead.
    def young(p):
        q=p.copy(); x,y,z=p[:,0],p[:,1],p[:,2]; low=1-sm(z,1.545,1.625); f=sm(-y,.02,.10); g=lambda c,w: np.exp(-((z-c)/w)**2)
        q[:,2]+=.012*(1-sm(z,1.515,1.60))*sm(z,1.45,1.50); q[:,0]*=1-.05*low*(1-g(1.585,.02)*.9)
        nose=g(1.592,.02)*np.exp(-(x/.014)**2)*sm(-y,.115,.15); q[:,1]+=.0085*nose; q[:,2]+=.003*nose
        cheek=g(1.578,.018)*np.exp(-((np.abs(x)-.034)/.016)**2)*f; q[:,1]-=.0045*cheek; q[:,0]+=np.sign(x)*.003*cheek
        q[:,2]+=.004*sm(z,1.66,1.72); return q
    P0_=R['P']; R['P']=young(P0_); R['D']={k:(young(P0_+v)-R['P'])*(.9) for k,v in R['D'].items()}
    for k in ('eyes','lashes'): R['assets'][k]['co']=young(R['assets'][k]['co'])
    R['S']=young(R['S'])
P=R['P']; F=R['faces']; UV=R['uv']; sc_,ox_,oz_=R['scale']; px=R['px']
# --- skin: head, neck and the top of the chest for open shirts
keep=[]; ku=[]; lipy=R['S'][13][1]; mz=R['S'][13][2]
for f,u in zip(F,UV):
    c=P[f].mean(0); wide=np.abs(P[f][:,0]).max(); body=min(q[0] for q in u)<.635
    if c[2]<1.435 or wide>(.105 if c[2]<1.55 else .2): continue
    if body and c[2]>1.54 and abs(c[0])<.04 and c[1]<-.045: continue
    if body:
        a=[(np.degrees(np.arctan2(P[i][0],-(P[i][1]+.03)))) for i in f]
        if max(a)-min(a)>180: a=[x+360 if x<0 else x for x in a]
        uu=[((30+(x+180)/540*270)/1024, 1-(2020-np.clip((P[i][2]-1.46)/.09,0,1)*280)/2048) for x,i in zip(a,f)]
    else:
        uu=[((x-.635)/.365,y/.83) for x,y in u]
        if uu[0][1]<1-1640/2048 and c[1]<0 and c[1]>lipy-.001+.0155*min(1.3,abs(c[0])/.0275)**2: continue
    keep.append(f); ku.append(uu)
def corners(f,u):
    m={};vi=[];uvs=[];idx=[]
    for q,k in zip(f,u):
        r=[]
        for i,c in zip(q,k):
            key=(i,round(c[0],5),round(c[1],5))
            if key not in m: m[key]=len(vi); vi.append(i); uvs.append(c)
            r.append(m[key])
        for k2 in range(1,len(r)-1): idx+= [r[0],r[k2],r[k2+1]]
    return np.array(vi),np.array(uvs),np.array(idx)
def normals(p,f):
    n=np.zeros_like(p)
    for q in f:
        v=np.zeros(3)
        for k in range(len(q)): v+=np.cross(p[q[k]],p[q[(k+1)%len(q)]])
        for i in q: n[i]+=v
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
vi,su,si=corners(keep,ku); NS=normals(P,F); parts={}
parts['skin']=dict(p=P[vi],n=NS[vi],uv=su,i=si,morph={k:(v[vi]) for k,v in R['D'].items()})
X=lambda i: px[i][0]*sc_+ox_; Zz=lambda i: R['S'][i][2] if CHILD else oz_-px[i][1]*sc_
ey=R['assets']['eyes']['co'][:,1].min()
def shell(c,r,uv0):
    s=parts['skin']; b0=len(s['p']); q=[];nn=[];ii=[]
    for a_ in range(9):
        for b_ in range(13):
            th=np.pi*a_/8; ph=np.pi*b_/12; d_=np.array([np.sin(th)*np.cos(ph),-np.sin(th)*np.sin(ph),np.cos(th)]); q.append(c+d_*r); nn.append(d_)
            if a_ and b_: k=a_*13+b_; ii+=[k-14,k-1,k,k-14,k,k-13]
    q=np.array(q); t0=ii[60:63]; g_=np.cross(q[t0[1]]-q[t0[0]],q[t0[2]]-q[t0[0]])
    if g_@nn[t0[0]]<0: ii=[ii[j+o] for j in range(0,len(ii),3) for o in (0,2,1)]
    s['p']=np.vstack([s['p'],q]); s['n']=np.vstack([s['n'],nn]); s['uv']=np.vstack([s['uv'],[uv0]*len(q)]); s['i']=np.concatenate([s['i'],np.array(ii)+b0]); s['morph']={k:np.vstack([v,np.zeros((len(q),3))]) for k,v in s['morph'].items()}
for i1,i2,i3,i4 in ((263,362,386,374),(33,133,159,145)):
    mx_=(X(i1)+X(i2))/2; shell(np.array([mx_-.0045*np.sign(mx_),ey+.0185,(Zz(i3)+Zz(i4))/2]),np.array([.0155,.0125,.0105]),(940/1024,1-1790/2048))
mw=(X(291)-X(61))/2
shell(np.array([(X(61)+X(291))/2,lipy+.026,Zz(61)]),np.array([min(.030,mw+.004),.018,.013]),(940/1024,1-1930/2048))
def openness():
    s=parts['skin']; tr=[tuple(q) for q in s['i'].reshape(-1,3)]; e=R['assets']['eyes']; o_=len(s['p']); tr+=[tuple(o_+i for i in (f[0],f[k],f[k+1])) for f in e['f'] for k in range(1,len(f)-1)]
    pt=np.vstack([s['p'],e['co']]); bt=BVHTree.FromPolygons([Vector(v) for v in pt],tr); g=(1+5**.5)/2; K=40; out=np.ones(len(s['p']))
    kz=1-(np.arange(K)+.5)/K; kz=np.sqrt(kz); kr=np.sqrt(1-kz**2); ka=2*np.pi*np.arange(K)/g; ds=np.stack([kr*np.cos(ka),kr*np.sin(ka),kz],1)
    for i,(p,n) in enumerate(zip(s['p'],s['n'])):
        a=np.cross(n,[0,0,1.] if abs(n[2])<.9 else [1.,0,0]); a/=np.linalg.norm(a)+1e-9; b=np.cross(n,a); w=ds@np.stack([a,b,n]); start=Vector(p+n*.0007); hit=0
        for q in w:
            h=bt.ray_cast(start,Vector(q),.028)
            if h[0] is not None: hit+=1-(h[3]/.028)**2
        out[i]=1-hit/K
    return out
ao=openness(); parts['skin']['t']=np.zeros((len(ao),3)); parts['skin']['c']=ao
# --- strands. Cards are kept with a rank: weak machines draw only the first ones, which are the broad ones.
tree=BVHTree.FromPolygons([Vector(v) for v in P],F); ears=set(R['ears'])
def near(q):
    h,n,f,_=tree.find_nearest(Vector(q))
    if f is None: return None
    e=F[f]; w=np.array([1/(np.linalg.norm(P[i]-np.array(h))+1e-5) for i in e]); m=(NS[e]*w[:,None]).sum(0); return np.array(h),m/np.linalg.norm(m)
CARDS=[]
def ribbon(pts,ns,width,col,shade,taper=.55,rank=1,tilt=None,root=None):
    seg=len(pts)-1; tilt=rng.normal(0,.09) if tilt is None else tilt; vp=[];vn=[];vt=[];vu=[];vc=[]
    for k in range(seg+1):
        s=k/seg; t=nr(pts[min(k+1,seg)]-pts[max(k-1,0)]); side=nr(np.cross(ns[k],t)); side=nr(side+ns[k]*tilt); wd=width*(1-(1-taper)*s**1.5)/2
        for e in (-1,1):
            vp.append(pts[k]+side*wd*e); vn.append(nr(ns[k]+side*e*.55)); vt.append(t); vu.append(((col+(.04 if e<0 else .96))/8,1-s)); vc.append(shade*(.9+.1*float(sm(s,0,.35))))
    CARDS.append((rank,vp,vn,vt,vu,vc,seg,pts[0] if root is None else root))
def card(p,flow,L,seg,width,lift,col,shade,taper=.55,rank=1,curl=None):
    q=near(p)
    if q is None: return
    root=q[0]; pos,n=q; pts=[];ns=[]
    for k in range(seg+1):
        s=k/seg; d=flow(pos,n,s); d=nr(d-n*(d@n)); o=pos+n*lift(s,pos)
        if curl: a_,f_,ph=curl; o=o+np.cross(n,d)*a_*min(1,s*2.5)*np.sin(f_*s+ph)+n*a_*.7*min(1,s*2)*(1+np.cos(f_*s+ph))
        pts.append(o); ns.append(n); q=near(pos+d*L/seg); pos,n=q
    ribbon(pts,ns,width,col,shade,taper,rank,root=root)
def pack(cards):
    cards=[c for _,c in sorted(enumerate(cards),key=lambda t:(t[1][0],t[0]))]; p=[];n=[];t=[];u=[];c=[];i=[];light=None
    for q in cards:
        if q[0]>0 and light is None: light=(len(p),len(i))
        b=len(p); p+=q[1]; n+=q[2]; t+=q[3]; u+=q[4]; c+=q[5]
        for k in range(q[6]): a=b+2*k; i+=[a,a+1,a+3,a,a+3,a+2]
    return dict(p=np.array(p),n=np.array(n),uv=np.array(u),t=np.array(t),c=np.array(c),i=np.array(i),light=light or (len(p),len(i)))
wave=[0.]
tris=[(f[0],f[k],f[k+1]) for f in F for k in range(1,len(f)-1) if not (set(f)&ears)]; T=np.array(tris); a,c,d=P[T[:,0]],P[T[:,1]],P[T[:,2]]; area=np.linalg.norm(np.cross(c-a,d-a),axis=1)/2; cen=(a+c+d)/3; grown=inside(cen); ar=area*(grown>-.004)*(cen[:,2]>1.55)
def pick(weight,num):
    for t in rng.choice(len(T),num,p=weight/weight.sum()):
        r=rng.random(2); r=np.where(r.sum()>1,1-r,r); yield a[t]+(c[t]-a[t])*r[0]+(d[t]-a[t])*r[1]
pp_front=lambda q: float((1-sm(q[1],-.12,-.08))*sm(q[2],1.67,1.70))
CROWN=np.array([.008,.030,1.735])
def combed(PART,backward):
    def flow(p,n,s):
        x,y,z=p; top=max(sm(n[2],.35,.8),sm(z,1.655,1.685)*(1-sm(y,-.07,-.03))); back=sm(y,.005,.05); front=1-sm(y,-.10,-.02)
        over=(np.array([-.6,.9,.1])*(1-front)+np.array([-.22,.55,.95])*front) if x<PART else (np.array([.8,.55,-.4])*(1-.7*front)+np.array([.2,.7,.8])*front*.8)
        if backward: over=np.array([x*3,1.,.15])*(1-front)+np.array([x*2.5,.6,.9])*front
        side=np.array([0,.78,-.62]); burn=np.array([0,.12,-1.]); nape=np.array([-np.sign(x)*.15,.0,-1.])
        an=angle(p); sb=(1-sm(an,66,74))*sm(an,50,58)*(1-sm(z,1.63,1.65))
        d=over*top+side*(1-top); d=d*(1-back*(1-top))+nape*back*(1-top); d=d*(1-sb)+burn*sb
        return d+wave[0]*np.cross(n,d)
    return flow
def radial(fringe):
    def flow(p,n,s):
        d=p-CROWN; d=nr(d-n*(d@n)); d=d+np.array([0,-fringe,0])*sm(-p[1],-.02,.08)*sm(n[2],.1,.6); an=angle(p); burn=(1-sm(an,68,74))*sm(an,52,60)*(1-sm(p[2],1.63,1.65)); d=d*(1-burn)+np.array([0,.1,-1.])*burn
        return d+wave[0]*np.cross(n,d)
    return flow
def fine(num,flow,L0,L1,lim=70):
    for p in pick(np.where(cen[:,2]>1.6,1,0)*ar+1e-12,num):
        h=inside(p)
        if not -.005<h<.010 or angle(p)>lim: continue
        wave[0]=rng.normal(0,.3); card(p,flow,rng.uniform(L0,L1),3,.0048,lambda s,pp: .0003+.0016*s,rng.integers(0,4),rng.uniform(.9,1.15),taper=.3)
if ID in (0,2,3):
    PART={0:.030,2:-.032,3:.0}[ID]; flow=combed(PART,ID==3); vol0={0:1.,2:1.15,3:1.25}[ID]
    for rank,layer,num in ((0,0,430),(1,1,560),(2,2,120)):
        for p in pick(ar,num):
            if layer==2:
                if ID==3: continue
                y=rng.uniform(-.115,.03); hh=tree.ray_cast(Vector((PART+rng.uniform(-.006,.006),y,2.)),Vector((0,0,-1))); p=np.array(hh[0]) if hh[0] else p
            h=inside(p)
            if h<.0005 or (angle(p)<66 and rng.random()>h/.018): continue
            pos,n=near(p); top=max(float(sm(n[2],.3,.75)),float(sm(p[2],1.66,1.685)*(p[1]<-.05))); wave[0]=rng.normal(0,.09); low=float(sm(p[2],1.575,1.65))
            L=(.014+.021*low)*(1-top)+.066*top; L*=rng.uniform(.75,1.2)
            if p[1]>.0 and top>.5: L*=.8
            edge=float(sm(h,0,.016)); vol=((.0015+.0025*low+.0065*top)*edge+.0006)*vol0; j=layer*.0016+rng.uniform(0,.0012)
            np_=1-np.exp(-((p[0]-PART)/.007)**2)*top*(1-float(sm(p[1],.0,.02)))*(ID!=3)
            lift=lambda s,pp,vol=vol,j=j,np_=np_: (vol*np_)*(.55+.9*s-.75*s*s)+j*(1-.5*s)+.0004+.0022*pp_front(pp)*s
            card(p,flow,L,5 if top>.4 else 3,(1 if angle(p)>66 else .42+.58*float(sm(h,0,.024)))*(.0125 if top>.4 else .0102)*rng.uniform(.8,1.2),lift,rng.integers(0,4) if layer or top<.4 else rng.integers(4,8),rng.uniform(.86,1.1)*(.92+.08*min(layer,1)),rank=rank,curl=(.0016,5.,rng.uniform(0,6)) if ID==3 and top>.4 else None)
    fine(5200,flow,.012,.030)
if ID==4:
    flow=radial(.8)
    for rank,num in ((0,460),(1,800)):
        for p in pick(ar,num):
            h=inside(p)
            if h<.0005 or (angle(p)<50 and rng.random()>h/.010+.3): continue
            pos,n=near(p); top=float(sm(n[2],.2,.7)); low=float(sm(p[2],1.575,1.65)); wave[0]=rng.normal(0,.5); L=(.013+.014*low+.013*top)*rng.uniform(.8,1.25)
            v_=(.001+.003*low+.005*top)*rng.uniform(.4,1.3); card(p,flow,L,4+(top>.3),(.0060+.0035*top)*rng.uniform(.8,1.3),lambda s,pp,v_=v_: .0006+v_*(1.7*s-.9*s*s)+.0005,rng.integers(0,8),rng.uniform(.82,1.12),rank=rank,curl=((.0014+.0022*top)*low,rng.uniform(4,8),rng.uniform(0,6)))
    fine(3500,flow,.010,.020)
if ID==5:
    def flow(p,n,s):
        b=sm(p[1],-.01,.05); d=np.array([0,.95,-.30])*(1-b)+np.array([-np.sign(p[0])*.2,.1,-1.])*b; an=angle(p); burn=(1-sm(an,66,74))*sm(an,50,58)*(1-sm(p[2],1.63,1.65)); d=d*(1-burn)+np.array([0,.12,-1.])*burn; return d+wave[0]*np.cross(n,d)
    for rank,num in ((0,420),(1,560)):
        for p in pick(ar,num):
            h=inside(p)
            if h<.0005 or rng.random()>h/.016+.1: continue
            low=float(sm(p[2],1.58,1.65)); wave[0]=rng.normal(0,.22); v_=(.0012+.0075*low)*rng.uniform(.5,1.2)*float(sm(h,0,.02)); card(p,flow,(.014+.024*low)*rng.uniform(.8,1.3),4,.0098*rng.uniform(.7,1.2)*(.5+.5*float(sm(h,0,.02))),lambda s,pp,v_=v_: .0005+v_*(.4+.9*s),rng.integers(0,8),rng.uniform(.9,1.1),rank=rank,curl=(.0022*low,4.,rng.uniform(0,6)))
    fine(3500,flow,.012,.026,80)
if CHILD:
    flow=radial(.5); near_crown=np.exp(-(np.linalg.norm(cen-CROWN,axis=1)/.035)**2)
    for rank,num in ((0,520),(1,600)):
        for p in pick(ar*(1+4*near_crown),num):
            h=inside(p)
            if h<.0005: continue
            pos,n=near(p); top=float(sm(n[2],.1,.6)); low=float(sm(p[2],1.585,1.65)); fr=float(sm(-p[1],.02,.09)); wave[0]=rng.normal(0,.12); L=(.014+.022*low+.030*top)*rng.uniform(.85,1.15)
            if fr>.3 and h<.03: L=min(L,h+.022*rng.uniform(.8,1.15))
            v_=(.0014+.0030*low+.0035*top); card(p,flow,L,5 if top>.3 else 3,(.0105 if top>.3 else .0092)*rng.uniform(.8,1.2),lambda s,pp,v_=v_: .0008+v_*(.6+.8*s-.6*s*s)+.0012*(1-s),rng.integers(0,4),rng.uniform(.88,1.1),rank=rank)
if LADY:
    B=np.array([0,.062,1.722]); hb=near(B); B=hb[0]
    def to_bun(p,n,s):
        d=B-p; front=(1-sm(p[1],-.11,-.04)); return nr(d)+np.array([0,.2,.55])*front+wave[0]*np.cross(n,nr(d))*(1-s)
    # Combed up over a pad, as the fashion was: high above the brow, close at the nape.
    vol=lambda p: .007+.019*float(sm(p[2],1.60,1.68))*float(1-sm(p[1],.0,.07))+.006*float(1-sm(abs(p[0]),.0,.05))*float(1-sm(p[1],-.08,-.02))
    def far(p):
        q=near(p); L=0
        for _ in range(60):
            if np.linalg.norm(B-q[0])<.012: break
            d_=to_bun(q[0],q[1],1.); d_=nr(d_-q[1]*(d_@q[1])); q=near(q[0]+d_*.006); L+=.006
        return L
    rim=np.where(np.abs(grown-.006)<.008,1,.13)*ar
    # The first layer lines the roll of hair in front, so that no sky shows through.
    brow=np.where((np.abs(grown-.005)<.007)&(cen[:,1]<-.03),1,0)*ar+1e-12
    for rank,num,wd in ((-1,190,.0200),(0,230,.0165),(1,330,.0105)):
        for p in pick(brow if rank<0 else rim,num):
            h=inside(p)
            if h<.0008: continue
            wave[0]=rng.normal(0,.10); L=far(p)
            if L<.02: continue
            v_=vol(p)*rng.uniform(.72,1.) if rank==0 else vol(p)*rng.uniform(.45,.85) if rank<0 else vol(p)*rng.uniform(.9,1.08); st=float(sm(h,.012,.03))
            lift=lambda s,pp,v_=v_,st=st: .0006+v_*max(0,np.sin(np.pi*min(1,(.02+.30*st)+(.95-.30*st)*s)))**.62+.0012*rng.random()
            card(p,to_bun,L,max(5,int(L/.016)),wd*rng.uniform(.8,1.2)*(.6+.4*float(sm(h,0,.012))),lift,rng.integers(0,4) if rng.random()<.6 else rng.integers(4,8),rng.uniform(.84,1.1),taper=.6,rank=rank,curl=(.0012,rng.uniform(4,7),rng.uniform(0,6)))
    n=hb[1]; C=B+n*.016; e1=nr(np.cross(n,[1.,0,0])); e2=np.cross(n,e1); rad=np.array([.036,.036,.026])
    for q in range(84):
        a0=rng.uniform(0,6.28); la=np.arcsin(rng.uniform(-.35,.97)); sp=rng.uniform(1.3,2.0); pts=[];ns=[]; k_=rng.uniform(.9,1.04)
        for j in range(8):
            s=j/7; al=a0+sp*s; lb=la+.42*np.sin(3*al)*.35+s*.12; u=(e1*np.cos(al)+e2*np.sin(al))*np.cos(lb)*rad[0]+n*np.sin(lb)*rad[2]; pts.append(C+u*k_); ns.append(nr((e1*np.cos(al)+e2*np.sin(al))*np.cos(lb)/rad[0]+n*np.sin(lb)/rad[2]))
        ribbon(pts,ns,rng.uniform(.010,.016),rng.integers(4,8),rng.uniform(.78,1.08),taper=.7,rank=0 if q<50 else 1)
    wave[0]=0
    fine(2600,lambda p,n,s: to_bun(p,n,s)+np.array([0,0,-.5])*s,.014,.034,180)
# --- moustache, grown where the portrait has it
s=sc_; my=px[2][1]; mx=px[2][0]
MO={0:(.021,96,420,30,22),3:(.017,92,330,30,34),5:(.022,104,380,30,30)}.get(ID); dyecards=len(CARDS)
if MO:
    for t in range(MO[2]):
        sg=rng.choice((-1,1)); u=rng.beta(1.0,1.35); dx=sg*u*MO[1]; yc=my+6+MO[3]*u+MO[4]*u*u; y=yc+rng.uniform(0,20)*(1-.55*u); h=tree.ray_cast(Vector(((mx+dx)*s+ox_,-.4,oz_-y*s)),Vector((0,1,0)))
        if h[0] is None: continue
        p=np.array(h[0]); wave[0]=rng.normal(0,.1); droop={0:1.5,3:.7,5:.55}[ID]
        def fl(p,n,k,sg=sg,u=u):
            g=u+k*.35; return np.array([sg*(.45+1.1*g),0,-(1.05-droop*g)])+wave[0]*np.array([0,0,1.])
        L=MO[0]*rng.uniform(.7,1.05)*(1-.15*u); b_=.0062*(1-.55*u)*rng.uniform(.35,1)
        card(p,fl,L,4,.0038*rng.uniform(.8,1.2),lambda k,pp,b_=b_: .0008+b_*(k*(1.9-1.15*k)),rng.integers(0,8),rng.uniform(.9,1.35),taper=.35,rank=0 if t%2 else 1)
parts['hair']=pack(CARDS)
# --- full beard. It hangs on the jaw and follows the words.
BE={3:dict(edge=([0,60,95,130,160,200],[905,880,868,850,810,770]),L=.0140,num=2100,w=.0052,v=.0022),5:dict(edge=([0,60,100,135,165,205],[905,870,850,832,790,740]),L=.027,num=1900,w=.0066,v=.0060)}.get(ID)
if BE:
    CARDS=[]; U=(cen[:,0]-ox_)/s; V=(oz_-cen[:,2])/s; NT=np.cross(c-a,d-a); NT/=np.linalg.norm(NT,axis=1,keepdims=True)+1e-12; chin=px[152][1]
    on=lambda q: (oz_-q[...,2])/s-np.interp(np.abs((q[...,0]-ox_)/s-mx),*BE['edge'])
    lipmask=lambda q: (((q[...,0]-ox_)/s-px[17][0])/62)**2+(((oz_-q[...,2])/s-(px[13][1]+px[17][1])/2-4)/22)**2
    weight=area*(1+1.2*sm(np.abs(cen[:,0]),.035,.06))*(on(cen)>0)*(lipmask(cen)>1)*(V<chin+45-95*sm(np.abs(cen[:,0]),.035,.06))*(cen[:,1]<-.035)*(np.abs(cen[:,0])<.09)*(1+.8*(V>chin-90)); short=lambda q: float(1-sm((oz_-q[2])/s,chin-10,chin+75))
    for t,p in enumerate(pick(weight,BE['num'])):
        o=float(on(p))
        if o<0 or lipmask(p)<1 or rng.random()>o/16+.25: continue
        wave[0]=rng.normal(0,.16); side=float(sm(abs(p[0]),.03,.065)); fl=lambda p,n,k: np.array([-p[0]*3*(1-k),-.35 if p[2]<oz_-chin*s+.012 else 0,-1.])+wave[0]*np.cross(n,[0,0,-1.])
        L=BE['L']*rng.uniform(.7,1.15)*(.45+.55*float(sm(o,0,45)))*(.45+.55*short(p))*(1-.15*side); v_=BE['v']*(.35+.65*float(sm(o,0,40)))*(1-.45*side)*rng.uniform(.5,1.2)
        card(p,fl,L,3,BE['w']*rng.uniform(.8,1.2)*(.42+.58*float(sm(o,4,46))),lambda k,pp,v_=v_: .0006+v_*(.35+1.3*k-.5*k*k),rng.integers(0,8),rng.uniform(.85,1.2),taper=.35,rank=0 if t%5<2 else 1)
    b=parts['beard']=pack(CARDS); bi=np.array(sorted({i for f in keep for i in f})); order=[q for _,q in sorted(enumerate(CARDS),key=lambda t:(t[1][0],t[0]))]
    mo={k:[] for k in ('smile','open')}
    for q in order:
        i=bi[np.argsort(np.linalg.norm(P[bi]-q[7],axis=1))[:4]]; w=1/(np.linalg.norm(P[i]-q[7],axis=1)+.0008); w/=w.sum()
        for k in mo: mo[k]+=[w@R['D'][k][i]]*len(q[1])
    b['morph']={k:np.array(v) for k,v in mo.items()}
# --- lashes follow the lid, eyes turn on their own
l=R['assets']['lashes']; vi2,u2,i2=corners(l['f'],l['uv']); lp=l['co']; ln=normals(lp,l['f'])
from_=R['P0']; bi=np.array(sorted({i for f in F for i in f})); dd=np.linalg.norm(l['raw'][:,None]-from_[bi][None],axis=2)
bm=np.linalg.norm(R['D']['blink'][bi],axis=1); mid=(l['raw'][:,2].max()+l['raw'][:,2].min())/2; upper=l['raw'][:,2]>mid; dd=np.where(upper[:,None]==(bm>.45*bm.max())[None],dd,1.); w=1/(dd+.0008)**4; w/=w.sum(1,keepdims=True)
root=w@P[bi]; lp=root+(lp-root)*(.66 if LADY else .62 if CHILD else .55)
parts['lashes']=dict(p=lp[vi2],n=ln[vi2],uv=u2,i=i2,morph={'blink':(w@R['D']['blink'][bi])[vi2]})
e=R['assets']['eyes']; im_=bpy.data.images.load(W+'makehuman/pack/eyes/materials/grey_eye.png'); _a=np.empty(1024*1024*4,np.float32); im_.pixels.foreach_get(_a); iris=_a.reshape(1024,1024,4)[::-1,:,3]
for nm,sg,(q1,q2) in (('eyeL',1,(386,374)),('eyeR',-1,(159,145))):
    solid=lambda k: iris[min(1023,int((1-np.mean([u[1] for u in e['uv'][k]]))*1024)),min(1023,int(np.mean([u[0] for u in e['uv'][k]])*1024))]>.5
    fs=[k for k,f in enumerate(e['f']) if e['raw'][f[0]][0]*sg>0 and solid(k)]; f=[e['f'][k] for k in fs]; vi3,u3,i3=corners(f,[e['uv'][k] for k in fs]); c_=e['co'].copy(); used=sorted({i for q in f for i in q}); cc=(c_[used].min(0)+c_[used].max(0))/2; cc[1]=(c_[used][:,1].min()+.0145); new=cc.copy(); new[0]=(px[q1][0]+px[q2][0])/2*s+ox_
    parts[nm]=dict(p=c_[vi3]-cc,n=normals(c_,f)[vi3],uv=u3,i=i3,at=new)
# --- the same skin for the distance, with a fifth of the triangles
_s=parts['skin']; me=bpy.data.meshes.new('far'); key_=np.round(_s['p'],6); _u,first,inv=np.unique(key_,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); tr=inv[_s['i'].reshape(-1,3)]; good=(tr[:,0]!=tr[:,1])&(tr[:,1]!=tr[:,2])&(tr[:,0]!=tr[:,2]); src=_s['i'].reshape(-1,3)[good]; tr=tr[good]
# what lies below the collar and inside the mouth is never seen from there
me.from_pydata([tuple(v) for v in _s['p'][first]],[],[tuple(int(x) for x in q) for q in tr]); lay=me.uv_layers.new(name='uv'); lay.data.foreach_set('uv',_s['uv'][src.ravel()].astype(np.float32).ravel()); at_=me.attributes.new('ao','FLOAT','POINT'); at_.data.foreach_set('value',_s['c'][first].astype(np.float32))
o_=bpy.data.objects.new('far',me); bpy.context.collection.objects.link(o_); md=o_.modifiers.new('d','DECIMATE'); md.ratio=.24; ev=o_.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles()
co_=np.empty(len(ev.vertices)*3); ev.vertices.foreach_get('co',co_); co_=co_.reshape(-1,3); no_=np.empty(len(ev.vertices)*3); ev.vertices.foreach_get('normal',no_); no_=no_.reshape(-1,3); uv_=np.empty(len(ev.loops)*2,np.float32); ev.uv_layers[0].data.foreach_get('uv',uv_); uv_=uv_.reshape(-1,2); ao_=np.empty(len(ev.vertices),np.float32); ev.attributes['ao'].data.foreach_get('value',ao_)
m_={};vs=[];us=[];ix=[]
for lt in ev.loop_triangles:
    for l_ in lt.loops:
        v_=ev.loops[l_].vertex_index; k_=(v_,)+tuple(np.round(uv_[l_],4))
        if k_ not in m_: m_[k_]=len(vs); vs.append(v_); us.append(uv_[l_])
        ix.append(m_[k_])
parts['far']=dict(p=co_[vs],n=no_[vs],uv=np.array(us),i=np.array(ix),t=np.zeros((len(vs),3)),c=ao_[vs])
# --- packed: y up, z forward, whole numbers
ax=lambda a: np.stack([a[...,0],a[...,2],-a[...,1]],-1); head=dict(parts={}); blob=b''
def put(arr,typ):
    global blob
    while len(blob)%4: blob+=b'\0'
    o=len(blob); blob+=np.asarray(arr).astype(typ).tobytes(); return o
quad=lambda v,w=None: np.round(np.concatenate([ax(v),np.zeros((len(v),1)) if w is None else w[:,None]],1)*127)
for k,v in parts.items():
    q=ax(v['p']); lo=q.min(0); span=float((q.max(0)-lo).max()); uvlo=v['uv'].min(0); uvs=float((v['uv'].max(0)-uvlo).max())
    d=dict(count=len(q),indices=len(v['i']),lo=[round(float(x),6) for x in lo],span=span,uvlo=[float(x) for x in uvlo],uvspan=uvs)
    fine_=16 if k in ('hair','beard') else 1; d['p']=put(np.minimum(65535,np.round((q-lo)/span*65535/fine_)*fine_),'<u2'); d['n']=put(quad(v['n']),'i1'); d['uv']=put(np.round((v['uv']-uvlo)/uvs*65535),'<u2'); d['i']=put(v['i'],'<u2')
    if 't' in v: d['t']=put(quad(v['t'],np.clip(v['c']/1.6,0,1)),'i1')
    if 'at' in v: d['at']=[float(x) for x in ax(v['at'])]
    if 'light' in v: d['light']=[int(x) for x in v['light']]
    if 'morph' in v: d['morph']={m:put(np.round(ax(g)/.06*32767),'<i2') for m,g in v['morph'].items()}
    head['parts'][k]=d
j=json.dumps(head,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
open(W+f'bilder/head{ID}.bin','wb').write(struct.pack('<I',len(j))+j+blob); pickle.dump(parts,open(W+f'bilder/parts{ID}.pkl','wb'))
print('KOPF',ID,len(blob)//1024,'KB',{k:(len(v['i'])//3,v['light'][1]//3 if 'light' in v else '') for k,v in parts.items()})
