"""Generate the original sound-effects mix for the question reel."""
import json
from pathlib import Path
import sys
import wave

import numpy as np

data = json.loads(Path(__file__).with_name('data.json').read_text())
beat = data['timeline']
rate = 48_000
mix = np.zeros((round(rate * beat['duration']), 2))
rng = np.random.default_rng(22)


def envelope(time, duration, attack=.009, release=.08):
    return np.minimum(1, time/attack) * np.minimum(1, (duration-time)/release)


def place(start, samples, gain, pan=0):
    first = round(start * rate)
    n = min(len(samples), len(mix)-first)
    gains = np.sqrt([(1-pan)/2, (1+pan)/2])
    mix[first:first+n] += samples[:n,None] * gain * gains


def tone(start, duration, hz, gain, pan=0, drop=0, damping=10):
    time = np.arange(round(rate*duration)) / rate
    phase = 2*np.pi*(hz*time + drop*time*time/2)
    signal = (.77*np.sin(phase) + .17*np.sin(2*phase) + .06*np.sin(3*phase))
    place(start, signal * envelope(time,duration) * np.exp(-time*damping), gain, pan)


def noise(start, duration, gain, pan=0, frequency=1_400, down=0):
    time = np.arange(round(rate*duration)) / rate
    tick = np.arange(0,duration,1/frequency)
    values = rng.normal(0,.68,len(tick))
    signal = np.interp(time,tick,values)
    place(start, signal * envelope(time,duration) * np.exp(-time*down), gain, pan)


# A quiet broadcast bed, then the sound drops when Dad presses mute.
noise(.0,beat['remote']+.045,.035,.52,420)
noise(.05,beat['reveal']-.01,.029,.43,145)
for start in [1.37,4.31,6.21,9.23,10.72]:
    noise(start,.48,.056,.47,530,1.6)
tone(.14,.23,493,.087,-.04)
tone(.26,.25,659,.059,.04)
for note,offset in [(520,.0),(780,.08)]:
    tone(beat['pause']+offset,.21,note,.17)
for index in range(5):
    start = beat['countdown']+index
    tone(start,.155,567+47*index,.19,0,damping=23)
    noise(start,.096,.12,0,2600,28)
noise(beat['reveal'],.27,.23,.34,1950,17)
tone(beat['reveal'],.28,115,.17,.08,drop=-163,damping=13)

edges = [(beat['firstPoint'],8.60),(8.68,beat['halftime']),(9.57,10.02),(10.11,beat['answer'])]
for index,(points,(start,end)) in enumerate(zip(data['quarterPoints'],edges)):
    for tile in range(points):
        onset = start+(end-start)*tile/(points-1)
        tone(onset,.050,[659,740,880,988][index]+(tile%3)*23,.072,.38,damping=34)
    tone(end,.18,[261,329,392,523][index],.16,.22,damping=13)
for index,hz in enumerate([392,523,587,698]):
    tone(beat['answer']+.052*index,.34,hz,.18,(-1)**index*.18,damping=8)
noise(beat['answer']-.02,.43,.19,.38,500,3.9)
noise(beat['remote'],.081,.34,-.34,5_400,46)
tone(beat['remote']+.025,.19,220,.14,.20,drop=-280,damping=21)

for index,hz in enumerate([293,349,392,440,523,587]):
    contact = beat['end']+.22+.195*index+.28
    tone(contact,.19,hz,.13,.17,damping=12)
    tone(contact,.15,92-index*3,.11,.17,damping=23)
    noise(contact,.072,.06,.12,2100,32)
tone(15.53,.42,587,.12,-.16,damping=5)
tone(15.66,.50,880,.14,.16,damping=6)

# Leave codec headroom while keeping the spoken-free cues audible on a phone.
mix *= .72 / np.max(np.abs(mix))
with wave.open(sys.argv[1],'wb') as dest:
    dest.setnchannels(2)
    dest.setsampwidth(2)
    dest.setframerate(rate)
    dest.writeframes((mix * 32767).astype('<i2').tobytes())
