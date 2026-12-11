#!/usr/bin/env python3
import math, random, struct, subprocess, os
SR=22050; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"final"); os.makedirs(OUT,exist_ok=True)
random.seed(11)
def save(name,samples,br="48k"):
    wav=os.path.join(OUT,name+".wav")
    with open(wav,"wb") as f:
        data=b"".join(struct.pack("<h",max(-32767,min(32767,int(s*32767)))) for s in samples)
        f.write(b"RIFF"+struct.pack("<I",36+len(data))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,1,SR,SR*2,2,16)+b"data"+struct.pack("<I",len(data))+data)
    mp3=os.path.join(OUT,name+".mp3")
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",wav,"-codec:a","libmp3lame","-b:a",br,mp3],check=True)
    os.remove(wav); print(name,os.path.getsize(mp3))
def tone(freq,dur,vol=0.6,slide=0):
    n=int(SR*dur); out=[]
    for i in range(n):
        t=i/SR; f=freq+slide*t
        out.append(math.sin(2*math.pi*f*t)*vol*(1-i/n)**1.5)
    return out
def noise(dur,vol=0.5,lp=0.2):
    n=int(SR*dur); out=[]; last=0
    for i in range(n):
        last=last*(1-lp)+random.uniform(-1,1)*lp
        out.append(last*vol*(1-i/n)*2.2)
    return out
def mix(*tracks):
    n=max(len(t) for t in tracks); out=[0.0]*n
    for t in tracks:
        for i,v in enumerate(t): out[i]+=v
    m=max(1e-6,max(abs(v) for v in out))
    if m>0.95: out=[v*0.95/m for v in out]
    return out
def seq(*parts):
    out=[]
    for p in parts: out+=p
    return out
save("click",tone(700,0.07,0.45,-1800))
save("pickup",seq(tone(880,0.09,0.5),tone(1318,0.16,0.5)))
save("unlock",mix(seq(tone(520,0.08,0.5),tone(780,0.08,0.5),tone(1046,0.25,0.55)),noise(0.12,0.3,0.6)))
save("error",tone(180,0.25,0.55,-120))
save("door",mix(noise(0.7,0.5,0.08),tone(90,0.7,0.5,60)))
save("win",seq(tone(523,0.16,0.5),tone(659,0.16,0.5),tone(784,0.16,0.5),tone(1046,0.45,0.55)))
# ambient mystery loop 12s: slow minor arpeggio + pad
notes=[220,261.6,329.6,261.6,196,246.9,293.7,246.9,174.6,220,261.6,220,164.8,196,246.9,196]
track=[0.0]*int(SR*12)
for i,f in enumerate(notes*2):
    seg=tone(f,0.7,0.22); off=int(i*0.375*SR)
    for j,v in enumerate(seg):
        if off+j<len(track): track[off+j]+=v
for f in (110,164.8):
    for i in range(len(track)):
        track[i]+=math.sin(2*math.pi*f*i/SR)*0.06*(0.7+0.3*math.sin(2*math.pi*0.1*i/SR))
save("music",track,br="40k")
