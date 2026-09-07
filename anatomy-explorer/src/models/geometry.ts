/**
 * Procedural placeholder geometry.
 *
 * Every builder returns a plain `BufferGeometry` in body space, already
 * positioned relative to its own origin. Placement in the body is the
 * registry's job, not this file's. Nothing here imports React or touches the
 * scene graph, so any builder can be swapped for a loaded GLTF mesh without
 * changing a component.
 *
 * Body space: 1 unit = 1 metre. The figure is 1.8m tall, centred on the
 * origin, so feet sit at y = -0.9 and the top of the head at y = +0.9.
 * +Z is the front of the body, +X is the figure's left (viewer's right).
 */
import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Matrix4,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const BODY_HEIGHT = 1.8
export const FLOOR_Y = -0.9

type Vec3 = [number, number, number]

interface Part {
  g: BufferGeometry
  /** Translation applied after rotation and scale. */
  p?: Vec3
  /** Euler XYZ in radians. */
  r?: Vec3
  /** Uniform number or per-axis scale. */
  s?: Vec3 | number
}

const _m = new Matrix4()
const _r = new Matrix4()

/**
 * Transform each part into body space and merge into a single geometry.
 * One geometry per organ means one draw call per organ.
 */
export function assemble(parts: Part[]): BufferGeometry {
  const transformed = parts.map(({ g, p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => {
    const sc: Vec3 = typeof s === 'number' ? [s, s, s] : s
    const geo = g.clone()
    _m.makeScale(sc[0], sc[1], sc[2])
    _r.makeRotationFromEuler({ x: r[0], y: r[1], z: r[2], order: 'XYZ' } as never)
    _m.premultiply(_r)
    _m.premultiply(new Matrix4().makeTranslation(p[0], p[1], p[2]))
    geo.applyMatrix4(_m)
    g.dispose()
    return geo
  })
  const merged = mergeGeometries(transformed, false)
  transformed.forEach((g) => g.dispose())
  if (!merged) throw new Error('assemble: geometry merge failed')
  merged.computeBoundingSphere()
  return merged
}

/** Low-poly sphere. Detail is deliberately modest — this is a silhouette, not a scan. */
const ball = (r = 1, w = 20, h = 14) => new SphereGeometry(r, w, h)

/** Smooth tube along a set of control points. */
function tube(points: Vec3[], radius: number, segments = 48, radial = 8, closed = false) {
  const curve = new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    closed,
    'catmullrom',
    0.5,
  )
  return new TubeGeometry(curve, segments, radius, radial, closed)
}

/* ------------------------------------------------------------------ *
 * The translucent skin shell
 * ------------------------------------------------------------------ */

/**
 * A full figure, head to toe, built from capsules and squashed spheres.
 * Read at the silhouette rather than in detail: the material makes flat
 * surfaces nearly vanish, so interior structure carries the image.
 */
export function buildBodyShell(): BufferGeometry {
  const parts: Part[] = [
    // head and neck
    { g: ball(0.105), p: [0, 0.775, 0], s: [1, 1.18, 1.05] },
    { g: ball(0.072), p: [0, 0.7, 0.022], s: [0.86, 0.72, 0.94] },
    { g: new CapsuleGeometry(0.048, 0.06, 4, 16), p: [0, 0.655, -0.005] },

    // shoulders, chest, abdomen, pelvis
    { g: new CapsuleGeometry(0.055, 0.24, 4, 16), p: [0, 0.582, -0.005], r: [0, 0, Math.PI / 2] },
    { g: ball(0.16), p: [0, 0.462, 0], s: [1.02, 1.02, 0.62] },
    { g: ball(0.142), p: [0, 0.262, 0], s: [1.0, 1.16, 0.68] },
    { g: ball(0.135), p: [0, 0.06, 0], s: [1.06, 0.86, 0.72] },

    // arms, hanging at the sides
    ...([-1, 1] as const).flatMap((sx): Part[] => [
      { g: new CapsuleGeometry(0.042, 0.24, 4, 14), p: [sx * 0.198, 0.42, 0], r: [0, 0, sx * -0.07] },
      { g: new CapsuleGeometry(0.034, 0.22, 4, 14), p: [sx * 0.229, 0.16, 0.005] },
      { g: ball(0.05, 14, 10), p: [sx * 0.233, -0.02, 0.01], s: [0.85, 1.35, 0.42] },
    ]),

    // legs and feet
    ...([-1, 1] as const).flatMap((sx): Part[] => [
      { g: new CapsuleGeometry(0.066, 0.28, 4, 16), p: [sx * 0.085, -0.19, 0], r: [0, 0, sx * 0.03] },
      { g: new CapsuleGeometry(0.048, 0.3, 4, 14), p: [sx * 0.092, -0.55, 0.004] },
      { g: ball(0.06, 14, 10), p: [sx * 0.092, -0.866, 0.042], s: [0.82, 0.55, 1.75] },
    ]),
  ]
  return assemble(parts)
}

/* ------------------------------------------------------------------ *
 * Organs
 * ------------------------------------------------------------------ */

export function buildBrain(): BufferGeometry {
  return assemble([
    // cerebrum, split into two hemispheres with a visible longitudinal fissure
    { g: ball(0.062, 22, 16), p: [-0.031, 0.006, 0], s: [0.94, 0.9, 1.16] },
    { g: ball(0.062, 22, 16), p: [0.031, 0.006, 0], s: [0.94, 0.9, 1.16] },
    // frontal lobes
    { g: ball(0.04, 16, 12), p: [0, 0.012, 0.056], s: [1.5, 0.9, 0.8] },
    // cerebellum
    { g: ball(0.034, 16, 12), p: [0, -0.038, -0.052], s: [1.5, 0.72, 0.9] },
    // brainstem
    { g: new CapsuleGeometry(0.014, 0.04, 4, 10), p: [0, -0.062, -0.018], r: [0.25, 0, 0] },
  ])
}

export function buildEyes(): BufferGeometry {
  return assemble(
    ([-1, 1] as const).flatMap((sx): Part[] => [
      { g: ball(0.0125, 16, 12), p: [sx * 0.032, 0, 0] },
      // cornea bulge, so the eye reads as facing forward
      { g: ball(0.007, 12, 10), p: [sx * 0.032, 0, 0.0085], s: [1, 1, 0.6] },
      { g: new CapsuleGeometry(0.004, 0.016, 3, 8), p: [sx * 0.032, 0, -0.018], r: [Math.PI / 2, 0, 0] },
    ]),
  )
}

export function buildThyroid(): BufferGeometry {
  return assemble([
    { g: ball(0.017, 14, 12), p: [-0.019, 0.002, 0], s: [0.8, 1.5, 0.85] },
    { g: ball(0.017, 14, 12), p: [0.019, 0.002, 0], s: [0.8, 1.5, 0.85] },
    { g: new BoxGeometry(0.026, 0.012, 0.012), p: [0, -0.008, 0.001] },
  ])
}

export function buildHeart(): BufferGeometry {
  return assemble([
    // ventricular mass, tilted so the apex points down and to the figure's left
    { g: ball(0.05, 20, 16), p: [0, 0.004, 0], s: [0.92, 1.06, 0.82] },
    { g: new CylinderGeometry(0.036, 0.006, 0.062, 18, 1), p: [-0.012, -0.052, 0], r: [0, 0, 0.22] },
    // atria
    { g: ball(0.027, 14, 12), p: [-0.028, 0.042, -0.01], s: [1, 0.85, 0.95] },
    { g: ball(0.024, 14, 12), p: [0.03, 0.04, -0.012], s: [1, 0.85, 0.95] },
    // aortic arch and pulmonary trunk stubs
    { g: tube([[-0.005, 0.045, 0], [0.004, 0.078, -0.006], [-0.022, 0.09, -0.018]], 0.011, 20, 8) },
    { g: new CylinderGeometry(0.01, 0.012, 0.04, 12), p: [0.026, 0.07, 0.004], r: [0.1, 0, -0.12] },
  ])
}

/** One lung. Mirrored by the registry; the cardiac notch faces the body midline. */
export function buildLung(side: -1 | 1): BufferGeometry {
  return assemble([
    { g: ball(0.056, 18, 16), p: [0, 0.028, 0], s: [0.92, 1.55, 0.78] },
    // taper toward the apex
    { g: ball(0.036, 14, 12), p: [side * 0.006, 0.098, -0.004], s: [0.85, 1.1, 0.78] },
    // base, sitting on the diaphragm
    { g: ball(0.05, 16, 12), p: [side * 0.008, -0.052, 0], s: [1.02, 0.6, 0.82] },
    // main bronchus reaching toward the midline
    { g: new CapsuleGeometry(0.008, 0.03, 3, 10), p: [side * -0.038, 0.052, -0.012], r: [0, 0, side * 0.9] },
  ])
}

export function buildLiver(): BufferGeometry {
  return assemble([
    // right lobe, the bulk of the organ
    { g: ball(0.075, 20, 14), p: [0.018, 0, 0], s: [1.05, 0.66, 0.82] },
    // left lobe, thinner and reaching across the midline
    { g: ball(0.055, 16, 12), p: [-0.072, 0.004, 0.014], s: [1.1, 0.42, 0.72] },
    // inferior wedge
    { g: ball(0.05, 14, 12), p: [0.03, -0.03, 0.014], s: [1.0, 0.5, 0.7] },
    // gallbladder, tucked underneath
    { g: ball(0.014, 12, 10), p: [-0.012, -0.042, 0.034], s: [0.9, 1.5, 0.9] },
  ])
}

export function buildStomach(): BufferGeometry {
  return assemble([
    // the J-shaped body, drawn as a curved tube of the right calibre
    {
      g: tube(
        [
          [0.028, 0.072, -0.004],
          [0.006, 0.042, 0.004],
          [-0.024, 0.006, 0.008],
          [-0.03, -0.03, 0.004],
          [0.002, -0.046, -0.002],
          [0.03, -0.03, -0.008],
        ],
        0.03,
        56,
        14,
      ),
    },
    // fundus, the dome at the top left
    { g: ball(0.036, 16, 12), p: [-0.012, 0.036, 0.002], s: [1, 1.1, 0.9] },
    // pylorus narrowing into the duodenum
    { g: new CapsuleGeometry(0.011, 0.026, 3, 10), p: [0.044, -0.026, -0.012], r: [0, 0, -0.9] },
  ])
}

export function buildPancreas(): BufferGeometry {
  return assemble([
    { g: tube([[-0.062, 0.014, -0.008], [-0.02, 0.004, 0.002], [0.022, -0.004, 0.004], [0.05, -0.022, -0.002]], 0.014, 40, 10) },
    // head, curled into the duodenal loop
    { g: ball(0.019, 14, 12), p: [0.054, -0.028, -0.002], s: [1, 1.2, 0.9] },
  ])
}

export function buildSpleen(): BufferGeometry {
  return assemble([
    { g: ball(0.032, 18, 14), p: [0, 0, 0], s: [0.7, 1.25, 0.85] },
    { g: ball(0.022, 14, 12), p: [0.011, 0.012, -0.008], s: [0.7, 1.1, 0.85] },
  ])
}

/** One kidney. Bean-shaped, with the hilum facing the midline. */
export function buildKidney(side: -1 | 1): BufferGeometry {
  return assemble([
    { g: ball(0.026, 18, 14), p: [0, 0.018, 0], s: [0.72, 1.0, 0.9] },
    { g: ball(0.026, 18, 14), p: [0, -0.018, 0], s: [0.72, 1.0, 0.9] },
    { g: ball(0.024, 16, 12), p: [side * 0.004, 0, 0], s: [0.7, 1.0, 0.85] },
    // renal vessels and ureter leaving the hilum
    { g: new CapsuleGeometry(0.006, 0.016, 3, 8), p: [side * -0.02, 0, 0], r: [0, 0, Math.PI / 2] },
    { g: new CapsuleGeometry(0.004, 0.05, 3, 8), p: [side * -0.016, -0.036, 0.004], r: [0, 0, side * 0.12] },
  ])
}

export function buildSmallIntestine(): BufferGeometry {
  // A coil that fills the central abdomen without self-intersecting badly.
  const pts: Vec3[] = []
  const turns = 5.4
  const steps = 132
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = t * Math.PI * 2 * turns
    // radius pulses so the coil reads as loops rather than a spiral
    const rad = 0.052 + 0.026 * Math.sin(t * Math.PI) + 0.012 * Math.sin(a * 1.5)
    pts.push([Math.cos(a) * rad, 0.05 - t * 0.1 + 0.012 * Math.sin(a * 2), Math.sin(a) * rad * 0.52])
  }
  return new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), 200, 0.013, 8, false)
}

export function buildLargeIntestine(): BufferGeometry {
  // Caecum, ascending, transverse, descending, sigmoid, rectum.
  return assemble([
    {
      g: tube(
        [
          [0.075, -0.07, 0.01],
          [0.084, -0.03, 0.008],
          [0.086, 0.03, 0.004],
          [0.078, 0.062, 0],
          [0.03, 0.076, 0.008],
          [-0.03, 0.074, 0.008],
          [-0.078, 0.058, 0],
          [-0.086, 0.01, 0.004],
          [-0.082, -0.04, 0.008],
          [-0.055, -0.075, 0.004],
          [-0.012, -0.088, -0.006],
          [0.004, -0.116, -0.014],
        ],
        0.019,
        90,
        12,
      ),
    },
    // caecum and appendix
    { g: ball(0.023, 14, 12), p: [0.076, -0.082, 0.012], s: [1, 0.9, 0.9] },
    { g: new CapsuleGeometry(0.005, 0.022, 3, 8), p: [0.066, -0.104, 0.016], r: [0, 0, 0.5] },
  ])
}

export function buildBladder(): BufferGeometry {
  return assemble([
    { g: ball(0.032, 18, 14), p: [0, 0, 0], s: [1.05, 0.9, 0.95] },
    { g: new CapsuleGeometry(0.006, 0.02, 3, 8), p: [0, -0.034, 0.004] },
    ...([-1, 1] as const).map((sx): Part => ({
      g: new CapsuleGeometry(0.004, 0.06, 3, 8),
      p: [sx * 0.02, 0.048, -0.006],
      r: [0, 0, sx * 0.22],
    })),
  ])
}

/* ------------------------------------------------------------------ *
 * Skeletal frame
 * ------------------------------------------------------------------ */

export function buildSkeleton(): BufferGeometry {
  const parts: Part[] = [
    // cranium and jaw
    { g: ball(0.088, 18, 14), p: [0, 0.79, -0.004], s: [1, 1.1, 1.06] },
    { g: ball(0.06, 14, 12), p: [0, 0.712, 0.018], s: [0.9, 0.62, 0.95] },
  ]

  // vertebral column, cervical through sacral
  const vCount = 24
  for (let i = 0; i < vCount; i++) {
    const t = i / (vCount - 1)
    const y = 0.665 - t * 0.63
    // gentle S-curve through the spine
    const z = -0.048 + 0.024 * Math.sin(t * Math.PI * 2 + 0.4)
    const r = 0.011 + t * 0.008
    parts.push({ g: new CylinderGeometry(r, r, 0.018, 10), p: [0, y, z] })
    parts.push({ g: new BoxGeometry(0.008, 0.014, 0.016), p: [0, y, z - 0.016] })
  }

  // ribcage: ten flattened rings tapering toward the base
  for (let i = 0; i < 10; i++) {
    const t = i / 9
    const y = 0.578 - t * 0.27
    const rad = 0.088 + 0.042 * Math.sin(t * Math.PI * 0.85)
    parts.push({
      g: new TorusGeometry(rad, 0.0055, 6, 30),
      p: [0, y, -0.016],
      r: [Math.PI / 2 - 0.16, 0, 0],
      s: [1, 0.66, 1],
    })
  }
  // sternum and clavicles
  parts.push({ g: new BoxGeometry(0.03, 0.13, 0.012), p: [0, 0.5, 0.05] })
  parts.push(
    ...([-1, 1] as const).map((sx): Part => ({
      g: new CapsuleGeometry(0.0065, 0.13, 3, 8),
      p: [sx * 0.078, 0.573, 0.032],
      r: [0, sx * 0.25, Math.PI / 2],
    })),
  )

  // pelvis
  parts.push(
    ...([-1, 1] as const).flatMap((sx): Part[] => [
      { g: new TorusGeometry(0.052, 0.011, 6, 20, Math.PI * 1.1), p: [sx * 0.052, 0.055, -0.01], r: [0.35, sx * 0.5, sx * 1.6], s: [1, 1, 0.55] },
    ]),
  )

  // limb long bones
  parts.push(
    ...([-1, 1] as const).flatMap((sx): Part[] => [
      { g: new CapsuleGeometry(0.014, 0.24, 3, 10), p: [sx * 0.196, 0.42, 0], r: [0, 0, sx * -0.07] },
      { g: new CapsuleGeometry(0.009, 0.21, 3, 10), p: [sx * 0.221, 0.16, 0.008] },
      { g: new CapsuleGeometry(0.009, 0.21, 3, 10), p: [sx * 0.238, 0.16, -0.006] },
      { g: ball(0.03, 12, 10), p: [sx * 0.233, -0.02, 0.01], s: [0.8, 1.2, 0.4] },
      { g: new CapsuleGeometry(0.019, 0.3, 3, 12), p: [sx * 0.085, -0.2, 0], r: [0, 0, sx * 0.03] },
      { g: new CapsuleGeometry(0.014, 0.28, 3, 10), p: [sx * 0.088, -0.55, 0.006] },
      { g: new CapsuleGeometry(0.007, 0.26, 3, 8), p: [sx * 0.106, -0.55, -0.008] },
      { g: ball(0.036, 12, 10), p: [sx * 0.092, -0.866, 0.042], s: [0.72, 0.42, 1.6] },
    ]),
  )

  return assemble(parts)
}
