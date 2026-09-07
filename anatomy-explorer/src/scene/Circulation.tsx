/* oxlint-disable react/immutability --
 * Materials, uniforms and object matrices are mutated in place inside
 * `useFrame`. That is deliberate and is the correct pattern here: routing
 * per-frame values through React state would re-render the tree sixty times a
 * second and lose the frame budget entirely. The mutated objects are created
 * by `useMemo` in this file, are owned by this component alone, and are
 * disposed on unmount.
 */
/**
 * The circulatory network: vessel tubes plus the particles flowing along them.
 *
 * Particles are two instanced meshes, one per system, so the whole network is
 * two draw calls regardless of particle count. Nothing is allocated inside the
 * frame loop — the sampling target, the dummy object and the arc-length tables
 * are all created once.
 *
 * Particles are spaced evenly along each path rather than scattered randomly,
 * which is what makes the motion read as flow rather than as confetti.
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from 'three'
import { damp } from 'maath/easing'
import {
  ARTERIAL_COLOR,
  ARTERIAL_CURVES,
  VENOUS_COLOR,
  VENOUS_CURVES,
  buildVesselTubes,
} from '../models/vessels'
import { useViewStore } from '../store/viewStore'
import { motionPreference } from '../hooks/useReducedMotion'
import { stampOrganPick } from './pickGuard'

/**
 * Distance between adjacent particles, in metres. Spacing is constant along
 * every path rather than a fixed count per path, so a long femoral route is
 * not sparser than a short carotid one. That even spacing is what makes the
 * motion read as flow rather than as scattered confetti.
 */
const PARTICLE_SPACING = 0.058
/** Metres per second along the path. Slow enough to follow with the eye. */
const FLOW_SPEED = 0.34
const PARTICLE_RADIUS = 0.0105
const TUBE_RADIUS = 0.0045

const _dummy = new Object3D()
const _point = new Vector3()

function useCurveLengths(curves: CatmullRomCurve3[]) {
  return useMemo(() => curves.map((c) => c.getLength()), [curves])
}

/** Which path each instance rides, and where it starts on it. */
function useFlowLayout(lengths: number[]) {
  return useMemo(() => {
    const path: number[] = []
    const start: number[] = []
    lengths.forEach((len, ci) => {
      const n = Math.max(6, Math.round(len / PARTICLE_SPACING))
      for (let i = 0; i < n; i++) {
        path.push(ci)
        start.push(i / n)
      }
    })
    return { path: Uint16Array.from(path), start: Float32Array.from(start), count: path.length }
  }, [lengths])
}

/* ------------------------------------------------------------------ *
 * Flow particles for one system
 * ------------------------------------------------------------------ */

function FlowParticles({
  curves,
  color,
  dimmed,
  highlighted,
}: {
  curves: CatmullRomCurve3[]
  color: string
  dimmed: boolean
  highlighted: boolean
}) {
  const meshRef = useRef<InstancedMesh>(null)
  const lengths = useCurveLengths(curves)
  const { path, start, count } = useFlowLayout(lengths)
  const geometry = useMemo(() => new IcosahedronGeometry(PARTICLE_RADIUS, 1), [])
  const material = useMemo(
    () => new MeshBasicMaterial({ color: new Color(color), transparent: true, opacity: 1, toneMapped: false }),
    [color],
  )
  /** Independent phase per particle, advanced in place each frame. */
  const phases = useMemo(() => Float32Array.from(start), [start])

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  // Lay the particles out once, so a reduced-motion or paused scene still
  // shows the network populated rather than empty.
  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    for (let i = 0; i < count; i++) {
      curves[path[i]].getPointAt(phases[i], _point)
      _dummy.position.copy(_point)
      _dummy.updateMatrix()
      mesh.setMatrixAt(i, _dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [count, curves, path, phases])

  useFrame((_, dt) => {
    const mesh = meshRef.current
    if (!mesh) return

    const targetOpacity = dimmed ? 0.1 : 1
    damp(material, 'opacity', targetOpacity, 0.2, dt)
    material.opacity = motionPreference.reduced ? targetOpacity : material.opacity

    const running = useViewStore.getState().bloodFlow && !motionPreference.reduced
    if (!running) return

    for (let i = 0; i < count; i++) {
      const ci = path[i]
      const curve = curves[ci]
      let u = phases[i] + (dt * FLOW_SPEED) / lengths[ci]
      if (u >= 1) u -= 1
      phases[i] = u
      curve.getPointAt(u, _point)
      _dummy.position.copy(_point)
      _dummy.scale.setScalar(highlighted ? 1.35 : 1)
      _dummy.updateMatrix()
      mesh.setMatrixAt(i, _dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  const visible = useViewStore((s) => s.bloodFlow)

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      visible={visible}
      frustumCulled={false}
      raycast={() => null}
      renderOrder={4}
    />
  )
}

/* ------------------------------------------------------------------ *
 * Vessel tubes — also the pick target for the vascular system
 * ------------------------------------------------------------------ */

function VesselTubes({
  geometry,
  color,
  dimmed,
  highlighted,
}: {
  geometry: BufferGeometry
  color: string
  dimmed: boolean
  highlighted: boolean
}) {
  const material = useMemo(
    () => new MeshBasicMaterial({ color: new Color(color), transparent: true, opacity: 0.75, toneMapped: false }),
    [color],
  )
  useEffect(() => () => material.dispose(), [material])

  useFrame((_, dt) => {
    const target = dimmed ? 0.08 : highlighted ? 1 : 0.72
    if (motionPreference.reduced) material.opacity = target
    else damp(material, 'opacity', target, 0.2, dt)
  })

  const store = useViewStore.getState

  return (
    <mesh
      geometry={geometry}
      material={material}
      renderOrder={3}
      onPointerOver={(e) => {
        e.stopPropagation()
        if (store().viewState === 'interior') return
        store().setHovered('vessels')
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        if (store().hoveredOrgan === 'vessels') store().setHovered(null)
        document.body.style.cursor = 'auto'
      }}
      onPointerDown={stampOrganPick}
      onClick={(e) => {
        e.stopPropagation()
        stampOrganPick()
        store().toggleOrgan('vessels')
      }}
    />
  )
}

export function Circulation() {
  const selected = useViewStore((s) => s.selectedOrgan)
  const highlighted = selected === 'vessels'
  const dimmed = selected !== null && !highlighted

  const arterialTubes = useMemo(() => buildVesselTubes(ARTERIAL_CURVES, TUBE_RADIUS), [])
  const venousTubes = useMemo(() => buildVesselTubes(VENOUS_CURVES, TUBE_RADIUS * 1.05), [])
  useEffect(
    () => () => {
      arterialTubes.dispose()
      venousTubes.dispose()
    },
    [arterialTubes, venousTubes],
  )

  return (
    <group name="circulation">
      <VesselTubes geometry={arterialTubes} color={ARTERIAL_COLOR} dimmed={dimmed} highlighted={highlighted} />
      <VesselTubes geometry={venousTubes} color={VENOUS_COLOR} dimmed={dimmed} highlighted={highlighted} />
      <FlowParticles curves={ARTERIAL_CURVES} color={ARTERIAL_COLOR} dimmed={dimmed} highlighted={highlighted} />
      <FlowParticles curves={VENOUS_CURVES} color={VENOUS_COLOR} dimmed={dimmed} highlighted={highlighted} />
    </group>
  )
}
