import os, glob
from PIL import Image
import numpy as np
BASE=os.path.expanduser("~/workspace/word-groups-build")
OUT=os.path.join(BASE,"media"); os.makedirs(OUT,exist_ok=True)
def find(pat): return sorted(glob.glob(os.path.join(BASE,"raw",pat)))[0]
def crop_ratio(im,target):
    w,h=im.size
    if w/h>target:
        nw=int(h*target); return im.crop(((w-nw)//2,0,(w-nw)//2+nw,h))
    nh=int(w/target); return im.crop((0,(h-nh)//2,w,(h-nh)//2+nh))
im=crop_ratio(Image.open(find("*thumbnail-raw*")).convert("RGB"),16/9)
im.resize((1280,720),Image.LANCZOS).save(os.path.join(OUT,"thumbnail.webp"),quality=72,method=6)
im=crop_ratio(Image.open(find("*bg-raw*")).convert("RGB"),9/16)
im.resize((720,1280),Image.LANCZOS).save(os.path.join(OUT,"bg-library.webp"),quality=70,method=6)
# themes 2x2
im=Image.open(find("*themes-raw*")).convert("RGB"); w,h=im.size
names=["bg-garden","bg-ocean","bg-desert","bg-night"]
boxes=[(0,0,w//2,h//2),(w//2,0,w,h//2),(0,h//2,w//2,h),(w//2,h//2,w,h)]
for name,box in zip(names,boxes):
    p=crop_ratio(im.crop(box),9/16)
    p.resize((720,1280),Image.LANCZOS).save(os.path.join(OUT,name+".webp"),quality=68,method=6)
# sprite sheet: connected components on non-magenta
from collections import deque
im=Image.open(find("*sheet-sprites*")).convert("RGB"); a=np.asarray(im).astype(int)
magenta=(a[:,:,0]>180)&(a[:,:,1]<110)&(a[:,:,2]>180)
mask=~magenta
# downsample mask x4 for component labeling speed, then map boxes back
small=mask[::4,::4]; H,W=small.shape; seen=np.zeros_like(small); comps=[]
for y in range(H):
    for x in range(W):
        if small[y,x] and not seen[y,x]:
            q=deque([(y,x)]); seen[y,x]=1; pts=[]
            while q:
                cy,cx=q.popleft(); pts.append((cy,cx))
                for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
                    ny,nx=cy+dy,cx+dx
                    if 0<=ny<H and 0<=nx<W and small[ny,nx] and not seen[ny,nx]:
                        seen[ny,nx]=1; q.append((ny,nx))
            if len(pts)>40:
                ys=[p[0] for p in pts]; xs=[p[1] for p in pts]
                comps.append((min(xs)*4,min(ys)*4,(max(xs)+1)*4,(max(ys)+1)*4))
print("components",len(comps),sorted(comps,key=lambda b:(b[1],b[0])))
# classify: mascots = top row (y small), icons below sorted by x then y
mascots=sorted([c for c in comps if c[1]<im.height*0.45],key=lambda b:b[0])
icons=sorted([c for c in comps if c[1]>=im.height*0.45],key=lambda b:(round(b[1]/200),b[0]))
print("mascots",mascots); print("icons",icons)
def save_sprite(box,name,size):
    pad=6; x0,y0,x1,y1=box
    crop=im.crop((max(0,x0-pad),max(0,y0-pad),min(im.width,x1+pad),min(im.height,y1+pad))).convert("RGBA")
    arr=np.asarray(crop).astype(int)
    d=np.sqrt((arr[:,:,0]-255)**2+arr[:,:,1]**2+(arr[:,:,2]-255)**2)
    alpha=np.clip((d-60)/140*255,0,255).astype(np.uint8)
    out=np.asarray(crop).copy(); out[:,:,3]=alpha
    m=(alpha>0)&(alpha<255)
    out[m,0]=np.minimum(out[m,0],out[m,1]+60); out[m,2]=np.minimum(out[m,2],out[m,1]+60)
    img=Image.fromarray(out); bbox=img.getchannel("A").getbbox()
    if bbox: img=img.crop(bbox)
    img.thumbnail(size,Image.LANCZOS)
    canvas=Image.new("RGBA",size,(0,0,0,0))
    canvas.alpha_composite(img,((size[0]-img.width)//2,(size[1]-img.height)//2))
    canvas=canvas.quantize(colors=256,method=Image.FASTOCTREE)
    canvas.save(os.path.join(OUT,name+".png"),optimize=True)
    print(name,box)
for box,name in zip(mascots,["mascot-owl","mascot-fox","mascot-cat","mascot-robot"]):
    save_sprite(box,name,(256,256))
icon_boxes=[((40,756,272,1120),"icon-hint"),((300,792,500,1088),"icon-shuffle"),((532,768,740,980),"icon-shuffle2"),((764,740,988,960),"icon-star"),((1016,692,1308,972),"icon-chest"),((1328,692,1580,956),"icon-calendar"),((1616,696,1872,968),"icon-trophy"),((1048,996,1272,1224),"icon-coin"),((1620,1000,1876,1224),"icon-heart")]
for box,name in icon_boxes:
    save_sprite(box,name,(192,192))
total=0
for f in sorted(os.listdir(OUT)):
    s=os.path.getsize(os.path.join(OUT,f)); total+=s; print(f,s)
print("TOTAL",total)
