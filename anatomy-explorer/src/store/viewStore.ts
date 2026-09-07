/**
 * The single owner of view state.
 *
 * Components read from this store and call its transitions. Nothing keeps a
 * private copy of `viewState`, `selectedOrgan` or the camera target, and no
 * component sets a field directly — every transition is a named action that
 * updates the whole consistent set at once.
 *
 * State machine:
 *
 *   idle ──drag──▶ orbiting ──idle 3s──▶ idle
 *     │                │
 *     ├──click organ──▶ organSelected ──click again / Esc──▶ idle
 *     │
 *     └──double click──▶ interior ──Esc / double click──▶ idle
 *
 * Every state has an exit. `exitToHome()` is the escape hatch and is valid
 * from anywhere, which is what `Esc` is wired to.
 */
import { create } from 'zustand'
import type { OrganId } from '../data/organs'
import { MODEL_REGISTRY, type Vec3 } from '../models/registry'

export type ViewState = 'idle' | 'orbiting' | 'interior' | 'organSelected'

export interface CameraTarget {
  position: Vec3
  lookAt: Vec3
}

/** The exterior rest pose. Any state can return here exactly. */
export const HOME: CameraTarget = {
  position: [0, 0.08, 3.1],
  lookAt: [0, 0.02, 0],
}

/** Framing used while an organ is focused, so the detached organ is well placed. */
export const FOCUS_VIEW: CameraTarget = {
  position: [0, 0.16, 2.35],
  lookAt: [-0.14, 0.16, 0],
}

/** Where the camera lands after passing through the skin. */
export const INTERIOR_ENTRY: CameraTarget = {
  position: [0, 0.4, 0.98],
  lookAt: [0, 0.4, -0.25],
}

/** Seconds of no input before the figure resumes its slow turn. */
export const IDLE_RESUME_DELAY = 3

interface ViewStore {
  viewState: ViewState
  selectedOrgan: OrganId | null
  hoveredOrgan: OrganId | null
  cameraTarget: CameraTarget
  /**
   * Bumped every time a transition asks for a camera move. The rig watches
   * this rather than the target object, so asking to return home while
   * already home still replays the move.
   */
  cameraEpoch: number
  bloodFlow: boolean
  /** performance.now() of the last deliberate user input, in seconds. */
  lastInteraction: number
  /** Rises to 1 when the focus/pulse envelope should play. */
  selectedAt: number

  setHovered: (id: OrganId | null) => void
  selectOrgan: (id: OrganId) => void
  /** Click on an already-selected organ, or dismiss the panel. */
  toggleOrgan: (id: OrganId) => void
  clearSelection: () => void
  beginOrbit: () => void
  endOrbit: () => void
  enterInterior: () => void
  exitToHome: () => void
  toggleBloodFlow: () => void
  noteInteraction: () => void
}

const now = () => performance.now() / 1000

export const useViewStore = create<ViewStore>((set, get) => ({
  viewState: 'idle',
  selectedOrgan: null,
  hoveredOrgan: null,
  cameraTarget: HOME,
  cameraEpoch: 0,
  bloodFlow: true,
  lastInteraction: 0,
  selectedAt: -10,

  setHovered: (id) => {
    if (get().hoveredOrgan === id) return
    set({ hoveredOrgan: id })
  },

  selectOrgan: (id) => {
    const entry = MODEL_REGISTRY[id]
    set({
      viewState: 'organSelected',
      selectedOrgan: id,
      hoveredOrgan: null,
      selectedAt: now(),
      lastInteraction: now(),
      // Whole-body systems stay in place, so the camera keeps the home framing.
      cameraTarget: entry.focusMode === 'detach' ? FOCUS_VIEW : HOME,
      cameraEpoch: get().cameraEpoch + 1,
    })
  },

  toggleOrgan: (id) => {
    if (get().selectedOrgan === id) get().clearSelection()
    else get().selectOrgan(id)
  },

  clearSelection: () =>
    set({
      viewState: 'idle',
      selectedOrgan: null,
      hoveredOrgan: null,
      cameraTarget: HOME,
      cameraEpoch: get().cameraEpoch + 1,
      lastInteraction: now(),
    }),

  beginOrbit: () => {
    const { viewState } = get()
    set({ lastInteraction: now() })
    if (viewState === 'idle') set({ viewState: 'orbiting' })
  },

  endOrbit: () => {
    if (get().viewState === 'orbiting') set({ viewState: 'idle', lastInteraction: now() })
    else set({ lastInteraction: now() })
  },

  enterInterior: () =>
    set({
      viewState: 'interior',
      selectedOrgan: null,
      hoveredOrgan: null,
      cameraTarget: INTERIOR_ENTRY,
      cameraEpoch: get().cameraEpoch + 1,
      lastInteraction: now(),
    }),

  /** The universal escape hatch. Safe to call from any state, including idle. */
  exitToHome: () =>
    set({
      viewState: 'idle',
      selectedOrgan: null,
      hoveredOrgan: null,
      cameraTarget: HOME,
      cameraEpoch: get().cameraEpoch + 1,
      lastInteraction: now(),
    }),

  toggleBloodFlow: () => set((s) => ({ bloodFlow: !s.bloodFlow })),

  noteInteraction: () => set({ lastInteraction: now() }),
}))

/** True while the figure should be free to auto-rotate. */
export function shouldAutoRotate(state: ViewState, lastInteraction: number, t: number) {
  return state === 'idle' && t - lastInteraction > IDLE_RESUME_DELAY
}

/** Selector helpers, so components subscribe to one field rather than the store. */
export const selectViewState = (s: ViewStore) => s.viewState
export const selectSelected = (s: ViewStore) => s.selectedOrgan
export const selectHovered = (s: ViewStore) => s.hoveredOrgan
