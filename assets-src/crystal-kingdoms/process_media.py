import os, glob, colorsys
from PIL import Image
RAW=os.path.expanduser("~/workspace/crystal-build/raw"); OUT=os.path.expanduser("~/workspace/crystal-build/media/images")
os.makedirs(OUT,exist_ok=True)
def find(pat): return sorted(glob.glob(os.path.join(RAW,pat)))[0]
def chroma(im):
    im=im.convert("RGBA"); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=px[x,y]; d=min(r,b)-g
            if d>60: px[x,y]=(r,g,b,min(a,max(0,255-int((d-60)*3))))
            elif d>25: px[x,y]=(r,g,b,int(a*(1-(d-25)/70)))
    return im
def save_sprite(im,name,size=176):
    im=chroma(im); bb=im.getchannel("A").getbbox()
    if bb: im=im.crop(bb)
    im.thumbnail((size,size),Image.LANCZOS)
    im.quantize(colors=192,method=Image.FASTOCTREE).save(os.path.join(OUT,name+".png"),optimize=True)
    return im
def recolor_red(im):
    # hue-rotate blues/teals/violets toward red for enemy faction
    im=im.convert("RGBA"); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=px[x,y]
            if a<20: continue
            h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
            if s>0.25 and 0.42<h<0.85:
                h=(h-0.58)%1.0
                nr,ng,nb=colorsys.hsv_to_rgb(h,min(1,s*1.05),v)
                px[x,y]=(int(nr*255),int(ng*255),int(nb*255),a)
    return im
def sheet(pat,cols,rows,names,size=176,enemy=False):
    im=Image.open(find(pat)); W,H=im.size; cw,ch=W//cols,H//rows
    for i,name in enumerate(names):
        cell=im.crop(((i%cols)*cw,(i//cols)*ch,(i%cols+1)*cw,(i//cols+1)*ch))
        sp=save_sprite(cell,name,size)
        if enemy:
            red=recolor_red(sp)
            red.quantize(colors=192,method=Image.FASTOCTREE).save(os.path.join(OUT,name+"-red.png"),optimize=True)
sheet("*ck-units*",2,2,["unit-knight","unit-archer","unit-mage","unit-siege"],190,enemy=True)
sheet("*ck-buildings*",2,2,["keep-1","keep-3","mine","keep-neutral"],190,enemy=True)
# keep-2 = keep-1 slightly golden? reuse keep-3 smaller in UI; create keep-2 from keep-1 recolor violet->? use keep-1 with warm tint
k=Image.open(os.path.join(OUT,"keep-1.png")).convert("RGBA")
k2=recolor_red(k)  # warm variant as upgraded look distinct? keep instead: scale+gold via channel boost
px=k.load()
for y in range(k.height):
    for x in range(k.width):
        r,g,b,a=px[x,y]
        if a>20: px[x,y]=(min(255,int(r*1.15+18)),min(255,int(g*1.05+10)),b,a)
k.save(os.path.join(OUT,"keep-2.png"),optimize=True)
Image.open(os.path.join(OUT,"keep-1-red.png")).convert("RGBA").save(os.path.join(OUT,"keep-2-red.png"),optimize=True)
os.remove(os.path.join(OUT,"mine-red.png")); os.remove(os.path.join(OUT,"keep-neutral-red.png"))
sheet("*ck-icons*",4,3,["icon-coin","icon-crystal","icon-star","icon-trophy","icon-chest","icon-calendar","icon-banner","icon-heart","icon-meteor","icon-heal","icon-horn","icon-swords"],112)
sheet("*ck-banners*",4,1,["banner-blue","banner-red","banner-green","banner-violet"],150)
save_sprite(Image.open(find("*ck-mascot*")),"mascot",300)
# terrain tiles
im=Image.open(find("*ck-terrain*")).convert("RGB"); W,H=im.size; cw,ch=W//4,H//2
tiles=["tile-grass","tile-desert","tile-snow","tile-arcane","tile-forest","tile-mountain","tile-water","tile-lava"]
for i,name in enumerate(tiles):
    cell=im.crop(((i%4)*cw+4,(i//4)*ch+4,(i%4+1)*cw-4,(i//4+1)*ch-4))
    # center square crop
    s=min(cell.size); x=(cell.width-s)//2; y=(cell.height-s)//2
    cell.crop((x,y,x+s,y+s)).resize((168,168),Image.LANCZOS).save(os.path.join(OUT,name+".webp"),quality=70,method=6)
# realms
im=Image.open(find("*ck-realms*")).convert("RGB"); W,H=im.size; cw,ch=W//2,H//2
for i,name in enumerate(["realm-emerald","realm-desert","realm-frost","realm-arcane"]):
    cell=im.crop(((i%2)*cw+5,(i//2)*ch+5,(i%2+1)*cw-5,(i//2+1)*ch-5))
    cell.resize((520,int(520*cell.height/cell.width)),Image.LANCZOS).save(os.path.join(OUT,name+".webp"),quality=68,method=6)
# thumbnail + menu bg (thumb art without title crop bottom)
im=Image.open(find("*ck-thumb*")).convert("RGB")
im.resize((1280,720),Image.LANCZOS).save(os.path.join(OUT,"thumbnail.webp"),quality=68,method=6)
bg=im.crop((int(im.width*0.18),int(im.height*0.16),int(im.width*0.82),im.height))
bg.resize((540,960),Image.LANCZOS).save(os.path.join(OUT,"bg-menu.webp"),quality=68,method=6)
total=0
for f in sorted(glob.glob(OUT+"/*")):
    s=os.path.getsize(f); total+=s; print(os.path.basename(f),s)
print("TOTAL",total)
