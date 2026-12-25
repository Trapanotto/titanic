# One skin per head: the portrait in front, MakeHuman skin in the same tone behind.
import bpy, sys, pickle, numpy as np
from bl_ext.user_default.mpfb.services import LocationService
import os; W = os.environ['TITANIC_HEADS'].rstrip('/') + '/'; ID=int(sys.argv[sys.argv.index('--')+1]); R=pickle.load(open(W+f'bilder/fit{ID}.pkl','rb'))
def load(p):
    i=bpy.data.images.load(p); a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.colorspace_settings.name='Non-Color'; i.pixels.foreach_get(a); return a.reshape(i.size[1],i.size[0],4)[::-1,:,:3].copy()
def save(a,p):
    h,w=a.shape[:2]; i=bpy.data.images.new('o',w,h); i.colorspace_settings.name='Non-Color'; q=np.ones((h,w,4),np.float32); q[...,:3]=a[::-1]; i.pixels.foreach_set(q.ravel()); i.filepath_raw=p; i.file_format='PNG'; i.save()
import os
sk=[f for f in os.listdir(LocationService.get_user_data()+'/skins/'+R['skin']) if f.endswith('.png')][0]
mh=load(LocationService.get_user_data()+'/skins/'+R['skin']+'/'+sk); po=load(W+'bilder/portraits.png')
TW,TH=1024,2048; U0,US,VS=.635,.365,.83
P=R['P']; F=R['faces']; UV=R['uv']
N=np.zeros_like(P)
tri=[];tuv=[]
for f,u in zip(F,UV):
    for k in range(1,len(f)-1): tri.append((f[0],f[k],f[k+1])); tuv.append((u[0],u[k],u[k+1]))
tri=np.array(tri); tuv=np.array(tuv); a,c,d=P[tri[:,0]],P[tri[:,1]],P[tri[:,2]]; n=np.cross(c-a,d-a)
for k in range(3): np.add.at(N,tri[:,k],n)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
pos=np.zeros((TH,TW,3)); nor=np.zeros((TH,TW,3)); hit=np.zeros((TH,TW),bool); muv=np.zeros((TH,TW,2))
tx=(tuv[...,0]-U0)/US*TW; ty=(1-tuv[...,1]/VS)*TH
for t in range(len(tri)):
    x,y=tx[t],ty[t]
    if x.max()<0: continue
    x0,x1=int(max(0,np.floor(x.min()-1))),int(min(TW-1,np.ceil(x.max()+1))); y0,y1=int(max(0,np.floor(y.min()-1))),int(min(TH-1,np.ceil(y.max()+1)))
    if x1<x0 or y1<y0: continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); de=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
    if abs(de)<1e-9: continue
    A=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/de; B=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/de; C=1-A-B
    e=.02; m=(A>-e)&(B>-e)&(C>-e); w=np.stack([A,B,C],-1)[m]; q=(gy[m].astype(int),gx[m].astype(int))
    pos[q]=w@P[tri[t]]; nor[q]=w@N[tri[t]]; muv[q]=w@tuv[t]; hit[q]=True
nor/=np.linalg.norm(nor,axis=2,keepdims=True)+1e-9
def sample(im,x,y):
    h,w=im.shape[:2]; x=np.clip(x-.5,0,w-1.001); y=np.clip(y-.5,0,h-1.001); i=x.astype(int); j=y.astype(int); fx=(x-i)[...,None]; fy=(y-j)[...,None]
    return (im[j,i]*(1-fx)+im[j,i+1]*fx)*(1-fy)+(im[j+1,i]*(1-fx)+im[j+1,i+1]*fx)*fy
skin=sample(mh,muv[...,0]*mh.shape[1],(1-muv[...,1])*mh.shape[0])
s,ox,oz=R['scale']; u=(pos[...,0]-ox)/s; v=(oz-pos[...,2])/s
phot=sample(po,u,v)
# inside the outline of the face, away from hair, ears and the eyes themselves
oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
eyes=[[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]]
px=R['px']
def sdf(poly,x,y):
    p=px[poly]; d=np.full(x.shape,1e9); ins=np.zeros(x.shape,bool)
    for i in range(len(p)):
        a,b=p[i],p[(i+1)%len(p)]; ab=b-a; t=np.clip(((x-a[0])*ab[0]+(y-a[1])*ab[1])/(ab@ab),0,1); d=np.minimum(d,np.hypot(x-a[0]-t*ab[0],y-a[1]-t*ab[1]))
        c=((a[1]>y)!=(b[1]>y)); ins^=c&(x<(b[0]-a[0])*(y-a[1])/((b[1]-a[1]) or 1e-9)+a[0])
    return np.where(ins,d,-d)
sm=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def blur0(a,k): return blur(a[...,None],k)[...,0]
def blur(a,k):
    for ax in (0,1):
        for _ in range(3):
            p=np.pad(a,[(k,k) if i==ax else (0,0) for i in range(a.ndim)],mode='edge'); c=np.cumsum(p,axis=ax); z=np.zeros_like(np.take(c,[0],axis=ax)); c=np.concatenate([z,c],axis=ax)
            hi=np.take(c,np.arange(2*k+1,c.shape[ax]),axis=ax); lo=np.take(c,np.arange(0,c.shape[ax]-2*k-1),axis=ax); a=(hi-lo)/(2*k+1)
    return a
w=sm(sdf(oval,u,v),4,26)*sm(-nor[...,1],.18,.5)*(pos[...,1]<-.05)
for e in eyes: w*=sm(-sdf(e,u,v),0,2.5)
w=np.where(hit,w,0); w[1640:]=0
# curls and locks that hang into the forehead of the portrait
_l=blur0(phot.mean(2),2); _ref=np.median(phot.mean(2)[(w>.9)&(v<px[105][1])&(v>px[105][1]-60)]); top_=v<px[105][1]-14
loc=np.where(top_&hit&((_l<_ref*(.80 if ID!=4 else .84))),1.,0.); w*=1-np.clip(blur0(loc,6)*3,0,1)
if ID==4: w*=sm(v,592,618)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ansatz.py')).read())
lin=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
phot,skin=lin(phot),lin(skin)
def blur(a,k):
    for ax in (0,1):
        for _ in range(3):
            p=np.pad(a,[(k,k) if i==ax else (0,0) for i in range(a.ndim)],mode='edge'); c=np.cumsum(p,axis=ax); z=np.zeros_like(np.take(c,[0],axis=ax)); c=np.concatenate([z,c],axis=ax)
            hi=np.take(c,np.arange(2*k+1,c.shape[ax]),axis=ax); lo=np.take(c,np.arange(0,c.shape[ax]-2*k-1),axis=ax); a=(hi-lo)/(2*k+1)
    return a
def pull(val,wt,ks=(8,24,70,200,500)):
    out=np.zeros_like(val); left=np.ones(wt.shape+(1,))
    for k in ks:
        q=blur(wt[...,None],k); x=blur(val*wt[...,None],k)/np.maximum(q,1e-6); a=np.clip(q*6,0,1); out+=left*a*x; left*=1-a
    return out+left*(val*wt[...,None]).sum((0,1))/wt.sum()
ref=np.where(w>.75,1.,0.)
# lips, moustache and brows must not colour the neck: compare the cheeks only
cheek=ref*(np.abs(u-px[1][0])>60)*(v>px[33][1]+22)*(v<(px[61][1]+60 if ID not in (3,5) else px[2][1]-8))+ref*(v<px[105][1]-22)
gain=pull(np.clip(blur(phot,5)/np.maximum(blur(skin,5),.01),.2,3),cheek,(30,90,260,500))
if ID==5:
    # the MakeHuman skin carries stubble where this man is bald
    sm_=blur(skin,12); bald_=(sm(pos[...,2],1.655,1.675)*hit)[...,None]; skin=skin*(1-bald_)+sm_*bald_
back=skin*gain
out=back*(1-w[...,None])+phot*w[...,None]
# the mouth is dark inside, and the roots of the hair colour the scalp
lum_=lambda q: (q.mean(2)/np.maximum(blur(q,9).mean(2),.01))[...,None]
dark=np.zeros(hit.shape); dark[1640:]=sm(-pos[1640:,:,1],.155,.125)*0+.86; dark[hit&(pos[...,1]>0)]=0; out*=1-dark[...,None]
# the wet rims of the lids lie in the shadow of the lashes
moved=np.linalg.norm(R['D']['blink'],axis=1); lidm=np.zeros(hit.shape)
for t in np.where((moved[tri].max(1)>.0035)&(tx.min(1)>0))[0]:
    x,y=tx[t],ty[t]; x0,x1=int(max(0,x.min()-1)),int(min(TW-1,x.max()+2)); y0,y1=int(max(0,y.min()-1)),int(min(TH-1,y.max()+2)); de=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
    if abs(de)<1e-9: continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); A=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/de; B=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/de; m=(A>-.05)&(B>-.05)&(1-A-B>-.05)
    lidm[gy[m].astype(int),gx[m].astype(int)]=np.maximum(lidm[gy[m].astype(int),gx[m].astype(int)],np.clip((moved[tri[t]].mean()-.0035)/.004,0,1))
lidm=blur(lidm[...,None],5)[...,0]; around=(1-np.clip(lidm*4,0,1))*(blur(lidm[...,None],22)[...,0]>.01)*hit; calm=pull(out,around,(12,30,80)); out=out*(1-.9*lidm[...,None])+calm*.9*lidm[...,None]*np.clip(lum_(skin),.8,1.2)
rim=np.zeros(hit.shape)
for e in eyes: rim=np.maximum(rim,sm(sdf(e,u,v),-2.6,.4)*(nor[...,1]<.6)*(pos[...,1]<-.10)*(np.arange(TH)[:,None]<1640))
out*=1-rim[...,None]*np.array([.26,.36,.38]); grow=np.zeros(hit.shape); q=hit&((np.arange(TH)[:,None]<1640)|(pos[...,1]>0)); grow[q]=sm(inside(pos[q]),-.003,.015); lum=(skin.mean(2)/np.maximum(blur(skin,9).mean(2),.01))[...,None]

# A patch of plain neck for what the collar hides
y0,y1,x0,x1=1720,2030,20,310; nk=out[(pos[...,2]<1.52)&hit&(np.arange(TH)[:,None]<1640)&(tuvok:=True)] if False else out[hit&(pos[...,2]>1.488)&(pos[...,2]<1.515)&(np.arange(TH)[:,None]<1640)]
patch=np.median(nk,0); 
low=hit&(pos[...,2]>1.40)&(pos[...,2]<1.56)&(np.arange(TH)[:,None]<1640); la=np.degrees(np.arctan2(pos[...,0][low],-(pos[...,1][low]+.03))); lz=pos[...,2][low]; lc=out[low]
rows=np.zeros((25,3)); 
for q in range(25):
    c=(q-12)*15; m=np.abs((la-c+180)%360-180)<12
    if m.sum()<40: rows[q]=patch; continue
    zz=np.percentile(lz[m],4); m2=m&(lz<zz+.007); rows[q]=np.median(lc[m2],0)
gx=np.arange(x0,x1); an=(gx-30)/270*540-180; an=(an+180)%360-180; line=np.stack([np.interp(an,(np.arange(25)-12)*15,rows[:,k]) for k in range(3)],1); fade=np.linspace(0,.6,y1-y0)[:,None,None]
out[y0:y1,x0:x1]=line[None]*(1-fade)+patch*fade; hit[y0:y1,x0:x1]=True; out[1720:1860,880:1000]=(.23,.085,.065); out[1860:2030,880:1000]=(.022,.006,.005); hit[1720:2030,880:1000]=True; print('HALS',len(nk),patch)
# spread the edge outwards, so that no seam shows in the smaller mip levels
o=out*hit[...,None]; h=hit.astype(float)
for _ in range(10):
    q=np.zeros_like(h); z=np.zeros_like(o)
    for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): q+=np.roll(h,(dy,dx),(0,1)); z+=np.roll(o,(dy,dx),(0,1))
    m=(h==0)&(q>0); o[m]=z[m]/q[m][:,None]; h[m]=1
o[h==0]=(out*hit[...,None]).sum((0,1))/hit.sum()
col=srgb(np.clip(o,0,1)); save(col,W+f'bilder/haut{ID}.png')
# Pores and lines from the fine changes in brightness
g=np.log(np.maximum(o.mean(2),.004)); fine=g-blur(g[...,None],7)[...,0]; fine=np.clip(fine,-.35,.35)
# red: relief, green: where hair grows and the scalp takes its colour
if ID in (3,5):
    # stubble on the jaw outside the portrait, in the colour of the beard
    ed_={3:([0,60,95,130,160,200],[905,880,868,850,810,770]),5:([0,60,100,135,165,205],[905,870,850,832,790,740])}[ID]
    on=v-np.interp(np.abs(u-px[2][0]),*ed_); lip=(((u-px[17][0])/62)**2+((v-(px[13][1]+px[17][1])/2-4)/22)**2)
    be=sm(on,2,34)*(1-sm(v,px[152][1]+40,px[152][1]+80))*sm(-pos[...,1],.015,.045)*sm(lip,1,1.5)*hit*(1-w); be[1640:]=0; grow=np.maximum(grow,be*(.80 if ID==3 else .62))
rel=np.zeros(fine.shape+(3,)); rel[...,0]=rel[...,2]=fine/.7+.5; rel[...,1]=blur0(grow,2); save(rel,W+f'bilder/relief{ID}.png'); np.save(W+f'bilder/w{ID}.npy',w.astype(np.float16))
pickle.dump(N,open(W+f'bilder/normal{ID}.pkl','wb')); print('GEBACKEN',hit.mean())
