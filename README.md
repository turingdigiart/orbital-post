# Orbital Post

Pilot a courier through three star systems in **Orbital Post 3D**. The earlier **Classic** game is a gravity puzzle with six routes. Both editions run from a single HTML file after building, including their graphics and sound. The in-game interface is in Simplified Chinese.

## Build

Use Node.js 20 or later with npm. Node 24.13.1 is the reference runtime. Install the locked dependencies once using `npm ci`. This step requires access to the packages or a populated npm cache. The build and games themselves work offline.

```sh
npm run build
npm test
```

To build only Classic without installing packages, use `node scripts/build.cjs classic`. The flight-only target is `node scripts/build.cjs flight`.

## Play

Open `dist/引力邮局-深空飞行3D.html` in a WebGL 2 browser. The opening tour previews all three star systems. Press **B** to fly the first escort mission. Select a starting mission with **1**, **2**, **3** or the buttons at the top of the screen. The selection stays on the launch button even as the tour moves on.

| Escort mission | Gates out of 12 | Objective |
| --- | ---: | --- |
| 1 · Sunset Relay | 7 | Clear four drones of either type. |
| 2 · Aurora Ferry | 8 | Clear four violet kites. |
| 3 · Eye of Dusk | 9 | Defeat the boss before the finish. Ease off boost once the boss appears. |

Guide your courier near an enemy to acquire a lock. Hold **J** or the left mouse button to fire. Pulses take time to reach their target. Continuous fire fills a heat gauge and briefly pauses while the emitters cool. Evade incoming red pulses by changing course or rolling. You start each mission with three shield and three hull units. A streak of five gates restores one shield unit, up to the starting maximum.

Meet both conditions and reach the finish to deliver a letter. The results menu offers the next mission or a restart after the third letter. Each escort mission has its own score and one rewind of up to three seconds. Rewind restores the flight, damage, enemies, projectiles, collected mail and points.

| Control | Action |
| --- | --- |
| WASD, arrow keys or drag | Steer |
| Shift | Boost |
| Space, Q or E | Roll |
| T | Rewind, including after a failed run if available |
| C | Cycle cameras. Choose the cockpit for live instruments. |
| H, K, F | Hide the interface, take a picture, switch full screen |
| P, R, M | Pause, retry the current stage, toggle sound |
| V | Return to the tour during manual flight |

On touch screens, drag on the scene to steer while holding the fire or boost button with another finger. Tap the camera button to change views. The narrow cockpit puts gates, speed, heat and energy on one central panel. Wide screens have additional instruments for nearby craft, the next gate, power and bank angle.

The other flight modes are still available from the tour. **Enter** starts the standard challenge with eight gates required per sector. **X** starts the timed route with ten moving gates required. Neither mode has enemies.

Open `dist/引力邮局.html` for the original puzzle. Drag the aim handle or adjust the angle and speed. Press A for route search, Space to launch, R to restart.

## Verification

- `npm test` checks both assembled pages, inline assets and script syntax. It compares Classic trajectories with a separate integrator. The escort suite checks successful and failed flights, damage, cooling, pause, retry and restoring combat state without duplicate rewards.
- `node test/check.cjs --baseline` rebuilds both games in memory and checks SHA-256 against Flight v002 and the original Classic. The earlier Flight v001 digest remains in the test as a historical reference.
- After building, `npm run test:browser` exercises both pages offline through public controls. It covers WebGL, escort selection and firing, cockpit view, HUD visibility, retry, small-screen menus, the timed challenge, rewind, portrait resize and Classic postcard delivery. Microsoft Edge is the default. Set `BROWSER_CHANNEL=chrome` or point `BROWSER_PATH` at a local Chromium executable to use another browser. The test never installs a browser.
- `npm run test:balance -- 24` runs repeatable simulations with seeded steering errors, input delays, evasion and firing decisions. The simulator uses the flight engine with the renderer and sound stubbed out. See [development notes](docs/DEV_EXPERIENCE.md) for the changes covered by these checks.

### Escort balance

The v002 simulation produced the following completions per mission with 24 seeds for each steering profile. The novice profile reacts less often and has larger aiming errors. These are scripted results. They cannot predict how many human players will finish a mission.

| Profile | Sunset Relay | Aurora Ferry | Eye of Dusk |
| --- | ---: | ---: | ---: |
| Novice | 24 | 16 | 10 |
| Regular | 24 | 24 | 24 |
| Skilled | 24 | 24 | 24 |
| Steering only | 0 | 0 | 0 |

The fixed idle and fire-only inputs also failed every mission. Each of these two controls runs once per mission because it has no random input.

## Source

- `src/flight/` contains the main 3D game, procedural models and shaders, controls, synthesized audio, game state and UI.
- `src/classic/` contains the 2D game, solver, interface and eight WebP textures that are embedded verbatim.
- `scripts/build.cjs` bundles Three.js and inlines the UI. `dist/` is generated locally and excluded from version control.

## Rights and dependencies

Orbital Post is released under the [MIT License](LICENSE). Copyright (c) 2026 turingdigiart. Third-party components retain their own terms. The Three.js MIT notice is embedded in the 3D build. See `licenses/` for Three.js, esbuild and Playwright Core notices. No browser, dependencies, recordings or promotional exports are bundled with the source.

Local workspace bridges under .codex/ and .agents/ are optional, ignored and never used by the build.
