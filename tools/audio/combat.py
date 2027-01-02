"""Makes the game's music from the parts of "Combat Ready", and its entry in game/audio/tracks.json.

    pip install numpy pedalboard      (and ffmpeg)
    python3 tools/audio/combat.py <folder with the ten parts as WAV>

The parts are not in the repository (250 MB). They become three layers that the game plays on top of each other.
The song is 120 beats a minute. Here it is slowed to 114 without changing its pitch, because every boss attack is timed
to that; the road (108) and act 3 (100) play the same files a little slower, and so a little deeper.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from pedalboard import time_stretch

SR, BPM, MADE, FIRST, INTRO, END = 48000, 120, 114, .0475, 4, 60  # FIRST: seconds to the first beat of the recording. It loops from bar INTRO to END.
LAYERS = {'bass': (['3 Bass'], 72, 1), 'drums': (['2 Drums', '4 Percussion'], 112, 2),
          'tune': (['0 Lead Vocals', '1 Backing Vocals', '5 Strings', '6 Synth', '7 Other', '8 Brass', '9 Woodwinds'], 96, 2)}  # parts, kbit/s, channels
SPEEDS = {'zone': 108, 'boss': 114, 'gates': 100}
LOUD = -13.4  # LUFS of all layers together
ROOT = Path(__file__).resolve().parents[2]; OUT, SHEET = ROOT / 'assets/audio', ROOT / 'game/audio/tracks.json'
sheet = json.loads(SHEET.read_text()); lead, tick = sheet['leadIn'], sheet['tick']
ff = lambda args, data=None: subprocess.run(['ffmpeg', '-v', 'info', '-hide_banner', '-nostats', '-y', *args], input=data, capture_output=True, check=True)
read = lambda f: np.frombuffer(ff(['-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']).stdout, np.float32).reshape(-1, 2)
raw = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-']
bar = round(240 / MADE * SR)

def layer(parts):
    b = sum(read(Path(sys.argv[1]) / f'{p}.wav').astype(np.float64) for p in parts)[round(FIRST * SR):].astype(np.float32)
    # Not high_quality: that one drifts away from the beat, 90 milliseconds by the end of the song.
    b = time_stretch(b.T.copy(), SR, MADE / BPM, 0., high_quality=False, transient_mode='crisp').T
    b = b[:END * bar + SR // 5].copy(); n = SR // 60; k = np.linspace(0, 1, n)[:, None]
    # The last moment of the loop becomes the moment before its first bar, so that the jump back can't be heard.
    b[END * bar - n:END * bar] = b[END * bar - n:END * bar] * np.cos(k * np.pi / 2) + b[INTRO * bar - n:INTRO * bar] * np.sin(k * np.pi / 2)
    b[END * bar:] = b[INTRO * bar:INTRO * bar + len(b) - END * bar]; b[-960:] *= np.linspace(1, 0, 960)[:, None]; b[:48] *= np.linspace(0, 1, 48)[:, None]
    return b

made = {n: layer(p) for n, (p, _, _) in LAYERS.items()}; whole = sum(made.values())
loud = float(ff([*raw, '-af', 'ebur128', '-f', 'null', '-'], whole.astype(np.float32).tobytes()).stderr.decode().split('I:')[-1].split('LUFS')[0]); gain = 10 ** ((LOUD - loud) / 20)
print(f'{loud:.1f} LUFS, now {LOUD}; highest peak {np.abs(whole).max() * gain:.2f}')
for n, b in made.items():
    o = np.concatenate([np.zeros((round(lead * SR), 2)), b * gain]).astype(np.float32); o[round(tick * SR)] = .8  # decoders add silence of their own; the player finds this tick
    _, rate, channels = LAYERS[n]; ff([*raw, '-map_metadata', '-1', '-ac', str(channels), '-c:a', 'libmp3lame', '-b:a', f'{rate}k', str(OUT / f'{n}.mp3')], o.tobytes())
    print(n, (OUT / f'{n}.mp3').stat().st_size, f'peak {np.abs(o).max():.2f}')
step = END * bar // 240; v = np.array([np.sqrt((whole[i * step:(i + 1) * step] ** 2).mean()) for i in range(240)]); shape = ''.join(f'{round(x * 99):02d}' for x in (v / v.max()) ** 1.5)
sections = [{'name': 'intro', 'from': 0, 'to': INTRO}, {'name': 'song', 'from': INTRO, 'to': END}]
sheet['tracks'] |= {i: {'name': 'Combat Ready', 'bpm': s, 'made': MADE, 'layers': list(LAYERS), 'sections': sections, 'shape': shape} for i, s in SPEEDS.items()}
SHEET.write_text(json.dumps(sheet, indent=2) + '\n')
