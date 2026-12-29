# Parahuma — Design Plan

## Core Pillars
* **Top-down dark-cartoon pixel roguelike** — theatrical gothic comedy (*Disgaea* charm, zero grimdark edge), built to iterate forever without hitting a gimmick wall.
* **One protagonist, multiple chaotic personas** — shifting personalities cancels recovery frames, snaps coat/aura/silhouette/portrait, and shares a single **4-Pip Energy Pool (`0–100`)**.
* **Systemic physical combos over invisible debuffs** — personas leave live objects in the arena (`SLUG`, `BLADE`, `TRAP`, `FORCE`) that other personas physically punch, slice, impale, wear, or detonate.
* **Timing Counter as energy fuel, not a crutch** — tight `0.22s` parry window (`0.36s` whiff penalty) works against both melee strikes and projectiles, awarding **`+1 Energy Pip` (`+25`)**.
* **Crisp, grounded numbers** — hits sit cleanly in the `3–40` range where every `+2` or synergy burst feels tangible.
* **Handcrafted thematic rooms** — tight bespoke arenas instead of open world sprawl.
* **Windows & Android ready** — keyboard/mouse first-class with responsive virtual stick + touch buttons on mobile.

---

## Persona Design Philosophy
Every persona must feel **cool, chaotic, and against the grain** — never a generic "sword guy / gun guy / punch guy" — while still keeping a clear mechanical identity that combos with the rest of the cast. All persona configs live data-driven in `src/game/personas.js` so Persona #4+ (e.g., Plague Bell-Ringer, Moth-Pyromancer) drop in without rewriting engine code.

### 1. **SNIP** — *The Couturier* (`#ff3d9a` · Crimson / Parchment)
* **Vibe:** Manic underworld tailor wielding floating glass shear-blades & cursed silk thread.
* **Primary (`Shear Slash`):** 3-hit curved blade string (`5 → 5 → 8`, finisher adds bleed). Slices through bullets (yours or enemy) into bleed shrapnel cones. Slashing thrown, pinned, or stunned enemies triggers **`CARVE! 14!`** (`+15` Energy + spawns a fresh Pin-Needle behind them).
* **Spell 1 (`Pin Cushion`, 1 Pip):** Fires 3 hovering spinning needle-blades (`BLADE`) that pin into space for `4.5s`.
* **Spell 2 (`Cross-Stitch`, 2 Pips):** Blink-slash through enemies leaving 2 Pin-Needles and slicing all bullets in range.
* **Dash (`Silk Blink`):** High-speed `265 px/s` pass-through slice (`3` dmg + bleed); dashing through a Pin-Needle triggers **Thread-Zip** (`+1` dash charge).

### 2. **RIG** — *The Croupier* (`#5ee0a8` · Ectoplasm Mint / Tarnished Brass)
* **Vibe:** Crooked poltergeist casino dealer who cheats at physics with suspended hex-bullets, razor cards, and poker-chip mines.
* **Primary (`Hanging Slug`):** Close-range razor card flick (`4`) + cursed bullets that zip out (`190 px/s`), brake to a menacing hover (`1.65s`, prime combo ammo), then accelerate (`240 px/s`).
* **Spell 1 (`House Chips`, 1 Pip):** Tosses 2 floor **Chip-Mines** (`TRAP`).
* **Spell 2 (`Full House`, 2 Pips):** Fans 4 Hanging Slugs in an arc around the player as an instant combo rack.
* **Dash (`Card-Slide`):** Longer `0.19s` slide that lets you keep firing Hanging Slugs mid-slide; sliding across an armed trap triggers **Mine-Hop** (`+55 px/s` boost).

### 3. **VON** — *The Aristocrat* (`#dfa43a` · Royal Plum / Haunted Brass-Iron)
* **Vibe:** Smug demon noble with hands tucked casually in pockets while two giant disembodied brass-iron gauntlets do brutal wrecking-ball violence.
* **Primary (`Haunted Fist`):** 2-hit heavy floating-gauntlet haymakers (`8 → 11` + `FORCE` knockback). Heavy hit triggers **Crimson Shatter** against bleed stacks / Blade-Mantle.
* **Spell 1 (`Clap & Crush`, 1 Pip):** Pulls enemies & mines inward (`7` dmg + Shatter), Hyper-Boosts all Slugs, and Impales all Pin-Needles in the cone.
* **Spell 2 (`Bouncer's Toss`, 2 Pips):** Grabs nearest enemy or Chip-Mine and hurls them like a bowling ball (`280 px/s`).
* **Dash (`Brimstone Rush`):** Live front `FORCE` shoulder-ram (`6` dmg + `175 px/s` knockback) that boosts Slugs & Impales Needles on contact.

---

## 4-Tag Systemic Physics Rules (`src/game/interactions.js`)

| Tag Combo | Result |
| --- | --- |
| `FORCE` → `SLUG` | **Hyper-Boost:** Redirects any bullet at `420 px/s` piercing `16!` rail-slug (detonates traps & explodes on walls). |
| `FORCE` → `BLADE` (Pin) | **Impale Harpoon:** Launches hovering needle at `460 px/s` (`15!` pierce, **Wall-Pins** enemies for `1.35s` with crimson threads). |
| `BLADE` → `SLUG` | **Multi-Slice Spray:** Splits bullet into a `3`-pellet bleed fan (`5` pellets on 2nd slice; depth capped at `2`). |
| `SLUG` + `PRISM` (**RIG**) | **Trick-Pin Bank-Shot:** Shifting to **RIG** turns Pin-Needles into linked ricochet prisms (`2` charges each). Shooting a prism chains across up to 2 more prisms and snaps into the nearest **Chip-Mine** (`BANK-BOOM!`) or enemy (`12!/16!/20!` + `+10` Energy). |
| `TRAP` + (`FORCE` / `Boosted SLUG` / `Lance` / `Flying Enemy`) | **Overcharged Detonation:** `18!` AoE (`r=36`), strong knockback, `0.06s` chain-detonates adjacent traps. |
| Shift to **VON** w/ active `BLADE` needles | **Blade-Mantle (VON-only):** Orbiting spinning knives wrap **VON** (`4.5s`), blade-clamp his fists (`+4px` arc, `+2` bleed), and shred `1` weak enemy bullet each. |
| **VON** Heavy / Clap vs Bleed or Mantle | **Crimson Shatter:** Consumes bleed stacks + mantle resonance for up to `+18` burst damage. |
| **SNIP** Slash vs Thrown / Pinned / Stunned | **Carve:** `14!` crit, `+15` Energy, drops a fresh spinning Pin-Needle behind the target. |
| **Timing Counter** (`Shift` / `F`) | Tight `0.22s` active parry (`0.36s` whiff) vs melee or bullets; negates damage, staggers/reflects, **`+25` Energy (`+1 Pip`)**. |

---

## Fluid Movement Tech
* **Weighted Locomotion + Dash Momentum Carry:** Smooth accel/decel (`18`/`14`), `65%` dash momentum carries into a `0.14s` glide window (`+2` dmg **Dash-Strike**).
* **Rhythmic Chain-Dash:** Pressing `Space` cleanly inside the `0.14s` glide window fires `1` free faster Chain-Dash (`+10%` speed, ascending audio pitch).
* **Wall-Kick / Pillar-Bounce:** Dashing into outer walls or brass pillars reflects cleanly with `35%` steering blend toward move/aim and refunds dash recharge.
* **Persona Shift-Step:** Shifting cancels recovery with a directional `+135 px/s` snap-step, outgoing ghost afterimage, and `0.13s` i-frames.

---

## Milestone Roadmap
- [x] **Phase 0 — Barebones Engine & Physics:** Fixed-step `1/60` physics, wall-splats, bowling collisions, swept projectiles, `0.12s` input buffering, 4-tag interactions, Sandbox & Combat modes, `F3` Debug Overlay, Touch UI, GitHub Pages deploy.
- [ ] **Phase 1 — Game Feel & Movement Tuning:** Playtest tuning on dash windows, enemy telegraphs, knockback readability, mobile thumbstick comfort, and adding a quick **RIG ↔ SNIP/VON** combo dummy layout preset.
- [ ] **Phase 2 — Handcrafted Rooms & Roguelike Loop:** Multi-room themed floor sequence (door transitions, room waves, *Cross-Talk* build relics that bend physics tags, e.g. *"Wall-Splats drop a Pin-Needle"*, *"Boosted Slugs split into 2 mini-slugs on impact"*).
- [ ] **Phase 3 — Multi-Frame Pixel Art & Bosses:** Dedicated walk/idle/windup/attack sprite frames, expressive shifting portraits, animated death pops, and 1 handcrafted mini-boss built around Counter + physical tag interactions.
- [ ] **Phase 4 — Audio, Polish & Packaging:** Expanded SFX/foley, subtle dark-cartoon synth loop, persistent best run stats, and optional native wrapper (Tauri/Capacitor or Godot 4 port) once the loop locks in.
