/**
 * The model registry: the single mapping between an organ id and the geometry
 * that represents it.
 *
 * Geometry is never hardcoded into a component. To swap a procedural
 * placeholder for a real anatomical asset, change one entry's `source` from
 * `{ kind: 'procedural' }` to `{ kind: 'gltf', url, node }`. Nothing else in
 * the app needs to know.
 */
import type { BufferGeometry } from 'three'
import type { OrganId } from '../data/organs'
import { ARTERIAL_COLOR } from './vessels'
import {
  buildBladder,
  buildBrain,
  buildEyes,
  buildHeart,
  buildKidney,
  buildLargeIntestine,
  buildLiver,
  buildLung,
  buildPancreas,
  buildSkeleton,
  buildSmallIntestine,
  buildSpleen,
  buildStomach,
  buildThyroid,
} from './geometry'

export type Vec3 = [number, number, number]

/**
 * The loader interface. Every renderable organ names a source; the renderer
 * picks a component per kind, so adding a format never touches existing code.
 */
export type GeometrySource =
  /** Built in-process from `src/models/geometry.ts`. */
  | { kind: 'procedural'; build: () => BufferGeometry }
  /** Loaded from a GLTF/GLB file in `public/`. Drop assets in and point here. */
  | { kind: 'gltf'; url: string; node?: string }
  /** Drawn by a dedicated component rather than the generic organ renderer. */
  | { kind: 'component' }

/** How an organ behaves when it becomes the selected one. */
export type FocusMode =
  /** Detaches from the body and tweens forward to the focus anchor. */
  | 'detach'
  /** Stays put and highlights. Used for whole-body systems, which read badly detached. */
  | 'inPlace'

export interface ModelEntry {
  id: OrganId
  source: GeometrySource
  /** Anatomical rest position in body space. */
  position: Vec3
  rotation?: Vec3
  /** Rest scale, applied on top of the geometry's own dimensions. */
  scale?: number
  /** Scale multiplier while focused. */
  focusScale: number
  focusMode: FocusMode
  color: string
  emissive: string
  /** Draw order hint; higher renders later. Deep structures sit lower. */
  layer?: number
  /** Resting opacity. Systems sit back so the discrete organs stay legible. */
  baseOpacity?: number
}

/** Where a detached organ comes to rest: screen-left, clear of the detail panel. */
export const FOCUS_ANCHOR: Vec3 = [-0.46, 0.15, 0.8]

const procedural = (build: () => BufferGeometry): GeometrySource => ({ kind: 'procedural', build })

/**
 * Some organs are paired and mirrored. The registry keeps a single entry with
 * a list of instances so picking, dimming and focusing stay per-organ rather
 * than per-mesh.
 */
export interface Instance {
  source: GeometrySource
  position: Vec3
  rotation?: Vec3
  scale?: number
}

export interface RegistryEntry extends ModelEntry {
  instances: Instance[]
}

function entry(e: ModelEntry, instances?: Instance[]): RegistryEntry {
  return {
    ...e,
    instances: instances ?? [{ source: e.source, position: e.position, rotation: e.rotation, scale: e.scale }],
  }
}

export const MODEL_REGISTRY: Record<OrganId, RegistryEntry> = {
  brain: entry({
    id: 'brain',
    source: procedural(buildBrain),
    position: [0, 0.788, -0.004],
    focusScale: 2.7,
    focusMode: 'detach',
    color: '#e8a7b4',
    emissive: '#b1465f',
  }),

  eyes: entry({
    id: 'eyes',
    source: procedural(buildEyes),
    position: [0, 0.762, 0.075],
    focusScale: 5.2,
    focusMode: 'detach',
    color: '#f2f4f7',
    emissive: '#7d8ea3',
  }),

  thyroid: entry({
    id: 'thyroid',
    source: procedural(buildThyroid),
    position: [0, 0.632, 0.038],
    focusScale: 4.8,
    focusMode: 'detach',
    color: '#c98a6b',
    emissive: '#8d4f33',
  }),

  heart: entry({
    id: 'heart',
    source: procedural(buildHeart),
    position: [-0.024, 0.452, 0.028],
    rotation: [0.12, 0.22, 0.1],
    focusScale: 2.9,
    focusMode: 'detach',
    color: '#c8394d',
    emissive: '#8e1226',
    layer: 2,
  }),

  lungs: entry(
    {
      id: 'lungs',
      source: { kind: 'component' },
      position: [0, 0.462, -0.006],
      focusScale: 2.1,
      focusMode: 'detach',
      color: '#e2a3a8',
      emissive: '#a35a63',
      layer: 1,
    },
    [
      { source: procedural(() => buildLung(-1)), position: [-0.078, 0.462, -0.006], rotation: [0, 0.12, 0.04] },
      { source: procedural(() => buildLung(1)), position: [0.082, 0.462, -0.006], rotation: [0, -0.12, -0.04] },
    ],
  ),

  liver: entry({
    id: 'liver',
    source: procedural(buildLiver),
    position: [0.028, 0.268, 0.022],
    rotation: [0, 0, -0.08],
    focusScale: 2.2,
    focusMode: 'detach',
    color: '#9c4a3c',
    emissive: '#5e2318',
  }),

  stomach: entry({
    id: 'stomach',
    source: procedural(buildStomach),
    position: [-0.05, 0.232, 0.014],
    rotation: [0, 0.1, 0.12],
    focusScale: 2.4,
    focusMode: 'detach',
    color: '#d99a72',
    emissive: '#9a5730',
  }),

  pancreas: entry({
    id: 'pancreas',
    source: procedural(buildPancreas),
    position: [0.004, 0.185, -0.012],
    rotation: [0, 0.14, 0.06],
    focusScale: 3.4,
    focusMode: 'detach',
    color: '#dcc27f',
    emissive: '#9a7c2c',
  }),

  spleen: entry({
    id: 'spleen',
    source: procedural(buildSpleen),
    position: [-0.104, 0.255, -0.028],
    rotation: [0, 0.3, -0.25],
    focusScale: 3.7,
    focusMode: 'detach',
    color: '#7c3f5a',
    emissive: '#48203a',
  }),

  kidneys: entry(
    {
      id: 'kidneys',
      source: { kind: 'component' },
      position: [0, 0.148, -0.05],
      focusScale: 3.2,
      focusMode: 'detach',
      color: '#a34f47',
      emissive: '#63241f',
    },
    [
      { source: procedural(() => buildKidney(-1)), position: [-0.062, 0.152, -0.05], rotation: [0, 0.2, 0.06] },
      { source: procedural(() => buildKidney(1)), position: [0.062, 0.14, -0.05], rotation: [0, -0.2, -0.06] },
    ],
  ),

  smallIntestine: entry({
    id: 'smallIntestine',
    source: procedural(buildSmallIntestine),
    position: [0, 0.09, 0.016],
    focusScale: 2.1,
    focusMode: 'detach',
    color: '#d38f7a',
    emissive: '#96503c',
  }),

  largeIntestine: entry({
    id: 'largeIntestine',
    source: procedural(buildLargeIntestine),
    position: [0, 0.128, -0.004],
    focusScale: 1.9,
    focusMode: 'detach',
    color: '#b8735c',
    emissive: '#7a3a26',
  }),

  bladder: entry({
    id: 'bladder',
    source: procedural(buildBladder),
    position: [0, -0.028, 0.024],
    focusScale: 3.5,
    focusMode: 'detach',
    color: '#d9c86a',
    emissive: '#8e7c1c',
  }),

  skeleton: entry({
    id: 'skeleton',
    source: procedural(buildSkeleton),
    position: [0, 0, 0],
    focusScale: 1,
    focusMode: 'inPlace',
    color: '#e6e1d6',
    emissive: '#a09781',
    layer: -1,
    baseOpacity: 0.3,
  }),

  /** Drawn by `Circulation.tsx`, which owns both the tubes and the flow. */
  vessels: entry({
    id: 'vessels',
    source: { kind: 'component' },
    position: [0, 0, 0],
    focusScale: 1,
    focusMode: 'inPlace',
    color: ARTERIAL_COLOR,
    emissive: '#7a0f1f',
    layer: 3,
  }),
}
