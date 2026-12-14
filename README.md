# Orbital Post

Pilot a courier through three star systems in **Orbital Post 3D**. The earlier **Classic** game is a gravity puzzle with six routes. Both editions run from a single HTML file after building, including their graphics and sound. The in-game interface is in Simplified Chinese.

## Build

Use Node.js 20 or later with npm. Node 24.13.1 is the reference runtime. Install the locked dependencies once using `npm ci`. This step requires access to the packages or a populated npm cache. The build and games themselves work offline.

```sh
npm run build
npm test
```

Open `dist/引力邮局-深空飞行3D.html` in a WebGL 2 browser. Start the standard route with Enter or the timed route with X. Steer with the arrow keys or WASD, boost with Shift, roll with Space, rewind with T, and change cameras with C. P pauses the game. Touch controls are built in.

Open `dist/引力邮局.html` for the original puzzle. Drag the aim handle or adjust the angle and speed. Press A for route search, Space to launch, R to restart.

To build only Classic without installing packages, use `node scripts/build.cjs classic`. The flight-only target is `node scripts/build.cjs flight`.

## Verification

- `npm test` checks the assembled pages, inline assets and script syntax. It also compares Classic trajectories against an independent fixed-step integrator.
- `node test/check.cjs --baseline` compares both HTML files generated in memory to the SHA-256 digests of the original release. Changes to the source may intentionally change those digests.
- After building, `npm run test:browser` loads both HTML payloads into isolated offline pages. It checks WebGL initialization, the timed challenge, rewind, portrait resize, Classic autopilot and postcard delivery. An installed Microsoft Edge browser is the default. Set `BROWSER_CHANNEL=chrome` or point `BROWSER_PATH` at a local Chromium executable to use another browser. The test never installs a browser.

## Source

- `src/flight/` contains the main 3D game, procedural models and shaders, controls, synthesized audio, game state and UI.
- `src/classic/` contains the 2D game, solver, interface and eight WebP textures that are embedded verbatim.
- `scripts/build.cjs` bundles Three.js and inlines the UI. `dist/` is generated locally and excluded from version control.

## Rights and dependencies

Orbital Post is released under the [MIT License](LICENSE). Copyright (c) 2026 turingdigiart. Third-party components retain their own terms. The Three.js MIT notice is embedded in the 3D build. See `licenses/` for Three.js, esbuild and Playwright Core notices. No browser, dependencies, recordings or promotional exports are bundled with the source.

Local workspace bridges under .codex/ and .agents/ are optional, ignored and never used by the build.
