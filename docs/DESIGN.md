# Parahuma — Design Plan

## Core Pillars & Lore (**The Understudy**)
* **Protagonist — The Understudy:** Learned everyone's part and never had their own. On opening night, three theatre departments hijack the empty actor:
  * **SNIP (*Wardrobe*):** Eerily kind; treats the host body as an unfinished garment.
  * **RIG (*Box Office*):** Calm gambler; stakes things belonging to the host.
  * **VON (*Royal Box*):** Keeps his hands in his pockets because they shake.
* **Theatre Aesthetic North Star:** *If a theatre wouldn't own it, it doesn't ship.* Oiled `8px` wooden stage floorboards, velvet box seats with watching silhouettes, crimson wing curtains with brass tie-backs. **One color, one promise:** Magenta = blade, Mint = yours/counter, Payoff Gold (`#ffcb47`) = payoff landed, Vermilion = danger/enemy bullets, Plum = VON only, Charcoal/Parchment/Dull Brass = theatre staff & bosses. Quiet floor, loud actors, one pixel size everywhere.
* **Scene Steal (replaces `FRACTURE +3`):** Payoffs build Fracture Heat on shifts. At Heat `3`, the next shift triggers the *third* persona (neither leaving nor arriving) to barge in with one free primary strike along aim — zero cooldown refund, zero Heat.
* **Top-down dark-cartoon pixel roguelike** — theatrical gothic comedy (*Disgaea Velvet × Ink & Brimstone*, witty and playful, zero grimdark edge).
* **Act = 4 handcrafted stages (60–90s each) → Boss fight (~10–12 min):**
  1. *Cloakroom* (front-plated elites) — armor breaking & flanking.
  2. *Orchestra Pit* (turrets behind pillars) — Bank-Shots without LOS.
  3. *Green Room* (channelers guarded by imps) — on-demand Impale interrupts.
  4. *Dress Rehearsal* (mixed traits) — situational combo choice.
* **Combos win fights; basic spam doesn't:** Fodder imps die cleanly to basics (ammunition & relief). Elites and bosses enforce **3 damage classes** until Poise Break: basics deal **`1`**, uncombined spells deal **`50%`**, and cross-persona payoffs deal **`100%`** + poise damage. During a break, everything deals full damage.
* **Per-Persona Cooldowns + Combo-Only Encore (`0–100`):** Replaces the old shared 4-pip Energy pool (which rewarded basic spam and taxed setup).
  * `RMB / Q / E` run on per-persona cooldowns (`SNIP: 4.0 / 5.0 / 6.5s`, `RIG: 4.0 / 5.0 / 6.0s`, `VON: 3.5 / 5.0 / 6.0s`).
  * **Benched personas recharge `1.5×` faster.**
  * **Each payoff shaves `-1.0s` off the setup persona's cooldowns.**
  * Casting adds `0.28s` recovery; **shifting cancels recovery immediately**.
  * **`R` Overdrive costs `100` Encore** (earned **only** from payoffs, counters, and poise breaks; repeats of the last 2 payoffs earn half; basics earn `0`).
* **House Rules (planned relics):** Geometry/count/timing modifiers between stages (*Loose Thread*, *Double Booking*, *House Edge*, *Marked Deck*, *Overstayed Welcome*, *Chain Letter*) — never flat damage bloat; hits stay grounded in `1–40`.

---

## Situational Combo Matrix

| Combo | Niche | Best When | Weak When |
| --- | --- | --- | --- |
| **BOOST** (RIG slugs → VON punch/launch) | Ranged line burst | Target is exposed or adds line up (`16!` player slug / `8` enemy bullet, pierces 3) | Front newspaper plate blocks it (`4` chip) |
| **BOOM** (Chip-Mines → force/lance/boost) | **Armor breaker** | Front plate is up — tears 1 page from any angle (`20` poise) | Target is moving away |
| **IMPALE** (Pins `>30px` → VON) | **Interrupt** | A channel (Monologue) must stop *now*; ignores plate, `+15` bonus poise | Raw DPS without channel |
| **BANK** (Pins → RIG shots) | **Around cover** | No LOS or attacking behind a directional shield; hits from last prism's side | Mine within `105px` steals shot for `BANK-BOOM!` |
| **SLICE / SHRED X5** (bullets/boosted slugs → SNIP) | **Bullet reversal** | Incoming wave; slicing a **boosted** slug fires the `5`-pellet bleed fan | Few projectiles |
| **MANTLE SHATTER** (Pins `≤30px` worn → VON) | Armored brawling | Close-range trades under fire; each Shatter consumes **1** needle (`+4..18` burst) | Target is out of reach |
| **JACKPOT** (Loaded Dice → VON force) | Cluster clear | Adds surround die (`42px` blast, leaves a mine, slugs fan along die velocity) | Single distant target |
| **BOWL** (VON Toss an Understudy) | Add-to-poise | Adds stand near boss (`25` poise + page tear) | No adds alive |
| **CARVE** (VON break → SNIP slash) | **Break cash-out** | Target is broken/stunned (`1.0s` per-target lockout, drops fresh Pin-Needle) | Unbroken bosses |
| **CUT FUSE** (SNIP slash → Chip-Mine) | Reposition mine | Sliding an overcharged mine `60px+` into a plate or lunge lane | Empty space |

---

## First Prototype Boss: **LORD PANNING, THE CRITIC**
*Intentionally crisp low-quality placeholder (`plum` circle `r=13`, brass monocle, curved parchment newspaper shield) in **Boss Mode** (default).*

* **Stats:** HP **`540`** (Phase 2 clamped at **`270`**), Poise **`100`** (regenerates `4/s` after `4s` idle), KB `×0.12`. Bleed persists `6.0s` as Shatter ammo and ticks only during break.
* **Phase 1 — Reading & Review:**
  * **Newspaper:** Front `140°` arc, turns `240°/s`, **`3` pages** (`0` pages = `8s` exposed).
  * **Scathing Review:** `0.6s` windup → 3 fans of 7 bullets (`paperUp = false` during `0.9s` recovery).
  * **Monologue:** `2.6s` LOS channel (`2` dmg unless blocked by a pillar). **Impale** silences him (`+15` poise, `1.5s` exposed).
  * **Swat:** `0.55s` honest `38px` telegraph (flashes white last `0.12s`), counterable (`20` poise + page tear).
  * At `405` HP: spawns 2 **Understudies** (`12` HP imps for bowling).
* **Phase 2 — "Second Edition" (`270` HP):**
  * `2.0s` invulnerable clear + 2 Understudies.
  * **Two Orbiting `100°` Plates** (`60°/s`, `80°` gaps; tearing a plate drops it for `6s`).
  * **Review:** 3 offset rings of 12 bullets.
  * **Front-Row Lunge:** `0.8s` line telegraph → `200 px/s` charge. Crashing into a pillar/wall stuns `1.4s` (`30` poise); crossing a mine overcharges it!
  * **"DERIVATIVE!":** Repeating the previous payoff deals half poise.

---

## Visual Clarity Standards (`320×192`)
1. **Enemy bullets drawn LAST** with exclusive `8×8` ink border / `4×4` vermilion / `2×2` white core (magenta `#ff3d9a` is reserved for SNIP).
2. **Honest telegraphs:** True hitbox shapes (`35px` Brute circle, `38px` Boss Swat, `26px`-wide Lunge corridor, LOS-clipped Monologue beam turning mint when blocked) flashing white in the last `0.12s`.
3. **Combo-ready brackets:** Nearest 3 interactive objects show solid corners for active persona triggers and `2px` dots for benched triggers; hovering slugs blink in their last `0.4s`.
4. **Decluttered floating text:** Per-target number merging over `0.25s`, separate caps (`6` numbers / `2` payoff words), noisy spell names removed.
5. **Boss bar & on-body guard:** HP (`104×4`), Poise (`104×2`), and page icons sit directly beneath persona tabs; guard state reads on Lord Panning's body.
6. **Quiet boss swaps & unshaken HUD:** HUD renders after `ctx.restore()`; routine swap barks are suppressed during boss fights.
7. **Per-entity Y-sorting:** Pillars, enemies, boss, and player sort by foot Y, with a dashed silhouette when the boss passes behind cover.

---

## Act 1: "Opening Night" Run Prototype (~6–8 min)
* **4-Room Flow (`src/game/run.js`, default `Mode: Run`):**
  1. **Scene 1 — The Lobby** (`mainHall`): `2 × Ticket-Taker`, `1 × Heckler`, `1 × Brass Usher` → Pick `1 of 3` `Lv.1` Relics (1 per Persona Pair).
  2. **Playbill Fork:** Choose **Orchestra Pit** (`4` symmetrical pillars, bank-shot lanes) or **The Cloakroom** (`4` spaced `16×22` blocks, `≥36px` gaps) → Pick Relic / `Lv.2` upgrade.
  3. **Scene 3 — Dress Rehearsal:** Automatically plays the unpicked room (`Usher + Prompter + Heckler + Ticket-Taker`) → Pick Relic / `Lv.2` upgrade + **Heal `+1` Heart**.
  4. **Finale — Main Stage** (`mainHall`): **Lord Panning, The Critic**.
* **Act 1 Enemy Roster (crisp low-quality placeholders):**
  * **Ticket-Taker (`12 HP`):** Fast fodder (bowling, Carve, Jackpot fuel).
  * **Heckler (`22 HP`):** Fires `4`-ticket fan — teaches Slice reversal, enemy-bullet Boost, Mantle shred, and bullet Counter before the boss.
  * **Brass Usher (`48 HP / 50 Poise`):** Elite front velvet-rope shield (`100°/s` turn rate so flankable; 1 `BOOM` breaks the whole shield).
  * **Spotlight Prompter (`36 HP / 40 Poise`):** Perches beside pillars; charges `2.2s` LOS beam only when clear, trapdoors after `1.5s` blocked, interrupted by **Impale** (`+20` poise).
  * **Stagehand Brute (`70 HP / 60 Poise`):** Heavy slam (`35px` honest circle; stun cancels windup!).

## 3-Persona-Pair Levelled Relics + Footwork Slot (`src/game/relics.js`)
Hard caps prevent choice overload and single-combo snowballing: **max 1 relic per Persona Pair, max `Lv.2` per relic**, plus a **4th `FOOTWORK` movement slot** offered after Scene 2. Relic-spawned ammo is tagged **`comped`** (deals damage, never refunds cooldowns or triggers relic chains). Cooldown refunds are capped at **1 per setup persona per `0.25s`**.

| Slot | Relic | Lv.1 | Lv.2 (Horizontal Twist) |
| --- | --- | --- | --- |
| `SNIP × VON` | **Loose Thread** | Wall-Splats, Wall-Pins & Lunge crashes drop a Pin (max 2 live) | Dropped Pins last `+2.5s` and deal `+3` on impale |
| `SNIP × VON` | **Coat Check** | Leaving VON flings worn Mantle needles `60px` along aim as Pins/Prisms | Flung needles apply bleed and tug nearby slugs inward |
| `SNIP × VON` | **Return Stitch** | Wall-hit lances stick as Pins for `2.5s` (once per needle) | Garrote reels stuck Pins `30px` in front of you |
| `SNIP × VON` | **Lined Coat** | Mantle needle shredding a bullet drops as a Pin | Drops `30px` toward the shooter, lined up for Impale |
| `RIG × VON` | **Double Booking** | VON-boosted player slugs bounce once off walls/pillars (poise once) | Rebounded slugs gain `+1` pierce and detonate mines |
| `RIG × VON` | **Chain Letter** | Each chained mine blast after the first spawns a hovering slug | Chained blasts shove nearby mines `40px` toward enemies |
| `RIG × VON` | **High Roller** | Punching a die launches it (`280 px/s`); Jackpots on first body/wall | Bonus slugs fly back toward VON |
| `RIG × VON` | **Table Flip** | Royal Decree flings mines `70px` outward (blow on contact/end) | Flung mine carries first non-boss enemy with it |
| `SNIP × RIG` | **House Edge** | Bank-Shots hitting enemies drop 1 hovering slug (`noBank`) | Bank-Shot prism hop range `+35px` |
| `SNIP × RIG` | **Split the Pot** | SNIP slashing a Loaded Die splits it once into 2 dice (shared refund) | Split dice start rolling at face `4+` |
| `SNIP × RIG` | **Marked Deck** | RIG razor card marks target; Bank-Shots seek it over nearer targets/mines | Banked mark cannot turn for `0.5s` |
| `SNIP × RIG` | **Long Fuse** | Cut-Fuse mine trails thread (`1.2s`) dragging crossing enemies `40px` | Slashing the thread detonates the mine on demand |
| `FOOTWORK` | **Quick Change** | Shift-Stepping through enemy bullet steals it as hovering slug (no Soloist) | Dashes steal too (max 2 live stolen) |
| `FOOTWORK` | **Stage Left** | Wall-Kick shoves slugs/pins/mines within `40px` along kick by `50px` | Shoved objects last `+1.0s` (once each) |

---

## Act 2 Boss Testbed: **MISS CUE, THE STAGE MANAGER** (`src/game/misscue.js`)
*Default **Miss Cue Mode** in **`promptCorner`** (recolored velvet → wooden stage planks, zero pillars, 4 diagonal floor tape `X` marks — next mark pulses gold).*

* **Stats:** `520 HP` (Phase 2 **"Cue to Cue"** clamped at `260`), `90 Poise`, `r=10`, `kbMult 0.25`.
* **3 Cue Cards Guard:** `Boost`, `Impale`, `Slice`, `Counter`, and **Garrote** spend 1 card as she slides (`400 px/s`) to the lit floor mark (`0.6s` CD). **Mine her route** (`≥95 px/s` auto-overcharges mines) to empty all cards into **`OFF BOOK` (`3.0s` exposed)**!
* **Moves & Touhou Movement Spell Cards:**
  * **`LIGHTS!` (`GRID` in Phase 2):** Sweeping East-West `9`-slot walls (`118 px/s`, 2 open lanes) + North-South `19`-slot walls (`126 px/s`, 3 open).
  * **`CURTAIN CALL` (Phase 2 Spell Card):** Counter-rotating `62 px/s` spiral arms designed for **Wall-Kicks**, **Chain-Dash**, **Thread-Zip**, and **Shift-Step** — plus **1 gleaming brass-white Soloist Parry Orb** (`88 px/s`)! **Countering** it shatters the Spell Card (`SHOWSTOPPER!`, `OFF BOOK!`, `25` poise).
  * **Touhou Micro-Hurtbox:** While `danmakuActive` is true, player hurtbox shrinks to a **`3.5px` core** with a crisp flashing focus pip at `(p.x, p.y)`.
  * **`PLACES!`:** `0.5s` V-shaped dash through player's spot to lit mark (Phase 2 chains `3` dashes; countering the 3rd triggers `OFF BOOK!`).
  * **`STRIKE THE SET!`:** Pulls idle objects (`>1.0s`) inward; pulling an armed Chip-Mine within `18px` detonates overcharged (`SET WRECKED!`, `OFF BOOK!`).

## Controls
* **`WASD` / Arrows** Move · **Mouse** 360° Aim (auto-aim fallback on touch)
* **`LMB`** Primary Attack · **`RMB / Q / E`** Per-Persona Spells (`CD`, `1.5×` benched) · **`R`** Overdrive (`100` Encore)
* **`F / Tab / 1–3 / Wheel`** Shift Persona · **`Space`** Dash · **`Shift`** Counter
* **`M`** Cycle Mode (`Miss Cue → Run → Panning → Sandbox → Combat`) · **`F3`** Debug Overlay · **`Backspace`** Reset
