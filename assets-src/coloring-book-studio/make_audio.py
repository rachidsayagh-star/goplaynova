#!/usr/bin/env python3
import math, random, struct, subprocess, os
SR=22050
OUT=os.path.join(os.path.dirname(__file__),"final"); os.makedirs(OUT,exist_ok=True)
random.seed(7)
def save(name,samples,br="48k"):
    wav=os.path.join(OUT,name+".wav")
    with open(wav,"wb") as f:
        data=b"".join(struct.pack("<h",max(-32767,min(32767,int(s*32767)))) for s in samples)
        f.write(b"RIFF"+struct.pack("<I",36+len(data))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,1,SR,SR*2,2,16)+b"data"+struct.pack("<I",len(data))+data)
    mp3=os.path.join(OUT,name+".mp3")
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",wav,"-codec:a","libmp3lame","-b:a",br,mp3],check=True)
    os.remove(wav); print(name, os.path.getsize(mp3))
def tone(freq,dur,vol=0.6,slide=0,shape="sin"):
    n=int(SR*dur); out=[]
    for i in range(n):
        t=i/SR; f=freq+slide*t; ph=2*math.pi*f*t
        v=math.sin(ph) if shape=="sin" else math.copysign(1,math.sin(ph))*0.6
        out.append(v*vol*(1-i/n)**1.5)
    return out
def noise(dur,vol=0.5,lp=0.2,env="decay"):
    n=int(SR*dur); out=[]; last=0
    for i in range(n):
        last=last*(1-lp)+random.uniform(-1,1)*lp
        e=(1-i/n) if env=="decay" else min(1,i/(n*0.25))*(1-i/n)**0.7
        out.append(last*vol*e*2.2)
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
# kick: low thump + click
save("kick", mix(tone(95,0.16,0.95,-260), noise(0.05,0.5,0.5)))
# whistle: two-tone warble
w=[]
for i in range(int(SR*0.55)):
    t=i/SR; f=2350+350*math.sin(2*math.pi*38*t)
    w.append(math.sin(2*math.pi*f*t)*0.34*min(1,i/600)*min(1,(SR*0.55-i)/1800))
save("whistle", w)
# goal cheer: crowd noise swell + horn-ish tones
save("goal", mix(noise(1.6,0.55,0.06,"swell"), seq([0]*int(SR*0.05),tone(523,0.5,0.22)), seq([0]*int(SR*0.22),tone(659,0.5,0.22)), seq([0]*int(SR*0.4),tone(784,0.8,0.26))))
# save: glove thud + crowd ooh (filtered noise)
save("save", mix(tone(140,0.18,0.8,-300), noise(0.7,0.4,0.05,"swell")))
# post: metallic clang
save("post", mix(tone(1244,0.7,0.4),tone(1866,0.55,0.28),tone(2637,0.4,0.18),noise(0.04,0.4,0.6)))
# click / pop
save("click", tone(700,0.07,0.45,-1800))
save("pop", tone(420,0.1,0.55,2600))
# celebrate arpeggio
save("celebrate", seq(tone(523,0.16,0.5),tone(659,0.16,0.5),tone(784,0.16,0.5),tone(1046,0.42,0.55)))
# music: cheerful stadium loop, chord plucks Am F C G, 8s
chords=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]]
track=[]
for rep in range(2):
    for ch in chords:
        for step in range(8):
            f=ch[step%3]*(2 if step%4==3 else 1)
            seg=tone(f,0.24,0.20)
            bass=tone(ch[0]/2,0.24,0.16) if step%2==0 else [0]*len(seg)
            track+=mix(seg,bass)
save("music", track, "40k")
