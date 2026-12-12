import os, subprocess, math
import numpy as np
OUT=os.path.expanduser("~/workspace/museum-build/media/audio"); os.makedirs(OUT,exist_ok=True)
SR=22050
def tone(freq,dur,vol=.5,slide=0):
    t=np.linspace(0,dur,int(SR*dur),endpoint=False)
    f=freq+slide*t/dur
    ph=2*np.pi*np.cumsum(f)/SR
    env=np.exp(-3*t/dur)*(1-np.exp(-60*t))
    return (np.sin(ph)+.3*np.sin(2*ph))*env*vol
def seq(notes,dur=.16,vol=.45):
    return np.concatenate([tone(f,dur,vol) for f in notes])
def save(name,data,br="48k"):
    data=np.clip(data,-1,1)
    raw="/tmp/"+name+".wav"
    import wave,struct
    w=wave.open(raw,"wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
    w.writeframes(struct.pack("<%dh"%len(data),*(data*32767).astype(np.int16)));w.close()
    subprocess.run(["ffmpeg","-y","-v","error","-i",raw,"-codec:a","libmp3lame","-b:a",br,os.path.join(OUT,name+".mp3")],check=True)
    print(name,os.path.getsize(os.path.join(OUT,name+".mp3")))
save("click",tone(880,.07,.35))
save("find",seq([880,1174,1568],.11,.45))
save("wrong",tone(220,.22,.4,slide=-90))
save("hint",seq([1318,1760],.13,.4))
save("win",seq([523,659,784,1046,1318],.17,.5))
save("lose",seq([392,330,262],.24,.45))
save("chest",seq([784,988,1174,1568],.14,.5))
save("gift",seq([659,880,1108],.14,.45))
# gentle music loop: soft arpeggio, 12s
notes=[261,329,392,523,392,329,293,349,440,587,440,349]
music=np.concatenate([tone(f,.5,.16) for f in notes*2])
save("music",music,br="40k")
print("total",sum(os.path.getsize(os.path.join(OUT,f)) for f in os.listdir(OUT)))
