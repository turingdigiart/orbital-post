# Development notes

## Flight v002

### Sharing steering between keyboard and mouse

- **Symptom** — Releasing the steering keys while holding the mouse button could pull the courier back to an earlier point.
- **Root cause** — The drag anchor survived the keyboard movement. A stationary mouse also kept supplying a steering demand.
- **Fix** — Start mouse steering only after a small drag. Yield to steering keys and rebase the drag at the current position when the keys are released. Clear input ownership on blur, restart and rewind.
- **Boundary** — A stationary left press can still fire. Touch steering and the separate fire and boost pointers can remain active together.

### Restoring a flight across a combat event

- **Symptom** — A flight-only history would restore the earlier score while leaving the enemies, active pulses and rewards in their later state.
- **Root cause** — Combat contains mutable records and arrays beyond the numeric flight snapshot. A shallow copy aliases later changes.
- **Fix** — Copy each active record into the history slot. Restore the chosen discrete state alongside interpolated motion, including the last dodge time. The escort tests replay the same three seconds and compare the score, hits taken, shots and eliminations.
- **Boundary** — Particles are transient and reset during rewind. A mission grants one rewind. Completed deliveries cannot be rewound.

### Keeping targets visible from the cockpit

- **Symptom** — The glow around an envelope could obscure a locked enemy. The same panel layout also left too little room for instruments on narrow screens.
- **Root cause** — The pickup mesh kept its apparent size too close to the lens. The original display assumed space on both sides of the windshield.
- **Fix** — Scale the visual pickup near the camera and close to the projected target. Fit the canopy to the active camera, then choose a compact or wide instrument deck from the aspect ratio. Project the lock marker from the enemy model.
- **Boundary** — The pickup radius, damage checks and gate positions stay in flight coordinates. Resizing or hiding the overlay does not change those rules.

### Selecting an escort during the automatic tour

- **Symptom** — Waiting on the start screen could lead to a different first mission. Rapid selection during a jump could launch the old mission.
- **Root cause** — The displayed location and the requested escort shared the tour's changing sector.
- **Fix** — Keep an explicit escort selection. Change it on deliberate selection or mission start, and show it on the launch button. Reset an in-progress tour jump if another sector is selected.
- **Boundary** — The tour still visits every system. Standard and timed routes continue to use the displayed or incoming sector.

### Short landscape result screens

- **Symptom** — The first view of a completed mission showed the letter while leaving the next action entirely below the fold on 568 × 320 and 844 × 390 touch displays.
- **Root cause** — The dialog kept its desktop padding, type scale and normal-flow action row inside a height-limited scroll area.
- **Fix** — Use compact spacing below 561 CSS pixels of height. Keep the action row at the lower edge of the scroll area and reserve room for it when navigating by focus.
- **Boundary** — The help text can still scroll. All three result screens exposed the full 44-pixel primary button at both tested sizes. Browser touch emulation does not cover every physical screen or operating-system inset.

## Flight v003

### One reward for an entire mission

- **Symptom** — A retry could forget a relay or count a prior wave twice when the simulation crossed a jump in a single presentation frame.
- **Root cause** — The scenery switches after the earlier segment has finished. Reading the new combat state at the end of the jump mixes the two legs.
- **Fix** — Snapshot cumulative results before warp. Save each strictly consecutive relay once, restore from the recorded leg, and settle the wallet only at final delivery. Capture the outgoing wave in simulation tests as soon as the relay starts.
- **Boundary** — A retry or hangar visit forfeits only the partial leg. The flight clock on continuous runs includes transit between sectors. A checkpoint starts the next section directly.

### Maximum save revisions and competing tabs

- **Symptom** — A valid import with a revision at the accepted maximum could block the next ordinary save. A stale tab could also try to spend resources earned before another tab changed the wallet.
- **Root cause** — Incrementing the greatest accepted value exceeds the schema. A single sequence number alone cannot distinguish diverging local files.
- **Fix** — Wrap the revision at its validated limit. Compare the entire stored representation before mutation, immediately before write and after write. Reject stale saves and leave corrupt data untouched until an explicit valid import.
- **Boundary** — The checksum detects accidental edits. It provides no authentication. Browser storage offers no atomic compare-and-swap across tabs. A warning and export flow cover denied access or quota exhaustion.

### Hangar view across different airframes

- **Symptom** — The near wing could leave a narrow preview during rotation. A single trail origin left streaks floating behind a swept wing and obscured a cargo pod.
- **Root cause** — A shared camera framing assumed a fixed panel shape and the original ship's outer edges.
- **Fix** — Fit the perspective frustum to both dimensions of the live preview, retain a margin for rotation and bind trails to the selected mesh's moving wing anchors. Bind the visible pods to the keel. Share the same airframe and equipment constructors between the hangar and flight.
- **Boundary** — The hangar and game use separate scenes with a shared renderer. Switching gear shows a preview until a purchase or explicit equip action changes the pilot.

### Narrow overlays and recovery controls

- **Symptom** — A storage warning could cover the mission title or rewind control. Cost labels wrapped away from values, while launch controls hid the upgrade row on short screens.
- **Root cause** — The warning occupied a fixed position above all views and the desktop layout assumed a taller panel.
- **Fix** — Show a brief status under the flight logo and the full warning inside the scrollable menu. Keep cost groups intact, label the four resource symbols, pin actions on short displays and use a two-column receipt on narrow screens. On a failed settlement the primary action returns to the map.
- **Boundary** — Recovery details and secondary controls may need scrolling on 320 × 568 and 568 × 320 emulated screens. The browser suite uses a fresh offline file context so persistence, JSON downloads and reloads exercise browser behavior.

### Resolving an in-memory test entry

- **Symptom** — The repository integrity check flagged three source paths in the flight simulator even though the test bundle executed.
- **Root cause** — The virtual entry resolved imports from the flight source directory. A static reader resolved the same text from the physical test directory.
- **Fix** — Resolve the virtual imports from the test directory and write the actual relative paths to the three game modules. Re-run the integrity check and all tests on an isolated index export.
- **Boundary** — The test bundle uses the production simulation with a display stub. It remains separate from the standalone browser game.

## Flight and Classic v004

### A silent first preview or a previous game's cue in the mixer

- **Symptom** — The first hangar tap could cut its own engine preview short. Opening the mixer during a jump left a future sweep audible, and a delayed Classic search completion could play over a sample.
- **Root cause** — A fresh scene transition incorrectly treated the first preview as stale. Pausing the simulation did not remove the voices, delayed returns or asynchronous UI completion already scheduled on the audio clock.
- **Fix** — Clear old previews on departure. Save the scene's audio state on mixer entry, release the active graph, fade out both reflection taps, and accept only preview and enable events while the mixer is open. Restore the saved transition state and release auditions on exit. Each new sample replaces the previous one.
- **Boundary** — The solver can finish behind the panel. Its result stays available. A held Classic flight requires an explicit resume. Existing campaign, rewind and save behavior is unchanged.

### Muted buses affecting music-only playback

- **Symptom** — An inaudible alert or heavy transient could reduce the music level and occupy scarce voices after its group was turned down to zero.
- **Root cause** — The bus gain was applied downstream of event scheduling and the ducking envelope.
- **Fix** — Reject muted events before synthesizing them. When a group reaches zero, release its voices and returns, and restore the other buses after a muted effects cue. Compare music-only output under simulated event traffic with an otherwise identical render.
- **Boundary** — The score still responds to flight and combat state. Browser floating-point summation may produce tiny differences between identical renders. The regression checks peak and RMS difference, plus the scheduled voice count.

## v005 hangar and timed defense

### Small screens and high viewing angles

- **Symptom** — At steep upward orbit angles the preview showed a flat dark panel. At short portrait aspect ratios some wing tips also disappeared beyond the preview.
- **Root cause** — The previous roof was below the camera at the upper limit of a 17.9 m orbit. The framing formula assumed a constant vertical envelope while increasingly showing the longer planform.
- **Fix** — Raise the roof and service rails above the orbit, lengthen the supports and increase the vertical envelope as elevation increases. Fit atlas frames to projected mesh bounds, with a margin on every side.
- **Boundary** — Test the actual rendered result at the maximum elevation on small screens. A valid high-resolution WebGL buffer and nonzero draw calls alone cannot detect obstruction.

### Shared materials, coatings and rank fittings

- **Symptom** — A common mounting height left some upgrade bars hidden inside freighter decks. Identical component material references could also carry a preview colour to another airframe.
- **Root cause** — Original hulls shared material objects and the new load-bearing decks have different heights.
- **Fix** — Clone only each model’s paint slots. Use elevated mounting hardware on heavy craft and the dome. Validate with front-oblique and chase captures at multiple ranks.
- **Boundary** — Emitter hardware and identity decals retain their own colours. Model, field and paint caches are independent from inventory ownership.

### Projectile timing and one-shot credits

- **Symptom** — The old aiming point was stale before a pulse arrived. Routine steering removed most threats, while a whole fan could be counted several times by a naive parry.
- **Root cause** — The target was sampled only at the start of charging and each hostile tracer was an independent object.
- **Fix** — Track briefly, then freeze the target and expose the remaining flight time. Group the fan by a per-wave token and mark the intercepted volley. Store the complete field, dash and reward state in rewind history.
- **Boundary** — Timing tests require a real trajectory intersecting the courier. A clear flight path grants no bonus. The continuous demo records the damaged target as well as the field event.
