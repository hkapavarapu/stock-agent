# Human Anatomy Explorer

An interactive, single-page 3D experience: a translucent human body you can
rotate, fly inside of, and click through organ by organ. Educational only.

Built to the brief in the repository root, and to the standing UI reference at
[`.claude/skills/interactive-web-design/SKILL.md`](../.claude/skills/interactive-web-design/SKILL.md).

## Running it

The quickest way is the launcher, which installs dependencies on first run,
starts the local server and opens the site in your browser. Close the window
it opens to stop the server.

| Your machine | Double-click |
|---|---|
| Windows | `start.bat` |
| macOS | `start.command` |
| Linux | `start.command`, or run `./start.command` in a terminal |

They need Node.js 20 or newer. If it is missing they say so and open the
download page rather than failing with a stack trace. They also pick the first
free port from 5173 upward, so a second project already using 5173 will not
stop them.

Or do it by hand:

```bash
npm install
npm run dev
```

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check and produce `dist/` |
| `npm run preview` | Serve the production build on port 4173 |
| `npm run lint` | oxlint |
| `npm run acceptance` | Drive the built app in a browser and check the brief's acceptance criteria |

`npm run acceptance` needs a server already running. Build, preview, then run
it in a second terminal. It drives a real browser, so run `npx playwright
install chromium` once first, or set `CHROMIUM_PATH` to an existing Chromium
binary. Point it at a different server with `ACCEPTANCE_URL`.

It renders through SwiftShader so the run is headless-safe and reproducible.
That makes the frame rate low, which is why its timing checks measure elapsed
time rather than counting frames, and why the reported draw-call and triangle
figures are the meaningful performance numbers rather than its frame rate.

## Interactions

| Trigger | Behaviour |
|---|---|
| Idle | The figure turns slowly on Y, resuming about three seconds after you stop |
| Drag | Orbit. Auto-rotation pauses |
| Scroll or pinch | Dolly, clamped near and far |
| Double-click | Fly through the skin into free-flow mode inside the body |
| `Esc`, or double-click again | Return to the exterior home camera |
| Click an organ | It pulses, detaches forward and scales up; everything else dims; the panel opens |
| Click it again | Everything reverses |
| Hover an organ | Emissive lift, a floating name label, and a pointer cursor |

While an organ is focused the camera holds its framing and the organ turns on
its own axis instead. Orbiting there would swing the organ off screen, and a
camera the user has to re-aim is worse than one that stays put. `Esc` or a
second click hands orbit back.

Inside the body: drag to look, `W`/`A`/`S`/`D` or the arrow keys to move,
`Q` and `E` for down and up, `Shift` to move faster.

Every organ is also reachable from the list on the left, which drives exactly
the same transitions. `Esc` returns to the resting state from anywhere.

## How it is put together

```
src/
  App.tsx                 layout, Esc handling, the double-click gesture
  store/viewStore.ts      the whole state machine, and nothing else owns it
  scene/
    Stage.tsx             canvas, lights, white ground, the rotating figure rig
    CameraRig.tsx         camera tweening, orbit clamps, free-flow controls
    BodyShell.tsx         the translucent skin
    Organs.tsx            registry-driven meshes, picking, focus, dimming
    Circulation.tsx       vessel tubes and instanced flow particles
    pickGuard.ts          keeps an organ click from also flying you inside
  ui/
    DetailPanel.tsx       the sliding detail panel
    OrganList.tsx         the keyboard-accessible parallel navigation
    Controls.tsx          reset, enter/exit interior, blood flow toggle
  data/organs.ts          all organ copy, typed
  models/
    registry.ts           id -> geometry, placement, colour, focus behaviour
    geometry.ts           procedural placeholder shapes
    vessels.ts            circulatory paths and tube geometry
  hooks/useReducedMotion.ts
```

Three rules shape the code.

**Content is data.** Every word about anatomy lives in `src/data/organs.ts`.
No component contains anatomy text, so the copy can be edited without opening
a render file.

**Geometry is pluggable.** `src/models/registry.ts` maps each organ id to a
`GeometrySource`, which is one of `procedural`, `gltf` or `component`. The
renderer picks a different component per kind, so real GLTF anatomy assets can
replace the placeholder shapes by changing one entry:

```ts
brain: entry({
  id: 'brain',
  source: { kind: 'gltf', url: '/models/brain.glb', node: 'Brain' },
  position: [0, 0.788, -0.004],
  ...
})
```

Nothing else changes. Placement, colour, focus scale and focus behaviour are
registry data too, so no geometry or transform is hardcoded in a component.

**One store owns view state.** `viewState`, `selectedOrgan`, `hoveredOrgan`
and `cameraTarget` live in `src/store/viewStore.ts`. Components read from it
and call its named transitions; none of them keeps a private copy. The states
are `idle`, `orbiting`, `interior` and `organSelected`, and every one of them
has an exit.

Whole-body systems, the skeletal frame and the vascular network, highlight in
place rather than detaching, because a skeleton flying forward reads as a bug
rather than as focus. That is the `focusMode` field on a registry entry.

## Performance

The scene holds 22 draw calls and about 64,000 triangles per frame at 1080p,
measured on the production build. The frame loop allocates nothing: every
vector, colour and matrix is hoisted, particles are two instanced meshes, and
materials are mutated in place rather than routed through React state. There
is one shadow-casting light and one transparent full-body pass.

## Accessibility

The canvas is marked `aria-hidden`, because the organ list beside it is a
complete DOM equivalent rather than a fallback. Opening a panel moves focus to
its heading and announces through a polite live region. `prefers-reduced-motion`
replaces every tween with an instant assignment, stills the blood particles and
stops the figure turning, while leaving every state reachable.

## Not in scope

Medical-grade anatomical accuracy, diagnosis, accounts, a backend. The shapes
are plausible placeholders, and the copy is general education with no dosages
and no self-treatment instructions. A disclaimer sits at the foot of every
panel.
