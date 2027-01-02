"""Makes the music of the start screen from the user's song "The Piano Stopped Playing", and its entry in game/audio/tracks.json.

    python3 tools/audio/start.py <the song as mp3 or WAV>      (needs numpy and ffmpeg)

It plays from its beginning and then repeats 24 bars. Where they end the song sounds as it does just before they begin (measured), and the one melts into the other there.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
SR = 48000
LOOP, BARS, LEAD = 87.11, 24, 5 # seconds of the repeated part, its bars, and the bars before it
MELT = 1.6 # seconds
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
n = round(LOOP * SR); bar = n / BARS; a = round(LEAD * bar); b = a + n; m = round(MELT * SR)
k = np.linspace(0, np.pi / 2, m)[:, None]
o = x[:b].copy(); o[b - m:b] = x[b - m:b] * np.cos(k) + x[a - m:a] * np.sin(k)
o *= .11 / np.sqrt((o ** 2).mean()); o[:SR // 50] *= np.linspace(0, 1, SR // 50)[:, None]
ROOT = Path(__file__).resolve().parents[2]; SHEET = ROOT / 'game/audio/tracks.json'; sheet = json.loads(SHEET.read_text())
v = np.array([np.sqrt((q ** 2).mean()) for q in np.array_split(o, 4 * (BARS + LEAD))]); shape = ''.join(f'{round(t * 99):02d}' for t in v / v.max())
# The loop runs on a little past its end, and decoders add silence of their own; the player finds the tick.
full = np.concatenate([np.zeros((round(sheet['leadIn'] * SR), 2)), o, o[a:a + SR // 5]]); full[round(sheet['tick'] * SR)] = .8
print('peak', np.abs(full).max())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-joint_stereo', '1', '-ar', '32000', '-b:a', '64k', str(ROOT / 'assets/audio/menu.mp3')], input=full.astype(np.float32).tobytes(), check=True)
bpm = round(BARS * 240 / LOOP, 4)
sheet['tracks']['menu'] = {'name': 'The Piano Stopped Playing', 'bpm': bpm, 'made': bpm, 'layers': ['menu'], 'sections': [{'name': 'beginning', 'from': 0, 'to': LEAD}, {'name': 'loop', 'from': LEAD, 'to': LEAD + BARS}], 'shape': shape}
SHEET.write_text(json.dumps(sheet, indent=2) + '\n')
