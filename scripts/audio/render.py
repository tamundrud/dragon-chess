from pathlib import Path
import hashlib
import subprocess
import tempfile

import numpy as np
from scipy import signal
from scipy.io import wavfile

RATE = 44100
TAU = 2 * np.pi
RNG = np.random.default_rng(971426)
OUT = Path(__file__).resolve().parents[2] / 'public/assets/audio'
OUT.mkdir(parents=True, exist_ok=True)

def clock(duration):
    return np.arange(round(duration * RATE)) / RATE

def edge(t, attack=.005, release=.038):
    return np.clip(t / attack, 0, 1) * np.clip((t[-1] - t) / release, 0, 1)

def tone(t, frequency):
    return np.sin(TAU * np.cumsum(np.broadcast_to(frequency, t.shape)) / RATE)

def air(t, low, high):
    sos = signal.butter(2, [low, high], btype='bandpass', fs=RATE, output='sos')
    band = signal.sosfilt(sos, RNG.normal(size=len(t)))
    return np.clip(band / np.std(band), -3.2, 3.2) * .55

def bed(seconds):
    return np.zeros(round(seconds * RATE))

def lay(track, moment, sample, gain=1):
    start = round(moment * RATE)
    track[start:start + len(sample)] += sample * gain

def wood(duration=.15, pitch=270, weight=1):
    t = clock(duration)
    return edge(t) * (weight * tone(t, pitch + 62*np.exp(-t*50))*np.exp(-t*35)
        + .30*tone(t, pitch*2.57)*np.exp(-t*64) + .33*air(t, 530, 3100)*np.exp(-t*75))

def whoosh(duration, low=160, high=2100, flap=False):
    t = clock(duration)
    swell = np.sin(np.pi*t/duration)**1.35
    texture = .7*air(t, low, high) + .3*air(t, 440, 950)
    if flap:
        texture = texture * (.60 + .40*np.cos(TAU*6*t)) + .37*tone(t, 115+95*t/duration)
    return texture * swell * edge(t)

def growl(duration, base=132):
    t = clock(duration)
    f = base*(1+.36*np.sin(np.pi*t/duration)) + 8*np.sin(TAU*22*t)
    throat = np.tanh(2.2 * (tone(t, f) + .35*tone(t, f*2.04))) * (.7+.25*np.sin(TAU*31*t))
    return (.67*throat + .34*air(t, 225, 1400)) * np.sin(np.pi*t/duration)**.62 * edge(t, .025, .055)

def fire(duration):
    t = clock(duration)
    return edge(t, .012, .07) * (.56*air(t, 135, 570) + .46*air(t, 630, 2800)) * (
        .76+.18*np.sin(TAU*16*t)+.06*np.sin(TAU*29*t))

def spring(duration, start, finish):
    t = clock(duration)
    hz = finish + (start-finish)*np.exp(-t*16) + 26*np.sin(TAU*17*t)*np.exp(-t*5)
    return edge(t) * np.exp(-t*8) * (.75*tone(t,hz)+.25*tone(t,hz*2.02))

def ring(duration, hz, decay=5, style='lyre'):
    t = clock(duration)
    partials = [(1,.76),(2.006,.26),(3.011,.13),(4.02,.05)] if style=='lyre' else [(1,.64),(2,.29),(2.41,.19),(4.14,.09)]
    return edge(t,.012,.09)*sum(g*tone(t,hz*p)*np.exp(-t*decay*p**.38) for p,g in partials)

def horn(duration, hz):
    t = clock(duration)
    hz = hz*(1-.025*np.exp(-t*38)+.003*np.sin(TAU*4.5*t))
    return edge(t,.065,.11)*np.exp(-t*.7)*sum(g*tone(t,hz*i) for i,g in enumerate([.62,.26,.16,.11,.05],1))

def spark(duration, hz):
    t = clock(duration)
    return edge(t,.002,.022) * np.exp(-t*34) * (.5*air(t,950,4500) + .55*tone(t,hz-680*t))

def bound(track, db):
    return track * 10 ** (db/20) / np.max(np.abs(track))

def export(filename, track, db):
    filename += ".mp3"
    track = bound(track, db)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / 'master.wav'
        wavfile.write(wav, RATE, (track*32767).astype(np.int16))
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-map_metadata','-1',
            '-c:a','libmp3lame','-b:a','64k',str(OUT / filename)],check=True)
    return track

def composite(seconds, layers):
    result = bed(seconds)
    for start, sample, gain in layers:
        lay(result, start, sample, gain)
    return result


core = {
    'select': (wood(.085, 595), -22),
    'select_alt': (wood(.085, 565), -22),
    'move': (wood(.12, 320), -18),
    'move_alt': (wood(.12, 300), -18),
    'capture': (wood(.13, 220), -15),
    'menu': (ring(.19, 523, 15), -21),
    'undo': (wood(.105, 205), -21),
    'check': (composite(.46, [(0, ring(.35, 392, 8, 'metal'), .40),
                              (.12, ring(.32, 466.16, 9, 'metal'), .52)]), -15),
    'mate': (composite(.82, [(0, wood(.27, 126), .49), (0, horn(.38, 196), .49),
                             (.27, horn(.55, 293.66), .60)]), -12),
    'victory': (composite(1.68, [(0, horn(.45, 293.66), .60), (.25, horn(.45, 392), .60),
                                 (.53, horn(.45, 440), .60), (.79, horn(.86, 587.33), .63),
                                 (.79, ring(.60, 587.33, 5), .24), (.79, wood(.23, 145), .35)]), -10),
    'windwing': (whoosh(.22, 120, 1480, True), -14),
    'dive': (whoosh(.26, 320, 2320), -14),
    'pounce': (composite(.44, [(0, growl(.20, 190), .60), (.14, whoosh(.28), .5)]), -15),
    'chirp': (composite(.39, [(0, spring(.16, 460, 580), .41), (.13, whoosh(.24, 320, 2100), .49)]), -17),
    'drill': (composite(.48, [(0, growl(.46, 210), .65), (.04, whoosh(.41, 330, 2000), .30)]), -15),
    'bubble': (composite(.48, [(0, spring(.28, 225, 490), .75), (.16, whoosh(.31, 480, 1590), .27)]), -16),
    'glider': (composite(.38, [(0, wood(.09, 530), .65), (.02, whoosh(.36, 420, 2500, True), .50)]), -17),
    'shield': (composite(.48, [(0, wood(.13, 164), .54), (.14, wood(.13, 147), .48),
                                (.27, wood(.13, 132), .54), (.33, whoosh(.15, 190, 1550), .67)]), -15),
    'inhale': (whoosh(.30, 190, 1200), -19),
    'ignite': (growl(.26, 126), -14),
    'flame': (fire(.75), -15),
    'killer_flame': (composite(.75, [(0, fire(.75), .65), (0, growl(.48, 94), .37)]), -14),
    'short_air': (whoosh(.12, 240, 1700), -16),
    'light_hit': (wood(.18, 310), -13),
    'wing_hit': (wood(.21, 155), -11),
    'pounce_hit': (composite(.20, [(0, wood(.18, 225), .80), (.025, wood(.12, 480), .32)]), -12),
    'drill_hit': (composite(.23, [(0, wood(.20, 177), .8), (.075, wood(.14, 285), .43)]), -12),
    'pop_hit': (composite(.24, [(0, spring(.23, 685, 238), 1), (.006, spark(.11, 1060), .41)]), -12),
    'glider_hit': (composite(.22, [(0, wood(.13, 425), .75), (.055, wood(.13, 328), .53)]), -13),
    'shield_hit': (composite(.43, [(0, wood(.22, 203), 1), (0, ring(.43, 294, 11, 'metal'), .57)]), -11),
    'soot_hit': (composite(.30, [(0, wood(.22, 145), .90), (0, whoosh(.29, 140, 1250), .49)]), -11),
    'firework_hit': (composite(.32, [(0, wood(.20, 172), .97)] +
                           [(n*.037, spark(.16, hz), .31-n*.022)
                            for n, hz in enumerate([1370, 1830, 1210, 2050, 1510])]), -9),
    'trill': (spring(.24, 386, 245), -23),
}

for name, (clip, level) in core.items():
    export(name, clip, level)

def ambience(ocean):
    duration = 8
    t = clock(duration)
    texture = (.68 + .23*np.sin(TAU*t/duration)) * air(t, 105 if ocean else 155, 800)
    texture *= edge(t, .24, .24)
    if ocean:
        lay(texture, 2, whoosh(3.5, 170, 1400), .27)
    else:
        for time in [.4, .7, 1.71, 2.77, 3.60, 3.71, 4.22, 5.84, 6.18, 6.8, 7.1]:
            lay(texture, time, spark(.10, RNG.uniform(540, 1100)), .13)
    return texture


export('harbor', ambience(True), -28)
export('hearth', ambience(False), -29)
music = bed(16)
for moment, hz in [(0.05,146.83),(.64,220),(1.18,293.66),(1.86,329.63),(2.47,349.23),
                   (3.16,329.63),(3.77,293.66),(4.49,220),(5.18,130.81),(5.74,196),
                   (6.35,261.63),(7.0,293.66),(7.7,329.63),(8.40,293.66),(9.16,220),
                   (9.90,196),(10.48,220),(11.07,293.66)]:
    lay(music, moment, ring(1.26, hz, 2.05), .67)
    lay(music, moment+.013, ring(.90, hz*1.003, 3.9), .15)
for moment, hz in [(0.05,146.83),(2.48,146.83),(5.18,130.81),(7.7,146.83),(10.48,146.83)]:
    lay(music, moment, horn(1.9, hz)*edge(clock(1.9), .24, .36), .16)
    lay(music, moment, wood(.24, 170), .15)
export('lyre', music, -22)

(OUT/'SHA256SUMS').write_text(''.join(
    f'{hashlib.sha256(path.read_bytes()).hexdigest()}  {path.name}\n'
    for path in sorted(OUT.glob('*.mp3'))
))
