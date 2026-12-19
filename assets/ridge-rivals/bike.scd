// Ridge Rivals. All sources below are oscillators, impulses and noise.
// Run render.py to perform this score offline. No input device is opened.
(
var folder = "RIDGE_AUDIO_TEMP".getenv;
var opts = ServerOptions.new.numInputBusChannels_(0).numOutputBusChannels_(1).sampleRate_(32000);
var synth = Platform.resourceDir +/+ "scsynth";
var bank, bounce;
if(File.exists(synth)) { Score.program = synth.quote };
bank = [
    // Pawls vibrating at 18 engagements per revolution, plus a quieter
    // spring return. Bias the loudness slightly on one side of the wheel.
    [3.6, SynthDef(\hub, {
        var tick, tooth, spring, shell, scatter;
        RandSeed.ir(1, 871);
        tick = Impulse.ar(108 + LFNoise2.ar(90, 1.8));
        tooth = tick * TRand.ar(0.55, 1, tick) * SinOsc.ar(6, 0, 0.19, 0.81);
        spring = DelayN.ar(tooth, 0.01, 0.00175);
        scatter = WhiteNoise.ar * (Decay2.ar(tooth, 0.00007, 0.0018) + (Decay2.ar(spring, 0.00005, 0.00072) * 0.59));
        shell = Mix(Ringz.ar(tooth + (scatter * 0.61), [1757, 3381, 5528, 7751], [0.0018, 0.0037, 0.002, 0.0012], [0.063, 0.075, 0.056, 0.022]));
        Out.ar(0, HPF.ar(shell + (scatter * 0.27), 1000));
    })],
    // Grit has sparse pebble impacts, deeper casing resonance, a knobby
    // tread pattern and the irregular fine hiss of sand between the knobs.
    [4.6, SynthDef(\dirt, {
        var impacts, gravel, contact, knobs, stones, sand;
        RandSeed.ir(1, 87);
        impacts = Dust2.ar(259 + LFNoise2.ar(7, 115));
        knobs = Impulse.ar(273 + LFNoise2.ar(120, 31));
        contact = (knobs * TRand.ar(-0.4, 0.6, knobs)) + impacts;
        gravel = Mix(BPF.ar(contact, [148, 274, 513, 1203], [0.54, 0.31, 0.58, 0.31], [4.7, 3.6, 2.4, 1.1]));
        stones = BPF.ar(Dust2.ar(51), LFNoise2.ar(15, 1150, 2300), 0.68, 1.3);
        sand = HPF.ar(LPF.ar(WhiteNoise.ar, 6850), 627) * (0.048 + Decay2.ar(impacts.abs, 0.00015, 0.0041, 0.19));
        Out.ar(0, (gravel + sand + stones).softclip * LFNoise2.ar(17, 0.14, 0.84));
    })],
    [4.8, SynthDef(\air, {
        var wind, low, gusts, whistling;
        RandSeed.ir(1, 219);
        wind = PinkNoise.ar;
        low = BPF.ar(wind, LFNoise2.ar(2.7, 71, 164), 1.2, 2.1);
        gusts = HPF.ar(LPF.ar(wind, LFNoise2.ar(1.2, 1150, 3710)), 170);
        whistling = BPF.ar(wind, LFNoise2.ar(1.3, 150, 921), 0.18, 0.87);
        Out.ar(0, (low + gusts + whistling) * LFNoise2.ar(4.3, 0.22, 0.78));
    })],
    [3.6, SynthDef(\chain, {
        var link, drive, cog, chain, ratchet;
        RandSeed.ir(1, 768);
        drive = SinOsc.ar(3, 0, 0.34, 0.65);
        link = Impulse.ar(48 + LFNoise2.ar(9, 1.6));
        cog = link * TRand.ar(0.6, 1, link);
        chain = cog + (WhiteNoise.ar * Decay2.ar(cog, 0.0003, 0.004, 0.37));
        ratchet = Mix(Ringz.ar(chain, [417, 819, 1578, 3683], [0.014, 0.005, 0.007, 0.004], [0.12, 0.094, 0.083, 0.045]));
        Out.ar(0, HPF.ar((ratchet + (chain * 0.18)) * drive, 220));
    })],
    [3.5, SynthDef(\scrub, {
        var dirt, scrape, chatter, slide;
        RandSeed.ir(1, 613);
        dirt = WhiteNoise.ar * (LFNoise2.ar(24, 0.24, 0.63) + Decay2.ar(Dust.ar(74), 0.00015, 0.01, 0.76));
        scrape = BPF.ar(dirt, LFNoise2.ar(9, 530, 1700), 0.58, 0.58);
        slide = LPF.ar(HPF.ar(dirt, 100), 7580, 0.23);
        chatter = BPF.ar(dirt, LFNoise2.ar(12, 85, 374), 0.28, 1.5);
        Out.ar(0, (scrape + slide + chatter).softclip);
    })],
    // Two tire contacts, spring compression, oil hiss on rebound and a
    // diminishing run of chain slap. Faster or rough landings play louder.
    [0.66, SynthDef(\landing, {
        var pulse, rebound, slam, tire, ring, valve, grit, slap, noise;
        RandSeed.ir(1, 303);
        noise = WhiteNoise.ar;
        pulse = Impulse.ar(0);
        rebound = DelayN.ar(pulse, 0.2, 0.048);
        slam = pulse + (rebound * 0.7);
        tire = SinOsc.ar(57 + Decay.ar(slam, 0.072, 108)) * Decay2.ar(slam, 0.001, 0.16, 0.52);
        ring = BPF.ar(noise, 213, 1.06, 2.1) * Decay2.ar(slam, 0.0008, 0.117);
        valve = BPF.ar(noise, XLine.ar(2650, 440, 0.38), 0.69, 0.61) * Decay2.ar(rebound, 0.064, 0.24);
        grit = HPF.ar(LPF.ar(noise, 7630), 1500, 0.4) * Decay2.ar(slam, 0.002, 0.15);
        slap = Mix(Ringz.ar(CombN.ar(slam, 0.09, 0.064, 0.27), [772, 2109, 3729], [0.03, 0.012, 0.022], [0.12, 0.086, 0.062]));
        Out.ar(0, (tire + ring + valve + grit + slap).softclip);
    })],
    [0.47, SynthDef(\sweep, {
        var air, flick, env;
        RandSeed.ir(1, 435);
        env = EnvGen.ar(Env.perc(0.117, 0.33, 1, [2, -5]));
        air = BPF.ar(PinkNoise.ar, 198 + (env * 1550), 1.23, 2);
        flick = HPF.ar(WhiteNoise.ar, 1600, 0.123);
        Out.ar(0, (air + flick) * env);
    })],
    [0.87, SynthDef(\bell, {
        var strip, hammer, tones;
        RandSeed.ir(1, 525);
        hammer = Impulse.ar(0);
        strip = HPF.ar(WhiteNoise.ar, 2400) * Decay2.ar(hammer, 0.0001, 0.004, 0.24);
        tones = Mix(SinOsc.ar([1174.66, 1178.8, 2795, 4397, 6327], 0, [0.22, 0.163, 0.139, 0.073, 0.052]) * Decay2.ar(hammer, 0.0004, [0.64, 0.51, 0.41, 0.245, 0.12]));
        Out.ar(0, strip + tones);
    })]
];
bounce = { |i|
    if (i == bank.size) { 0.exit } {
        var def = bank[i][1];
        var out = folder +/+ def.name.asString;
        var events = [[0, [\d_recv, def.asBytes]], [0.01, [\s_new, def.name, 1000, 0, 1]]];
        Score(events).recordNRT(oscFilePath: out ++ ".osc", outputFilePath: out ++ ".wav",
            sampleRate: 32000, headerFormat: "WAV", sampleFormat: "float", options: opts,
            duration: bank[i][0], action: { |rc| { if(rc != 0) { rc.exit } { bounce.value(i+1) } }.defer });
    }
};
bounce.value(0);
)
