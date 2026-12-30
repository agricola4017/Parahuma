# Paraphrenia — Art Direction

## Aesthetic Stamp: **Disgaea Velvet × Ink & Brimstone**
A fusion of two visual studies from [aesthetic-demos.html](art-studies/aesthetic-demos.html):
* **From *Disgaea Velvet*:** Theatrical gothic-pop charm — royal plum & crimson velvet accents, expressive slightly-chibi silhouettes, dramatic collars/coats/horns, and high-contrast comic impact bursts.
* **From *Ink & Brimstone*:** Warm grounded dungeon stonework — cracked charcoal flagstones, tarnished brass trim, bone/parchment highlights, vermilion firelight, and **4×4 Bayer ordered-dithered** light pools (instead of washed-out soft neon glow).

---

## Color Palette (`src/render/palette.js`)

| Role | Name | Hex | Usage |
| --- | --- | --- | --- |
| Ink / Outline | `ink` | `#0b0710` | Universal 1px actor outlines, shadows, HUD borders |
| Walls | `wallDark` / `wallMid` / `wallTrim` | `#120c13` / `#21161f` / `#4d3540` | Background stone architecture & gothic arches |
| Floor Stone | `stoneA` / `stoneB` / `stoneHi` / `crack` | `#191318` / `#231a21` / `#33262f` / `#110c11` | Cracked dungeon flagstones |
| Velvet Runner | `carpetOuter` / `carpetMain` | `#3f1025` / `#6b183c` | Focal combat lane & wall banners |
| Brass | `brassDark` / `brass` / `brassLight` | `#7a521b` / `#dfa43a` / `#f6d47a` | Trim, Energy pips, VON accent, sparks, Counter ring |
| Parchment | `parchment` / `parchmentSh` | `#f2e5c6` / `#baa483` | Skin, bone, blade cores, readable neutral text |
| **SNIP** | `magenta` / `magentaDark` | `#ff3d9a` / `#9e1c5b` | Shear-blades, bleed ticks, crimson silk pins, Carve |
| **RIG** | `mint` / `mintDark` | `#5ee0a8` / `#24664e` | Hanging slugs, target rings, Counter-ready UI |
| **VON** | `plum` / `plumLight` / `plumDark` | `#44225e` / `#733ea1` / `#231130` | Aristocrat coat, caster armor |
| Brimstone | `vermilion` / `vermilionDark` | `#e8432e` / `#822015` | Flames, enemy danger telegraphs, HP hearts |
| Iron | `charcoal` / `charcoalLight` | `#2e2521` / `#4f3f36` | Pillars, haunted gauntlets, turrets, brute armor |

---

## Visual Rules
* **Native Canvas Resolution:** `320×192` integer-upscaled with `image-rendering: pixelated` (`imageSmoothingEnabled = false`) so pixels stay razor-sharp on both Windows monitors and Android screens.
* **Sprite Proportions:** `~24×30` hero sprites (slightly larger expressive heads, flaring coats, unmistakable floating props like **VON**'s giant brass gauntlets). Every actor gets a **4-neighbor 1px `#0b0710` outline** baked cleanly on load via `makeOutlinedSprite`.
* **Shading & Lighting:**
  * 2-tone hard cel shading on characters & props for strong silhouette separation.
  * **4×4 Bayer ordered-dithered** warm amber/vermilion light pools around braziers — zero muddy radial alpha fog on the stone floor.
  * Crisp white-cream hit-flash sprites (`makeWhiteFlashSprite`) on damage frames.
* **HUD Readability:**
  * `24×24` expressive pixel portrait in the top-left corner reacting to the active persona (`SNIP`, `RIG`, `VON`).
  * `3×5` pixel bitmap font (`src/render/pixels.js`) with 1px ink outlines for crisp floating damage popups (`16!`, `18!`, `BOOST!`, `IMPALE!`, `CARVE! 14!`).
* **Color Semantics (Gameplay Clarity):**
  * **Gold / Brass (`#dfa43a` / `#f6d47a`)** = `FORCE` / Counter window / Energy pips / Wall-Splat
  * **Magenta (`#ff3d9a`)** = `BLADE` / Bleed / Pin-Needle / Wall-Pin
  * **Ectoplasm Mint (`#5ee0a8`)** = `SLUG` / Hanging combo ammo / Dash & Counter ready
  * **Vermilion (`#e8432e`)** = Danger telegraphs / Enemy HP / Flames

---

## Act 2 Theme: **Backstage Rigging Loft** (`theme: 'backstage'`)
Act 2 shifts from Act 1's warm crimson/walnut/brass *Front of House* to a cool, low-luminance steel-indigo/gas-blue *Backstage* world so the two acts read apart at a glance while keeping hero accents and red/violet bullets crisp:
* **Floor & Track:** Weathered slate-indigo floorboards (`#10151f`–`#28344b`), perimeter iron catwalk strips, recessed trapdoor seams, bolted steel cable-trench runner with hazard-chevron end caps, and a sunken revolving turntable gear wheel.
* **Architecture & Lighting:** Fly-tower north wall with counterweight sandbag bays, hemp fly-ropes, hanging storm-teal painted canvas backdrop flats, riveted corrugated steel fire-shutters, iron lighting-truss pillars, cast-iron gaslight sconces, and flickering cyan-blue gas flames (`#54b7d6` / `#9ee8ff` / `#ebfbff`).
* **Backstage Crew & Boss:** Act 2 uses bespoke steel-blue/slate crew sprites (`enemiesAct2`) for every minion kind (plus steel-barrier Ushers) and renders **Madam Miss Cue** as a hovering Phantom Director with an indigo-teal coat, porcelain half-mask, cyan antenna headset, floating clapperboard, spotlight cone on the real copy during *Which Mark?*, and glitching cyan holographic doubles. Stage transition curtains swap from crimson velvet to corrugated steel fire-curtains.

---

## Zero-Quota Prototyping Workflow
* [aesthetic-demos.html](art-studies/aesthetic-demos.html) compares the 4 initial programmatic directions (*Disgaea Velvet*, *Neon Noir*, *Ink & Brimstone*, *16-Bit Arcade Pop*) rendered directly via integer-snapped Canvas primitives with zero external image generation usage.
* Future asset iterations can stay programmatic (Canvas/Python Pillow scripts for palette-locked dithering & outline passes) or transition to **LibreSprite** / hand-tuned sprite sheets mapped to the exact palette above.
