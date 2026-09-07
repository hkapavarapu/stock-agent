/* oxlint-disable react/immutability --
 * Materials, uniforms and object matrices are mutated in place inside
 * `useFrame`. That is deliberate and is the correct pattern here: routing
 * per-frame values through React state would re-render the tree sixty times a
 * second and lose the frame budget entirely. The mutated objects are created
 * by `useMemo` in this file, are owned by this component alone, and are
 * disposed on unmount.
 */
/**
 * Registry-driven organ meshes, picking, focus animation and dimming.
 *
 * This component knows nothing about anatomy. It walks `MODEL_REGISTRY`,
 * resolves each entry's geometry through the loader interface, and animates
 * whatever it finds. Adding an organ means adding a registry entry and a data
 * entry — never editing this file.
 */
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import {
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Object3D,
} from 'three'
import { damp, damp3 } from 'maath/easing'
import { ORGAN_ORDER, ORGANS, type OrganId } from '../data/organs'
import {
  FOCUS_ANCHOR,
  MODEL_REGISTRY,
  type GeometrySource,
  type Instance,
  type RegistryEntry,
} from '../models/registry'
import { useViewStore } from '../store/viewStore'
import { motionPreference } from '../hooks/useReducedMotion'
import { stampOrganPick } from './pickGuard'

/** Opacity applied to everything that is not the current selection. */
const DIM_OPACITY = 0.3
const HOVER_EMISSIVE = 0.4
const SELECT_EMISSIVE = 0.28
/** Duration of the highlight pulse fired when an organ is picked, in seconds. */
const PULSE_DURATION = 0.55

const _focus = new Vector3(...FOCUS_ANCHOR)
const _rest = new Vector3()
const _scale = new Vector3()

/** Desaturated stand-in used while an organ is dimmed. */
function desaturate(hex: string): Color {
  const c = new Color(hex)
  const hsl = { h: 0, s: 0, l: 0 }
  c.getHSL(hsl)
  return c.setHSL(hsl.h, hsl.s * 0.22, 0.66)
}

/* ------------------------------------------------------------------ *
 * Geometry resolution — the pluggable part
 * ------------------------------------------------------------------ */

function ProceduralGeometry({ build, children }: { build: () => BufferGeometry; children: (g: BufferGeometry) => React.ReactNode }) {
  const geometry = useMemo(() => build(), [build])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <>{children(geometry)}</>
}

function GltfGeometry({
  url,
  node,
  children,
}: {
  url: string
  node?: string
  children: (g: BufferGeometry) => React.ReactNode
}) {
  const { scene } = useGLTF(url)
  const geometry = useMemo(() => {
    let found: BufferGeometry | null = null
    scene.traverse((o: Object3D) => {
      if (found) return
      if ((o as Mesh).isMesh && (!node || o.name === node)) found = (o as Mesh).geometry
    })
    if (!found) throw new Error(`GltfGeometry: no mesh named "${node ?? '*'}" in ${url}`)
    return found as BufferGeometry
  }, [scene, node, url])
  return <>{children(geometry)}</>
}

/** Resolves a `GeometrySource` to a geometry, whatever its kind. */
function WithGeometry({
  source,
  children,
}: {
  source: GeometrySource
  children: (g: BufferGeometry) => React.ReactNode
}) {
  if (source.kind === 'gltf') {
    return (
      <Suspense fallback={null}>
        <GltfGeometry url={source.url} node={source.node}>
          {children}
        </GltfGeometry>
      </Suspense>
    )
  }
  if (source.kind === 'procedural') {
    return <ProceduralGeometry build={source.build}>{children}</ProceduralGeometry>
  }
  return null
}

/* ------------------------------------------------------------------ *
 * One organ
 * ------------------------------------------------------------------ */

function Organ({ entry }: { entry: RegistryEntry }) {
  const groupRef = useRef<Group>(null)
  const baseOpacity = entry.baseOpacity ?? 1

  const material = useMemo(() => {
    const m = new MeshStandardMaterial({
      color: new Color(entry.color),
      emissive: new Color(entry.emissive),
      emissiveIntensity: 0,
      roughness: 0.42,
      metalness: 0.02,
      transparent: true,
      opacity: baseOpacity,
    })
    return m
  }, [entry.color, entry.emissive, baseOpacity])

  const liveColor = useMemo(() => new Color(entry.color), [entry.color])
  const dimColor = useMemo(() => desaturate(entry.color), [entry.color])
  useEffect(() => () => material.dispose(), [material])

  // Instance offsets are stored absolutely in the registry for readability;
  // they render relative to the organ's own origin so paired organs scale
  // toward their shared centre instead of flying apart.
  const relatives = useMemo(
    () =>
      entry.instances.map((inst: Instance) => ({
        ...inst,
        offset: [
          inst.position[0] - entry.position[0],
          inst.position[1] - entry.position[1],
          inst.position[2] - entry.position[2],
        ] as [number, number, number],
      })),
    [entry],
  )

  useFrame((_, dt) => {
    const g = groupRef.current
    if (!g) return
    const s = useViewStore.getState()
    const reduced = motionPreference.reduced
    const isSelected = s.selectedOrgan === entry.id
    const isHovered = s.hoveredOrgan === entry.id
    const somethingElseSelected = s.selectedOrgan !== null && !isSelected
    const detaching = isSelected && entry.focusMode === 'detach'

    // Position and scale
    if (detaching) _rest.copy(_focus)
    else _rest.set(entry.position[0], entry.position[1], entry.position[2])

    const targetScale = (entry.scale ?? 1) * (detaching ? entry.focusScale : 1)
    _scale.setScalar(targetScale)

    if (reduced) {
      g.position.copy(_rest)
      g.scale.copy(_scale)
    } else {
      damp3(g.position, _rest, 0.24, dt)
      damp3(g.scale, _scale, 0.24, dt)
    }

    // A focused organ turns slowly so it can be inspected without the camera
    // fighting the orbit controls.
    if (detaching && !reduced) g.rotation.y += dt * 0.25
    else if (!detaching) g.rotation.y = entry.rotation?.[1] ?? 0

    // Material: opacity, colour, emissive lift and the pick pulse
    const targetOpacity = somethingElseSelected ? DIM_OPACITY * baseOpacity : isSelected ? 1 : baseOpacity
    const targetColor = somethingElseSelected ? dimColor : liveColor

    let emissive = 0
    if (isHovered) emissive = HOVER_EMISSIVE
    if (isSelected) {
      const age = performance.now() / 1000 - s.selectedAt
      const pulse = age < PULSE_DURATION ? Math.sin((age / PULSE_DURATION) * Math.PI) * 0.85 : 0
      emissive = SELECT_EMISSIVE + (reduced ? 0 : pulse)
    }

    if (reduced) {
      material.opacity = targetOpacity
      material.color.copy(targetColor)
      material.emissiveIntensity = isSelected ? SELECT_EMISSIVE : emissive
    } else {
      damp(material, 'opacity', targetOpacity, 0.2, dt)
      material.color.lerp(targetColor, Math.min(1, dt * 6))
      damp(material, 'emissiveIntensity', emissive, 0.09, dt)
    }
  })

  const onOver = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    if (useViewStore.getState().viewState === 'interior') return
    useViewStore.getState().setHovered(entry.id)
    document.body.style.cursor = 'pointer'
  }

  const onOut = () => {
    if (useViewStore.getState().hoveredOrgan === entry.id) useViewStore.getState().setHovered(null)
    document.body.style.cursor = 'auto'
  }

  const onClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    stampOrganPick()
    useViewStore.getState().toggleOrgan(entry.id)
  }

  // A hovered or unmounting organ must not leave a stuck pointer cursor.
  useEffect(() => () => { document.body.style.cursor = 'auto' }, [])

  return (
    <group
      ref={groupRef}
      position={entry.position}
      rotation={entry.rotation}
      renderOrder={entry.layer ?? 0}
    >
      {relatives.map((inst, i) => (
        <WithGeometry key={i} source={inst.source}>
          {(geometry) => (
            <mesh
              geometry={geometry}
              material={material}
              position={inst.offset}
              rotation={inst.rotation}
              scale={inst.scale ?? 1}
              onPointerOver={onOver}
              onPointerOut={onOut}
              onClick={onClick}
              onPointerDown={stampOrganPick}
            />
          )}
        </WithGeometry>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * Hover label
 * ------------------------------------------------------------------ */

function HoverLabel() {
  const hovered = useViewStore((s) => s.hoveredOrgan)
  const selected = useViewStore((s) => s.selectedOrgan)
  if (!hovered || hovered === selected) return null
  const entry = MODEL_REGISTRY[hovered]
  const anchor: [number, number, number] = [
    entry.position[0],
    entry.position[1] + 0.075,
    entry.position[2] + 0.02,
  ]
  return (
    <Html position={anchor} center zIndexRange={[40, 10]} style={{ pointerEvents: 'none' }}>
      <span className="organ-label">{ORGANS[hovered].name}</span>
    </Html>
  )
}

/* ------------------------------------------------------------------ *
 * All organs
 * ------------------------------------------------------------------ */

export function Organs() {
  const renderable = useMemo(
    () =>
      ORGAN_ORDER.map((id: OrganId) => MODEL_REGISTRY[id]).filter(
        (e) => e.instances.some((i) => i.source.kind !== 'component'),
      ),
    [],
  )

  return (
    <group name="organs">
      {renderable.map((entry) => (
        <Organ key={entry.id} entry={entry} />
      ))}
      <HoverLabel />
    </group>
  )
}
