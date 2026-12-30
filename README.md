# Paraphrenia

Barebones modular physics and game engine for **Paraphrenia** — a top-down dark-cartoon pixel roguelike (**Disgaea Velvet × Ink & Brimstone**) where **The Understudy** shifts between three hijacking theatre departments (**SNIP** Wardrobe, **RIG** Box Office, **VON** Royal Box), sharing cooldown-driven kits, combo-only **Encore**, and **Scene Steal** hijacks.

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
    personas.js      # Data-driven definitions for SNIP, RIG, VON (per-persona CDs + Encore R)
    entities.js      # Entity factories (Ticket-Taker, Heckler, Usher, Prompter, Brute, etc.)
    barks.js         # Multi-persona quotes, Fracture barks, boss break/phase2 cues
    relics.js        # 7-slot levelled relics (Pair, Soloist, Spotlight, Footwork, Bridge), max Lv.2
    run.js           # Act 1 "Opening Night" Playbill Fork, Footwork reward & scene director
    interactions.js  # Systemic combo physics + all 6 relic hooks + Volley Falloff
    boss.js          # Lord Panning, The Critic + generalized elite guard checks
    misscue.js       # Miss Cue, The Stage Manager + Touhou movement Spell Cards
    playwright.js    # The Playwright, final boss (art in render/playwright.js)
    simulation.js    # Fixed-step loop, Miss Cue/Run/Panning/Sandbox/Combat
  render/
    palette.js       # Disgaea Velvet x Ink & Brimstone color sheet
    pixels.js        # Integer-snapped Bresenham lines, ellipses, 4x4 Bayer dither, 3x5 bitmap font
    assets/          # Programmatic pixel art banks (environment, characters, abilities, fracture)
    sprites.js       # Sprite bank wiring + animation frame selection
    renderer.js      # Arena, lighting, glitch transitions, bark banner, spell strip, F3 debug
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
| **SNIP** Slash vs Thrown / Pinned / Stunned | **Carve:** `24!` crit, `+15` Energy, drops a fresh spinning Pin-Needle behind the target. |
| `DICE` + (`FORCE` / Bounce) | **Loaded Dice & Jackpot:** **RIG** (`Q`) throws a brass die to the cursor (same range as his shots); it sits there, then rolls, or cracks on a body it hits. His mines (`RMB`) deploy to the cursor the same way. Punching/slamming it with **VON** forces an instant **`JACKPOT!`** burst (slugs fan around die velocity) |
| **Per-Persona Cooldowns + Encore** | Replaces Energy. `RMB/Q/E` run on per-persona cooldowns (same rate on stage or off; `-1.0s` off setup persona on payoff). Combo payoffs charge **Encore (`0–100`)** for `R` Overdrive |
| **Miss Cue, The Stage Manager** (`Mode: Miss Cue`) | Default mode on **`promptCorner`** (recolored stage planks, 4 floor tape marks): 3 Cue Cards that teleport her out of your payoffs, mines on the lit mark (`WRONG MARK!`), `ON YOUR MARK` teleport slashes, `CUE LINES`, the `WHICH MARK?` shell game, and `CURTAIN CALL` rings from mark to mark with **Soloist Parry Orbs** |
| **Onboarding Ramp & Hijack** | Default `Kit: Ramp` starts with a random two of `SNIP` / `RIG` / `VON` on `LMB` + `RMB`. Counter, `Q`, `E` and `R` unlock as bonus ribbons on room rewards, and the third persona hijacks at the Intermission. Toggle `Kit: Ramp / Full` anytime |
| **2-Tier Relic-Unlocked Combos & Diagrams** | Relics **unlock** advanced combos (`Bank-Shot`, `Blade Mantle`, `Force Jackpot`, `Carve`, `Cut Fuse`) at Lv.1 and twist them at Lv.2, each drawn with a `64×28` pixel schematic and crisp micro-copy. First-time combos pop a non-blocking **Discovery Toast**, logged in the **`[C]` Combo Playbill** |
| **The Playwright** (`Mode: Playwright`) | Final boss, the author of all three personas. **Stage light** (rotating safe ring, beam walls with one gap) cannot be parried, dashed or blocked: 2 hearts, 3 after the Act Break. **Guard:** stop attacking or eat the punish burst. Ends on a victory lap |
| **Run Mode (Acts 1-3)** | *Lobby* → 2-door Fork → picked room → *Dress Rehearsal* (other door) → *Lord Panning* → **Intermission** (Bridge Relic or Critic's Dare) → *Trap Room* → 2-door Fork → picked room → *Tech Rehearsal* (other door) → *Miss Cue* → Intermission (full heal) → *The Playwright* → Run Summary |
| **Bridge Relics & Recast** | 6 Bridge Relics (`Plus One`, `Trapdoor Clause`, `Lost Property`, `Coat Tails`, `Side Bet`, `Refund Window`; max 1 per run, `1.5s` lockout, `comped`) + Act 2 **Recast** swaps to a sibling relic at the same level |
| **Loadout & Run Stats** (`I`) | Your cast and unlocked moves, equipped relics with their Lv.2 previews, live run stats and combo counts. Pauses the game; also reachable from reward screens, the pause menu and the relic bar |
| **Act 2 Enemies & Stage Toys** | **Lost-&-Found Clerk** (steals idle setups, flees east gate, hits armed mines), **Curtain Puller** (`112 px/s` sweeping walls), **Fight Choreographer** (sidesteps 1st `Boost`/`Impale`, 3-hit Mantle-stripping flurry), **Flash Pots** & **Sandbags** (interactive for both sides, zero Encore) |
| **RIG Prism Snipe Assist** | Firing `LMB` within `±14°` of a Trick-Pin prism extends `zip` straight into the prism (`245 px/s`) for instant Bank-Shots |
| **7-Slot Relics** | Hard cap of **1 relic per slot**, max **`Lv.2`**: 3 Persona Pairs (`SNIP×VON`, `RIG×VON`, `SNIP×RIG`, including *Knife Fan*, *Scatter Charge*, *Hooked Line*, *Paper Cut*, *All-In Punch*), **`SOLOIST`** (*Last Chamber*, *Loaded Odds*, *White Hot*, *Final Cut*, *Extra Pins*, *Stacked Deck*, *Heavy Crown*), **`SPOTLIGHT`** (*Violet Encore*, *Second Wind*), **`FOOTWORK`** (*Quick Change*, *Stage Left*), and **`BRIDGE`** |
| **Lord Panning, The Critic** (`Boss` Mode) | Charcoal/parchment/brass staff critic with stepped-pixel Newspaper armor, 3-class damage gate (basics=`1`, spells=`50%`, payoffs=`100%`), Poise Break (`3.2s` stun), Understudies, and Phase-2 Lunge pillar-crashes |
| **Scene Steal** (Fracture Heat 5) | Replaces `FRACTURE +3`: at Heat `5`, the next shift makes the *third* persona barge in with one free primary strike along your aim (no cooldown refund, no Heat) |
| **Finishers** | **Carve:** SNIP `LMB` lunges onto a stunned, pinned, thrown or 2+ Bleed foe. **Cash Out:** RIG `RMB` near a bleeding or marked foe detonates it and nearby mines |
| **Persona Kit Upgrades** | **RIG `E` (*Double or Nothing*):** stake up to `3` hovering slugs (`1.5s`; dodge = double up to `6`, hit = lose). **RIG *Card-Slide*:** carries first mine/slug `14px` ahead. **VON `RMB` (*Clap & Crush*):** `0.14s` flank-sweep clasp pulls foes/props, triggers `CLASH!` (`+25%` vent on 2+ foes), and crushes red bullets into a hovering slug. **VON `Q` (*Royal Decree*):** `0.16s` leap to cursor + `88px` seismic crack launching props & tearing shields (**Scorched Decree** at `≥50%` heat vents `50%`). **VON `E` (*Dismissed*):** boomerang gauntlet (`90px` out/back). **VON `R` (*Sovereign Barrage*):** ~`2.0s` (`14` ticks × `0.14s`), zero heat gain, `+25%` speed, `ROYAL FINALE!` on finish or swap. **SNIP `Q` (*Silk Garrote*):** `1.0s` taut slice wire. **SNIP `E` (*Cross-Stitch*):** `1.0s` free snap-back anchor |
| **Timing Counter** (`Shift`) | Tight `0.22s` parry vs melee or bullets (`0.36s` whiff). Negates hit, staggers/reflects, tears 1 boss page + `20` poise, `+12` Encore |

## Combat Identities & Intent

| | Basic attack (`LMB`) | Skill it asks for |
| :--- | :--- | :--- |
| **SNIP** (sword) | Tap `12 / 12 / 20`, or hold to charge up to `3.2x` with more reach and guard tear. Shift or a hit cancels. Hold, **dash**, release for a **Draw Cut** along the path | Commit at the right moment |
| **RIG** (gun) | Short `80px` Hanging Slugs (`13`) + card swipe (**Point blank** `1.25×` refunds a round); hold to keep firing | Aim & timing |
| **VON** (fist) | Fast jab, jab, **HAYMAKER** (`3 / 3 / 7`), The haymaker launches and dazes; partners cash it in. Held too long, the gauntlets **overheat** and lock until they cool. Any character who swaps in and hits a foe a partner just worked over gets **FRENZY** for 3s: VON punches faster with no heat, RIG fires without using ammo, SNIP charges twice as fast (once per 6s each) | Stay on the target, then hand off |

* **RIG range:** slugs fly to the cursor (max `80px`), park, then fizzle.
* **Dash:** one dash on a `1.1s` cooldown; wall-kicks and parries refresh it.
* **Feedback:** a DPS graph and the keys of each combo you land appear on the left.
* **Forks:** pick the relic in a menu, then walk through a door to choose the route.
* **RIG ammo & Active Reload:** `8` rounds, `1.2s` reload (`X` or automatic); keeps reloading while swapped out. Press **`X`** in the gold band (`42–68%`) for **`ACTIVE RELOAD!`** (`2` **Hot Rounds**: `1.3×` dmg + wider snipe sweet spot; missing jams `+0.25s`). **Wall-Kick** mid-reload snaps the clip shut (even if jammed) — in the wider `30–78%` band gives **`WALL-KICK RELOAD!`** (`3` Hot Rounds + `+10` Encore); outside gives `1` Hot Round. Wall-kicking right before pressing `X` also grants the wider `30–78%` window.
* **Trick shots:** curving pairs, homing seekers (deflect twice: the first only loops them back), boomerangs, accelerating bursts and portal shots from behind (bosses; Act 2 hecklers use two).
* **Disarm:** bosses periodically knock your props away. No attacks while violet rings roll out with one walking gap (dash, parry and swaps still work; mines and dice already down still fire). Survive it and the boss is winded.
* **Boss shots:** `GHOST` shots pass through pillars; `ORANGE BOMB`s explode when reflected (`40px`, hurts you and foes).
* **Boss casting calls:** `TYPECAST` forces you into a persona for 4s; `NO UNDERSTUDIES` stops swapping for 5s. Breaking the boss lifts either.
* **Why combo:** each combo hands something back (ammo, heat, dash or cooldowns); swapping right after a partner's hit makes a **Tag-in** strike; a **D to S style rank** climbs when you vary and drops when you repeat, with cheers and roses; keycaps over set-up foes show the next move.
* **Yank** reels light foes to SNIP (SNIP zips to bosses, elites and Brutes). **Loaded Dice** turn slowly once parked: press `Q` to set one on 1-2 (mine), 3-4 (three chips) or 5-6 (Jackpot). Only a set die can go off or be combo'd; press `Q` again to crack it yourself. An unset die fizzles.
* **Room grade and script:** each room has one requested combo. An **S** grade adds a third relic card. New relics Knife Fan, Scatter Charge and Hooked Line upgrade Carve, Boom and Bank-shot.
* **Stages:** a room ends once everything in it is down; a bar shows how many foes are left. Fork rewards are chosen by walking into a signed hallway.
* **Damage trail:** health lost to the current combo shows white until the combo drops.
* **Violet bullets** can't be slashed or punched: dodge them, or parry with `Shift` at the price of a 3s cooldown. The Brute can't be parried.
* **Punish:** melee into a recovering elite does `1.75x`.
* **Input queue:** a press up to `0.3s` early fires as soon as it can.
* **Phrases:** chain payoffs across characters without repeating the last two moves (`2.5s` window, rank `4` max) for more spell damage and faster cooldowns. Getting hit drops it.

## Movement Tech

* **WASD + 360° Mouse Aim:** Weighted accel/decel with `65%` dash momentum carry into a `0.14s` glide window (`+2` dmg Dash-Strike). Touch/keyboard-only play automatically falls back to nearest-target auto-aim when no mouse is moving.
* **Chain-Dash:** Tapping `Space` cleanly inside the `0.14s` glide window triggers **1 free faster rhythmic Chain-Dash** (rising pitch).
* **Wall-Kick / Pillar-Bounce:** Dashing into outer walls or brass pillars reflects cleanly with 35% steering blend toward movement/aim and refunds dash recharge.
* **Persona Shift-Step & Fracture Hijack:** Shifting cancels recovery with a directional `+135 px/s` snap-step, split-soul phantom peel, psyche mask burst, scanline tear, glitching HUD portrait, and comic quote bark.
* **Signature Persona Dashes:**
  * **SNIP (*Silk Blink*):** Slices through enemies (`3` dmg + bleed); dashing through a Pin-Needle triggers **Thread-Zip** (`+1` dash charge).
  * **RIG (*Card-Slide*):** Fires Hanging Slugs mid-slide without stopping; crossing an armed trap triggers **Mine-Hop** (`+55 px/s` boost).
  * **VON (*Brimstone Rush*):** Live front `FORCE` rush shoulder-boosts Slugs, Impales Needles, force-cracks Dice, and rams enemies (`6` dmg + knockback).

## Controls

| Action | Windows | Touch |
| --- | --- | --- |
| Move | `WASD` / Arrows | Left stick |
| Aim | Mouse (360°; auto-aim fallback on touch) | Auto-aim |
| Primary Attack | `LMB` | `ATK` |
| Spells (`CD`, `1.5×` benched) | `RMB` / `Q` / `E` | `SP1` / `SP2` / `SP3` |
| Overdrive (`100` Encore) | `R` | `ULT!` |
| Shift Persona | `F` / `Tab` / `1-3` / Wheel | `SFT` |
| Dash | `Space` | `DSH` |
| Timing Counter | `Shift` | `CTR` |
| Miss Cue / Run / Panning / Sandbox / Combat | `M` or top button | Top button |
| Physics Debug | `F3` or top button | Top button |
| Reset | `Backspace` or top button | Top button |
