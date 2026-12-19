# Ridge Rivals

**[Play Ridge Rivals on GitHub Pages](https://bhaisley.github.io/ridge-rivals/)**

Race Preston and Yuki down **Corgi Ridge**, a 1,050 m downhill course with two parallel trails. Win on speed, style or a bit of both.

[![Racing down Corgi Ridge](docs/corgi-ridge.png)](https://bhaisley.github.io/ridge-rivals/)

## Your first race

1. Choose **Solo** to ride as Preston or Yuki against an Easy, Medium or Hard opponent. Choose **2 players** for split screen on one computer. Share a keyboard, use two controllers or mix a keyboard and a controller.
2. Connect each controller and press a button so it appears in the rider menu. Pick a device and a trick preset for each rider. **Simple** lets you choose any of the 13 tricks before a jump. **Racer** lets you enter each move directly. Touch uses Simple.
3. Select **Start race**. Pedal, steer onto turquoise arrows and stay off the high edges of the berms. All six ramps launch you automatically.
4. Hold your trick through takeoff. Release when the white marker reaches the center of the green band. Clean or Perfect landings on the **four turquoise ramps** give speed boosts. Only the **two yellow ramps** earn time deductions.
5. Check your score and choose **Start run 2**. Riders swap trails automatically and keep their controls. Choose **Race again** for a rematch.

## Riding and Simple tricks

| Action | WASD | Arrows | Xbox | PS5 DualSense |
| --- | --- | --- | --- | --- |
| Pedal | W | ↑ | RT | R2 |
| Steer | A / D | ← / → | Left stick or D-pad | Left stick or D-pad |
| Brake | S | ↓ | LT | L2 |
| Simple • Previous / next trick | Q / E | Comma / period | LB / RB | L1 / R1 |
| Simple • Hold, then release | Space | Right Shift or slash | A | Cross |
| Pause / resume | Esc | Esc | Menu | Options |

Choose a Simple trick while on the ground. On touch screens, use **− / +** to choose and hold **Trick** on the ramp.

Use a browser with WebGL 2 and standard Gamepad mapping. If a controller disconnects, the race pauses. Reconnect it or choose another input and resume. Some keyboards limit simultaneous keys. Try slash instead of Right Shift if a press fails to register.

## Racer tricks

Start a combo **within 30 m of a ramp** or early in the air. Harder tricks have narrower release windows.

### Tap, then hold

Tap the first button, then press and hold the second within **0.45 seconds**. Release the second button in green. The ↔ symbol means either order works.

| Move | WASD | Arrows | Xbox | PS5 DualSense |
| --- | --- | --- | --- | --- |
| Frontflip | G → T | K → I | A → Y | × → △ |
| Backflip | T → G | I → K | Y → A | △ → × |
| 360 | F ↔ H | J ↔ L | X ↔ B | □ ↔ ○ |
| Flat spin 360 | G ↔ H | K ↔ L | A ↔ B | × ↔ ○ |
| Cork spin | G ↔ F | K ↔ J | A ↔ X | × ↔ □ |
| Saran wrap | T ↔ F | I ↔ J | Y ↔ X | △ ↔ □ |
| Tsunami | T ↔ H | I ↔ L | Y ↔ B | △ ↔ ○ |

### Squeeze and steer

Use the **left stick** with one or both triggers. Make a fresh squeeze in the jump zone. Holding RT or R2 from the start just pedals. Add LT or L2 for a two-trigger move, or let go of the pedal trigger before squeezing a single trigger. Release in green.

Keyboard triggers are Q and E or comma and period. Release the pedal key for downward moves. Either trigger works for the first three moves below. Whip and Tailwhip work left or right.

| Move | WASD | Arrows | Xbox | PS5 DualSense |
| --- | --- | --- | --- | --- |
| Barspin | Q + W | Comma + ↑ | LT + ↑ | L2 + ↑ |
| Whip | Q + A | Comma + ← | LT + ← | L2 + ← |
| Nothing | Q + S | Comma + ↓ | LT + ↓ | L2 + ↓ |
| No-hander | Q + E + W | Comma + period + ↑ | LT + RT + ↑ | L2 + R2 + ↑ |
| Tailwhip | Q + E + A | Comma + period + ← | LT + RT + ← | L2 + R2 + ← |
| Superman | Q + E + S | Comma + period + ↓ | LT + RT + ↓ | L2 + R2 + ↓ |

## Speed and style

Each run caps the slower rider’s raw time at **2.250 seconds** above the faster rider’s time. Each judged jump then saves up to **1.500 seconds**. The lowest combined adjusted time wins. Run two breaks a tie. If both runs tie, the race is a dead heat.

Both riders use the same trick scores. Execution adds or subtracts up to 10 points. Repeating a trick on the two yellow ramps in one run costs 50 points. Turquoise ramps never count toward repeats. Each point saves 0.01 seconds. An incomplete trick earns zero. The format draws on the [Crankworx Speed & Style rulebook](https://s3-us-west-2.amazonaws.com/website.crankworx/downloads/documents/rulebook/Crankworx_Competition_Rulebook.pdf#page=23).

## Off the trail

- Open **Riders & bikes** to inspect either rider in **Face** or **Bike** view, or select **Lineup** to see both riders and their corgis. In **Meet the pups**, look for Shuki’s wide white blaze and blue collar and Taco’s narrow blaze and red collar.
- Sound starts after an interaction. In **Settings**, adjust bike effects and music separately or pick **Low Gravity**, **Neon Summit** or **High Line**. Run two advances to the next track. Press **M** or tap the song title during the race to skip.
- Choose **Balanced** graphics for slower devices. The game respects the browser’s reduced motion preference.

## Run locally

Serve the prebuilt site from the repository root with Python 3, then open [localhost on port 8080](http://localhost:8080/).

```sh
python3 -m http.server 8080 --directory docs
```

To run the simulation and input tests and rebuild the site, use Node.js 22 or newer and pnpm.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
pnpm run build
```

The static site in `docs/` uses relative URLs. No API keys or accounts are required. [Three.js](docs/THREE-LICENSE.txt) renders the procedural models and terrain. The [audio notes and source](assets/ridge-rivals/AUDIO.md) cover the synthesized SuperCollider bike effects and original instrumentals rendered locally with YuE2.
