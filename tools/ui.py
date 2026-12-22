"""raw/buttons.png + raw/icon.png -> knappark och appikoner"""
import cv2, numpy as np
A='game/assets/'
i=cv2.imread('raw/buttons.png',cv2.IMREAD_UNCHANGED); m=(i[...,3]>128).astype(np.uint8)
n,l,s,c=cv2.connectedComponentsWithStats(m); ks=sorted([k for k in range(1,n) if s[k,4]>5000],key=lambda k:s[k,0]); print('knappar',len(ks),[tuple(s[k,:4]) for k in ks]); assert len(ks)==4
S=180; out=[]
for k in ks:
    x,y,w,h=s[k,:4]; r=max(w,h)//2+2; cx,cy=x+w//2,y+h//2
    p=cv2.copyMakeBorder(i,r,r,r,r,cv2.BORDER_CONSTANT)[cy:cy+2*r,cx:cx+2*r].astype(np.float32); a=p[...,3:]/255; p[...,:3]*=a
    p=cv2.resize(p,(S,S),interpolation=cv2.INTER_AREA); p[...,:3]/=np.maximum(p[...,3:]/255,1e-3); out.append(np.clip(p,0,255).astype(np.uint8))
cv2.imwrite(A+'buttons.png',np.hstack(out))
ic=cv2.imread('raw/icon.png')
if ic is not None:
    for q in(192,512): cv2.imwrite(f'{A}icon-{q}.png',cv2.resize(ic,(q,q),interpolation=cv2.INTER_AREA))
    cv2.imwrite(A+'icon-maskable-512.png',cv2.resize(ic,(512,512),interpolation=cv2.INTER_AREA))
