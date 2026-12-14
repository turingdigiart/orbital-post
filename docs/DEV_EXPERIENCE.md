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
