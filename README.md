# Orbital Post

Pilot a courier through three star systems in **Orbital Post 3D**. The earlier **Classic** game is a gravity puzzle with six routes. Both editions run from a single HTML file after building, including their graphics and sound. The in-game interface is in Simplified Chinese.

## Build

Use Node.js 20 or later with npm. Node 24.13.1 is the reference runtime. Install the locked dependencies once using `npm ci`. This step requires access to the packages or a populated npm cache. The build and games themselves work offline.

```sh
npm run build
npm test
```

To build only Classic without installing packages, use `node scripts/build.cjs classic`. The flight-only target is `node scripts/build.cjs flight`.

## Play the 3D campaign (v005)

Open `dist/引力邮局-深空飞行3D.html` in a browser that supports WebGL 2. The tour starts automatically. Press **B** to launch the selected escort or continue from its saved relay. Press **L** for the campaign map or **G** to enter the hangar. The top row and number keys **1**, **2** and **3** change the tour sector independently of the mission on the launch button.

| Missions | Legs each | Opposing craft per mission | Boss in the last leg | Approximate cruise time |
| --- | ---: | ---: | --- | ---: |
| 1–5 | 4 | 20–28 | Solar Keeper in 5 | 2 min |
| 6–10 | 5 | 30–38 | Ice Weaver in 10 | 2½ min |
| 11–15 | 6 | 40–48 | Eye of Dusk in 15 | 3 min |

Each leg has twelve gates, a minimum gate count and an objective in the upper right. Collect letters, intercept drones, find violet kites or challenge a boss. The precision objective counts three perfect gates as one interception. The last leg of every fifth mission includes a different boss pattern. Ease off boost to leave time for the encounter.

Fly near an opponent to acquire a lock. Hold **J** or the left mouse button to keep firing. The emitters pause briefly when hot. The attack arrow points back along the incoming pulse. The warning turns red at 0.40 seconds. Move away from the projected impact line, use a short directional dash, roll, or raise the energy field. Five consecutive gates restore one shield unit. Every relay restores the hull, three shields, energy and one rewind of up to three seconds. A rewind restores the courier, enemies, projectiles, timers, score and collected mail.

### Hangar and rewards

Drag the preview to rotate a ship. Seven cruisers, seven racers and seven freighters each have a different shape and handling profile. The three original couriers remain at their original indices. The hangar icons were projected from the 3D models. A test flight lets you try even a locked ship with no debit, progression or settlement. Press **G** to return to the hangar during a test flight. The **星脉** pulses alternate between pods, **棱光** splits into three beams and **日珥** sends a ring through as many as three targets. Each ship and emitter has six ranks. Higher emitter ranks increase damage and lower heat. The hangar shows the current stats, changes, materials and any shortfall. Previewing an item leaves the equipped setup in place. Confirming an unlock or upgrade buys and equips it.

A dart yields one alloy, a kite one chip and a boss one core. The game records material drops and points at each completed relay. Materials become spendable only after delivery at the end of the mission. The first delivery converts every 68 points to one credit and adds a first-clear bonus of 210 plus 18 per previous mission. Repeat deliveries convert every 125 points to one credit. Remainders are rounded down.

Choose **改装** to change the fleet finish and field colour immediately, or spend materials and credits to improve the two systems. The six dash ranks change displacement, propulsion cost and recovery time. Field ranks improve capacity, recharge and broken-field recovery. Upgrading a ship adds visible fittings at ranks 2, 4 and 6.

A basic dash covers eight metres in 0.22 s and costs 16 propulsion units. When no direction is supplied, the pilot sidesteps away from an incoming pulse or moves toward the next gate. The active field uses a separate reserve of 100 units at rank 1. Raising it costs 9, maintaining it drains 20 per second and a normal intercepted volley costs 31. Release and wait 1.1 s to recharge. After a break, wait for recovery and press again. Rolling, dashing and active shielding have mutually exclusive protection windows. Escort roll protection lasts 0.39 s.

Evade a genuine hit in the final 0.17 s or raise the field in the final 0.16 s to score a precision action. A perfect block sends a pulse back at the attacking craft, or another surviving opponent if the attacker has already gone. Accurate timing cools the emitter and restores up to 14 propulsion units. Repeated successes within three seconds build a chain up to five, worth 300 to 660 points each. Each volley and each skill activation can grant at most one precision award.

**Save a backup before changing files or devices.** The current key is `orbital-post.career.v4`. The game can read the earlier `orbital-post.career.v3` key or import a backup from v003 or v004. It validates the old checksum and schema before conversion, preserves the legacy key and writes the new format only on the next successful change. Open the hangar's **存档** tab to export or import a JSON backup. An import checks the version, size, values and checksum, then asks for confirmation before replacing progress. Keep the exported file if browser data may be cleared. Local-file storage varies by browser. A blocked or full store can keep changes in the current tab until export. If another tab changes the same save, refresh before playing again.

Returning to the tour or hangar forfeits the unfinished leg. Each mission keeps its last completed relay, so another mission can be attempted without losing that checkpoint. A completed delivery clears that mission's relay and preserves the best score, total deliveries, wallet and hangar.

### Controls and other modes

| Control | Action |
| --- | --- |
| B, G, L from the tour | Launch escort, enter hangar, view campaign map |
| WASD, arrow keys or drag | Steer |
| J or left mouse button | Fire in escort mode |
| I, optionally with a direction | Dash in escort or practice |
| Hold U | Raise the energy field in escort or practice |
| Shift | Boost |
| Space, Q or E | Roll |
| T | Rewind, including after a failure if available |
| C | Cycle cameras, including cockpit and chase views |
| H, K, F | Hide the interface, take a picture, switch full screen |
| P, R, M | Pause, retry the current leg, toggle sound |
| V | Return to the tour during manual flight |
| 1, 2, 3 during the tour | Change the displayed star system |
| Left and right arrows in the hangar | Rotate the preview |
| Escape in the hangar | Cancel a confirmation or leave the hangar |

On touch screens, drag on the scene to steer while holding the fire or boost button with another finger. Tap the camera button to change views. The narrow cockpit puts gates, speed, heat and energy on one central panel. Wide screens have additional instruments for nearby craft, the next gate, power and bank angle.

The other flight modes are available from the tour. **Enter** starts the standard challenge with eight gates required per sector. **X** starts the timed route with ten moving gates required. Both are free of enemies.

Open `dist/引力邮局.html` for the original puzzle. Drag the aim handle or adjust the angle and speed. Press A for route search, Space to launch, R to restart.

## Sound and listening (v004)

Both pages generate the score, motor beds and effects in Web Audio. The pages contain no recorded sounds or external music. The first visit starts muted. Use **M** or the speaker button to toggle sound. A stored preference to play still waits for a user gesture on the page. Text input, composition and browser shortcuts keep their normal behavior.

Use the sliders button beside the speaker to adjust master, music, engine and effects levels. Press **G** during the tour and choose **试听** in the hangar to try the three propulsion families and all three emitters before unlocking them. Listening costs no currency and changes no equipment. In Classic, try the launch, stamp and letter samples. Engine volume covers launch and propulsion. A muted group stays muted when another group is adjusted. If the master or every group is at zero, explicitly enabling sound restores an audible starting level.

Opening the mixer releases steering and shooting inputs. Its audition replaces earlier preview sounds, with a short release. The flight view resumes on close. Classic leaves an interrupted flight on hold until the player presses Space or Continue. Outside the mixer, pause, an inactive window or a hidden document silences the game. Music and environmental sounds follow the active sector, cockpit and nearby opponents in Flight and the route, approach and speed in Classic. Browsers without a stereo panner use a centred signal.

The separate keys `orbital-post.mix.flight.v1` and `orbital-post.mix.classic.v1` store only volume and mute preferences when local storage is available. The pilot, checkpoints, postcard progress and save export formats are unchanged. The game still works when audio or storage is unavailable.

The shared code lives in `src/sound/`. A seeded noise generator and additive periodic waves feed three buses. Up to 36 transient voices share a priority queue. Engine and environmental layers use a fixed set of nine continuous sources for Flight and six for Classic. A compressor, low-frequency filter and soft ceiling protect the summed output. The music scheduler follows audio time and skips missed notes after a slow frame.

## Verification

- `npm test` checks both assembled pages, inline resources and script syntax. A separate integrator checks Classic trajectories. The flight suite covers all 75 layouts, successful deliveries, missed objectives, combat rewind, pause, retries, settlement and a complete career from an empty save.
- `node test/check.cjs --baseline` rebuilds both games in memory and checks SHA-256 against Flight v005 and the byte-identical Classic v004. Earlier digests remain as historical references.
- After building, `npm run test:browser` opens both offline files through public controls in a fresh browser context. It exercises menus, a real export and import of a first-clear profile, purchase, reload, launch, fire, cockpit view, rewind, narrow screens, the timed challenge and Classic delivery. Microsoft Edge is the default. Set `BROWSER_CHANNEL=chrome` or `BROWSER_PATH` to use an existing local Chromium browser. The test never installs a browser.
- After building, `npm run test:audio` renders both editions through a real browser audio graph. It checks first-tap preview, stereo, focus and pause, missing audio support, voice limits, mixer isolation, mute recovery and separate preferences. It uses the same local browser selection as the browser suite.
- `npm run test:balance` flies three independent campaigns using only earned funds. It also tries seven control profiles across all missions, using two seeds for the variable profiles and one for idle and fire-only. Pass a higher count with `npm run test:balance -- 8`. See the [development notes](docs/DEV_EXPERIENCE.md).

The fixed-seed campaign tests complete all 75 legs and 510 encounters with each of the original courier and emitter pairs, buying upgrades only with earned rewards. The fleet test exercises all 21 ships on the first full route, legacy save conversion, the two upgrade paths, simultaneous threat timing, defensive cooldowns, rewind and score isolation. It compares the same steering profile with passive flight, repeated rolls, continuous shielding and timed responses. These are programmed inputs, not measured human success rates. Mobile testing used emulated viewports and touch input in Edge.

## Source

- `src/flight/` contains the main 3D game, procedural models and shaders, controls, synthesized audio, game state and UI.
- `src/classic/` contains the 2D game, solver, interface and eight WebP textures that are embedded verbatim.
- `scripts/build.cjs` bundles Three.js and inlines the UI. `dist/` is generated locally and excluded from version control.

## Rights and dependencies

Orbital Post is released under the [MIT License](LICENSE). Copyright (c) 2026 turingdigiart. Third-party components retain their own terms. The Three.js MIT notice is embedded in the 3D build. See `licenses/` for Three.js, esbuild and Playwright Core notices. No browser, dependencies, recordings or promotional exports are bundled with the source.

Local workspace bridges under .codex/ and .agents/ are optional, ignored and never used by the build.
