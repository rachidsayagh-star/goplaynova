import os, subprocess
import numpy as np
BASE=os.path.expanduser("~/workspace/drift-build")
OUT=os.path.join(BASE,"media/audio"); os.makedirs(OUT,exist_ok=True)
SR=22050
def tone(freq,dur,vol=.5,slide=0):
    t=np.linspace(0,dur,int(SR*dur),endpoint=False); f=freq+slide*t/dur
    ph=2*np.pi*np.cumsum(f)/SR; env=np.exp(-3*t/dur)*(1-np.exp(-60*t))
    return (np.sin(ph)+.3*np.sin(2*ph))*env*vol
def noise(dur,vol=.4,decay=8,seed=7):
    t=np.linspace(0,dur,int(SR*dur),endpoint=False)
    x=np.random.default_rng(seed).normal(0,1,len(t))
    # simple lowpass
    y=np.convolve(x,np.ones(24)/24,mode="same")*4
    return y*np.exp(-decay*t)*vol
def seq(notes,dur=.16,vol=.45): return np.concatenate([tone(f,dur,vol) for f in notes])
def save(name,data,br="48k"):
    data=np.clip(data,-1,1); raw="/tmp/ndt-"+name+".wav"
    import wave,struct
    w=wave.open(raw,"wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
    w.writeframes(struct.pack("<%dh"%len(data),*(data*32767).astype(np.int16)));w.close()
    subprocess.run(["ffmpeg","-y","-v","error","-i",raw,"-codec:a","libmp3lame","-b:a",br,os.path.join(OUT,name+".mp3")],check=True)
    print(name,os.path.getsize(os.path.join(OUT,name+".mp3")))
# engine loop: saw-ish harmonics at 82Hz, 2s seamless (integer cycles)
t=np.linspace(0,2,SR*2,endpoint=False); f0=82.0
eng=sum(np.sin(2*np.pi*f0*k*t)/k for k in range(1,9))*0.32
eng+=np.sin(2*np.pi*f0*0.5*t)*0.18
save("engine",eng,br="40k")
# drift loop: band noise with slow swell, 1.6s crossfaded ends
d=noise(1.6,.5,0.0,seed=11); fade=int(SR*0.25)
d[:fade]*=np.linspace(0,1,fade); d[-fade:]*=np.linspace(1,0,fade)
save("drift",d,br="40k")
save("click",tone(760,.07,.35))
save("boost",noise(.45,.4,3,seed=3)+tone(300,.45,.3,slide=900))
save("crash",noise(.28,.65,14,seed=5)+tone(120,.28,.5,slide=-60))
save("cone",tone(520,.12,.4,slide=-220)+noise(.12,.3,20,seed=9))
save("oil",tone(700,.35,.35,slide=-480))
save("checkpoint",seq([988,1318],.09,.4))
save("lap",seq([784,988,1174],.1,.45))
save("count",tone(440,.16,.5))
save("go",tone(880,.4,.55))
save("win",seq([523,659,784,1046,1318,1568],.17,.5))
save("chest",seq([784,988,1174,1568],.14,.5))
save("gift",seq([659,880,1108],.14,.45))
save("coin",seq([988,1318],.09,.45))
save("unlock",seq([659,784,988,1318],.13,.5))
print("total",sum(os.path.getsize(os.path.join(OUT,f)) for f in os.listdir(OUT)))
