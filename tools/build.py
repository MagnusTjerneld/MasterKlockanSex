"""raw/ -> game/assets + js/meta.js"""
import cv2, json, subprocess, glob, os, numpy as np, librosa
A='game/assets/'; rd=lambda p: cv2.imread('raw/'+p, cv2.IMREAD_UNCHANGED)
def clean(i):
    a=i[...,3].astype(np.float32); i[...,3]=np.clip((a-40)*255/(215),0,255).astype(np.uint8)
    n,l,s,_=cv2.connectedComponentsWithStats((i[...,3]>0).astype(np.uint8)); 
    for k in range(1,n):
        if s[k,4]<150: i[l==k]=0
    return i
box=lambda i:(lambda y,x:(x.min(),y.min(),x.max()+1,y.max()+1))(*np.nonzero(i[...,3]>30))
def premul_resize(i,s):
    f=i.astype(np.float32); f[...,:3]*=f[...,3:]/255; f=cv2.resize(f,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    f[...,:3]=np.where(f[...,3:]>0,f[...,:3]*255/np.maximum(f[...,3:],1e-3),0); return np.clip(f,0,255).astype(np.uint8)
FIG=440  # figurhojd i spritearket
def norm(i,h=None):
    x0,y0,x1,y1=box(i); s=FIG/((h or (y1-y0))); return premul_resize(i[y0:y1,x0:x1],s)
def talk(ref,tk,name):
    """Lagg bara in munnens omrade fran talbilden, sa att inget annat hoppar"""
    x0,y0,x1,y1=box(ref); hh=int((y1-y0)*.17)
    head=ref[y0:y0+hh,x0:x1,:3]; pad=cv2.copyMakeBorder(tk[...,:3],40,40,40,40,cv2.BORDER_REPLICATE)
    r=cv2.matchTemplate(pad[y0:y0+hh+80,max(0,x0):x1+80],head,cv2.TM_CCOEFF_NORMED); _,v,_,(mx,my)=cv2.minMaxLoc(r)
    dx,dy=mx-40+(max(0,x0)-x0),my-40; print(name,'head match',round(v,3),dx,dy)
    t=cv2.warpAffine(tk,np.float32([[1,0,-dx],[0,1,-dy]]),(tk.shape[1],tk.shape[0]))
    o=ref.copy(); o[:y0+hh]=t[:y0+hh]; return o
meta={}
def anchor(f):  # huvudets mittpunkt i x
    b=f[:int(FIG*.13),:,3]>60; return np.nonzero(b)[1].mean()
def sheet(frames,name,tall,foot=None):
    an=[anchor(f) for f in frames]; L=int(max(an))+4; Rr=int(max(f.shape[1]-a for f,a in zip(frames,an)))+4; h=max(f.shape[0] for f in frames)+4
    L=Rr=max(L,Rr)  # symmetriskt, annars hoppar figuren nar den speglas
    w=L+Rr; out=np.zeros((h,w*len(frames),4),np.uint8)
    for k,(f,a) in enumerate(zip(frames,an)):
        x=k*w+int(round(L-a)); y=h-2-f.shape[0]; out[y:y+f.shape[0],x:x+f.shape[1]]=f
    cv2.imwrite(A+name+'.png',out); meta[name]=dict(w=w,h=h,n=len(frames),ox=round((L+(foot or 0))/w,4),oy=round((h-2)/h,4),figure=FIG,tall=tall); print(name,out.shape)
vr,vt,tr,tt=[clean(rd(n+'.png')) for n in('vera_ref','vera_talk','tord_ref','tord_talk')]
W=clean(rd('vera_walk.png')); n,l,s,c=cv2.connectedComponentsWithStats((W[...,3]>0).astype(np.uint8))
big=sorted([k for k in range(1,n) if s[k,4]>20000],key=lambda k:(c[k][1]>1024,c[k][0])); print('walk figures',len(big))
fr=[]
for r in range(2):
    ks=big[r*4:r*4+4]; H=np.median([s[k,3] for k in ks])
    for k in ks:
        i=W.copy(); i[l!=k]=0; fr.append(norm(i,H))
sheet([norm(vr),norm(talk(vr,vt,'vera'))]+fr,'vera',.93)
sheet([norm(tr),norm(talk(tr,tt,'tord'))],'tord',1.0,30)
# foremal
it=clean(rd('items.png')); w=it.shape[1]//3; o=[]
for k in range(3):
    c_=it[:,k*w:(k+1)*w]; x0,y0,x1,y1=box(c_); c_=c_[y0:y1,x0:x1]; q=130/max(c_.shape[:2]); c_=premul_resize(c_,q); t=np.zeros((160,160,4),np.uint8); y,x=(160-c_.shape[0])//2,(160-c_.shape[1])//2; t[y:y+c_.shape[0],x:x+c_.shape[1]]=c_; o.append(t)
cv2.imwrite(A+'items.png',np.hstack(o))
# bakgrund, mugglapp, rullar
bg=cv2.imread('assets/bg/studio_test.png'); cv2.imwrite(A+'bg.jpg',bg,[cv2.IMWRITE_JPEG_QUALITY,90])
nm=cv2.imread('raw/bg_nomug.png'); X,Y,PW,PH=280,296,64,56; best=None
for dy in range(-6,7):
    for dx in range(-6,7):
        q=nm[Y+dy:Y+dy+PH,X+dx:X+dx+PW].astype(int)-bg[Y:Y+PH,X:X+PW].astype(int); q[8:-8,12:-6]=0
        e=np.abs(q).mean()
        if best is None or e<best[0]: best=(e,dx,dy)
print('nomug fit',best); _,dx,dy=best
p=cv2.cvtColor(nm[Y+dy:Y+dy+PH,X+dx:X+dx+PW],cv2.COLOR_BGR2BGRA); al=np.zeros((PH,PW),np.uint8); cv2.rectangle(al,(8,5),(PW-6,PH-6),255,-1); p[...,3]=cv2.GaussianBlur(al,(9,9),0)
cv2.imwrite(A+'nomug.png',p); meta['nomug']=[X,Y]
meta['reels']=[]
for nme,(cx,cy,r) in dict(reelL=(909,177,33),reelR=(981,176,34)).items():
    R=r+2; p=cv2.cvtColor(bg[cy-R:cy+R+1,cx-R:cx+R+1],cv2.COLOR_BGR2BGRA); a=np.zeros(p.shape[:2],np.uint8); cv2.circle(a,(R,R),r,255,-1,cv2.LINE_AA); p[...,3]=a
    cv2.imwrite(A+nme+'.png',p); meta['reels'].append([cx+.5,cy+.5])
# ljud
for f in glob.glob('raw/[vt]_*.mp3')+glob.glob('raw/sfx*.mp3'):
    subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-af','loudnorm=I=-18:TP=-2','-ac','1','-ar','44100','-b:a','72k',A+'audio/'+os.path.basename(f)],check=True)
import soundfile as sf
y,sr=librosa.load('raw/music.mp3',sr=44100,mono=False); print('music',y.shape[1]/sr)
mono=y.mean(0); tempo,bt=librosa.beat.beat_track(y=mono,sr=sr,start_bpm=72,units='time'); print('tempo',tempo,len(bt))
# hitta basta looplangd: jamfor kromagram+onset mellan start och slutkandidater
hop=512; C=librosa.feature.chroma_cqt(y=mono,sr=sr,hop_length=hop); O=librosa.onset.onset_strength(y=mono,sr=sr,hop_length=hop); O/=O.max()
F=np.vstack([C,O[:C.shape[1]]*3]); win=int(4*sr/hop); best=(-9,)
bf=[int(b*sr/hop) for b in bt]
for i in bf:
    if i*hop/sr>8: break
    for j in bf:
        if (j-i)*hop/sr<32 or j+win>=F.shape[1]: continue
        q=np.corrcoef(F[:,i:i+win].ravel(),F[:,j:j+win].ravel())[0,1]
        if q>best[0]: best=(q,i*hop,j*hop)
q,a,b=best
seg=mono[a:a+sr*2]; rng=range(-1500,1500,4); d=max(rng,key=lambda d:float(np.dot(seg,mono[b+d:b+d+sr*2]))) ; b+=d
print('loop',round(q,3),a/sr,b/sr,(b-a)/sr)
f=int(.25*sr); t=np.linspace(0,np.pi/2,f); y=y.copy(); y[:,b-f:b]=y[:,b-f:b]*np.cos(t)+y[:,a-f:a]*np.sin(t) if a>=f else y[:,b-f:b]
sf.write('/tmp/m.wav',y[:,:b+sr].T,sr); subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/m.wav','-b:a','128k',A+'audio/music.mp3'],check=True)
meta['loop']=[round(a/sr,4),round(b/sr,4)]; meta['stride']=1.0
open('game/js/meta.js','w').write('// Genereras av tools/build.py\nwindow.META = '+json.dumps(meta,indent=1)+';\n')
