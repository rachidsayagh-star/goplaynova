import os, glob
from PIL import Image
import numpy as np
BASE=os.path.expanduser("~/workspace/nova-party-build")
OUT=os.path.join(BASE,"media"); os.makedirs(OUT,exist_ok=True)
def find(pat): return sorted(glob.glob(os.path.join(BASE,"raw",pat)))[0]
# thumbnail + bg
im=Image.open(find("*thumbnail-raw*")).convert("RGB")
w,h=im.size; target=16/9
if w/h>target: nw=int(h*target); im=im.crop(((w-nw)//2,0,(w-nw)//2+nw,h))
else: nh=int(w/target); im=im.crop((0,(h-nh)//2,w,(h-nh)//2+nh))
im.resize((1280,720),Image.LANCZOS).save(os.path.join(OUT,"thumbnail.webp"),quality=72,method=6)
im=Image.open(find("*bg-raw*")).convert("RGB")
w,h=im.size; target=9/16
if w/h>target: nw=int(h*target); im=im.crop(((w-nw)//2,0,(w-nw)//2+nw,h))
im.resize((720,1280),Image.LANCZOS).save(os.path.join(OUT,"bg-table.webp"),quality=70,method=6)

def segments(mask, n):
    # mask: 1d bool of non-magenta presence; find n groups separated by gaps
    idx=np.where(mask)[0]; groups=[]; start=idx[0]; prev=idx[0]
    for i in idx[1:]:
        if i-prev>12: groups.append((start,prev)); start=i
        prev=i
    groups.append((start,prev))
    assert len(groups)==n, (len(groups),groups)
    return groups

def slice_sheet(path, cols, rows, names, size):
    im=Image.open(path).convert("RGB"); a=np.asarray(im).astype(int)
    magenta=(a[:,:,0]>180)&(a[:,:,1]<110)&(a[:,:,2]>180)
    colseg=segments((~magenta).sum(axis=0)>5, cols)
    rowseg=segments((~magenta).sum(axis=1)>5, rows)
    print(path, im.size, colseg, rowseg)
    k=0
    for r,(y0,y1) in enumerate(rowseg):
        for c,(x0,x1) in enumerate(colseg):
            pad=4
            crop=im.crop((max(0,x0-pad),max(0,y0-pad),min(im.width,x1+pad+1),min(im.height,y1+pad+1))).convert("RGBA")
            arr=np.asarray(crop).astype(int)
            # alpha from magenta distance
            d=np.sqrt((arr[:,:,0]-255)**2+arr[:,:,1]**2+(arr[:,:,2]-255)**2)
            alpha=np.clip((d-60)/140*255,0,255).astype(np.uint8)
            # despill: reduce magenta fringe
            out=np.asarray(crop).copy(); out[:,:,3]=alpha
            m=(alpha>0)&(alpha<255)
            out[m,0]=np.minimum(out[m,0],out[m,1]+60); out[m,2]=np.minimum(out[m,2],out[m,1]+60)
            img=Image.fromarray(out)
            bbox=img.getchannel("A").getbbox()
            if bbox: img=img.crop(bbox)
            img.thumbnail(size,Image.LANCZOS)
            canvas=Image.new("RGBA",size,(0,0,0,0))
            canvas.alpha_composite(img,((size[0]-img.width)//2,(size[1]-img.height)//2))
            canvas=canvas.quantize(colors=256,method=Image.FASTOCTREE)
            canvas.save(os.path.join(OUT,names[k]+".png"),optimize=True)
            k+=1

slice_sheet(find("*sheet-icons*"),4,4,
 ["avatar-fox","avatar-owl","avatar-panda","avatar-robot","avatar-girl","avatar-boy","avatar-frog","avatar-penguin",
  "icon-coin","icon-star","icon-trophy","icon-gift","icon-chest","icon-hint","icon-crown","icon-balloons"],(192,192))
slice_sheet(find("*sheet-cards*"),4,3,
 ["card-red","card-blue","card-green","card-yellow","back-purple","back-teal","back-pink","back-royal",
  "card-wild","card-storm","card-reverse","card-shield"],(240,336))
total=0
for f in sorted(os.listdir(OUT)):
    s=os.path.getsize(os.path.join(OUT,f)); total+=s; print(f,s)
print("TOTAL",total)
