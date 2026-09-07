---
name: interactive-web-design
description: Use when building interactive, animation-heavy web experiences — 3D scenes, canvas visualizations, hover/click-driven UI, or anything where motion and direct manipulation carry the meaning. Covers scene setup, interaction state machines, motion timing, performance budgets, and accessibility for non-DOM interfaces.
---

# Interactive Web Design

The standing reference for every UI decision in this repo. Consult it before
writing scene code, before adding a transition, and before shipping anything
that moves.

The governing idea: **motion is the explanation**. If an animation does not
help someone understand where a thing came from or where it went, cut it.

---

## 1. Stack defaults

| Concern | Default | Notes |
|---|---|---|
| Bundler | Vite | `--template react-ts` |
| Framework | React + TypeScript | strict mode on |
| 3D | `three` + `@react-three/fiber` | R3F owns the render loop |
| 3D helpers | `@react-three/drei` | `OrbitControls`, `Html`, `Environment` |
| Tweening | `maath/easing` inside `useFrame` | frame-rate independent damping |
| State | `zustand` | one store, selector subscriptions |

```bash
npm create vite@latest app -- --template react-ts
npm i three @react-three/fiber @react-three/drei zustand maath
npm i -D @types/three
```

Damped tweening beats a timeline library for camera work because it survives
interruption. A user who grabs the mouse mid-tween should not fight a
keyframed animation that insists on finishing.

```ts
import { damp3, damp } from 'maath/easing'

useFrame((state, dt) => {
  damp3(camera.position, targetPos, 0.35, dt)   // 0.35 ≈ smoothTime seconds
  damp3(controls.target, targetLook, 0.35, dt)
})
```

**When to drop to vanilla Three.js instead:** you need a custom render graph
(multi-pass, render targets you swap per frame), you are embedding a canvas
into a non-React host page, or the scene is a single static hero with no
component tree worth reconciling. Everything with UI state bound to scene
objects stays in R3F — the reconciler is the whole point.

---

## 2. Interaction as a state machine

Model view states explicitly. Never scatter booleans like `isInside`,
`isZoomed`, `panelOpen` — they multiply into impossible combinations.

```ts
export type ViewState = 'idle' | 'orbiting' | 'interior' | 'organSelected'

interface ViewStore {
  viewState: ViewState
  selectedOrgan: OrganId | null
  hoveredOrgan: OrganId | null
  cameraTarget: CameraTarget      // { position, lookAt } — always both
  enterInterior(): void
  exitToHome(): void              // the escape hatch, callable from any state
  selectOrgan(id: OrganId): void
  clearSelection(): void
}
```

Rules:

- **Every transition has an entry animation, an exit animation, and an escape
  hatch.** If you can enter a state, `Esc` must leave it.
- Transitions are functions on the store, not `set({ viewState: 'x' })`
  sprinkled through components. The function does the whole job: change the
  state, set the camera target, clear the dependent fields.
- Illegal transitions are no-ops, not crashes. `selectOrgan` while in
  `interior` should decide once, centrally, what happens.
- One store owns the truth. Components read with selectors; nothing keeps a
  private copy of state that also lives in the store.

```ts
selectOrgan: (id) => set((s) => ({
  viewState: 'organSelected',
  selectedOrgan: id,
  cameraTarget: focusTargetFor(id),
  hoveredOrgan: null,              // dependent field cleared in the same set
}))
```

---

## 3. Motion timing

| What moves | Duration | Curve |
|---|---|---|
| UI reveal, panel slide, label fade | 200–400ms | ease-in-out cubic |
| Hover highlight | 120–200ms | ease-out |
| Camera move | 800–1200ms | ease-in-out cubic |
| Object detach / focus | 600–900ms | ease-in-out cubic |

```css
--ease: cubic-bezier(0.65, 0, 0.35, 1);   /* ease-in-out cubic */
--ease-out: cubic-bezier(0.33, 1, 0.68, 1);
```

Never use `linear` on anything a human watches. Linear is for a progress bar
tied to real elapsed work, and for continuous loops (a rotating figure, a
particle traveling a loop) where there is no start or stop to ease.

Stagger grouped reveals by 40–60ms. More than about six staggered items and
the last one feels late.

---

## 4. Camera choreography

- **Never teleport.** A cut destroys the spatial model the user is building.
- **Tween position *and* target together.** Moving position alone swings the
  look direction wildly at close range.
- **Store home/rest positions as constants** so any state can return exactly.

```ts
export const HOME = {
  position: new Vector3(0, 0.1, 4.2),
  lookAt:   new Vector3(0, 0, 0),
} as const
```

- Clamp dolly with `minDistance` / `maxDistance`. An unclamped scroll ends
  with the user inside a polygon, staring at backfaces, with no way home.
- When entering an interior, split the move: approach the surface, then push
  through. One straight interpolation from outside to inside clips through
  geometry at an angle that reads as a glitch.
- Kill damping residue on arrival. Snap the last 0.001 so the state machine
  can report "arrived" instead of asymptotically approaching forever.

---

## 5. Raycast picking

- **Hover highlight before click commit.** Nothing should be clickable without
  first announcing that it is.
- **Change the cursor.** `document.body.style.cursor = 'pointer'` on
  `onPointerOver`, reset on `onPointerOut` *and* on unmount — a component that
  unmounts while hovered leaves a stuck cursor.
- **Block picks on translucent shells.** A skin shell will otherwise eat every
  click meant for the organs behind it.

```tsx
// The shell is visible but invisible to the raycaster.
<mesh raycast={() => null}>
  <meshPhysicalMaterial transmission={0.95} thickness={0.5} roughness={0.35} />
</mesh>
```

- Always `e.stopPropagation()` in organ handlers. R3F reports every
  intersection along the ray, so without it a click hits three organs.
- Give small pick targets an invisible larger proxy mesh rather than asking
  the user to be precise.

```tsx
<mesh
  onPointerOver={(e) => { e.stopPropagation(); setHover(id) }}
  onPointerOut={() => setHover(null)}
  onClick={(e) => { e.stopPropagation(); select(id) }}
/>
```

---

## 6. Performance budget

Target 60fps on integrated graphics at 1080p. That is 16.6ms per frame for
everything.

- `dpr={[1, 2]}` — cap device pixel ratio. Uncapped, a 3× phone renders nine
  times the pixels.
- **Instance repeated geometry.** Hundreds of particles are one
  `InstancedMesh` with a per-frame matrix update, never hundreds of meshes.

```tsx
const dummy = useMemo(() => new Object3D(), [])
useFrame(() => {
  for (let i = 0; i < COUNT; i++) {
    dummy.position.copy(curve.getPointAt(t(i)))
    dummy.updateMatrix()
    ref.current.setMatrixAt(i, dummy.matrix)
  }
  ref.current.instanceMatrix.needsUpdate = true
})
```

- **Never allocate in `useFrame`.** Hoist every `Vector3`, `Color`, `Matrix4`
  into a `useMemo`. A `new Vector3()` per frame per object is the most common
  cause of GC stutter in R3F.
- **Never `setState` in `useFrame`** for values that only the scene reads.
  Mutate refs. React re-renders at 60fps will not hold 60fps.
- `frameloop="demand"` when the scene is static; call `invalidate()` on
  change. Not applicable when something animates continuously.
- **Dispose on unmount.** Geometries and materials created imperatively are
  not garbage collected by React.

```ts
useEffect(() => () => { geometry.dispose(); material.dispose() }, [])
```

- Shadows: one shadow-casting light, `shadow-mapSize={[1024, 1024]}`. A
  second shadow light doubles the shadow pass for a difference nobody sees.
- Transmission is expensive — it renders the scene to a buffer per
  transmissive material. Use one such material, not one per object.

---

## 7. Accessibility for canvas UIs

A canvas is a single opaque element to a screen reader. Everything inside it
is invisible unless you build a parallel path.

1. **Every 3D-clickable thing needs a keyboard-reachable DOM control.** Ship a
   real `<button>` list alongside the scene, driving the same store actions.
   Not a fallback — the same interface, reached differently.
2. **ARIA live region for panel content**, so opening a detail panel announces
   itself.

```tsx
<div role="region" aria-live="polite" aria-label="Organ detail">
  {selected && <DetailPanel organ={selected} />}
</div>
```

3. **Visible focus rings.** Never `outline: none` without a replacement.
4. `Esc` always returns to the resting state, from every state.
5. Mark the canvas itself `aria-hidden="true"` when a complete DOM equivalent
   exists — otherwise a screen reader announces an empty graphic.
6. **Full `prefers-reduced-motion` path.** Not "slower" — *instant*. Swap
   tweens for direct assignment, stop looping particles, hold the figure still.

```ts
const reduced = useMemo(
  () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []
)
// in the frame loop
if (reduced) camera.position.copy(target)
else damp3(camera.position, target, 0.35, dt)
```

Test it: run the whole app with the OS setting on and confirm every state is
still reachable and every panel still opens.

---

## 8. Visual restraint

The default-template look comes from decoration filling space that content
should have earned. Resist it.

**When the background should be pure white and empty:** when the subject has
its own silhouette worth reading. A gradient behind a 3D figure competes with
the figure's own shading and flattens it. Flat `#FFFFFF`, no vignette, no
grid, no fog. The object and its contact shadow are the composition.

**When type is the only decoration:** almost always. One family, three sizes,
two weights. Hierarchy comes from size and spacing, not from color, borders,
or boxes. A panel needs a background and a shadow; it does not need a border,
a header bar, and an icon.

Checklist before shipping a screen:

- [ ] Remove every border. Add back only the ones whose absence broke meaning.
- [ ] One accent color, used for one job. Everything else is neutral.
- [ ] Body text ≥ 15px, line-height ≥ 1.6, measure ≤ 70 characters.
- [ ] Nothing pulses, glows, or bounces unless it is reporting real state.
- [ ] No drop shadow deeper than the element's actual elevation.
- [ ] The empty state is not empty — it says what to do.
- [ ] Turn off all CSS and confirm the content still reads in order.

Signs you have drifted into template-land: a hero with a centered headline
over a gradient, cards with equal-weight icons, a rounded-corner radius
applied uniformly to everything, three shades of the same brand color doing
three unrelated jobs.
