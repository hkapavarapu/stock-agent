/**
 * The circulatory network: paths, tube geometry and flow sampling.
 *
 * Paths are declared once here and shared by `Circulation.tsx`, which draws
 * both the vessel tubes and the particles travelling along them. Keeping the
 * curves in one module means the tubes and the flow can never disagree.
 */
import { BufferGeometry, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Vec3 = [number, number, number]

/** Where the great vessels leave the heart. */
const ROOT: Vec3 = [-0.02, 0.47, 0.0]

/** Arterial routes, running outward from the heart. */
const ARTERIAL_PATHS: Vec3[][] = [
  // ascending aorta, arch, carotid, into the head
  [ROOT, [0.0, 0.545, -0.012], [0.016, 0.62, -0.012], [0.024, 0.7, -0.004], [0.016, 0.775, 0.012], [-0.01, 0.815, 0.0]],
  // subclavian into each arm
  ...([-1, 1] as const).map((s): Vec3[] => [
    ROOT,
    [s * 0.055, 0.552, -0.012],
    [s * 0.125, 0.568, -0.006],
    [s * 0.19, 0.475, 0.0],
    [s * 0.214, 0.305, 0.006],
    [s * 0.228, 0.13, 0.012],
    [s * 0.233, -0.012, 0.014],
  ]),
  // descending aorta, iliac, femoral, into each foot
  ...([-1, 1] as const).map((s): Vec3[] => [
    ROOT,
    [-0.014, 0.35, -0.022],
    [-0.011, 0.2, -0.028],
    [-0.008, 0.085, -0.022],
    [s * 0.045, 0.03, -0.006],
    [s * 0.078, -0.09, 0.0],
    [s * 0.086, -0.32, 0.006],
    [s * 0.09, -0.52, 0.008],
    [s * 0.092, -0.72, 0.01],
    [s * 0.092, -0.858, 0.038],
  ]),
]

/**
 * Venous routes. Same territory, offset behind the arteries and declared
 * from the periphery inward, so particles travel toward the heart.
 */
const VENOUS_PATHS: Vec3[][] = ARTERIAL_PATHS.map((path) =>
  path.map((p): Vec3 => [p[0] * 1.14, p[1], p[2] - 0.026]).reverse(),
)

const toCurve = (pts: Vec3[]) =>
  new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), false, 'catmullrom', 0.5)

export const ARTERIAL_CURVES = ARTERIAL_PATHS.map(toCurve)
export const VENOUS_CURVES = VENOUS_PATHS.map(toCurve)

/** Precompute arc-length tables once, so per-frame sampling never allocates. */
for (const c of [...ARTERIAL_CURVES, ...VENOUS_CURVES]) c.getLengths(200)

export const ARTERIAL_COLOR = '#d1233f'
export const VENOUS_COLOR = '#2b5fb8'

/** Merged tube geometry for one set of curves. One draw call per system. */
export function buildVesselTubes(curves: CatmullRomCurve3[], radius: number): BufferGeometry {
  const tubes = curves.map((c) => new TubeGeometry(c, 90, radius, 7, false))
  const merged = mergeGeometries(tubes, false)
  tubes.forEach((t) => t.dispose())
  if (!merged) throw new Error('buildVesselTubes: merge failed')
  merged.computeBoundingSphere()
  return merged
}
