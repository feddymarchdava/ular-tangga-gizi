"""Render the original 16-bar Pasar Pagi Ceria game loop."""

from pathlib import Path
import wave

import numpy as np
from scipy.signal import butter, sosfilt


RATE = 22_050
BPM = 112
BEAT = 60 / BPM
BARS = 16
SAMPLES = round(RATE * BEAT * 4 * BARS)
audio = np.zeros(SAMPLES, dtype=np.float64)
rng = np.random.default_rng(2126)


def frequency(note: int) -> float:
    return 440 * 2 ** ((note - 69) / 12)


def add(signal: np.ndarray, beat: float, gain: float = 1) -> None:
    start = round(beat * BEAT * RATE) % SAMPLES
    signal = signal * gain
    first = min(len(signal), SAMPLES - start)
    audio[start : start + first] += signal[:first]
    if first < len(signal):
        audio[: len(signal) - first] += signal[first:]


def mallet(note: int, length: float = 0.7) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    f = frequency(note)
    env = (1 - np.exp(-t * 850)) * np.exp(-t * 7.2)
    tone = (
        np.sin(2 * np.pi * f * t)
        + 0.33 * np.sin(2 * np.pi * 2.01 * f * t)
        + 0.13 * np.sin(2 * np.pi * 3.96 * f * t)
        + 0.055 * np.sin(2 * np.pi * 6.03 * f * t)
    )
    return env * tone


def pluck(note: int, length: float = 0.57) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    f = frequency(note)
    env = (1 - np.exp(-t * 500)) * np.exp(-t * 8.2)
    tone = sum(
        (1 / h**1.5) * np.sin(2 * np.pi * h * f * t + h * 0.31)
        for h in range(1, 7)
    )
    return env * tone


def bass(note: int, length: float = 0.65) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    f = frequency(note)
    env = np.minimum(t * 120, 1) * np.exp(-t * 4.0)
    return env * (
        np.sin(2 * np.pi * f * t)
        + 0.21 * np.sin(2 * np.pi * 2 * f * t)
    )


def flute(note: int, length: float) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    f = frequency(note)
    attack = np.minimum(t / 0.04, 1)
    release = np.minimum((length - t) / 0.11, 1)
    env = np.maximum(0, attack * release)
    vibrato = 0.0021 * np.sin(2 * np.pi * 5.3 * t)
    phase = 2 * np.pi * f * (t + vibrato)
    breath = rng.normal(0, 1, len(t))
    filtered = sosfilt(butter(2, 2_800, fs=RATE, output="sos"), breath)
    return env * (np.sin(phase) + 0.11 * np.sin(2 * phase) + 0.017 * filtered)


def drum(length: float = 0.21) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    phase = 2 * np.pi * (92 * t + 95 * (1 - np.exp(-t * 31)) / 31)
    return np.sin(phase) * np.exp(-t * 19)


def tap(length: float = 0.14) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    noise = rng.normal(0, 1, len(t))
    noise = sosfilt(butter(2, [650, 3_200], "bandpass", fs=RATE, output="sos"), noise)
    return noise * np.exp(-t * 38)


def shaker(length: float = 0.07) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    noise = rng.normal(0, 1, len(t))
    noise = sosfilt(butter(2, 4_300, "highpass", fs=RATE, output="sos"), noise)
    return noise * np.exp(-t * 72)


# G, D, Em, C. One chord per bar, repeated with changing melodic phrases.
chords = [
    ([55, 59, 62, 67], 43),
    ([54, 57, 62, 66], 38),
    ([52, 55, 59, 64], 40),
    ([52, 55, 60, 64], 36),
] * 4

melody = [
    [(0, 74), (0.75, 79), (1.5, 81), (2.5, 79), (3.25, 74)],
    [(0, 76), (0.75, 74), (1.5, 71), (2.5, 74), (3, 76)],
    [(0, 79), (1, 76), (1.75, 74), (2.5, 71), (3.25, 74)],
    [(0, 72), (0.75, 76), (1.5, 79), (2.5, 76), (3, 74)],
    [(0, 74), (0.75, 79), (1.5, 83), (2.5, 81), (3.25, 79)],
    [(0, 78), (0.75, 81), (1.5, 78), (2.5, 74), (3.25, 71)],
    [(0, 76), (0.75, 79), (1.5, 83), (2.5, 79), (3, 76)],
    [(0, 72), (1, 76), (1.75, 74), (2.5, 72), (3.25, 69)],
]

for bar, (chord, root) in enumerate(chords):
    at = bar * 4
    for offset, note in zip((0, 0.5, 1.5, 2.5, 3.5), (chord[1], chord[2], chord[3], chord[2], chord[1])):
        add(pluck(note), at + offset, 0.10)
    add(bass(root), at, 0.27)
    add(bass(root + 7), at + 2, 0.18)
    add(drum(), at, 0.18)
    add(drum(), at + 2, 0.13)
    for offset in (1, 3):
        add(tap(), at + offset, 0.035)
    for half in range(8):
        add(shaker(), at + half * 0.5, 0.017 if half % 2 == 0 else 0.012)
    for offset, note in melody[bar % 8]:
        add(mallet(note), at + offset, 0.17 if bar < 8 else 0.19)

    # A quiet breathy answer gives the main melody a second voice.
    if bar % 4 in (1, 3):
        add(flute(chord[3] + 12, 0.6), at + 2.75, 0.065)

# Light room reflections soften the synthesized instruments.
dry = audio.copy()
for delay, level in ((0.083, 0.075), (0.173, 0.045)):
    shift = round(delay * RATE)
    audio += np.roll(dry, shift) * level

audio = np.tanh(audio * 1.25)
audio -= audio.mean()
audio *= 0.86 / np.max(np.abs(audio))
audio[-128:] = np.linspace(audio[-128], audio[0], 128)
pcm = np.round(audio * 32767).astype("<i2")

destination = Path(__file__).resolve().parents[1] / "src" / "assets" / "pasar-pagi-ceria-loop.wav"
destination.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(destination), "wb") as output:
    output.setnchannels(1)
    output.setsampwidth(2)
    output.setframerate(RATE)
    output.writeframes(pcm.tobytes())

print(f"{destination} | {SAMPLES / RATE:.2f}s | {destination.stat().st_size / 1024 / 1024:.2f} MiB")
