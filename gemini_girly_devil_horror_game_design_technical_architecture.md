# *Girly Devil* — Horror Game Design & Graphics Engineering Spec

> **Aesthetic Anchor:** Velvet, wrought iron, dried blood, cathedral stone, and cruel elegance. Never cartoon; always sharp, deliberate, and unsettling.
> **Core Constraint:** 100% procedural rendering (Canvas 2D / Three.js), zero external image/audio assets, low draw calls, high tactile precision.

---

## 1. Game Feel & Tactile Horror ("Juice")

To elevate a browser-based troll platformer into a visceral horror experience, the game must feel razor-sharp when you are alive and violently unforgiving when you die.

1. **Directional Hit-Stop & Chromatic Split**
   * **Visual/Feel:** On lethal impact, freeze game logic for `65ms–90ms`. During the freeze, shift the Canvas RGB channels horizontally by `4px` (render the frame buffer twice with `globalCompositeOperation = 'lighter'` and red/cyan tint masks) and invert the moon's color.
   * **Why it works:** Gives the brain a split-second to register the betrayal before the death animation triggers.

2. **Trauma-Based Camera Shake with Rotational Micro-Tilt**
   * **Visual/Feel:** Instead of random X/Y offsets, use a decaying `trauma` float ($0.0$ to $1.0$). Shake intensity equals `trauma * trauma`. Apply both translational offset (`max 12px`) and subtle canvas rotation (`ctx.rotate(maxAngle * trauma^2 * noise)`), pivoting around the player's screen position.
   * **Why it works:** Rotational shake feels physically jarring—like a physical blow to the skull—rather than a simple UI jitter.

3. **Shattered Glass / Porcelain Death & Rewind Respawn**
   * **Visual/Feel:** When the player dies, capture the hero's silhouette coordinates and explode them into 18–24 sharp, triangular Voronoi shards that fall with gravity and bounce off platforms with metallic clinks. On respawn, reverse the physics simulation in `220ms` so the shards violently snap back together at the spawn point with a sharp inhale sound.
   * **Why it works:** Keeps death fast (crucial for a rage/troll platformer) while reinforcing the fragile, porcelain-doll-in-hell motif.

4. **Asymmetric Camera Look-Ahead & "Dread Zoom"**
   * **Visual/Feel:** Smoothly lerp the camera `48px` ahead of the player's facing direction. When the player stands still for more than `1.5s` (triggering the Director's idle traps), slowly zoom the camera in by `6%` (`ctx.scale(1.06, 1.06)`) while darkening the outer vignette.
   * **Why it works:** Physically narrows the player's peripheral vision right before a trap springs.

5. **The "Ink Blot" Iris Wipe Transition**
   * **Visual/Feel:** Between deaths or levels, instead of a fade-to-black, use a procedural radial mask whose radius is modulated by low-frequency Simplex noise (`r = baseRadius + noise(angle * 4, time) * 25`). It closes around the player's head like spreading black ink or coagulating blood.

6. **Web Audio: Sub-Bass "Heart-Drop" on Betrayal**
   * **Synthesis:** When a floor turns out to be fake or an exit dodges, trigger a sine wave oscillator sweeping exponentially from `110Hz` down to `28Hz` over `0.35s`, routed through a `WaveShaperNode` (soft clipping) and a low-pass filter.
   * **Why it works:** Mimics the physiological sensation of your stomach dropping.

7. **Web Audio: Metallic Trap Foley (Filtered Noise + Karplus-Strong)**
   * **Synthesis:** For pop-up spikes and saws, burst white noise through a high-Q `BiquadFilterNode` (`type: 'bandpass'`, `frequency: 3200Hz`, `Q: 18`) mixed with two detuned square waves (`1400Hz` and `1485Hz`) decaying in `80ms`.
   * **Why it works:** Produces a cold, surgical steel *shing* without needing `.wav` files.

8. **Web Audio: Narrator "Whisper Bed" & Formant Sighs**
   * **Synthesis:** Whenever the female narrator's text appears, duck the ambient drone by `-6dB` and play a synthesized breathy sigh: pink noise passed through three parallel bandpass filters tuned to female vocal formants (`F1: 850Hz`, `F2: 1750Hz`, `F3: 2800Hz`) with a slow attack/release envelope (`0.4s`).

9. **Velocity-Sensitive Landing Dust & Rim-Light Flare**
   * **Visual/Feel:** Landing from a high fall spawns 6–10 horizontal, razor-thin ash streaks that skitter along the platform's top edge, while the player's rim light briefly flares to pure white for 3 frames.

10. **Input Buffering & Coyote Time with Visual "Shadow Echo"**
    * **Visual/Feel:** Give the player `85ms` of coyote time and `100ms` of jump buffering so deaths always feel like *their* fault (or the trap's cruelty), never sticky controls. When jumping during coyote time off a crumbling ledge, leave behind a single fading silhouette frame at the ledge's edge.

---

## 2. The Labyrinth (3D Mode) — Scarier & Deeper on a Budget

*Technical Constraint: Maintain < 40 draw calls, 1–2 active lights (`PointLight` / `SpotLight`), `InstancedMesh` for geometry, and `CanvasTexture` for procedural surfaces.*

1. **The Mimic Pillar ("The Weeping Caryatid")**
   * **Behaviour:** Looks identical to a standard stone maze pillar, except when you turn your back, it slides silently across the grid toward you. If you catch it mid-move, it freezes slightly off-center from the grid—giving away its nature.
   * **Cheap Three.js Implementation:** Use the exact same `BufferGeometry` and `MeshStandardMaterial` as regular wall pillars, just positioned slightly off the integer grid coordinates. Zero extra draw calls.

2. **Breath Condensation & Freezing Breath Audio**
   * **Behaviour:** In certain cold sectors (or when "Her" is within 3 tiles), the player's exhale becomes visible in the lantern beam, and footsteps sound brittle.
   * **Cheap Three.js Implementation:** Attach 15 camera-parented `THREE.Points` with an additive procedural radial gradient texture. Emit 1 particle every `2.5s` drifting forward and down.

3. **Acoustic Footstep Occlusion & Echo Delay**
   * **Behaviour:** Sound travels around corners. You can hear "Her" dragging her dress or scraping fingernails on stone *before* turning a corridor, panned accurately in 3D space.
   * **Cheap Web Audio / Three.js Implementation:** Use Web Audio `PannerNode` (`panningModel: 'HRTF'`) updated with her 3D coordinates. Modulate a `BiquadFilterNode` low-pass cutoff based on whether a simple 2D grid raycast between player and monster hits a wall (`400Hz` if occluded by a wall, `3500Hz` if line-of-sight).

4. **The "False Horizon" Corridor**
   * **Behaviour:** A long hallway where the exit door is visible at the end, but as you walk forward, the corridor subtly stretches—you never get closer until you turn around and walk *backwards* into it.
   * **Cheap Three.js Implementation:** When the player is inside the trigger zone and facing `+Z`, offset the exit mesh's `position.z` by the player's `deltaZ` each frame.

5. **Wall-Mounted Iron Sconces That Bleed Shadow**
   * **Behaviour:** Unlit wall sconces cast normal shadows, *except* one sconce per sector casts the shadow of a hanging body or horned figure onto the opposite wall, even though nothing is there.
   * **Cheap Three.js Implementation:** Bake the shadow silhouette directly into a `256x256` procedural `CanvasTexture` used as an `alphaMap` on a decal plane (`polygonOffset: true`) flush against the opposite wall. No extra shadow-casting lights needed.

6. **Procedural Mortar & Scratch Normal Maps**
   * **Behaviour:** Stone walls catch the lantern's specular highlight with deep cracks, mortar lines, and frantic fingernail scratches near dead ends.
   * **Cheap Three.js Implementation:** Generate a `512x512` heightmap on an offscreen `<canvas>` using stone brick rects + random scratch lines, convert Sobel gradients into RGB normal values, and feed it to `MeshStandardMaterial.normalMap`. Reuse across all walls.

7. **The "Lantern Oil" Pulse (Sonar Mechanic)**
   * **Behaviour:** Right-clicking flares the lantern brightly for `0.6s` (illuminating distant traps and invisible ink arrows on the floor), but plunges the radius down to `1.5m` for `4s` afterward.
   * **Cheap Three.js Implementation:** Animate the single `PointLight.distance` and `scene.fog.far` via GSAP. Invisible ink markings use a `MeshBasicMaterial` whose `opacity` is driven by `Math.max(0, (light.distance - baseDistance) / maxBoost)`.

8. **The Crawler (Ceiling Dweller)**
   * **Behaviour:** A multi-limbed shadow entity clinging to the maze ceiling. It makes no footsteps—only a faint clicking sound directly above you. Looking straight up (`camera.rotation.x > 0.8`) causes it to shriek and scurry away; ignoring it lets it drop onto you.
   * **Cheap Three.js Implementation:** Built from 6 stretched octahedrons (`InstancedMesh` or merged geometry) in pure unlit black (`MeshBasicMaterial({ color: 0x050508 })`) with two tiny emissive red dots.

9. **Floor Grates Over an Abyss**
   * **Behaviour:** Certain floor tiles are rusted iron grates. Looking down reveals a bottomless shaft with glowing eyes staring up from the dark—and occasionally a pale hand reaches through the bars to slow your movement speed by 60%.
   * **Cheap Three.js Implementation:** Swap the floor tile's material to a procedural grid `alphaTest: 0.5` texture, and place a single dark plane `15m` below the entire maze floor (`y = -15`) with glowing red eyes drawn on its `CanvasTexture`.

10. **Mirrored Hallway / Doppelgänger**
    * **Behaviour:** A polished obsidian wall reflects your lantern light and silhouette—until your reflection stops moving when you do, and waves slowly at you before stepping out of the glass.
    * **Cheap Three.js Implementation:** Don't use expensive planar reflections. Place a twin corridor behind a semi-transparent dark plane (`opacity: 0.35`, `roughness: 0.1`) and mirror the player's `x/z` coordinates onto a simple silhouette mesh until the trigger fires.

11. **Whispering Dead-End Altars**
    * **Behaviour:** Dead ends hold a small stone pedestal with a flickering candle. Blowing it out (interacting) permanently removes one trap from the maze, *but* immediately teleports "Her" two corridors closer to your current position.
    * **Cheap Three.js Implementation:** Reuse one shared `CylinderGeometry` for all candles; animate flame scale via vertex shader or simple `scale.y` sine wave.

12. **Dynamic Fog Color Shift by Sanity/Proximity**
    * **Behaviour:** As "Her" gets within `12m`, the `FogExp2` subtly shifts from cold slate (`#0a0c10`) to dried arterial crimson (`#1a0508`), and the lantern light gains a subtle `12Hz` flicker.
    * **Cheap Three.js Implementation:** `scene.fog.color.lerpColors(baseColor, dangerColor, proximityFactor)`—zero performance overhead.

---

## 3. 2D Rendering Techniques (Richer Canvas 2D)

*Technical Constraint: 32px tile grid, 544px vertical resolution, 60fps in plain JS Canvas 2D.*

1. **2D Raycast / Polygon Cone Lighting (Lantern & Exit Glow)**
   * **How it works:** Render the level geometry onto the main canvas. On a secondary offscreen `<canvas>` (`lightCanvas`), fill with dark ambient tint (`rgba(6, 4, 10, 0.82)`). Use `globalCompositeOperation = 'destination-out'` to punch radial gradient holes around the player, souls, and exits. Draw `lightCanvas` over the main canvas.
   * **Code Concept:**
     ```javascript
     lightCtx.fillStyle = realmAmbientDarkness;
     lightCtx.fillRect(0, 0, w, h);
     lightCtx.globalCompositeOperation = 'destination-out';
     const grad = lightCtx.createRadialGradient(px, py, 8, px, py, 140);
     grad.addColorStop(0, 'rgba(0,0,0,1)');
     grad.addColorStop(1, 'rgba(0,0,0,0)');
     lightCtx.fillStyle = grad;
     lightCtx.beginPath(); lightCtx.arc(px, py, 140, 0, Math.PI * 2); lightCtx.fill();
     ```

2. **2.5D Extruded Platform Bevels (Fake Perspective Depth)**
   * **How it works:** Calculate the vector from the screen center `(cx, cy)` to each platform's corners. Draw a dark polygon connecting the platform's outer edges toward the screen center by `6px–10px` before drawing the platform face.
   * **Code Concept:** As the camera moves horizontally, platforms subtly reveal their top/bottom/side thickness, giving flat blocks heavy architectural depth without 3D math.

3. **Procedural Gothic Architecture Stamping (Offscreen Tile Cache)**
   * **How it works:** On level load, pre-render 4–5 variations of `32x32` stone block interiors onto an offscreen sprite sheet canvas using hairline cracks, diagonal cross-hatching, and subtle noise (`ctx.fillRect` 1x1 pixels at 5% alpha). Stamp them with `drawImage()` instead of drawing flat black rectangles.
   * **Result:** Rich, engraved obsidian/stone texture at zero runtime CPU cost.

4. **Atmospheric Depth Fog Bands Between Parallax Layers**
   * **How it works:** Between Parallax Layer 1 (distant cathedrals), Parallax Layer 2 (dead trees/chains), and the Foreground, draw a full-width linear gradient strip (`y = 300` to `544`) using the realm's secondary highlight color at `0.12` alpha.
   * **Result:** Separates silhouettes cleanly so foreground hazards never blend into background spires.

5. **Verlet-Simulated Hanging Chains & Cobwebs**
   * **How it works:** Attach 6–10 point-mass nodes (`x, y, oldX, oldY`) to ceiling tiles. When the player passes through a chain's bounding box, apply `node.x += player.vx * 0.35`. Render as alternating thin vertical/horizontal capsule strokes.
   * **Result:** Interactive environmental physics that react to movement and explosions.

6. **Dynamic Ground Rim-Light Bleeding**
   * **How it works:** Normally platforms have a thin `2px` colored top edge. When the player walks on a tile, boost that specific `32px` segment's top-edge glow (`shadowBlur = 10`, brighter tint) and decay it over `0.4s` after they step off.
   * **Result:** Leaves a ghostly glowing footprint trail that helps players track where they've already stepped (especially useful on invisible/fake platforms).

7. **Subtle CRT / Film Grain Overlay via Pattern**
   * **How it works:** Generate a `128x128` offscreen canvas filled with monochrome random noise pixels at `alpha = 0.035`. Create a `CanvasPattern` once at startup. Each frame, translate the context by a random `(ox, oy)` offset and fill the screen with the pattern.
   * **Result:** Eliminates flat digital banding on gradient skies and gives an analog 16mm horror film texture in a single `fillRect` call.

8. **Water / Blood Surface Reflection (For "The Drowned" & "Way Up")**
   * **How it works:** Below the rising blood/water line (`y = fluidY`), capture a slice of the canvas above `fluidY` using `ctx.drawImage(canvas, 0, fluidY - sliceH, w, sliceH, 0, fluidY, w, sliceH)` with `ctx.scale(1, -1)` and a horizontal sine-wave strip offset (`4px` strips shifted by `Math.sin(y * 0.1 + time) * 3`), tinted crimson/teal.

---

## 4. 12 Original Troll Traps (Unpredictable, Yet Fair)

| # | Trap Name | Behavior | Subtle Tell / Warning | Counterplay |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **The Widow's Veiled Floor** | Looks like solid stone, but has zero collision—*only while you are looking at it*. If you jump and turn your back mid-air, it solidifies. | Faint eye-shaped filigree etched into the platform's top edge. | Jump past it, turn around mid-air so your back faces the platform, and land safely. |
| **2** | **Narcissist's Mirror** | A vertical pane of dark glass. Crossing it spawns an inverted shadow clone that mimics your inputs in reverse and kills on touch. | Your character's reflection inside the glass lags by 3 frames. | Jump *over* the mirror frame, or bait the clone into walking onto spikes before passing. |
| **3** | **The Gallows Bell** | Hanging iron bell. Making loud inputs (sprinting, double-jumping, or landing hard) underneath it makes it ring, dropping a guillotine blade. | Dust motes vibrate softly directly beneath the bell's clapper. | Walk slowly (tap movement) or crouch-creep beneath it without jumping. |
| **4** | **Judas Soul** | Looks like a standard collectible Soul diamond. When collected, it curses you: your jump height increases by 200% for 5 seconds, launching you into ceiling spikes. | Its inner diamond pulses counter-clockwise instead of clockwise, and it lacks an ambient hum. | Avoid collecting it, or use its hyper-jump intentionally to bypass a high wall. |
| **5** | **Hemophilia Blocks** | Solid platforms that visibly bleed when stepped on. After `0.8s` of contact, they dissolve into a puddle—which then reforms as a *spike bed* `1.2s` later. | Crimson droplets drip slowly from the underside of the block. | Keep moving; never double-back onto a block you touched 2 seconds ago. |
| **6** | **The Poltergeist Signpost** | An ornate gothic arrow pointing toward safety. As soon as you pass it, the signpost physically rotates `180°` and fires a high-speed iron bolt in the direction it now points. | The arrow's tip is sharp like a broadhead, and its post has a visible gear hinge. | Pass it, immediately jump or crouch out of its horizontal plane as it rotates. |
| **7** | **Gravity Pendulum Tile** | A floor tile inlaid with a brass astrolabe. Stepping on it doesn't flip gravity—it rotates gravity `90°` sideways for `1.5s`, slamming you toward the nearest wall. | Embers near this tile drift horizontally instead of upward. | Jump onto it while holding the opposite horizontal key to counterbalance the pull. |
| **8** | **The Mimic Spike** | A row of 4 spikes where 3 are harmless painted cardboard cutouts and 1 is real steel—until you jump over them, at which point the real spike slides to your landing spot. | The real spike has a tiny `2px` bright white specular glint on its tip; the fakes are dull matte gray. | Jump *straight up* in place to bait the real spike into sliding away, then cross. |
| **9** | **Confessional Door** | A secondary door marked with a glowing cross. Entering it doesn't finish the level—it locks you in a dark box for `3s` while the Narrator mocks you, then spits you out at high velocity. | The door's keyhole is upside down. | Ignore it completely, or enter intentionally to use the exit launch velocity to clear a massive gap. |
| **10** | **Cursed Checkpoint Brazier** | Lights up warmly when passed. However, if you die and respawn at it, the brazier immediately explodes into radial shrapnel `0.5s` after you materialize. | Thick black smoke curls downward instead of rising from the brazier. | Hold left or right *before* the respawn animation finishes so you sprint out of the blast radius instantly. |
| **11** | **The Puppeteer's Strings** | Thin vertical silver threads hanging from the ceiling. Touching one doesn't hurt you, but for `3s` your horizontal movement is controlled by a sine-wave sway (you can only control jump). | A faint metallic harp plucks when you approach within `64px`. | Time your jumps at the apex of the involuntary sway to reach the next ledge. |
| **12** | **False Floor-Ceiling Swap** | Halfway across a long bridge, the camera violently flips `180°` visually (`ctx.scale(1, -1)`), *without* actually flipping physics—tricking your brain into pressing wrong directions. | A brief horizontal static tear across the middle of the screen before entry. | Trust your muscle memory, not your eyes—keep holding the same controls until you cross. |

---

## 5. 5 New Game Modes

### 1. **The Procession (3D — First-Person Stealth/Paranoia)**
* **Core Loop:** You are trapped in a pitch-black cathedral nave during a ghostly funeral procession. Tall, faceless mourners holding candles walk slowly down the aisle. You must reach the altar at the far end by blending into the line—matching their exact walking speed and stopping when they stop. Step out of line or shine your lantern on a mourner's face, and the entire procession snaps their heads toward you and sprints.
* **Why it's fun:** Tension comes from forced slowness and rhythm rather than frantic platforming, reusing the Labyrinth's Three.js assets and instanced figures.

### 2. **The Bellfry (3D — Vertical Spiral Ascent)**
* **Core Loop:** A 3D first-person climb up a narrow, crumbling spiral staircase inside a clocktower. Giant swinging brass pendulums slice through the tower at rhythmic intervals, gargoyles lean in from the stone windows to blow out your lantern, and a massive iron bell periodically tolls—shaking the camera and crumbling the stairs below you.
* **Why it's fun:** Combines the vertical panic of *Way Up* with 3D spatial depth perception and terrifying vertigo when looking down the central shaft.

### 3. **Danse Macabre (2D — Rhythm-Locked Troll Platformer)**
* **Core Loop:** The level's traps—pop-up spikes, vanishing floors, laser beams, and gravity flips—are strictly synchronized to a synthesized gothic harpsichord & heartbeat track (`110 BPM`). Every 4th beat ("the drop"), the Narrator laughs and the room's layout shifts in time with the music.
* **Why it's fun:** Turns unfair troll mechanics into an exhilarating, learnable musical flow state where the soundtrack itself is your primary warning tell.

### 4. **The Confessor (2D — Asymmetric Boss Gauntlet)**
* **Core Loop:** Instead of traversing a level, you are locked in a single cathedral arena against a towering silhouette boss ("The Archbishop" or "The Iron Maiden"). The boss doesn't have a health bar—instead, you must bait their attacks (falling chandeliers, sweeping scythes, floor spikes) into destroying three cursed seals on the arena walls while the boss actively manipulates the UI (covering your character with fake dialog boxes or dragging platforms away with chains).
* **Why it's fun:** Payoff for the Story mode; pits the player directly against the cruel intelligence of the game itself.

### 5. **Panopticon (2D — Dual-Camera Surveillance Mode)**
* **Core Loop:** The screen is split horizontally. The top `70%` is standard gameplay, but completely pitch black except for a tiny `40px` aura around your hero. The bottom `30%` shows a grainy, flickering "security/crystal-ball" feed of the *entire* room from afar—revealing all invisible traps and patrolling ghosts, but updating at only `4 FPS` with static interference.
* **Why it's fun:** Forces split-attention coordination; you must memorize trap positions from the laggy overview and execute blind platforming in the main viewport.

---

## 6. Meta-Progression & Retention (Dark Gothic Theme)

1. **The Book of Sin (Diegetic Achievement Grimoire)**
   * Instead of generic badges, achievements are stamped as blood-wax seals inside a leather-bound grimoire. Include both skill feats (*"Ascetic": Beat a realm without collecting a single Soul*) and humiliating troll deaths (*"Gullible": Die to the same fake exit 5 times in one run*). Unlocking seals unlocks new Narrator voice-line pools and character horns/veils.

2. **Supabase "Gallows Leaderboard" & Ghost Replays**
   * Store top runs in Supabase (`level_id`, `time_ms`, `deaths`, `input_seed`, `compressed_positions`). When playing any level, optionally race against the translucent, ash-gray silhouette of the #1 global player—or watch them fall brutally into a trap right ahead of you, turning the leaderboard into organic warning signs.

3. **Weekly "Penance" Mutators (Seeded Community Challenge)**
   * Alongside the Daily Curse, offer a weekly seeded 5-level gauntlet with 3 stacked modifiers (e.g., *Permadeath + Permanent Darkness + 1.5x Speed*). Completing it awards a permanent "Crown of Thorns" cosmetic border around your player profile in Supabase.

4. **Soul-For-Hint Economy ("Blood Offerings")**
   * Players accumulate Souls across runs. Instead of buying power-ups, they can spend Souls at a level's start to bribe the Narrator: *"Pay 50 Souls to reveal all fake floors for 1 attempt"*—with a 15% chance she pockets your Souls, laughs, and reveals *fake* safe spots instead (which itself unlocks a hidden achievement).

5. **Procedural "Epitaph Cards" (Shareable Death Postmortems)**
   * Upon finishing a brutal session or Daily Curse, generate a high-contrast gothic tarot/epitaph image directly from Canvas (`canvas.toDataURL()`) displaying the player's custom silhouette, total deaths, cause of most deaths (e.g., *"Betrayed by the Floor 42 times"*), and a personalized insult from the Narrator, ready for one-click download/sharing.

6. **Unlockable "Heretic Palettes" & Rim-Light Effects**
   * Reward mastery (e.g., S-ranking realms or surviving 5 minutes in Endless Labyrinth) with prestige visual overrides: *Porcelain Crack* (hero has glowing fracture lines), *Weeping Blood* (hero drips persistent crimson pixels onto platforms), and *Inverted Negative* (blinding bone-white sky with pitch-black foregrounds).