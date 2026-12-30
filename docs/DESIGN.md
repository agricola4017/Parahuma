# Paraphrenia — Design Plan

## Core Pillars & Lore (**The Understudy**)
* **Protagonist — The Understudy:** Learned everyone's part and never had their own. On opening night, three theatre departments hijack the empty actor:
  * **SNIP (*Wardrobe*):** Eerily kind; treats the host body as an unfinished garment.
  * **RIG (*Box Office*):** Calm gambler; stakes things belonging to the host.
  * **VON (*Royal Box*):** Keeps his hands in his pockets because they shake.
* **Theatre Aesthetic North Star:** *If a theatre wouldn't own it, it doesn't ship.* Act 1 (*Front of House*): oiled `8px` wooden stage floorboards, velvet box seats with watching silhouettes, crimson wing curtains with brass tie-backs. Act 2 (*Backstage*): cool slate-indigo decking, iron cable-trench & hazard-chevron track, fly-tower rigging bays with counterweight sandbags, storm-teal backdrop flats, gas-blue sconces, corrugated steel fire-shutters, steel-blue crew variants of every minion, and **Madam Miss Cue** as a hovering Phantom Director. **One color, one promise:** Magenta = blade, Mint = yours/counter, Payoff Gold (`#ffcb47`) = payoff landed, Vermilion = danger/enemy bullets, Plum = VON only, Charcoal/Parchment/Dull Brass (Act 1) or Slate/Steel/Gas-Blue (Act 2) = theatre staff & bosses. Quiet floor, loud actors, one pixel size everywhere.
* **Scene Steal (replaces `FRACTURE +3`):** Payoffs build Fracture Heat on shifts. At Heat `5`, the next shift triggers the *third* persona (neither leaving nor arriving) to barge in with one free primary strike along aim — zero cooldown refund, zero Heat.
* **Top-down dark-cartoon pixel roguelike** — theatrical gothic comedy (*Disgaea Velvet × Ink & Brimstone*, witty and playful, zero grimdark edge).
* **Act = 4 handcrafted stages (60–90s each) → Boss fight (~10–12 min):**
  1. *Cloakroom* (front-plated elites) — armor breaking & flanking.
  2. *Orchestra Pit* (turrets behind pillars) — Bank-Shots without LOS.
  3. *Green Room* (channelers guarded by imps) — on-demand Impale interrupts.
  4. *Dress Rehearsal* (mixed traits) — situational combo choice.
* **Combos win fights; basic spam doesn't:** Fodder imps die cleanly to basics (ammunition & relief). Elites and bosses enforce **3 damage classes** until Poise Break: basics deal **`1`**, uncombined spells deal **`50%`**, and cross-persona payoffs deal **`100%`** + poise damage. During a break, everything deals full damage.
* **Per-Persona Cooldowns + Combo-Only Encore (`0–100`):** Replaces the old shared 4-pip Energy pool (which rewarded basic spam and taxed setup).
  * `RMB / Q / E` run on per-persona cooldowns (`SNIP: 4.0 / 5.0 / 6.5s`, `RIG: 4.0 / 5.0 / 6.0s`, `VON: 3.5 / 5.0 / 6.0s`).
  * **Cooldowns run at the same rate on stage or off.**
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

## Combat Identities & Intent

| | Basic attack (`LMB`) | Skill it asks for |
| :--- | :--- | :--- |
| **SNIP** (sword) | Tap `12 / 12 / 20`, or hold to charge up to `3.2x` with more reach and guard tear. Shift or a hit cancels. Hold, **dash**, release for a **Draw Cut** along the path | Commit at the right moment |
| **RIG** (gun) | Tap for short `80px` Hanging Slugs (`13`) + card swipe (**Point blank** `1.25×` refunds a round); **hold** to take aim (`260px`; a marker slides along the aim line. Release inside the gold stretch for a piercing **`ACE!`** with guaranteed **BULLSEYE**, shield break, mine detonation & die cracking; it also reflects red shots; a miss is an ordinary slug) | Aim & timing |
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
* **Room grade and script:** each room has one requested combo. An **S** grade adds a third relic card. New relics cover combo upgrades (*Knife Fan*, *Scatter Charge*, *Hooked Line*, *Paper Cut*, *All-In Punch*), **`SOLOIST`** craft/ability picks (*Last Chamber*, *Loaded Odds*, *White Hot*, *Final Cut*, *Extra Pins*, *Stacked Deck*, *Heavy Crown*), and **`SPOTLIGHT`** timing picks (*Violet Encore*, *Second Wind*).
* **VON kit:** **`RMB` (*Clap & Crush*)** sweeps two gauntlets together after a `0.14s` windup, pulling foes/props in, triggering **`CLASH!`** (bonus dmg/poise + `25%` heat vent) on 2+ foes, and crushing up to 3 red bullets into 1 hovering slug. **`Q` (*Royal Decree*)** leaps up to `52px` to your cursor and slams a radial burst + `88px` seismic crack launching props and breaking guards (**Scorched Decree** at `≥50%` heat vents `50%` heat). **`R` (*Sovereign Barrage*)** runs ~`2.0s` (`14` ticks × `0.14s`) with zero heat gain and `+25%` move speed, firing **`ROYAL FINALE!`** at the end or on swap-out.
* **Stages:** a room ends once everything in it is down; a bar shows how many foes are left. Fork rewards are chosen by walking into a signed hallway.
* **Damage trail:** health lost to the current combo shows white until the combo drops.
* **Violet bullets** can't be slashed or punched: dodge them, or parry with `Shift` at the price of a 3s cooldown. The Brute can't be parried.
* **Punish:** melee into a recovering elite does `1.75x`.
* **Input queue:** a press up to `0.3s` early fires as soon as it can.
* **Phrases:** chain payoffs across characters without repeating the last two moves (`2.5s` window, rank `4` max) for more spell damage and faster cooldowns. Getting hit drops it.

## First Prototype Boss: **LORD PANNING, THE CRITIC**
*Intentionally crisp low-quality placeholder (`plum` circle `r=13`, brass monocle, curved parchment newspaper shield) in **Boss Mode** (default).*

* **Stats:** HP **`480`** (Phase 2 clamped at **`240`**), Poise **`100`** (regenerates `4/s` after `4s` idle), KB `×0.12`. Bleed persists `6.0s` as Shatter ammo and ticks only during break.
* **Phase 1 — Reading & Review:**
  * **Newspaper:** Front `140°` arc, turns `240°/s`, **`3` pages** (`0` pages = `8s` exposed).
  * **Scathing Review:** `0.6s` windup → 3 fans of 7 bullets (`paperUp = false` during `0.9s` recovery).
  * **Monologue:** `2.6s` LOS channel (`2` dmg unless blocked by a pillar). **Impale** silences him (`+15` poise, `1.5s` exposed).
  * **Swat:** `0.55s` honest `38px` telegraph (flashes white last `0.12s`), counterable (`20` poise + page tear).
  * At `405` HP: spawns 2 **Understudies** (`12` HP imps for bowling).
* **Phase 2 — "Second Edition" (`240` HP):**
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

## Act 1 Onboarding Ramp & Combo Discovery (`src/game/progression.js`, `src/render/diagrams.js`)
* **Dev Reset (`PERSIST_UNLOCKS = false`):** Unlocks reset on reload/Reset during dev (1-line flag flips to `localStorage` persistence for release). Top-bar **`Kit: Ramp / Full`** toggles full kit instantly.
* **Milestone-Driven Ramp (kit unlocks ride along as a ribbon on the reward; they never replace it):**
  1. **Start:** a random two of **`SNIP` / `RIG` / `VON`**, `LMB` + `RMB` only.
  2. **`1-1` clear:** Timing Counter (`Shift`) · **`1-2` clear:** `Q` spells.
  3. **Intermission:** the third persona hijacks (`SNIP` / `RIG` / `VON`, whichever was locked).
  4. **`2-1` clear:** `E` spells · **`2-3` clear:** `R` Encore Overdrives.
* **Combos & Visual Clarity:**
  * **Core (always on):** `BOOST`, `BOOM`, `COUNTER`, `IMPALE`, `SLICE`, `FORCE JACKPOT`, `BANK-SHOT`, `CASH OUT`, `CARVE`.
  * **Finishers:** `CARVE` (SNIP `LMB` lunges up to `44px` onto a stunned, pinned, thrown or `2+` Bleed foe, `15` dmg) · `CASH OUT` (RIG `RMB` near a bleeding or marked foe, `12 + 4/stack` blast, sets off mines).
  * **Relic-unlocked:** `BLADE MANTLE` (*Coat Check* / *Lined Coat*), `CUT FUSE` (*Long Fuse*).
  * Every relic card renders a **`64×28` pixel schematic diagram** + concise `triggerTag` (`UNLOCKS ...` highlighted) + punchy ≤10-word description.
  * Landing any combo for the first time triggers a non-blocking **Discovery Toast** (`3.8s`) logged inside the **`[C]` Combo Playbill** (`???` mystery cards for undiscovered combos).

## Act 1 & Act 2 Run Mode (`src/game/run.js`, default `Mode: Run`)
* **Act 1 — "Opening Night" (2-wave rooms):**
  1. **`1-1 LOBBY`** → **2-door Stage Fork**: **Orchestra Pit** or **The Cloakroom**, each door showing its hazard, cast and the relic you get.
  2. **`1-2`** (picked door) → Relic / Recast.
  3. **`1-3 DRESS REHEARSAL`** (the other door) → Relic / recovery + `+1` Heart.
  4. **`1-4 PANNING`** → **Intermission**: hijack, then 1 of 3 deals (two Bridge Relics at `+3` Hearts, or **Critic's Dare**: Bridge + a `Lv.2` at `+1` Heart, with `+1` foe per Act 2 room).
* **Act 2 — "Below the Boards" (walnut backstage, 2-wave rooms):**
  1. **`2-1 TRAP`** → **2-door Stage Fork**: **Prop Foundry** (Flash Pots) or **Fly Gallery** (Sandbags), each with a Footwork step.
  2. **`2-2`** (picked door) → Relic for the hijacker.
  3. **`2-3 TECH REHEARSAL`** (the other door) → Relic / Recast + `+1` Heart.
  4. **`2-4 MISSCUE`** (`promptCorner`): **Miss Cue, The Stage Manager** → **Run Summary**.
* **Act 2 Enemy Roster (crisp low-quality placeholders):**
  * **Lost-&-Found Clerk (`36 HP`):** Steals idle pins/prisms/slugs/dice (`>1.0s`, max `3`), flees east gate at `78 px/s`, drops loot on death, triggers armed mines.
  * **Curtain Puller (`52 HP`):** Hugs east wall, fires 9-slot `112 px/s` sweeping curtain walls (`1.4s` shared lock, 2 open lanes).
  * **Fight Choreographer (`82 HP / 70 Poise`):** Elite; sidesteps 1st Boost/Impale (`34px`, `5s` CD, `1.4s` flat-footed), 3-hit flurry strips 1 Mantle needle per hit.
* **Act 2 Stage Toys (interactive for both sides, zero Encore):**
  * **Flash Pots (`propFoundry`):** Friendly force/boost/lance/bank detonates (`18` dmg / `20` poise, `10s` reset); enemy bullets light a `1.0s` fuse (`14` dmg to foes, `1` to player unless reclaimed).
  * **Sandbags (`flyGallery`):** `BLADE` cuts rope (`0.35s` fall, `30px` `14` dmg / `20` poise + `1` self dmg, `8s` reset); `FORCE` swings `48px` (`10` dmg).
* **6 Bridge Relics (1 per run, `1.5s` lockout, `comped` / `fromBridge`):**
  * *Plus One* (`VON`), *Trapdoor Clause* (`VON`), *Lost Property* (`SNIP`), *Coat Tails* (`SNIP`), *Side Bet* (`RIG`), *Refund Window* (`RIG`).
* **Act 1 Polish:** 2-wave reinforcements when `≤1` foe remains, **RIG Prism Snipe** (`±14°`, `245 px/s` straight into Trick-Pin prisms), **Heckler** lateral wall-avoidance strafe, coalesced `CUT FUSE X2!`, pixel-locked `Cross-Stitch` FX, distinct dashed parchment anchor line vs taut magenta Garrote wire, non-vermilion `heckler`/`brute`/`turretDummy`, 4-pip scene tracker, and Lord Panning Phase-2 `NO:<PAYOFF>` indicator.

## Act 1 Base Roster (crisp low-quality placeholders)
  * **Ticket-Taker (`12 HP`):** Fast fodder (bowling, Carve, Jackpot fuel).
  * **Heckler (`22 HP`):** Fires `4`-ticket fan — teaches Slice reversal, enemy-bullet Boost, Mantle shred, and bullet Counter before the boss.
  * **Brass Usher (`48 HP / 50 Poise`):** Elite front velvet-rope shield (`100°/s` turn rate so flankable; 1 `BOOM` breaks the whole shield).
  * **Spotlight Prompter (`36 HP / 40 Poise`):** Perches beside pillars; charges `2.2s` LOS beam only when clear, trapdoors after `1.5s` blocked, interrupted by **Impale** (`+20` poise).
  * **Stagehand Brute (`70 HP / 60 Poise`):** Heavy slam (`35px` honest circle; stun cancels windup!).

## 3-Persona-Pair Levelled Relics + Soloist, Spotlight & Footwork Slots (`src/game/relics.js`)
Hard caps prevent choice overload and single-combo snowballing: **max 1 relic per slot, max `Lv.2` per relic** (7 slots total: 3 Persona Pairs + **`SOLOIST`** + **`SPOTLIGHT`** + **`FOOTWORK`** + **`BRIDGE`**). Relic-spawned ammo is tagged **`comped`** (deals damage, never refunds cooldowns or triggers relic chains). Cooldown refunds are capped at **1 per setup persona per `0.25s`**.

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
| `RIG × VON` | **All-In Punch** | Boosting a staked RIG bullet pays Double or Nothing immediately | Doubled bullets launch straight along VON's punch aim |
| `SNIP × RIG` | **House Edge** | Bank-Shots hitting enemies drop 1 hovering slug (`noBank`) | Bank-Shot prism hop range `+35px` |
| `SNIP × RIG` | **Split the Pot** | SNIP slashing a Loaded Die splits it once into 2 dice (shared refund) | Split dice start rolling at face `4+` |
| `SNIP × RIG` | **Marked Deck** | RIG razor card marks target; Bank-Shots seek it over nearer targets/mines | Banked mark cannot turn for `0.5s` |
| `SNIP × RIG` | **Long Fuse** | Cut-Fuse mine trails thread (`1.2s`) dragging crossing enemies `40px` | Slashing the thread detonates the mine on demand |
| `SNIP × RIG` | **Paper Cut** | Slicing a RIG bullet sends bleeding shrapnel that seeks foes | Shred X5 pellets also apply Card Mark for `3s` |
| `SOLOIST` | **Sixth Chamber** | Last round in RIG's clip pierces 2 foes and breaks shields | Bullseye on the last round reloads the clip immediately |
| `SOLOIST` | **Loaded Odds** | Setting a Loaded Die on 5–6 cuts Q's cooldown by `2.5s` | Cracking a set Die with Q fires 2 aimed chips |
| `SOLOIST` | **White Hot** | VON Haymakers above `70%` Heat shatter shields & launch `2×` far | Landing one halts Heat buildup for `1.0s` |
| `SOLOIST` | **Final Cut** | Full SNIP Draw Cut drops a Pin at both ends and resets Dash | Also slices red bullets along your dash path |
| `SOLOIST` | **Extra Pins** | SNIP `RMB` drops +1 Pin and Pins last `+1.5s` | Pin Cushion Pins deal `+2` dmg on contact and Impale |
| `SOLOIST` | **Stacked Deck** | RIG `RMB` House Chips arm faster and blast `+6px` wider | Chip-Mines deal `+2` dmg and last `+3s` longer |
| `SOLOIST` | **Heavy Crown** | VON `RMB` Clap `+14px` wider; `Q` Decree crack `+28px` longer | Clap Clash and Decree crack deal `+3` dmg and `+6` poise |
| `SPOTLIGHT` | **Violet Encore** | Parrying a violet orb breaks nearby guards and grants `+25` Encore | Combos on violet parry CD cut parry CD by `1.0s` |
| `SPOTLIGHT` | **Second Wind** | Staying on 1 persona `4s` empowers your next spell cast | Charges in `1.5s` while a boss locks or forces swaps |
| `FOOTWORK` | **Quick Change** | Shift-Stepping through enemy bullet steals it as hovering slug (no Soloist) | Dashes steal too (max 2 live stolen) |
| `FOOTWORK` | **Stage Left** | Wall-Kick shoves slugs/pins/mines within `40px` along kick by `50px` | Shoved objects last `+1.0s` (once each) |

---

## Act 2 Boss Testbed: **MISS CUE, THE STAGE MANAGER** (`src/game/misscue.js`)
*Default **Miss Cue Mode** in **`promptCorner`** (recolored velvet → wooden stage planks, zero pillars, 4 diagonal floor tape `X` marks — next mark pulses gold).*

* **Stats:** `680 HP` (Phase 2 **"Cue to Cue"** clamped at `340`), `120 Poise`, `r=10`, `kbMult 0.25`.
* **3 Cue Cards Guard:** `Boost`, `Impale`, `Slice`, `Counter`, and **Garrote** spend 1 card as she slides (`400 px/s`) to the lit floor mark (`0.6s` CD). **Mine her route** (`≥95 px/s` auto-overcharges mines) to empty all cards into **`OFF BOOK` (`3.0s` exposed)**!
* **Moves & Touhou Movement Spell Cards:**
  * **`LIGHTS!` (`GRID` in Phase 2):** Sweeping East-West `9`-slot walls (`118 px/s`, 2 open lanes) + North-South `19`-slot walls (`126 px/s`, 3 open).
  * **`CURTAIN CALL` (Phase 2 Spell Card):** Counter-rotating `62 px/s` spiral arms designed for **Wall-Kicks**, **Chain-Dash**, **Thread-Zip**, and **Shift-Step** — plus **2 brass-white Soloist Parry Orbs** (`88 px/s`). Opens Phase 2 automatically; while it runs she takes `35%` damage, and **Countering** an orb shatters the card (`SHOWSTOPPER!`, `OFF BOOK!`, `30` poise).
  * **Touhou Micro-Hurtbox:** While `danmakuActive` is true, player hurtbox shrinks to a **`3.5px` core** with a crisp flashing focus pip at `(p.x, p.y)`.
  * **`PLACES!`:** `0.5s` V-shaped dash through player's spot to lit mark (Phase 2 chains `3` dashes; countering the 3rd triggers `OFF BOOK!`).
  * **`STRIKE THE SET!`:** Pulls idle objects (`>1.0s`) inward; pulling an armed Chip-Mine within `18px` detonates overcharged (`SET WRECKED!`, `OFF BOOK!`).

## Controls
* **`WASD` / Arrows** Move · **Mouse** 360° Aim (auto-aim fallback on touch)
* **`LMB`** Primary Attack · **`RMB / Q / E`** Per-Persona Spells (`CD`, `1.5×` benched) · **`R`** Overdrive (`100` Encore)
* **`F / Tab / 1–3 / Wheel`** Shift Persona · **`Space`** Dash · **`Shift`** Counter
* **`M`** Cycle Mode (`Miss Cue → Run → Panning → Sandbox → Combat`) · **`F3`** Debug Overlay · **`Backspace`** Reset
