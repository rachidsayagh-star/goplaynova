import os, glob
from PIL import Image
RAW=os.path.expanduser("~/workspace/golf-build/raw"); OUT=os.path.expanduser("~/workspace/golf-build/media/images")
os.makedirs(OUT,exist_ok=True)
def find(pat): return sorted(glob.glob(os.path.join(RAW,pat)))[0]
def chroma_magenta(im):
    im=im.convert("RGBA"); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=px[x,y]
            d=min(r,b)-g  # magenta-ness
            if d>70: px[x,y]=(r,g,b,0)
            elif d>28:
                na=int(a*(1-(d-28)/55))
                # despill: pull r,b toward g
                px[x,y]=(min(r,g+40),g,min(b,g+40),na)
    return im
def save_sprite(im,name,size=200):
    im=chroma_magenta(im); bb=im.getchannel("A").getbbox()
    if bb: im=im.crop(bb)
    im.thumbnail((size,size),Image.LANCZOS)
    im.quantize(colors=192,method=Image.FASTOCTREE).save(os.path.join(OUT,name+".png"),optimize=True)
def sheet(pat,cols,rows,names,size=200):
    im=Image.open(find(pat)).convert("RGB"); W,H=im.size; cw,ch=W/cols,H/rows
    for i,name in enumerate(names):
        cell=im.crop((int((i%cols)*cw),int((i//cols)*ch),int((i%cols+1)*cw),int((i//cols+1)*ch)))
        save_sprite(cell,name,size)
sheet("*ngm-sprites*",5,5,
 ["ball-0","ball-1","ball-2","ball-3","ball-4",
  "ball-5","ball-6","club-driver","club-iron","club-putter",
  "club-wedge","flag","sand","water","tree",
  "pine","rock","windmill","cart","green",
  "trophy","chest","star","coin","mascot"],210)
sheet("*ngm-icons*",4,3,
 ["icon-play","icon-calendar","icon-medal","icon-target",
  "icon-wind","icon-spin","icon-sound","icon-full",
  "icon-lock","icon-gift","icon-map","slope"],150)
# courses: detect 6 panels (non-white regions) in 2x3 grid
im=Image.open(find("*ngm-courses*")).convert("RGB"); W,H=im.size
names=["course-0","course-1","course-2","course-3","course-4","course-5"]
for i,name in enumerate(names):
    col,row=i%2,i//2
    cell=im.crop((col*W//2,row*H//3,(col+1)*W//2,(row+1)*H//3))
    # trim near-white borders
    g=cell.convert("L"); mask=g.point(lambda v: 0 if v>242 else 255)
    bb=mask.getbbox()
    if bb: cell=cell.crop(bb)
    # center-crop to 9:16
    tw,th=540,960; scale=max(tw/cell.width,th/cell.height)
    cell=cell.resize((int(cell.width*scale+1),int(cell.height*scale+1)),Image.LANCZOS)
    x=(cell.width-tw)//2; y=(cell.height-th)//2
    cell.crop((x,y,x+tw,y+th)).save(os.path.join(OUT,name+".webp"),quality=70,method=6)
# thumbnail + menu bg
im=Image.open(find("*ngm-thumb*")).convert("RGB")
im.resize((1280,720),Image.LANCZOS).save(os.path.join(OUT,"thumbnail.webp"),quality=70,method=6)
bg=im.crop((int(im.width*0.34),int(im.height*0.42),int(im.width*0.98),im.height))
tw,th=540,960; scale=max(tw/bg.width,th/bg.height)
bg=bg.resize((int(bg.width*scale+1),int(bg.height*scale+1)),Image.LANCZOS)
x=(bg.width-tw)//2; y=(bg.height-th)//2
bg.crop((x,y,x+tw,y+th)).save(os.path.join(OUT,"bg-menu.webp"),quality=68,method=6)
total=0
for f in sorted(os.listdir(OUT)):
    s=os.path.getsize(os.path.join(OUT,f)); total+=s; print(f,s)
print("TOTAL",total)
