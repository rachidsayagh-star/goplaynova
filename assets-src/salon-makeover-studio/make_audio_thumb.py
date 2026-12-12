#!/usr/bin/env python3
import math, os, struct, subprocess, wave
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.expanduser('~/workspace/salon-makeover-build')
MEDIA = os.path.join(ROOT, 'media')
SR = 22050

def tone(freq, t, dur, kind='sine', vol=0.5):
    if t < 0 or t > dur:
        return 0.0
    env = min(1.0, t / 0.012) * math.exp(-3.2 * t / dur)
    x = 2 * math.pi * freq * t
    if kind == 'musicbox':
        v = math.sin(x) + 0.35 * math.sin(2*x) + 0.12 * math.sin(3*x)
        v /= 1.47
    else:
        v = math.sin(x)
    return vol * env * v

def render(name, dur, notes, bitrate='64k'):
    """notes: (start, freq, dur, kind, vol)"""
    n = int(SR * dur)
    frames = bytearray()
    for i in range(n):
        t = i / SR
        v = sum(tone(f, t - s, d, k, vol) for s, f, d, k, vol in notes)
        v = max(-0.92, min(0.92, v))
        frames += struct.pack('<h', int(v * 32767))
    wav = os.path.join(ROOT, name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(bytes(frames))
    mp3 = os.path.join(MEDIA, name + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav,
                    '-codec:a', 'libmp3lame', '-b:a', bitrate, mp3], check=True)
    os.remove(wav)
    print(name + '.mp3', os.path.getsize(mp3)//1024, 'KB')

N = {'C5':523.25,'D5':587.33,'E5':659.25,'F5':698.46,'G5':783.99,'A5':880.0,'B5':987.77,
     'C6':1046.5,'D6':1174.66,'E6':1318.51,'G6':1567.98,'C4':261.63,'E4':329.63,'G4':392.0,
     'A4':440.0,'F4':349.23,'D4':293.66,'B4':493.88}
render('click', 0.14, [(0, 880, 0.12, 'sine', 0.35)])
render('pop', 0.22, [(0, 520, 0.2, 'sine', 0.5), (0.05, 780, 0.16, 'sine', 0.35)])
render('sparkle', 0.7, [(i*0.09, f, 0.45, 'musicbox', 0.4) for i, f in
                        enumerate([N['E6'], N['G6'], N['C6']*1.5, N['E6']*1.5])])
render('win', 1.6, [(i*0.16, f, 0.9, 'musicbox', 0.45) for i, f in
                    enumerate([N['C5'], N['E5'], N['G5'], N['C6'], N['E6'], N['G6']])] +
                   [(0.8, N['C4'], 0.8, 'sine', 0.25), (0.8, N['G4'], 0.8, 'sine', 0.2)])
render('unlock', 0.9, [(i*0.12, f, 0.6, 'musicbox', 0.42) for i, f in
                        enumerate([N['G5'], N['C6'], N['E6']])])
# gentle music-box loop, 16 s, I-V-vi-IV in C
melody = ['E5','G5','C6','G5','A5','G5','E5','D5','E5','G5','A5','C6','B5','A5','G5','E5',
          'F5','A5','C6','A5','G5','E5','D5','E5','C5','E5','G5','E5','D5','B4','C5','-']
bass = ['C4','G4','A4','F4']
notes = []
for i, m in enumerate(melody):
    if m != '-':
        notes.append((i*0.5, N[m], 0.85, 'musicbox', 0.34))
for bar in range(4):
    notes.append((bar*4.0, N[bass[bar]], 3.6, 'sine', 0.16))
    notes.append((bar*4.0+2.0, N[bass[bar]]*1.5, 1.8, 'sine', 0.10))
render('music', 16.0, notes, bitrate='56k')

# ---- thumbnail 800x450 ----
def L(n):
    return Image.open(os.path.join(MEDIA, n + '.webp')).convert('RGBA')
thumb = L('bg-hollywood').resize((800, 450)).convert('RGBA')
# model right side
model = Image.new('RGBA', (460, 460), (0,0,0,0))
for layer in ['model', 'outfit-rose', 'makeup-glam-red', 'hair-blonde-waves', 'acc-tiara-pearl']:
    model.alpha_composite(L(layer))
model = model.resize((430, 430), Image.LANCZOS)
thumb.alpha_composite(model, (370, 28))
# icons left bottom
for i, ic in enumerate(['icon-dryer', 'icon-lipstick', 'icon-polish']):
    thumb.alpha_composite(L(ic).resize((92, 92), Image.LANCZOS), (26 + i*100, 330))
d = ImageDraw.Draw(thumb)
font_big = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 64)
font_sm = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
for txt, y, f, fill in [('Salon', 52, font_big, (255,255,255)), ('Makeover', 122, font_big, (255,214,64)),
                        ('Studio', 192, font_big, (255,255,255))]:
    d.text((34, y), txt, font=f, fill=fill, stroke_width=7, stroke_fill=(120, 20, 80))
d.text((36, 282), 'Hair • Makeup • Style', font=font_sm, fill=(255,255,255),
       stroke_width=4, stroke_fill=(120, 20, 80))
thumb.convert('RGB').save(os.path.join(MEDIA, 'thumbnail.webp'), 'WEBP', quality=84, method=6)
print('thumbnail.webp', os.path.getsize(os.path.join(MEDIA, 'thumbnail.webp'))//1024, 'KB')
print('media total KB', sum(os.path.getsize(os.path.join(MEDIA, f)) for f in os.listdir(MEDIA))//1024)
