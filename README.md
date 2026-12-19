# Ridge Rivals

**[Play Ridge Rivals on GitHub Pages](https://bhaisley.github.io/ridge-rivals/)**

Race Preston and Yuki down Corgi Ridge in a head-to-head mountain bike duel. Ride solo against an Easy, Medium or Hard opponent, or choose two-player split screen on one computer. Look for Shuki in blue and Taco in red in **Meet the pups**.

[![Chasing Yuki between race flags on Corgi Ridge](docs/corgi-ridge.png)](https://bhaisley.github.io/ridge-rivals/)

## Your first run

1. Choose your mode and input for each player. For a controller, connect it and press a button before choosing it. You can share a keyboard, pair two controllers or combine a controller with a keyboard.
2. Select **Start race**. Pedal, stay off the outside edges of the berms and steer onto turquoise arrows to build speed.
3. Pick a trick before each ramp. Hold the trick button as you ride up. The ramp launches you automatically. Release when the white marker reaches the middle of the green band.
4. Check your time deductions, then choose **Start run 2**. You switch trails automatically and keep the same controls. The final results offer a rematch.

## Controls

| Action | WASD | Arrows | Xbox | PlayStation |
| --- | --- | --- | --- | --- |
| Pedal | W | Up | RT | R2 |
| Steer | A / D | Left / Right | Left stick or D-pad | Left stick or D-pad |
| Brake | S | Down | LT | L2 |
| Previous / next trick | Q / E | Comma / period | LB / RB | L1 / R1 |
| Hold trick and release | Space | Right Shift or slash | A | Cross |
| Pause / resume | Esc | Esc | Menu | Options |

Use a recent browser with WebGL 2. Controllers need the browser’s standard Gamepad mapping. A disconnected controller pauses the race. Reconnect it or choose another input, then resume. Some keyboards limit simultaneous key presses. Try slash in place of Right Shift or use a controller if a key fails to register. A touch layout is also available.

**Settings** has separate bike and music levels and a Balanced graphics option. Sound starts after an interaction. The game respects the browser’s reduced motion preference.

## Speed and style

Both riders race the same course twice. For each run, the slower raw time counts at most 2.250 seconds above the faster time. Then each rider gets up to 1.500 seconds off for each of two jumps. The lowest sum of the two adjusted times wins. Run two breaks a tie. If both adjusted runs tie, the race is a dead heat.

The [Crankworx Speed & Style rulebook](https://s3-us-west-2.amazonaws.com/website.crankworx/downloads/documents/rulebook/Crankworx_Competition_Rulebook.pdf#page=23) informs the format. This game uses one shared difficulty table for both riders. The 13 moves have different base scores and release windows. Execution adjusts the base by up to 10 points. Repeating the same move within one run costs 50 points. Each point saves 0.01 seconds, and an incomplete trick earns no time deduction.

## Run locally

Serve the prebuilt game directly with Python 3.

```sh
python3 -m http.server 8080 --directory docs
```

Open [localhost on port 8080](http://localhost:8080/). To rebuild or run the simulation and input tests, use Node.js 22 or newer and pnpm.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build
pnpm test
```

The static site in `docs/` uses relative URLs. The game needs no API keys or accounts. [Three.js](docs/THREE-LICENSE.txt) renders the procedural models and terrain. [Audio notes and source](assets/ridge-rivals/AUDIO.md) describe the original SuperCollider effects and locally rendered YuE2 score.
