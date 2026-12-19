"""Rebuild Ridge Rivals audio with Python 3, FFmpeg and SuperCollider.

python3 render.py OUTPUT_DIRECTORY [--music /path/to/YuE2-render.flac]
Set SCLANG to the path to sclang when it is outside PATH on non-macOS systems.
"""
import argparse
import array
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave

HERE = Path(__file__).resolve().parent
RATE = 32000
LOOPS = {"dirt": 4, "air": 4.25, "hub": 3, "chain": 3, "scrub": 3}
HITS = ["bell", "sweep", "landing"]


def pcm(filename, channels, rate):
    """Read in native floating-point format without copying tags or paths."""
    data = subprocess.check_output(["ffmpeg", "-v", "error", "-i", filename,
                                    "-ac", str(channels), "-ar", str(rate), "-f", "f32le", "-"])
    samples = array.array("f", data)
    if sys.byteorder != "little":
        samples.byteswap()
    return samples


def cycle(samples, rate, start, seconds, fade, channels=1):
    origin = round(rate * start) * channels
    length = round(rate * seconds) * channels
    count = round(rate * fade) * channels
    result = samples[origin:origin + length]
    assert origin >= count and len(result) == length
    for i in range(count):
        angle = (i // channels + 1) / (count // channels) * math.pi / 2
        result[i-count] = (result[i-count] * math.cos(angle)
                           + samples[origin-count+i] * math.sin(angle))
    return result


def master(folder, dest):
    for name in [*LOOPS, *HITS]:
        samples = pcm(folder / (name + ".wav"), 1, RATE)
        if name in LOOPS:
            samples = cycle(samples, RATE, 0.25, LOOPS[name], 0.1)
        else:
            for i in range(512):
                samples[-1-i] *= i / 512
        peak = max(map(abs, samples))
        rms = math.sqrt(sum(x*x for x in samples) / len(samples))
        gain = min(0.94/peak, 0.105/rms)
        print(f"{name:<9} {len(samples)/RATE:.2f}s   RMS {20*math.log10(gain*rms):.1f} dBFS")
        result = array.array("h", (round(x*gain*32767) for x in samples))
        if sys.byteorder != "little":
            result.byteswap()
        with wave.open(str(dest / (name+".wav")), "wb") as out:
            out.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            out.writeframes(result.tobytes())


def music(filename, dest):
    # 24 bars at 150 BPM, starting just before the first full-band downbeat.
    samples = cycle(pcm(filename, 2, 48000), 48000, 3.30, 38.4, 0.068, 2)
    if sys.byteorder != "little":
        samples.byteswap()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", "48000",
                    "-ac", "2", "-i", "-", "-map_metadata", "-1", "-af", "volume=-2dB",
                    "-codec:a", "libmp3lame", "-b:a", "192k", "-id3v2_version", "0",
                    dest / "high-line.mp3"], input=samples.tobytes(), check=True)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("output", type=Path)
    args.add_argument("--music", type=Path)
    opts = args.parse_args()
    opts.output.mkdir(exist_ok=True, parents=True)
    lang = os.getenv("SCLANG") or shutil.which("sclang") or "/Applications/SuperCollider.app/Contents/MacOS/sclang"
    with tempfile.TemporaryDirectory() as temp:
        subprocess.run([lang, "-D", str(HERE / "bike.scd")], check=True, timeout=70,
                       env=dict(os.environ, RIDGE_AUDIO_TEMP=temp))
        master(Path(temp), opts.output)
    if opts.music:
        music(opts.music, opts.output)
