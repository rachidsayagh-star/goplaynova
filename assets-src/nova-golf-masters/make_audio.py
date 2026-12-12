import os, subprocess
import numpy as np
OUT=os.path.expanduser("~/workspace/golf-build/media/audio"); os.makedirs(OUT,exist_ok=True)
SR=22050
def tone(freq,dur,vol=.5,slide=0):
    t=np.linspace(0,dur,int(SR*dur),endpoint=False); f=freq+slide*t/dur
    ph=2*np.pi*np.cumsum(f)/SR; env=np.exp(-3*t/dur)*(1-np.exp(-60*t))
    return (np.sin(ph)+.3*np.sin(2*ph))*env*vol
def noise(dur,vol=.4,decay=8):
    t=np.linspace(0,dur,int(SR*dur),endpoint=False)
    return np.random.default_rng(7).normal(0,1,len(t))*np.exp(-decay*t)*vol
def seq(notes,dur=.16,vol=.45): return np.concatenate([tone(f,dur,vol) for f in notes])
def save(name,data,br="48k"):
    data=np.clip(data,-1,1); raw="/tmp/"+name+".wav"
    import wave,struct
    w=wave.open(raw,"wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
    w.writeframes(struct.pack("<%dh"%len(data),*(data*32767).astype(np.int16)));w.close()
    subprocess.run(["ffmpeg","-y","-v","error","-i",raw,"-codec:a","libmp3lame","-b:a",br,os.path.join(OUT,name+".mp3")],check=True)
    print(name,os.path.getsize(os.path.join(OUT,name+".mp3")))
save("click",tone(760,.07,.35))
save("swing",noise(.22,.35,4)+tone(300,.22,.15,slide=700))
save("hit",noise(.12,.6,26)+tone(190,.12,.5,slide=-90))
save("putt",noise(.09,.4,30)+tone(320,.09,.35,slide=-120))
save("bounce",tone(240,.1,.4,slide=-80))
save("splash",noise(.4,.5,5)+tone(500,.4,.2,slide=-350))
save("sand",noise(.35,.4,7))
save("cup",seq([880,1174,1568],.11,.5))
save("win",seq([523,659,784,1046,1318,1568],.17,.5))
save("lose",seq([392,330,262,196],.24,.45))
save("chest",seq([784,988,1174,1568],.14,.5))
save("gift",seq([659,880,1108],.14,.45))
save("coin",seq([988,1318],.09,.45))
notes=[392,494,587,784,659,587,494,440,523,659,784,659,587,494,440,392]
save("music",np.concatenate([tone(f,.55,.13) for f in notes*2]),br="40k")
print("total",sum(os.path.getsize(os.path.join(OUT,f)) for f in os.listdir(OUT)))
