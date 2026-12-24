"""Makes the two background sounds in site/sound/. Everything here is synthesised from
nothing: no recording, sample or existing tune is used.

west.m4a    a slow sad western instrumental at 60 beats a minute. Draft.
london.m4a  rain on a window and a clock in the room.

Run: python3 scripts/sound.py   (needs numpy and ffmpeg; the site itself needs neither)
Everything is written round a circle, so the end of each file runs into its start.
"""
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "site" / "sound"
rng = np.random.default_rng(1908)


def hertz(note):
    names = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
    step = names[note[0]] + ("#" in note) - ("b" in note)
    return 440 * 2 ** ((step + 12 * (int(note[-1]) + 1) - 69) / 12)


def lay(track, sound, at, gain=1.0):
    """Add a sound at a time in seconds, wrapping past the end to the beginning."""
    start = int(at * RATE) % len(track)
    index = (start + np.arange(len(sound))) % len(track)
    np.add.at(track, index, sound * gain)


def shape(signal, curve):
    """Filter round the circle. curve takes frequencies and gives a gain for each."""
    spectrum = np.fft.rfft(signal)
    return np.fft.irfft(spectrum * curve(np.fft.rfftfreq(len(signal), 1 / RATE)), len(signal))


def room(signal, seconds, dark, seed):
    """Sit a signal in a large soft room."""
    noise = np.random.default_rng(seed).standard_normal(int(seconds * RATE))
    t = np.arange(len(noise)) / RATE
    tail = np.zeros(len(signal))
    tail[: len(noise)] = noise * np.exp(-t * 6.2 / seconds) * np.minimum(1, t / 0.03)
    tail = shape(tail, lambda f: 1 / (1 + (f / dark) ** 2) * (f > 90))
    wet = np.fft.irfft(np.fft.rfft(signal) * np.fft.rfft(tail), len(signal))
    return wet / (np.sqrt(np.sum(tail**2)) + 1e-9)


def pluck(note, seconds, force):
    """One steel string, by Karplus and Strong's method, picked a fifth of the way along."""
    pitch = hertz(note)
    # The loop is a whole number of samples, less a part of one, plus the softening's delay.
    period = RATE / pitch - 0.38
    whole = int(np.ceil(period))
    part = whole - period
    burst = rng.uniform(-1, 1, whole)
    for _ in range(int(7 - 4 * force)):
        burst = (burst + np.roll(burst, 1)) / 2
    burst -= np.roll(burst, max(1, whole // 5)) * 0.8
    total = int(seconds * RATE)
    out = np.zeros(total)
    line = burst.copy()
    size = len(line)
    loss = 0.9992 ** (110 / pitch) * 0.9985
    last = 0.0
    for i in range(total):
        j = i % size
        now = line[j]
        out[i] = now
        after = line[(j + 1) % size]
        mixed = (1 - part) * now + part * after
        line[j] = loss * (0.62 * mixed + 0.38 * last)
        last = mixed
    out *= np.minimum(1, np.arange(total) / 60) * np.minimum(1, (total - np.arange(total)) / (0.4 * RATE))
    return out / (np.max(np.abs(out)) + 1e-9) * (0.4 + 0.6 * force)


def steel(notes, times, seconds):
    """A pedal steel line: one voice sliding between notes under a slow swell."""
    total = int(seconds * RATE)
    t = np.arange(total) / RATE
    pitch = np.full(total, hertz(notes[0]))
    for note, at in zip(notes[1:], times[1:]):
        glide = 1 / (1 + np.exp(-(t - at) / 0.075))
        pitch = pitch * (hertz(note) / hertz(notes[times.index(at) - 1])) ** glide
    settle = np.clip((t - 0.7) / 1.4, 0, 1)
    pitch *= 1 + 0.0042 * settle * np.sin(2 * np.pi * 4.7 * t + 0.4)
    phase = 2 * np.pi * np.cumsum(pitch) / RATE
    tone = sum(np.sin(phase * k + k) / k ** 1.75 for k in range(1, 9))
    swell = np.sin(np.pi * np.clip(t / seconds, 0, 1)) ** 0.8 * np.clip(t / 0.9, 0, 1)
    return tone * swell / 1.6


def wind(length, seed):
    noise = np.random.default_rng(seed).standard_normal(length)
    t = np.arange(length) / length * 2 * np.pi
    low = shape(noise, lambda f: np.exp(-(((f - 190) / 130) ** 2)) + 0.5 * np.exp(-(((f - 420) / 60) ** 2)))
    low /= np.max(np.abs(low))
    return low * (0.5 + 0.28 * np.sin(3 * t + 1) + 0.22 * np.sin(7 * t))


def crackle(length, each_second, seed):
    own = np.random.default_rng(seed)
    track = np.zeros(length)
    for _ in range(int(length / RATE * each_second)):
        long = int(own.uniform(0.002, 0.02) * RATE)
        pop = own.standard_normal(long) * np.exp(-np.arange(long) / (long / 6))
        lay(track, pop, own.uniform(0, length / RATE), own.uniform(0.08, 1) ** 3)
    return shape(track, lambda f: (f > 700) / (1 + (f / 5200) ** 4))


def save(name, left, right, loudness):
    both = np.stack([left, right], 1)
    both = np.tanh(both / np.max(np.abs(both)) * 1.15) * 0.82
    with tempfile.NamedTemporaryFile(suffix=".wav") as file:
        with wave.open(file.name, "wb") as out:
            out.setnchannels(2)
            out.setsampwidth(2)
            out.setframerate(RATE)
            out.writeframes((both * 32000).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", file.name, "-af", f"volume={loudness}dB", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", str(OUT / name)], check=True)


# Eight bars of four slow beats, three times over. The second time the guitar drops out for
# a bar, and the third time the steel climbs and does not quite come home.
BARS = [
    ("D3", ["A3", "D4", "F4", "A3", "E4"]),
    ("Bb2", ["F3", "D4", "F4", "A3"]),
    ("F2", ["C3", "A3", "C4", "G4"]),
    ("C3", ["G3", "E4", "D4"]),
    ("G2", ["D3", "Bb3", "F4", "D4"]),
    ("D3", ["A3", "F4", "E4"]),
    ("Bb2", ["F3", "Bb3", "D4", "C4"]),
    ("A2", ["E3", "D4", "C#4"]),
]
PATTERNS = [[0, 1.0, 1.5, 2.5, 3.25], [0, 1.5, 2.0, 3.0, 3.5], [0, 0.75, 2.0, 2.75, 3.5]]
LINES = [
    [(1, ["F4", "E4", "D4"], [0, 2.6, 3.3], 6.5), (4, ["D5", "C5", "Bb4"], [0, 1.8, 3.0], 6.0), (6, ["A4", "Bb4", "A4", "E4"], [0, 1.2, 2.2, 4.6], 8.5)],
    [(0, ["A4", "F4"], [0, 2.8], 6.0), (3, ["G4", "E4", "D4"], [0, 2.0, 3.6], 7.0), (6, ["D5", "Bb4", "A4"], [0, 1.6, 4.0], 8.0)],
    [(1, ["D5", "F5", "E5", "D5"], [0, 1.4, 3.2, 4.4], 7.5), (3, ["C5", "G4", "A4"], [0, 2.4, 4.2], 7.5), (5, ["F4", "A4", "D5"], [0, 1.6, 3.8], 7.0), (7, ["C#5", "A4"], [0, 2.6], 6.5)],
]


def west():
    length = 96 * RATE
    guitar, pan, line = np.zeros(length), np.zeros(length), np.zeros(length)
    for verse in range(3):
        for bar, (bass, notes) in enumerate(BARS):
            start = verse * 32 + bar * 4
            if (verse, bar) == (1, 5):
                lay(guitar, pluck(bass, 5.5, 0.6), start, 0.8)
                continue
            lay(guitar, pluck(bass, 5.5, 0.55), start + rng.normal(0, 0.012), 0.95)
            for i, (note, beat) in enumerate(zip(notes, PATTERNS[(bar + verse) % 3])):
                at = start + beat + (0.5 if i == 0 else 0) + rng.normal(0, 0.02)
                lay(guitar if i % 2 else pan, pluck(note, 4.5, rng.uniform(0.25, 0.6)), at, rng.uniform(0.38, 0.62))
        for bar, notes, times, seconds in LINES[verse]:
            lay(line, steel(notes, times, seconds), verse * 32 + bar * 4 + 0.4, 0.34)
    body = lambda f: (f > 60) * (1 + 1.3 * np.exp(-(((f - 118) / 28) ** 2)) + 0.9 * np.exp(-(((f - 225) / 40) ** 2))) / (1 + (f / 4200) ** 2)
    guitar, pan = shape(guitar, body), shape(pan, body)
    line = shape(line, lambda f: 1 / (1 + (f / 2600) ** 2))
    sides = []
    for seed, (near, far) in enumerate([(guitar, pan), (pan, guitar)]):
        dry = near * 0.8 + far * 0.5 + line * 0.42
        wet = room(guitar * 0.6 + pan * 0.6 + line * 1.5, 4.2, 2300, 40 + seed)
        sides.append(dry + wet * 0.6 + wind(length, 60 + seed) * 0.2 + crackle(length, 5, 80 + seed) * 0.05)
    save("west.m4a", *sides, -3)


def ring(pitches, seconds, decay):
    t = np.arange(int(seconds * RATE)) / RATE
    return sum(np.sin(2 * np.pi * p * t) * np.exp(-t * decay * (1 + i * 0.6)) / (i + 1) for i, p in enumerate(pitches))


def london():
    length = 64 * RATE
    clock = np.zeros(length)
    for second in range(64):
        tick = ring([1900, 3150, 4700], 0.15, 95) * 0.5 + ring([310, 620], 0.15, 48)
        tock = ring([1500, 2600, 4100], 0.15, 90) * 0.5 + ring([255, 530], 0.15, 42)
        lay(clock, tock if second % 2 else tick, second + rng.normal(0, 0.003), 0.5)
    sides = []
    for seed in (5, 6):
        own = np.random.default_rng(seed)
        rain = shape(own.standard_normal(length), lambda f: np.exp(-(((np.log2(f + 1) - 11.2) / 1.7) ** 2)))
        rain *= 0.055 / np.std(rain) * (0.85 + 0.15 * np.sin(np.arange(length) / length * 4 * np.pi))
        drops = np.zeros(length)
        for _ in range(64 * 16):
            pitch = own.uniform(700, 2600)
            lay(drops, ring([pitch, pitch * 1.51], 0.05, own.uniform(90, 190)), own.uniform(0, 64), own.uniform(0.1, 1) ** 3 * 0.35)
        street = shape(own.standard_normal(length), lambda f: np.exp(-(((f - 110) / 70) ** 2)))
        sides.append(rain + drops * 0.5 + street / np.std(street) * 0.028 + clock * 0.13 + room(clock + drops * 0.3, 1.1, 2600, seed) * 0.12)
    save("london.m4a", *sides, -7)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    west()
    london()
