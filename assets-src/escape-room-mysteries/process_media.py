#!/usr/bin/env python3
import os, glob
from PIL import Image
BASE=os.path.dirname(os.path.abspath(__file__)); RAW=os.path.join(BASE,"raw"); OUT=os.path.join(BASE,"final")
os.makedirs(OUT,exist_ok=True)
def find(name):
    g=glob.glob(os.path.join(RAW,f"media-generation-{name}-0-*.jpg"))+glob.glob(os.path.join(RAW,f"media-generation-{name}-0-*.png"))
    assert g,name; return g[0]
for room in ["library","pirate","lab","tomb","space","detective"]:
    im=Image.open(find("room-"+room)).convert("RGB")
    w,h=im.size; im=im.crop((0,int(h*0.08),w,int(h*0.88))).resize((640,1024),Image.LANCZOS)
    p=os.path.join(OUT,f"room-{room}.webp"); im.save(p,"WEBP",quality=68,method=6); print(p,os.path.getsize(p))
im=Image.open(find("thumbnail")).convert("RGB").resize((1280,720),Image.LANCZOS)
p=os.path.join(OUT,"thumbnail.webp"); im.save(p,"WEBP",quality=75,method=6); print(p,os.path.getsize(p))

def chroma(im):
    im=im.convert("RGBA"); px=im.load(); w,h=im.size
    for y in range(h):
        for x in range(w):
            r,g,b,a=px[x,y]
            if g>110 and g>r*1.35 and g>b*1.35:
                px[x,y]=(r,g,b,0)
            elif g>r and g>b:  # despill edge
                px[x,y]=(r,int((r+b)/2),b,a)
    return im
def slice_sheet(name,cols,rows,names,size):
    im=Image.open(find(name)); W,H=im.size; cw,ch=W//cols,H//rows
    for i,nm in enumerate(names):
        cell=im.crop(((i%cols)*cw,(i//cols)*ch,(i%cols+1)*cw,(i//cols+1)*ch))
        cell=chroma(cell)
        bbox=cell.getbbox()
        if bbox: cell=cell.crop(bbox)
        cell.thumbnail((size,size),Image.LANCZOS)
        canvas=Image.new("RGBA",(size,size),(0,0,0,0))
        canvas.paste(cell,((size-cell.width)//2,(size-cell.height)//2),cell)
        q=canvas.quantize(colors=256,method=Image.FASTOCTREE)
        p=os.path.join(OUT,nm+".png"); q.save(p,optimize=True); print(p,os.path.getsize(p))
items=["brasskey","silverkey","goldenkey","magnifier","candle","matches","crowbar","screwdriver",
"battery","bulb","potion","potionred","gem","coins","map","compass","rope","hammer","oilcan","fuse",
"chip","scarab","statue","padlock"]
slice_sheet("items-sheet",6,4,["item-"+i for i in items],176)
icons=["coin","star","chest","trophy","hint","calendar","gift","door"]
slice_sheet("icons-sheet",4,2,["icon-"+i for i in icons],176)
# contact sheet for visual check
names=["item-"+i for i in items]+["icon-"+i for i in icons]
sheet=Image.new("RGB",(8*110,4*110),(40,30,70))
for i,nm in enumerate(names):
    im=Image.open(os.path.join(OUT,nm+".png")).convert("RGBA"); im.thumbnail((104,104))
    sheet.paste(im,((i%8)*110+3,(i//8)*110+3),im)
sheet.save(os.path.join(BASE,"contact.png")); print("contact saved")
