/**
 * All camera choreography and the interior free-flow controls.
 *
 * Two regimes, never both at once:
 *
 *  - Exterior. `OrbitControls` owns the camera. Dolly is clamped so the user
 *    cannot end up inside a polygon with no way back.
 *  - Interior. Controls are off and the camera is driven directly by drag-look
 *    and WASD, with position and orientation both under our control.
 *
 * Between them sits the tween. A state change never teleports the camera: the
 * rig damps position and look-at together, and only hands control back once
 * it has arrived and snapped.
 */
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { Euler, Vector3 } from 'three'
import { damp3 } from 'maath/easing'
import { useViewStore } from '../store/viewStore'
import { motionPreference } from '../hooks/useReducedMotion'

/** Seconds-to-target for the camera damp. ~1s to settle, per the motion scale. */
const CAMERA_SMOOTH = 0.42
const ARRIVE_EPSILON = 0.0025

/** Free-flow movement, in metres per second. */
const FLY_SPEED = 0.55
const FLY_BOOST = 2.6
const LOOK_SENSITIVITY = 0.0032
const PITCH_LIMIT = 1.45
/** Safety radius for free-flow, so nobody can fly away and lose the figure. */
const FLY_RADIUS = 3.2

const _pos = new Vector3()
const _look = new Vector3()
const _forward = new Vector3()
const _right = new Vector3()
const _move = new Vector3()
const _euler = new Euler(0, 0, 0, 'YXZ')
const UP = new Vector3(0, 1, 0)

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  const cameraTarget = useViewStore((s) => s.cameraTarget)
  const cameraEpoch = useViewStore((s) => s.cameraEpoch)

  const tweening = useRef(true)
  const targetPos = useRef(new Vector3(...cameraTarget.position))
  const targetLook = useRef(new Vector3(...cameraTarget.lookAt))
  const currentLook = useRef(new Vector3(...cameraTarget.lookAt))

  const yaw = useRef(0)
  const pitch = useRef(0)
  const flying = useRef(false)
  const dragging = useRef(false)
  const keys = useRef(new Set<string>())

  /* --- start a tween whenever a transition asks for a camera move --- */
  useEffect(() => {
    targetPos.current.set(...cameraTarget.position)
    targetLook.current.set(...cameraTarget.lookAt)
    tweening.current = true
    flying.current = false
    const controls = controlsRef.current
    if (controls) {
      // Free flight needs the camera entirely to itself; everywhere else the
      // controls stay attached so their damping can settle, with input off.
      controls.enabled = useViewStore.getState().viewState !== 'interior'
      controls.enableRotate = false
      controls.enableZoom = false
    }
  }, [cameraEpoch, cameraTarget])

  /* --- free-flow input --- */
  useEffect(() => {
    const el = gl.domElement

    const onKeyDown = (e: KeyboardEvent) => {
      if (useViewStore.getState().viewState !== 'interior') return
      const tag = (document.activeElement?.tagName ?? '').toLowerCase()
      if (tag === 'input' || tag === 'textarea') return
      keys.current.add(e.key.toLowerCase())
      if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault()
    }
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase())
    const clearKeys = () => keys.current.clear()

    const onPointerDown = (e: PointerEvent) => {
      if (useViewStore.getState().viewState !== 'interior') return
      dragging.current = true
      el.setPointerCapture(e.pointerId)
      el.style.cursor = 'grabbing'
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging.current || !flying.current) return
      yaw.current -= e.movementX * LOOK_SENSITIVITY
      pitch.current -= e.movementY * LOOK_SENSITIVITY
      pitch.current = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch.current))
    }
    const onPointerUp = (e: PointerEvent) => {
      dragging.current = false
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      el.style.cursor = ''
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)
    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', onPointerUp)
    el.addEventListener('pointercancel', onPointerUp)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('pointercancel', onPointerUp)
      el.style.cursor = ''
    }
  }, [gl])

  /* --- orbit start/stop feeds the idle timer --- */
  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    const onStart = () => useViewStore.getState().beginOrbit()
    const onEnd = () => useViewStore.getState().endOrbit()
    controls.addEventListener('start', onStart)
    controls.addEventListener('end', onEnd)
    return () => {
      controls.removeEventListener('start', onStart)
      controls.removeEventListener('end', onEnd)
    }
  }, [])

  useFrame((_, dt) => {
    const controls = controlsRef.current
    const state = useViewStore.getState()
    const reduced = motionPreference.reduced

    if (tweening.current) {
      _pos.copy(targetPos.current)
      _look.copy(targetLook.current)

      if (reduced) {
        camera.position.copy(_pos)
        currentLook.current.copy(_look)
      } else {
        damp3(camera.position, _pos, CAMERA_SMOOTH, dt)
        damp3(currentLook.current, _look, CAMERA_SMOOTH, dt)
      }
      camera.lookAt(currentLook.current)

      const arrived =
        camera.position.distanceToSquared(_pos) < ARRIVE_EPSILON * ARRIVE_EPSILON &&
        currentLook.current.distanceToSquared(_look) < ARRIVE_EPSILON * ARRIVE_EPSILON

      if (arrived) {
        // Snap so "arrived" is exact and the state machine can rely on it.
        camera.position.copy(_pos)
        currentLook.current.copy(_look)
        camera.lookAt(_look)
        tweening.current = false

        if (state.viewState === 'interior') {
          _euler.setFromQuaternion(camera.quaternion, 'YXZ')
          yaw.current = _euler.y
          pitch.current = _euler.x
          flying.current = true
        } else if (controls) {
          // OrbitControls keeps a damped residual from the drag or wheel that
          // preceded this transition. Left alone it is applied the moment
          // control is handed back, and the camera drifts off the pose we just
          // arrived at. Flushing it with damping off zeroes the residual, then
          // the pose is re-asserted and the spherical state recomputed from it.
          controls.enableDamping = false
          controls.update()
          controls.enableDamping = true

          camera.position.copy(_pos)
          controls.target.copy(_look)
          controls.update()
          camera.lookAt(_look)

          // Orbit is handed back only in the resting states. While an organ is
          // focused the organ itself turns, so the camera stays put.
          const resting = state.viewState === 'idle' || state.viewState === 'orbiting'
          controls.enableRotate = resting
          controls.enableZoom = resting
        }
      }
      return
    }

    if (state.viewState === 'interior' && flying.current) {
      _euler.set(pitch.current, yaw.current, 0, 'YXZ')
      camera.quaternion.setFromEuler(_euler)

      const k = keys.current
      const forward = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0)
      const strafe = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0)
      const rise = (k.has('e') || k.has(' ') ? 1 : 0) - (k.has('q') ? 1 : 0)

      if (forward || strafe || rise) {
        camera.getWorldDirection(_forward)
        _right.crossVectors(_forward, UP).normalize()
        _move.set(0, 0, 0)
        _move.addScaledVector(_forward, forward)
        _move.addScaledVector(_right, strafe)
        _move.addScaledVector(UP, rise)
        if (_move.lengthSq() > 0) {
          const speed = FLY_SPEED * (k.has('shift') ? FLY_BOOST : 1)
          _move.normalize().multiplyScalar(speed * dt)
          camera.position.add(_move)
          if (camera.position.length() > FLY_RADIUS) camera.position.setLength(FLY_RADIUS)
        }
      }
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.12}
      rotateSpeed={0.8}
      zoomSpeed={0.7}
      minDistance={1.15}
      maxDistance={8}
      target={[0, 0.02, 0]}
    />
  )
}
