# Parahuma

Barebones modular physics and game engine for **Parahuma** — a top-down dark-cartoon pixel roguelike (**Disgaea Velvet × Ink & Brimstone**) where one protagonist shifts between chaotic split personalities (**SNIP**, **RIG**, **VON**) sharing a single Energy pool and triggering physical cross-persona combos.

## Play Online (GitHub Pages)

* **Live URL:** https://agricola4017.github.io/Parahuma/
* Deploys automatically from `main` via [pages.yml](.github/workflows/pages.yml). One-time setup on GitHub: open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

## Docs & Art Direction

* [Design Plan & Roadmap](docs/DESIGN.md) — Core pillars, **SNIP / RIG / VON** kits, 4-tag systemic combo rules, fluid movement tech, and phased roadmap.
* [Art Direction Guide](docs/ART_DIRECTION.md) — **Disgaea Velvet × Ink & Brimstone** palette sheet, lighting/outline/HUD rules, and zero-quota prototyping workflow.
* [Aesthetic Demos Study](docs/art-studies/aesthetic-demos.html) — Programmatic 4-way visual comparison board (*Velvet*, *Neon Noir*, *Ink & Brimstone*, *16-Bit Arcade Pop*).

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
| `FORCE` → `BLADE` (Pin) | **Impale Harpoon:** Launches hovering needle at `460 px/s` (`15!` pierce, **Wall-Pins** enemies for `1.35s`!) |
| `BLADE` → `SLUG` | **Multi-Slice Spray:** Splits bullet into a `3`-pellet bleed fan (`5` pellets on 2nd slice; capped) |
| `SLUG` → `PRISM` (**RIG**) | **Trick-Pin Bank-Shot:** Shifting to **RIG** turns Pin-Needles into linked ricochet prisms (`2` charges). Shooting one chains across prisms into the nearest Chip-Mine (`BANK-BOOM!`) or enemy (`12!/16!/20!` + `+10E`) |
| `TRAP` + (`FORCE` / `Boosted SLUG` / `Lance` / `Flying Enemy`) | **Overcharged Detonation:** `18!` AoE blast, strong knockback, `0.06s` chain-detonates adjacent traps |
| Shift to **VON** w/ active `BLADE` needles | **Blade-Mantle (VON-only):** Orbiting needles wrap **VON** (`4.5s`), blade-clamp fists (`+4px` arc, `+2` bleed), & shred 1 weak bullet each |
| **VON** Heavy / Clap vs Bleed or Mantle | **Crimson Shatter:** Detonates bleed stacks + mantle resonance for up to `+18` burst damage |
| **SNIP** Slash vs Thrown / Pinned / Stunned | **Carve:** `14!` crit, `+15` Energy, drops a fresh spinning Pin-Needle behind the target |
| **Timing Counter** (`Shift`/`F`) | Tight `0.22s` parry vs melee or bullets (`0.36s` whiff). Negates hit, staggers/reflects, `+1 Energy Pip` |

## Movement Tech

* **Smooth Momentum + Dash-Strike:** Weighted acceleration/deceleration, `65%` dash momentum carry into a `0.14s` glide window where attacks get `+2` dmg.
* **Chain-Dash:** Tapping `Space` cleanly inside the `0.14s` glide window triggers **1 free faster rhythmic Chain-Dash** (rising pitch).
* **Wall-Kick / Pillar-Bounce:** Dashing into outer walls or brass pillars reflects cleanly with 35% steering blend toward movement/aim and refunds dash recharge.
* **Persona Shift-Step:** Shifting cancels recovery with a directional `+135 px/s` snap-step, outgoing ghost afterimage, and brief i-frames.
* **Signature Persona Dashes:**
  * **SNIP (*Silk Blink*):** Slices through enemies (`3` dmg + bleed); dashing through a Pin-Needle triggers **Thread-Zip** (`+1` dash charge).
  * **RIG (*Card-Slide*):** Fires Hanging Slugs mid-slide without stopping; crossing an armed trap triggers **Mine-Hop** (`+55 px/s` boost).
  * **VON (*Brimstone Rush*):** Live front `FORCE` rush shoulder-boosts Slugs, Impales Needles, and rams enemies (`6` dmg + knockback).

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
