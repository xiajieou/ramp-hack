# PRD — AURA FARM 9000: TOTAL SKIBIDI OVERDRIVE

> Farm aura. Dodge the tax. Outlive Ohio. Three minutes of weaponized brainrot at a locked 60fps.

**Deliverable:** one self-contained `index.html` (three.js via CDN importmap, zero asset files, all sound WebAudio-synthesized).
**Provenance:** synthesized from a 4-pitch design panel (`YEETAMARI`, `AURA FARM 9000`, `CLICKAGEDDON`, `GRAVITY IS A SUGGESTION`) scored by two judges; AURA FARM 9000 won on fun-per-risk, with the best ideas from the losing pitches grafted in.

---

## 1. High concept

You are a lone sigma — a white icosahedron wrapped in counter-rotating wireframe shells — on a pulsing neon disc floating in a black void. Hundreds of rainbow skibidi-heads spiral in to fanum-tax your existence. Your RIZZ BEAM auto-fires wherever the mouse points; you glide with WASD, dash through the swarm with i-frames, vacuum up glowing aura orbs, and chain combo multipliers while an unhinged announcer slams "W DETECTED" banners across the screen. Every ~25 seconds a chaos event rewrites the arena. Every 60 seconds an OHIO FINAL BOSS crashes down and the arena steps inward. Death is the ending; the report card is the reward; RUN IT BACK is one click.

**Run length:** 3–5 minutes. **Genre:** Vampire Survivors compressed into an espresso shot, skinned in terminal brainrot.

## 2. Design pillars

1. **The screen never stops popping.** Something explodes, flashes, tweens, or screams at least once per second from 0:00.
2. **Juice is load-bearing.** Every feedback (hitstop, pitch ladder, screenshake) also communicates game state.
3. **Chaos amplifies flow, never interrupts it.** Events make the power fantasy louder; no control inversion, no fog, no unreadable states.
4. **Zero assets, zero waiting.** One HTML file, procedural everything, playing within 2 seconds of page load.

## 3. Controls

| Input | Action |
|---|---|
| WASD / arrows | Glide across the neon disc (fast accel, exponential damping) |
| Mouse | Aim. Cursor replaced by glowing crosshair that spins faster + trails ghosts as combo rises |
| Space / LMB | DASH: speed burst, 0.4s i-frames, fire trail, ~1.2s cooldown shown as a ring on the crosshair |
| (automatic) | RIZZ BEAM auto-fires ~8 shots/s at the crosshair, pierces 3 |
| 1/2/3 or click | Pick level-up card |
| V | Toggle robot announcer voice (speechSynthesis) |
| F | Reduced-flash mode |
| M | Mute |

Boot flow: black screen → one giant pulsing **"CLICK TO ENTER OHIO 🗿"** button (unlocks AudioContext) → run starts instantly. No menus, ever.

## 4. Core loop (the 10 seconds)

**Shoot → scoop → dash → combo → boom → repeat faster.**

1. Beam shreds the swarm; every kill = vine boom + particle burst + floor ripple + aura orbs.
2. Orbs magnetize to the player; each pickup steps up a pentatonic note ladder.
3. Every 10 orbs banked bumps combo tier: **x1 BETA → x2 SIGMA → x4 OHIO FINAL BOSS → x8 LOBOTOMY CORE** (bar drains without pickups; tier-up = airhorn + emoji confetti cannons 💀🗿🔥💯).
4. Getting hit: combo bar **SHATTERS**, multiplier resets, orbs scatter, "L + RATIO" slams in, audio ducks.
5. Every 12–18s a golden **GYATT ORB** spawns at the edge with a despawn timer — grab it for a screen-clearing nuke (reverse swell → silence → biggest boom; enemies launch as tumbling fake-ragdolls into skull emojis, all scored at multiplier).
6. Dash kills yeet enemies away as tumbling ragdolls (velocity + spin only, no physics solver).

## 5. Player growth (upgrade cards)

On level-up (aura 500, then ×1.6 per level): slow-mo to 0.3x, three cards float up, pick one:
**RIZZ OVERFLOW** (fire rate +25%) · **DRIP PIERCE** (+2 pierce) · **SIGMA SHARDS** (+3 orbiting melee tetrahedra, max 9 — each shard has a ~0.5s per-kill cooldown and visibly dims while recharging, so a dense swarm can push through the gaps; shards help, they don't make you invincible) · **ZOOMIES** (dash cd −30%) · **W MAGNET** (magnet +50%) · **FANUM INSURANCE** (less orb/aura loss) · **AURA DIVIDEND** (+10%/min passive interest, "INTEREST PAID 💰").

## 6. Scoring & economy

- Orb value: 15 aura × combo tier × streak bonus × global inflation (+50%/min survived) — late numbers get satisfyingly stupid.
- **MEWING STREAK:** visible no-damage timer; at 30s a "MOGGING" badge appears and orbs are worth 2x until hit.
- **AURA HUD:** styled like a phone banking app — "AURA BALANCE: 69,420 σ" — digits roll like a slot machine.
- **Colliding popups:** floating "+15 AURA" texts physically shove each other when dense.
- **FANUM TAX GOBLIN:** zigzagging thief steals aura and sprints for the edge; kill it in time for a doubled **TAX REFUND 💰**.
- **Rare spawn (~1%):** fedora-wearing enemy worth 10x — "RARE SPAWN. ACTUAL RIZZLER."

## 7. Enemies

| Enemy | Build | Behavior |
|---|---|---|
| Skibidi-head (swarm bulk) | InstancedMesh head + toilet-rim torus, per-instance rainbow hue cycling | Spirals inward in sine conga lines; contact damage |
| Fanum Tax Goblin | Green box-stack | Zigzags in, steals aura, flees to edge |
| TNT Crate (neutral) | Pulsing red box | Any kill nearby lights a short fuse → area blast that chains to neighbors |
| OHIO FINAL BOSS (rotating roster) | Every ~minute one of three crashes down, scaling up each cycle | **MOAI ("HE'S HIM.")**: jump-slam shockwaves, meteor calls from boss #2 on. **SKIBIDI TOILET PRIME 🚽**: spin-flush suction that drags the player in, then a slam + 8 summoned minions ("SKIBIDI REINFORCEMENTS"); drops golden loot-meteors on death. **THE RIZZLER 🎩**: sweeping rizz laser (dash through with i-frames — it vaporizes skibidis too) alternating with a telegraphed shoulder-charge lunge |

Enemy cap ramps ~100 → 320+. Circle-vs-circle collision, pooled everything, zero hot-loop allocation.

## 8. Chaos event deck (every 20–30s, never repeating the last two)

1. **GRIMACE RAIN** — purple meteors with telegraph rings; impacts damage enemies too.
2. **SKIBIDI STORM** — golden toilet-meteors rain loot orbs. Pure loot weather.
3. **FANUM TAX SWARM** — 5 goblins at once; refunds stack.
4. **SKIBIDI ECLIPSE** — negative-strobe sky (clamped in reduced-flash), spawn rate ×3, slight slow-mo.
5. **DOUBLE AURA RUSH** — 10s of 2x orbs, screen tints gold.
6. **RIZZ CHECK** — survive 10s untouched for +1000 × tier.
7. **GRAVITY FLIP** — enemies/orbs float up 5s, then one synchronized apocalyptic crash-down + stun.
8. **JUMPSCARE MOAI (rare)** — a giant 🗿 fills the sky for 1 second; aim at it for +5000 × tier and "STONE COLD", or get mocked.
9. **LOW TAPER FADE 💈** — a laser sweeps the arena from the center for 6s; dash through with i-frames. It vaporizes enemies caught in it, so riding its edge farms free aura.
10. **GIGA COMET 💫** — a huge golden comet screams down, nukes everything near the impact, and leaves a glowing **AURA CRATER** for 6s — stand inside to fountain gold orbs while the swarm converges on you.
11. **PIÑATA SKIBIDI 🪅** — a rainbow piñata waddles in for 12s; every hit knocks an orb loose, and cracking it (14 hits) erupts an orb fountain + golden loot-meteors. Ignore it and it leaves. Awkward.
12. **SUPPLY DROP 📦** — three care packages float down at telegraphed spots. Walk into one for: an orb burst, +25 HP ("HEALTH BAR REFILLED (REAL)"), 8s double fire rate ("GUN GOES BRRRR 🔫"), or 8s near-zero dash cooldown ("UNLIMITED ZOOMIES 💨"). Active buffs show under the DOOM CLOCK.
13. **METEOR MADNESS ☄️** — mixed purple/golden meteor hail everywhere. Dodge the purple, chase the gold.

**Ambient loot weather:** outside events, a single golden aura-meteor falls every ~16–26s so the sky is never boring.

**Stretch (post-MVP):** SKIBIDI DECREE color-swap rule card.

## 9. Escalation (the DOOM CLOCK)

Spawn interval shrinks 3s → 0.6s over 4 minutes; enemy speed ×1.04 per 10s; wave size grows.

| Time | Beat |
|---|---|
| 0:00–1:00 | Learn the loop in 10 seconds. First event ~0:25. First GYATT ~0:15. |
| 1:00 | **OHIO FINAL BOSS #1** + arena shrinks 10% — "THE OHIO IS CLOSING IN." |
| 2:00 | Boss #2 (+meteor call) + shrink. |
| 3:00 | Boss #3 + shrink. Event cadence tightens. |
| 4:00 | **"MAXIMUM BRAINROT ACHIEVED"** — BPM +20, rainbow floor strobe, spawn cap up. Unwinnable score-attack sandstorm until death. |

## 10. Brainrot flavor

Banners: "W DETECTED", "GIGA W", "NAH BRO IS FARMING AURA 💀", "L + RATIO + YOU FELL OFF", "SKILL ISSUE?", "THE OHIO IS CLOSING IN", "AIN'T NO WAY ⚠️ HIM DETECTED ⚠️", "RARE SPAWN. ACTUAL RIZZLER.", "STONE COLD", "TAX REFUND 💰", "MAXIMUM BRAINROT ACHIEVED".
Floating text pool: "+N AURA", "no cap", "fr fr", "gyatt", "W", "EMOTIONAL DAMAGE", "MOGGING", 💀.
**Idle taunt:** stand still 5s → screen dims, "CHAT IS THIS REAL?".
**Death:** sim freeze → white camera flash → viewfinder corners → shutter click → **"CAUGHT IN 4K 📸"** → report card: aura farmed, fanum taxes paid, refunds, bosses clapped, longest mew, moais disrespected, and a rubber-stamped grade (F "GO TOUCH GRASS" → S+ "ABSOLUTE CINEMA 🎬"). One giant **"RUN IT BACK?"** button, instant restart.

## 11. Visual style

- Black void + fog; **zero lights, zero shadows, zero postprocessing** — MeshBasicMaterial + AdditiveBlending everywhere; overlap on black IS the bloom.
- Per-instance rainbow hue cycling on the swarm; pulsing neon grid floor keyed to the beat; ripple rings from every kill.
- Chase cam with springy follow, FOV punch on dash, decaying screenshake (never fully at rest).
- Chromatic-aberration and gold-tint via cheap fullscreen overlay divs; eclipse via CSS invert on the canvas.

## 12. Juice checklist (all mandatory)

Screenshake tiers · hitstop (every ~10th kill, GYATT grab, boss kill) · pentatonic pickup ladder · vine boom on every kill (pitch drops as combo rises) · pooled additive particle bursts · floor ripples · dash fire-trail + FOV punch · spring-wobble combo bar that shatters on break · slot-machine aura counter · colliding popups · ghost crosshair · fake ragdolls · level-up slow-mo.

## 13. Sound (100% WebAudio synthesis, one master compressor)

Vine boom (pitch drops per tier) · pentatonic pickup blips · dash whoosh · W/L stingers · 128-BPM beat scheduler (kick/hat/bass, +4 BPM per minute) · boss alarm heartbeat · GYATT reverse-swell → silence → mega-boom → arpeggio · hit "bruh" + 6dB duck · airhorn · camera shutter · record scratch · optional speechSynthesis robot announcer (V).

## 14. Tech plan

- One HTML file (~2,000 lines), importmap pins `three@0.160` from jsdelivr, one inline module script.
- Draw calls ≤ ~30: one InstancedMesh per archetype, one pooled `THREE.Points` (≈6,000 verts) for ALL particles, HTML/CSS overlay (transform/opacity only) for all UI text.
- Pooling everywhere; no allocation in the hot loop. Hitstop/slow-mo = one global timescale on the update.
- Audio = oscillators + pre-generated noise buffers + biquads + one `DynamicsCompressorNode`, built on first click.
- Risk fallback: drop enemy cap and particle budget — nothing essential is lost.

## 15. Success criteria

1. Loads to playable in <2s from a static file server; no console errors.
2. Holds ~60fps with a full swarm on a normal laptop.
3. A first-time player understands the loop within 10 seconds, dies within ~4 minutes, and clicks RUN IT BACK.
4. The screen is never visually quiet; every input and score change has audible + visible feedback.
