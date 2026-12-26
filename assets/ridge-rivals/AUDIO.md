# Ridge Rivals audio

## Rider songs

**Full Send** is Preston’s hip-hop track. **Sparkle Crown** is Yuki’s pop track. Both came from supplied MiniMax Music 3 FLAC masters. Each full performance runs for about 1 minute 45 seconds. The game uses 192 kbps stereo MP3s at 44.1 kHz with 2.5 dB of gain reduction before encoding. The source tags were removed.

The game fetches the selected song when sound starts. When the player switches songs, the old song keeps playing until the new song is decoded. The two briefly crossfade. Muted music stays off the network until the player raises its volume.

## Instrumentals

The three instrumental tracks use original ABC scores rendered locally in ComfyUI with YuE2 3B BF16. Low Gravity and Neon Summit use the `[Instrumental]` cue, seed 417837 and a 102-second cap. All three were rendered in full mode at temperature 1.0, top-p 0.95, top-k 100, repetition penalty 1.2 and guidance scale 1. The decoder used the same seed with 32 DPM2 steps and the SGM uniform scheduler.

## Low Gravity

[Low Gravity](low-gravity.abc) puts a syncopated plucked riff over a deep 808 and rolling hats in F minor. The 36-bar edit runs for 60 seconds at 144 BPM, with a half-time backbeat. It opens on the first full drum hit.

> Instrumental, electronic instrumental trap beats, sports videogame soundtrack, 144 bpm in F minor, instrumental solo. Purely instrumental modern bass music. Sliding 808, deep bouncy kick, dry crisp rim shot, halftime backbeat, flickering hats, triplets. Melodic music box and clean plucked guitar lead trade catchy syncopated riffs over filtered synth chords. Energetic, polished wide stereo. Instrumental only, no rap, no speech, no singing, no vocals.

## Neon Summit

[Neon Summit](neon-summit.abc) is a K-pop dance track in B major. At 132 BPM, its 32-bar edit lasts 58.18 seconds. The two instrumental sections meet at the end of bar 12 to leave out the vocal interlude from the original render.

> Instrumental only. Glossy modern Seoul dance pop instrumental, synth-pop instrumental solo, K-pop dance practice instrumental backing track for a rhythm video game. 132 BPM, B major. A bright sparkling synth lead plays the melody over bouncy pluck bass, crisp garage drums, handclaps, filtered sidechain pads, soaring sparkling synth chorus, punchy pop mix. Joyful, catchy, fresh and energetic. No singers, no vocals, lyrics or speech.

## High Line

[High Line](high-line.abc) features a 150 BPM pulse in D major. The game plays a 24-bar, 38.4-second loop cut from the 48 kHz stereo master. This track used seed 417837, an empty lyric and a 74-second cap.

> Instrumental high-energy melodic skate punk and electronic breakbeats, 150 BPM in D major, for a sunny downhill bike race. Palm-muted electric guitar eighth notes open into an uplifting, memorable octave lead hook, sparkling synth accents, punchy live drums, tight snare backbeat and driving bass guitar. Playful and fast, crunchy but clear wide stereo mix. Full rhythm throughout, instrumental only, no vocals, no crowd, no singing, no speech.

## The bikes

The eight sounds are original SuperCollider synths in [bike.scd](bike.scd). They use noise, impulses, filters and oscillators. There are no field recordings. The game retimes each layer and sets its level on the Web Audio clock. Pedaling engages the chain, coasting exposes the freehub and the tires go quiet in the air. A pair of tire contacts, a suspension rebound and chain slap mark each landing.

To rebuild the effects, install SuperCollider, FFmpeg and Python 3, then run the following command from this directory.

```sh
python3 render.py ./audio
```

To master one of the instrumentals, pass the track name and corresponding 48 kHz stereo FLAC. The available names are `low-gravity`, `neon-summit` and `high-line`.

```sh
python3 render.py ./audio --track low-gravity --music /path/to/render.flac
```

## Tricks and people

Eight more sounds (`wood`, `glass`, `shine`, `thump`, `push`, `catch`, `tumble` and `cheer`) are made of sines and noise by [tricks.py](tricks.py). There are no recordings here either. Every new trick in a jump plays one step higher on a five-note scale, Preston on a wooden bar and Yuki on a glass one. The game tunes the notes to the key of the current track, so a new track needs its `root`, `bpm`, `start` and `beat` in `audio.mjs`.

To rebuild them, install numpy and run the following command from this directory.

```sh
python3 tricks.py ./audio
```

## Replacing a track

The game includes all five finished MP3s. A regenerated performance can differ, so check the beat alignment and listen to the whole mix before replacing it.
