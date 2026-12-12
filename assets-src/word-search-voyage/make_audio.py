#!/usr/bin/env python3
import math, os, struct, subprocess, wave

BASE = os.path.expanduser("~/workspace/word-search-build")
OUT = os.path.join(BASE, "media"); os.makedirs(OUT, exist_ok=True)
SR = 22050

def tone(freq, dur, vol=0.5, kind="sine", slide=0):
    n = int(SR * dur); out = []
    for i in range(n):
        t = i / SR
        f = freq * (1 + slide * t)
        ph = 2 * math.pi * f * t
        if kind == "sine": v = math.sin(ph)
        elif kind == "tri": v = 2 / math.pi * math.asin(math.sin(ph))
        else: v = math.sin(ph) + 0.3 * math.sin(2 * ph)
        env = min(1, i / (SR * 0.01)) * (1 - i / n) ** 1.4
        out.append(vol * env * v)
    return out

def seq(notes, gap=0.0):
    out = []
    for f, d, v, k in notes:
        out += tone(f, d, v, k)
        out += [0.0] * int(SR * gap)
    return out

def mix(*tracks):
    n = max(len(t) for t in tracks)
    return [sum(t[i] if i < len(t) else 0 for t in tracks) for i in range(n)]

SOUNDS = {
 "click": seq([(880, 0.07, 0.35, "tri")]),
 "select": seq([(660, 0.06, 0.3, "sine")]),
 "found": seq([(784, .12, .45, "tri"), (988, .12, .45, "tri"), (1319, .22, .5, "tri")]),
 "wrong": seq([(220, .16, .4, "sine"), (185, .22, .4, "sine")]),
 "hint": seq([(1568, .1, .4, "sine"), (2093, .18, .4, "sine")]),
 "win": seq([(523, .16, .5, "tri"), (659, .16, .5, "tri"), (784, .16, .5, "tri"),
             (1047, .34, .55, "tri"), (784, .14, .4, "tri"), (1047, .5, .55, "tri")]),
 "chest": seq([(392, .12, .45, "rich"), (523, .12, .45, "rich"), (659, .12, .45, "rich"),
               (784, .3, .5, "rich")]),
 "gift": seq([(1047, .1, .4, "sine"), (1319, .1, .4, "sine"), (1568, .25, .45, "sine")]),
 "pop": seq([(520, .09, .45, "sine")]),
}
# gentle music loop: pentatonic arpeggio + soft bass, ~12s
mel = [523, 587, 659, 784, 880, 784, 659, 587, 523, 587, 659, 587, 440, 523, 587, 659]
track = []
for i, f in enumerate(mel * 2):
    note = tone(f, 0.42, 0.16, "tri")
    bass = tone(f / 2, 0.42, 0.10, "sine") if i % 2 == 0 else [0.0] * len(note)
    track += mix(note, bass)
SOUNDS["music"] = track

for name, samples in SOUNDS.items():
    wav = os.path.join(OUT, name + ".wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        frames = b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32767)) for s in samples)
        w.writeframes(frames)
    mp3 = os.path.join(OUT, name + ".mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav,
                    "-codec:a", "libmp3lame", "-b:a", "48k", mp3], check=True)
    os.remove(wav)
    print(name, os.path.getsize(mp3))
