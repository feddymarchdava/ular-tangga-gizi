"""Render Sore Teduh, an original mellow lo-fi loop for the game."""

from pathlib import Path
import wave

import numpy as np
from scipy.signal import butter, sosfilt


RATE = 22_050
BPM = 86
BEAT = 60 / BPM
BARS = 16
COUNT = round(RATE * BEAT * 4 * BARS)
mix = np.zeros(COUNT, dtype=np.float64)
random = np.random.default_rng(9916)


def hz(midi: int) -> float:
    return 440 * 2 ** ((midi - 69) / 12)


def place(voice: np.ndarray, beat: float, volume: float) -> None:
    first_sample = round(beat * BEAT * RATE) % COUNT
    voice = voice * volume
    direct = min(len(voice), COUNT - first_sample)
    mix[first_sample : first_sample + direct] += voice[:direct]
    if direct < len(voice):
        mix[: len(voice) - direct] += voice[direct:]


def rhodes(note: int, length: float = 1.35) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    fundamental = hz(note)
    wow = 0.0008 * np.sin(2 * np.pi * 0.8 * t)
    phase = 2 * np.pi * fundamental * (t + wow)
    body = (
        np.sin(phase)
        + 0.32 * np.sin(2 * phase)
        + 0.11 * np.sin(3.01 * phase + 0.4)
    )
    tine = 0.17 * np.sin(8.02 * phase) * np.exp(-t * 21)
    envelope = (1 - np.exp(-t * 190)) * np.exp(-t * 2.8)
    return (body + tine) * envelope


def pad(note: int, length: float = 3.1) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    phase = 2 * np.pi * hz(note) * t
    sound = np.sin(phase) + 0.27 * np.sin(2.005 * phase)
    fade_in = np.minimum(t / 0.48, 1)
    fade_out = np.minimum((length - t) / 0.55, 1)
    return sound * np.maximum(0, fade_in * fade_out)


def bass(note: int, length: float = 1.1) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    f = hz(note)
    envelope = (1 - np.exp(-t * 150)) * np.exp(-t * 2.7)
    sound = np.sin(2 * np.pi * f * t) + 0.13 * np.sin(4 * np.pi * f * t)
    return sound * envelope


def kick(length: float = 0.30) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    phase = 2 * np.pi * (56 * t + 85 * (1 - np.exp(-t * 26)) / 26)
    return np.sin(phase) * np.exp(-t * 17)


def brush(length: float = 0.21) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    noise = random.normal(0, 1, len(t))
    noise = sosfilt(
        butter(2, [400, 4_500], "bandpass", fs=RATE, output="sos"), noise
    )
    return noise * np.exp(-t * 20)


def hat(length: float = 0.08) -> np.ndarray:
    t = np.arange(round(length * RATE)) / RATE
    noise = random.normal(0, 1, len(t))
    noise = sosfilt(butter(2, 4_700, "highpass", fs=RATE, output="sos"), noise)
    return noise * np.exp(-t * 62)


chords = [
    ([57, 60, 64, 69], 38),  # Dm9
    ([55, 59, 64, 69], 43),  # G13
    ([55, 59, 62, 64], 36),  # Cmaj9
    ([52, 55, 59, 64], 33),  # Am9
    ([57, 60, 64, 67], 41),  # Fmaj9
    ([55, 59, 62, 67], 40),  # Em7
    ([57, 60, 64, 69], 38),  # Dm9
    ([55, 59, 64, 69], 43),  # G13
] * 2

melody = [
    [(0.50, 76), (1.50, 74), (3.00, 72)],
    [(0.75, 71), (2.25, 74), (3.25, 76)],
    [(0.50, 79), (1.75, 76), (3.00, 74)],
    [(0.75, 72), (2.50, 71)],
    [(0.50, 72), (1.50, 76), (3.00, 79)],
    [(0.75, 74), (2.25, 71), (3.25, 67)],
    [(0.50, 69), (1.75, 72), (3.00, 76)],
    [(0.75, 74), (2.25, 71), (3.25, 72)],
]

for bar, (chord, root) in enumerate(chords):
    time = bar * 4
    variation = 1 if bar >= 8 else 0
    for index, note in enumerate(chord):
        place(rhodes(note), time + index * 0.025, 0.10)
    place(rhodes(chord[-2]), time + 2.56, 0.055)
    place(rhodes(chord[-1]), time + 2.60, 0.055)
    place(pad(root + 12), time, 0.035)
    place(bass(root), time, 0.23)
    place(bass(root + 7), time + 2.49, 0.11)

    place(kick(), time, 0.17)
    place(kick(), time + 2.65, 0.09)
    for offset in (1.08, 3.08):
        place(brush(), time + offset, 0.025)
    for eighth in range(8):
        swing = 0.08 if eighth % 2 else 0
        place(hat(), time + eighth * 0.5 + swing, 0.0065)

    for offset, note in melody[bar % 8]:
        if variation and offset > 3:
            continue
        place(rhodes(note, 0.93), time + offset + variation * 0.07, 0.095)

# A subtle short echo and quiet filtered tape noise fill the space.
dry = mix.copy()
for seconds, amount in ((0.14, 0.07), (0.29, 0.045)):
    mix += np.roll(dry, round(seconds * RATE)) * amount
noise = random.normal(0, 1, COUNT)
noise = sosfilt(butter(2, 2_400, "lowpass", fs=RATE, output="sos"), noise)
mix += noise * 0.0018
mix = sosfilt(butter(2, 6_500, "lowpass", fs=RATE, output="sos"), mix)
mix = np.tanh(mix * 1.1)
mix -= mix.mean()
mix *= 0.82 / np.max(np.abs(mix))
mix[-128:] = np.linspace(mix[-128], mix[0], 128)
samples = np.round(mix * 32767).astype("<i2")

output_path = Path(__file__).resolve().parents[1] / "src" / "assets" / "sore-teduh-lofi-loop.wav"
with wave.open(str(output_path), "wb") as output:
    output.setnchannels(1)
    output.setsampwidth(2)
    output.setframerate(RATE)
    output.writeframes(samples.tobytes())

print(f"{output_path} | {COUNT / RATE:.2f}s | {output_path.stat().st_size / 1024 / 1024:.2f} MiB")
