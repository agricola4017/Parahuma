# Parahuma

Barebones modular physics and game engine for **Parahuma** — a top-down dark-cartoon pixel roguelike (**Disgaea Velvet × Ink & Brimstone**) where one protagonist shifts between chaotic split personalities (**SNIP**, **RIG**, **VON**) sharing a single Energy pool and triggering physical cross-persona combos.

## Run Locally (Windows & Android LAN)

Requires only Python 3 (zero Node/bundler dependencies):

```powershell
python serve.py
```

Open the printed `http://localhost:8000` URL on Windows, or the local LAN URL on an Android phone on the same Wi-Fi (touch controls auto-enable on touchscreens or via **Touch UI**).

## Architecture

```
src/
  engine/
    math.js          # Pure vector/angle/geometry helpers
    input.js         # Keyboard, mouse, touch stick & 0.12s input buffering
    physics.js       # Fixed-timestep bodies, Circle-AABB wall-splats, bowling collisions, swept projectiles
    juice.js         # Hitstop, screen shake, particles, afterimages, floating text, slash arcs
    audio.js         # Zero-dependency Web Audio synth cues
  game/
    world.js         # Handcrafted Velvet x Brimstone chamber geometry
    personas.js      # Data-driven definitions for SNIP, RIG, VON
    entities.js      # Entity factory helpers (enemies, dummies, slugs, needles, traps)
    interactions.js  # 4-tag systemic physics rules (SLUG / BLADE / TRAP / FORCE)
    simulation.js    # Fixed-timestep simulation loop, Sandbox & Combat modes, Counter system
  render/
    palette.js       # Disgaea Velvet x Ink & Brimstone color sheet
    pixels.js        # Integer-snapped Bresenham lines, ellipses, 4x4 Bayer dither, 3x5 bitmap font
    sprites.js       # Procedural ~24x30 pixel sprites + 1px ink outline pass + 24x24 HUD portraits
    renderer.js      # Arena, lighting, entity draw pass, HUD, F3 physics debug overlay
  main.js            # Bootstraps canvas, UI controls, fixed-timestep RAF loop
```

## 4-Tag Systemic Physics Rules

| Interaction | Effect |
| --- | --- |
| `FORCE` → `SLUG` | **Hyper-Boost:** Redirects any bullet at `420 px/s` piercing `16!` rail-slug (detonates traps & walls) |
| `BLADE` → `SLUG` | **Multi-Slice Spray:** Splits bullet into a `3`-pellet bleed fan (`5` pellets on 2nd slice; capped) |
| `FORCE` / `Boosted SLUG` / `Flying Enemy` → `TRAP` | **Overcharged Detonation:** `18!` AoE blast, strong knockback, `0.06s` chain-detonates adjacent traps |
| Shift with active `BLADE` needles | **Blade-Mantle:** Orbiting needles wrap the active persona (`4.5s`), `+2` bleed on melee & shred 1 weak bullet each |
| **Timing Counter** (`Shift`/`F`) | Tight `0.22s` parry vs melee or bullets (`0.36s` whiff). Negates hit, staggers/reflects, `+1 Energy Pip` |

## Controls

| Action | Windows | Touch |
| --- | --- | --- |
| Move | `WASD` / Arrows | Left stick |
| Primary Attack | `LMB` / `J` | `ATK` |
| Spell 1 (`1 Pip`) | `RMB` / `K` | `SP1` |
| Spell 2 (`2 Pips`) | `E` / `L` | `SP2` |
| Timing Counter | `Shift` / `F` | `CTR` |
| Dash | `Space` | `DSH` |
| Shift Persona | `Q` / `Tab` / `1-3` / Wheel | `SHFT` |
| Sandbox / Combat | `M` or top button | Top button |
| Physics Debug | `F3` or top button | Top button |
| Reset | `R` or top button | Top button |
