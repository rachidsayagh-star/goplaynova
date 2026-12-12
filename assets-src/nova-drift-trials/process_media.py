import os, glob
from PIL import Image
BASE=os.path.expanduser("~/workspace/drift-build")
RAW=os.path.join(BASE,"raw"); OUT=os.path.join(BASE,"media/images")
os.makedirs(OUT,exist_ok=True)
def find(pat): return sorted(glob.glob(os.path.join(RAW,pat)))[0]
def chroma(im):
    im=im.convert("RGBA"); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=px[x,y]; d=min(r,b)-g
            if d>70: px[x,y]=(r,g,b,0)
            elif d>28:
                na=int(a*(1-(d-28)/55)); px[x,y]=(min(r,g+40),g,min(b,g+40),na)
    return im
def save_sprite(im,name,size=200,flip=False):
    im=chroma(im)
    if flip: im=im.rotate(180)
    bb=im.getchannel("A").getbbox()
    if bb: im=im.crop(bb)
    im.thumbnail((size,size),Image.LANCZOS)
    im.quantize(colors=192,method=Image.FASTOCTREE).save(os.path.join(OUT,name+".png"),optimize=True)
def sheet(pat,cols,rows,names,size=200,flips=()):
    im=Image.open(find(pat)).convert("RGB"); W,H=im.size; cw,ch=W/cols,H/rows
    for i,name in enumerate(names):
        if not name: continue
        cell=im.crop((int((i%cols)*cw),int((i//cols)*ch),int((i%cols+1)*cw),int((i//cols+1)*ch)))
        save_sprite(cell,name,size,flip=(i in flips))
# all cars nose-down in sheet -> flip all so nose points up
sheet("*ndt-cars*",3,2,["car-0","car-1","car-2","car-3","car-4","car-5"],220,flips=(0,1,2,3,4,5))
sheet("*ndt-props*",5,5,
 ["cone","barrier","oil","boost","flag",
  "mascot","trophy","chest","coin","medal",
  "icon-map","icon-calendar","tire","flame","smoke",
  None,None,None,None,None,
  "tires","crate","orb","splash","stopwatch"],190)
im=Image.open(find("*ndt-props*")).convert("RGB"); W,H=im.size; cw,ch=W/5,H/5
for i,name in [(15,"tex-grass"),(16,"tex-asphalt"),(17,"tex-curb"),(18,"tex-checker"),(19,"tex-sand")]:
    cell=im.crop((int((i%5)*cw+cw*0.08),int((i//5)*ch+ch*0.08),int((i%5+1)*cw-cw*0.08),int((i//5+1)*ch-ch*0.08)))
    cell=cell.resize((256,256),Image.LANCZOS)
    cell.save(os.path.join(OUT,name+".webp"),quality=72,method=6)
im=Image.open(find("*ndt-worlds*")).convert("RGB"); W,H=im.size
for i in range(6):
    col,row=i%2,i//2
    cell=im.crop((col*W//2,row*H//3,(col+1)*W//2,(row+1)*H//3))
    tw,th=540,640; scale=max(tw/cell.width,th/cell.height)
    cell=cell.resize((int(cell.width*scale+1),int(cell.height*scale+1)),Image.LANCZOS)
    x=(cell.width-tw)//2; y=(cell.height-th)//2
    cell.crop((x,y,x+tw,y+th)).save(os.path.join(OUT,"world-%d.webp"%i),quality=66,method=6)
im=Image.open(find("*ndt-thumb*")).convert("RGB")
im.resize((1280,720),Image.LANCZOS).save(os.path.join(OUT,"thumbnail.webp"),quality=72,method=6)
bg=im.crop((int(im.width*0.30),int(im.height*0.30),im.width,im.height))
tw,th=540,960; scale=max(tw/bg.width,th/bg.height)
bg=bg.resize((int(bg.width*scale+1),int(bg.height*scale+1)),Image.LANCZOS)
x=(bg.width-tw)//2; y=(bg.height-th)//2
bg.crop((x,y,x+tw,y+th)).save(os.path.join(OUT,"bg-menu.webp"),quality=68,method=6)
total=0
for f in sorted(os.listdir(OUT)):
    s=os.path.getsize(os.path.join(OUT,f)); total+=s; print(f,s)
print("TOTAL",total)
