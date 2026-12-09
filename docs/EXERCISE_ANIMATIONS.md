# BANDSTRONG — Exercise Animation Architecture & Technical Sample

This document explains how BANDSTRONG renders articulated, biomechanically accurate 2D SVG exercise animations offline without external video or GIF assets.

Source files:
- [exerciseAnimationsBase.ts](file:///home/rohit/github/bandstrong/frontend/src/components/anatomy/exerciseAnimationsBase.ts) — Base types, pose helpers, linear interpolation, and 21 movement archetypes.
- [exerciseAnimationsOverrides.ts](file:///home/rohit/github/bandstrong/frontend/src/components/anatomy/exerciseAnimationsOverrides.ts) — Slug-specific overrides for variations (e.g., incline press, floor press, seated leg extension, lying leg curl).
- [exerciseAnimations.ts](file:///home/rohit/github/bandstrong/frontend/src/components/anatomy/exerciseAnimations.ts) — Public resolver `getAnimationSpec(illustrationKey, exerciseSlug)`.
- [ExerciseIllustration.tsx](file:///home/rohit/github/bandstrong/frontend/src/components/anatomy/ExerciseIllustration.tsx) — `requestAnimationFrame` animation loop and SVG renderer.

---

## 1. Coordinate System & Body Parts (`Pose`)

All animations render inside a `240 × 175` SVG `viewBox`:
- `x = 0` is left, `x = 240` is right.
- `y = 0` is top, `y = 175` is bottom.
- The floor line is fixed at `y = 160` (`x1 = 16` to `x2 = 224`).

Every keyframe is a `Pose` containing **12 articulated joint coordinates** (`Point = { x, y }`):

| Joint | Description |
| :--- | :--- |
| `head` | Center of the head (`r = 10.5`) |
| `shoulderL`, `shoulderR` | Left and right shoulder joints |
| `elbowL`, `elbowR` | Left and right elbow joints |
| `handL`, `handR` | Left and right hands / wrists (band or dumbbell attachment points) |
| `hip` | Pelvis / hip pivot |
| `kneeL`, `kneeR` | Left and right knees |
| `footL`, `footR` | Left and right ankles / feet |

### Views & Depth Layering
- **`view: "side"`**: Uses `sidePose(...)` helper, which slightly offsets `R` joints (`+2px..+4px`) and renders far-side limbs (`kneeR -> footR`, `shoulderR -> elbowR -> handR`) behind the torso at `opacity: 0.55` for clear depth perception.
- **`view: "front"`**: Draws a symmetric polygon torso (`shoulderL -> shoulderR -> hip+11 -> hip-11`) and both left and right limbs at full opacity.

### Props
`prop` adds minimal environmental context:
- `"floor"`: Default ground line at `y = 160`.
- `"chair"`: Seat and legs (`x = 68..104, y = 118..160`) for seated curls, dips, leg extensions, and calf raises.
- `"bench"`: Elevated pad (`x = 44..88, y = 122..160`) for hip thrusts.
- `"step"`: Raised block (`x = 108..140, y = 152..160`) for deficit calf raises.

---

## 2. Anchors, Resistance Bands & Equipment

Each `ExerciseAnimationSpec` defines how resistance is attached and rendered:

1. **`anchor?: { x: number; y: number; label?: string }`**
   - Renders an amber anchor point (`#F59E0B`, `r = 5`) with an optional label (e.g., `"Anchor"`, `"High Anchor"`, `"Low Anchor"`).
2. **`bandMode`** controls how the elastic band connects to the athlete:
   - `"to_hands"`: Draws taut lines from `anchor` to `handL` (and `handR` in front view).
   - `"under_feet_to_hands"`: Anchors at `footL` (with a small amber foot-anchor dot) and stretches to `handL`/`handR`.
   - `"under_feet_to_shoulders"`: Loops from `footL` up to `shoulderL` (for squats and standing calf raises).
   - `"loop_knees"` / `"loop_ankles"`: Renders a mini loop band around `kneeL` or between `footL` and `footR` (or from `anchor` to `footL` for ankle-anchored curls).
   - `"across_back"`: Curves across the upper back from `handL` to `shoulderL` (for banded push-ups).
   - `"between_hands"`: Connects `handL` to `handR` (for band pull-aparts).
   - `"none"`: Used for bodyweight or dumbbell exercises.
3. **`equipment: "dumbbell"`**: Renders weighted dumbbells at `handL` (and `handR` in front view) instead of a band.
4. **Dynamic Tension Visuals**: As `progress` increases from `0` to `1`, `bandStrokeWidth` subtly thins (`3.2 - progress * 0.8`) to mimic elastic stretching, and the **target muscle glow** (`targetZone`) intensifies from `0.25` to `0.80` opacity.

---

## 3. How Movement Is Defined & Interpolated

Movement is defined by two keyframes (`startPose` and `endPose`) and a pair of `phaseLabels` (e.g., `["Controlled Return", "Press & Squeeze"]`).

### Animation Loop & Easing
Inside `ExerciseIllustration.tsx`, a `requestAnimationFrame` loop computes a normalized cycle `raw ∈ [0, 1)` over `cycleMs` (`2400ms` at `1× Normal`, `4400ms` at `0.5× Slow-Mo`):
1. **Concentric (`0.00 <= raw < 0.40`)**: Smooth cosine ease-in-out from `0` to `1`:
   `wave = 0.5 - 0.5 * cos(π * raw / 0.40)`
2. **Peak Contraction Hold (`0.40 <= raw < 0.55`)**: Holds at `wave = 1.0` so the user can clearly see end-range alignment.
3. **Eccentric (`0.55 <= raw < 1.00`)**: Smooth cosine return from `1` back to `0`:
   `wave = 0.5 + 0.5 * cos(π * (raw - 0.55) / 0.45)`

At every frame, `interpolatePose(startPose, endPose, wave)` linearly interpolates every joint `(x, y)`:
```ts
x(t) = start.x + (end.x - start.x) * t
y(t) = start.y + (end.y - start.y) * t
```
If the user enables `prefers-reduced-motion` in their OS/browser, the animation pauses cleanly at mid-rep (`progress = 0.5`).

---

## 4. Worked Example: Standing Resistance Band Chest Press (`band-chest-press`)

Here is the complete specification for **Standing Resistance Band Chest Press**:

```ts
"chest-press": {
  view: "side",
  equipment: "band",
  anchor: { x: 26, y: 72, label: "Anchor" },
  bandMode: "to_hands",
  prop: "floor",
  targetZone: "chest",
  phaseLabels: ["Controlled Return", "Press & Squeeze"],
  startPose: sidePose({
    head: { x: 108, y: 42 },
    shoulder: { x: 106, y: 66 },
    elbow: { x: 86, y: 74 },   // Elbows tucked behind torso
    hand: { x: 108, y: 74 },   // Handles at chest height
    hip: { x: 104, y: 108 },
    kneeF: { x: 118, y: 132 }, // Staggered split stance
    kneeB: { x: 94, y: 134 },
    footF: { x: 122, y: 158 },
    footB: { x: 86, y: 158 },
  }),
  endPose: sidePose({
    head: { x: 110, y: 42 },
    shoulder: { x: 108, y: 66 },
    elbow: { x: 136, y: 68 },  // Elbows extend forward
    hand: { x: 164, y: 68 },   // Hands reach full press extension
    hip: { x: 104, y: 108 },
    kneeF: { x: 118, y: 132 },
    kneeB: { x: 94, y: 134 },
    footF: { x: 122, y: 158 },
    footB: { x: 86, y: 158 },
  }),
}
```

### Frame-by-Frame Breakdown
- **Anchor & Band**: Fixed anchor at `(26, 72)` behind the athlete. Because `bandMode` is `"to_hands"`, the green resistance band always connects `(26, 72)` to `handL` on every frame.
- **At `t = 0.0` (Start / Controlled Return)**:
  - `elbowL` is at `(86, 74)` and `handL` is at `(108, 74)` (chest level).
  - Band length is `108 - 26 = 82px`.
  - Chest target glow is subtle (`opacity ≈ 0.25 * 0.45`).
- **At `t = 0.5` (Mid-Press)**:
  - `elbowL` interpolates to `(111, 71)` and `handL` to `(136, 71)`.
- **At `t = 1.0` (Peak Contraction)**:
  - `elbowL` reaches `(136, 68)` and `handL` reaches `(164, 68)`.
  - Band stretches to `164 - 26 = 138px`, `bandStrokeWidth` thins to `2.4`, the phase badge switches to **"Press & Squeeze"**, and the emerald chest glow reaches peak intensity (`opacity ≈ 0.80 * 0.45`).
