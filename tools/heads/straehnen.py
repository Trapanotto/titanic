# Paints the strands once: eight tufts, colour in red, coverage in alpha.
import bpy, os, numpy as np
W = os.environ['TITANIC_HEADS'].rstrip('/') + '/'
rng=np.random.default_rng(1912)
sm=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
H=512; rgba=np.zeros((H,H,4),np.float32); cw=H//8; yy=np.arange(H)/H
val=np.zeros((H,H)); al=np.zeros((H,H))
for col in range(8):
    dense=30 if col<4 else 46
    for _ in range(dense):
        x0=rng.uniform(5,cw-5); am=rng.uniform(-3,3); ph=rng.uniform(0,6); end=rng.uniform(.62,1.02); st=rng.uniform(0,.22) if rng.random()<.8 else rng.uniform(.1,.4); wd=rng.uniform(.6,1.25); tone=rng.uniform(.45,1.)
        for r in range(H):
            v=yy[r]
            if v<st or v>end: continue
            x=x0+am*np.sin(v*3+ph)*v+(cw/2-x0)*.28*v**2; wr=wd*(1-.65*sm(np.array(v),end-.3,end))
            i0=int(max(0,x-3)); i1=int(min(cw-1,x+3)); xs=np.arange(i0,i1+1); aa=np.clip(wr+.5-np.abs(xs+.5-x),0,1); c0=col*cw
            val[r,c0+i0:c0+i1+1]=val[r,c0+i0:c0+i1+1]*(1-aa)+tone*aa*(1-.25*(np.abs(xs+.5-x)/(wr+.5)).clip(0,1)); al[r,c0+i0:c0+i1+1]=np.maximum(al[r,c0+i0:c0+i1+1],aa)
val=np.where(al>0,val/np.maximum(al,.35),.6); rgba[...,:3]=np.clip(val,0,1)[...,None]; rgba[...,3]=al
i=bpy.data.images.new('o',H,H,alpha=True); i.alpha_mode='STRAIGHT'; i.colorspace_settings.name='Non-Color'; i.pixels.foreach_set(rgba[::-1].ravel().astype(np.float32)); i.filepath_raw=W+'bilder/straehnen.png'; i.file_format='PNG'; i.save()
