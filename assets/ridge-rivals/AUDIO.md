# Ridge Rivals audio

## High Line

An original instrumental for Corgi Ridge. The melody, chords and form are in [high-line.abc](high-line.abc). The music was rendered locally with YuE2 3B BF16 in ComfyUI. No vocal track or reference recording was supplied.

The performance uses a 150 BPM pulse in D major. The game plays a 24-bar, 38.4-second loop cut from the 48 kHz stereo master. A short equal-power fade into the lead-in keeps the transition on the beat.

The YuE2 full-mode render used seed 417837, an empty lyric, a 74-second cap, temperature 1.0, top-p 0.95, top-k 100, repetition penalty 1.2 and guidance scale 1. The decoder used the same seed with 32 DPM2 steps and the SGM uniform scheduler.

> Instrumental high-energy melodic skate punk and electronic breakbeats, 150 BPM in D major, for a sunny downhill bike race. Palm-muted electric guitar eighth notes open into an uplifting, memorable octave lead hook, sparkling synth accents, punchy live drums, tight snare backbeat and driving bass guitar. Playful and fast, crunchy but clear wide stereo mix. Full rhythm throughout, instrumental only, no vocals, no crowd, no singing, no speech.

## The bikes

The eight sounds are original SuperCollider synths in [bike.scd](bike.scd). They use noise, impulses, filters and oscillators. There are no field recordings. The game retimes each layer and sets its level on the Web Audio clock. Pedaling engages the chain, coasting exposes the freehub and the tires go quiet in the air. A pair of tire contacts, a suspension rebound and chain slap mark each landing.

To rebuild the effects, install SuperCollider, FFmpeg and Python 3, then run the following command from this directory.

```sh
python3 render.py ./audio
```

Optionally pass `--music /path/to/render.flac` to master a new copy of the track. The distribution includes the finished MP3. A regenerated performance can differ, so check the beat alignment before replacing it.
