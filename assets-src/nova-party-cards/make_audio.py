import math, os, subprocess, wave, struct, random
BASE=os.path.expanduser("~/workspace/nova-party-build"); OUT=os.path.join(BASE,"audio"); os.makedirs(OUT,exist_ok=True)
SR=22050
def save(name, samples):
    wav=os.path.join(OUT,name+".wav")
    with wave.open(wav,"wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h",max(-32767,min(32767,int(s*32767)))) for s in samples))
    subprocess.check_call(["ffmpeg","-y","-loglevel","error","-i",wav,"-codec:a","libmp3lame","-b:a","48k",os.path.join(OUT,name+".mp3")])
    os.remove(wav)
def tone(freq,dur,vol=.5,slide=0,shape="sin"):
    n=int(SR*dur); out=[]
    for i in range(n):
        t=i/SR; f=freq+slide*t; ph=2*math.pi*f*t
        v=math.sin(ph) if shape=="sin" else math.sin(ph)+.3*math.sin(2*ph)
        env=min(1,i/(SR*.01))*(1-i/n)**1.5
        out.append(v*vol*env)
    return out
def seq(notes,vol=.45):
    out=[]
    for f,d in notes: out+=tone(f,d,vol,shape="tri")
    return out
def noise(dur,vol=.4,lp=.2):
    random.seed(7); out=[]; last=0
    n=int(SR*dur)
    for i in range(n):
        last=last*(1-lp)+random.uniform(-1,1)*lp
        out.append(last*vol*math.sin(math.pi*i/n))
    return out
def mix(*tracks):
    n=max(len(t) for t in tracks); out=[0]*n
    for t in tracks:
        for i,v in enumerate(t): out[i]+=v
    m=max(1,max(abs(v) for v in out)); return [v/m*.9 for v in out]
save("click",tone(700,.07,.35,400))
save("card",noise(.16,.8,.35))
save("draw",noise(.22,.7,.18))
save("shuffle",mix(noise(.5,.7,.3),[0]*2000+noise(.4,.6,.25)))
save("special",seq([(880,.09),(1174,.09),(1568,.16)]))
save("wild",seq([(659,.08),(880,.08),(1108,.08),(1318,.2)]))
save("coin",seq([(1318,.07),(1760,.14)]))
save("nova",seq([(784,.1),(1046,.1),(1568,.22)]))
save("win",seq([(523,.13),(659,.13),(784,.13),(1046,.3),(784,.1),(1046,.42)]))
save("lose",seq([(392,.18),(330,.18),(262,.34)]))
save("unlock",seq([(1046,.09),(1318,.09),(1568,.09),(2093,.24)]))
save("invalid",tone(180,.16,.35,-60))
# gentle party music loop ~12s, chord arpeggio
notes=[523,659,784,659,587,740,880,740,659,784,988,784,587,740,880,659]
music=[]
for rep in range(2):
    for f in notes: music+=tone(f,.375,.20,shape="tri")
bass=[]
for f in [131,147,165,147]*2: bass+=tone(f,1.5,.16)
save("music",mix(music,bass))
total=0
for f in sorted(os.listdir(OUT)):
    s=os.path.getsize(os.path.join(OUT,f)); total+=s; print(f,s)
print("TOTAL",total)
