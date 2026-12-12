import os, glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter
RAW=os.path.expanduser("~/workspace/museum-build/raw"); OUT=os.path.expanduser("~/workspace/museum-build/media/images")
os.makedirs(OUT,exist_ok=True)
def find(pat): return sorted(glob.glob(os.path.join(RAW,pat)))[0]
scenes_a=Image.open(find("*scenes-a*")).convert("RGB"); scenes_b=Image.open(find("*scenes-b*")).convert("RGB")
names=["egypt","medieval","space","ocean","dino","art","inventor","garden"]
sheets=[scenes_a,scenes_b]
for si,sheet in enumerate(sheets):
    W,H=sheet.size; cw,ch=W//2,H//2
    for i in range(4):
        cell=sheet.crop(((i%2)*cw,(i//2)*ch,(i%2+1)*cw,(i//2+1)*ch))
        # inset to drop divider borders, then center-crop to 9:16
        cell=cell.crop((6,6,cell.width-6,cell.height-6))
        tw=cell.width; th=int(tw*16/9); y=(cell.height-th)//2
        cell=cell.crop((0,y,tw,y+th)).resize((540,960),Image.LANCZOS)
        cell.save(os.path.join(OUT,f"scene-{names[si*4+i]}.webp"),quality=72,method=6)
def chroma(im):
    im=im.convert("RGBA"); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=px[x,y]
            # magenta key: high r,b low g
            d=min(r,b)-g
            if d>60:
                a2=max(0,255-int((d-60)*3))
                px[x,y]=(r,g,b,min(a,a2))
            elif d>25:
                px[x,y]=(r,g,b,int(a*(1-(d-25)/70)))
    return im
objs=["scarab","key","watch","magnifier","ruby","coin","feather","ink","lantern","telescope","compass","hourglass",
"helmet","shield","crown","chest","pearls","goblet","rocket","saturn","astro-helmet","crystal","badge","satellite",
"egg","ammonite","amber","flower","butterfly","watering-can","palette","brush","violin","camera","globe","knight"]
sheet=Image.open(find("*objects*")); W,H=sheet.size; cw,ch=W//6,H//6
for i,name in enumerate(objs):
    cell=sheet.crop(((i%6)*cw,(i//6)*ch,(i%6+1)*cw,(i//6+1)*ch))
    cell=chroma(cell); bbox=cell.getchannel("A").getbbox()
    if bbox: cell=cell.crop(bbox)
    cell.thumbnail((112,112),Image.LANCZOS)
    cell.quantize(colors=160,method=Image.FASTOCTREE).save(os.path.join(OUT,f"obj-{name}.png"),optimize=True)
sheet=Image.open(find("*mascot*")); W,H=sheet.size
mascot=chroma(sheet.crop((int(W*.18),0,int(W*.82),int(H*.52))))
bbox=mascot.getchannel("A").getbbox(); mascot=mascot.crop(bbox); mascot.thumbnail((300,300),Image.LANCZOS)
mascot.quantize(colors=192,method=Image.FASTOCTREE).save(os.path.join(OUT,"mascot.png"),optimize=True)
icons=["star","coin","chest","calendar","trophy","frame","lens","heart"]
for i,name in enumerate(icons):
    x0=(i%4)*W//4; y0=int(H*.52)+(i//4)*int(H*.24)
    cell=chroma(sheet.crop((x0,y0,x0+W//4,y0+int(H*.24))))
    bbox=cell.getchannel("A").getbbox()
    if bbox: cell=cell.crop(bbox)
    cell.thumbnail((104,104),Image.LANCZOS)
    cell.quantize(colors=160,method=Image.FASTOCTREE).save(os.path.join(OUT,f"icon-{name}.png"),optimize=True)
# thumbnail 1280x720: 4 scenes strip + mascot + title
thumb=Image.new("RGB",(1280,720),(24,16,48))
for i,n in enumerate(["egypt","space","dino","garden"]):
    im=Image.open(os.path.join(OUT,f"scene-{n}.webp")).resize((320,569),Image.LANCZOS)
    thumb.paste(im,(i*320,151))
band=Image.new("RGBA",(1280,190),(18,10,44,235)); thumb.paste(band,(0,0),band)
m=Image.open(os.path.join(OUT,"mascot.png")).convert("RGBA"); m.thumbnail((300,300),Image.LANCZOS)
thumb.paste(m,(980,10),m)
d=ImageDraw.Draw(thumb)
def font(sz):
    for p in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf","/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"]:
        if os.path.exists(p): return ImageFont.truetype(p,sz)
    return ImageFont.load_default()
d.text((48,28),"MUSEUM",font=font(84),fill=(255,214,64),stroke_width=3,stroke_fill=(60,30,0))
d.text((48,116),"OF SECRETS",font=font(58),fill=(255,255,255),stroke_width=3,stroke_fill=(60,30,0))
thumb.save(os.path.join(OUT,"thumbnail.webp"),quality=66,method=6)
total=0
for f in sorted(glob.glob(OUT+"/*")):
    s=os.path.getsize(f); total+=s; print(os.path.basename(f),s)
print("TOTAL",total)
