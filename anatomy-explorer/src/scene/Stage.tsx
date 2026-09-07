/**
 * The canvas, the lighting, the white ground and the rotating figure rig.
 *
 * The background is flat #FFFFFF with no gradient, no vignette and no grid.
 * The figure and its contact shadow are the only things on screen, which is
 * what lets the interior read at all.
 */
import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Group } from 'three'
import { damp } from 'maath/easing'
import { FLOOR_Y } from '../models/geometry'
import { HOME, shouldAutoRotate, useViewStore } from '../store/viewStore'
import { motionPreference } from '../hooks/useReducedMotion'
import { BodyShell, BodyShellInterior } from './BodyShell'
import { Organs } from './Organs'
import { Circulation } from './Circulation'
import { CameraRig } from './CameraRig'

/** Radians per second while idle. Slow enough to read as presentation, not spin. */
const AUTO_ROTATE_SPEED = 0.16

/**
 * Holds the whole figure. Auto-rotates while idle, and squares back up
 * whenever a state needs a known orientation — a detached organ flies to a
 * fixed anchor in this group's space, so the body has to face front.
 */
function Figure({ children }: { children: React.ReactNode }) {
  const ref = useRef<Group>(null)

  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const s = useViewStore.getState()
    const t = performance.now() / 1000

    if (s.viewState === 'idle' && !motionPreference.reduced) {
      if (shouldAutoRotate(s.viewState, s.lastInteraction, t)) g.rotation.y += dt * AUTO_ROTATE_SPEED
      return
    }
    if (s.viewState === 'orbiting') return

    // organSelected and interior both need the figure facing front.
    const squared = Math.round(g.rotation.y / (Math.PI * 2)) * Math.PI * 2
    if (motionPreference.reduced) g.rotation.y = squared
    else damp(g.rotation, 'y', squared, 0.5, dt)
  })

  return <group ref={ref}>{children}</group>
}

function SceneContents() {
  return (
    <>
      <color attach="background" args={['#ffffff']} />

      {/* One shadow-casting key light, near overhead so the figure sits on a
          short soft pool rather than a long dramatic streak. The fills cast
          nothing: a second shadow pass costs a frame budget nobody sees. */}
      <hemisphereLight args={['#ffffff', '#efe6e2', 1.0]} />
      <directionalLight
        position={[0.7, 5.4, 1.15]}
        intensity={1.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0012}
        shadow-camera-near={1}
        shadow-camera-far={9}
        shadow-camera-left={-1.3}
        shadow-camera-right={1.3}
        shadow-camera-top={1.6}
        shadow-camera-bottom={-1.6}
      />
      <directionalLight position={[-3, 1.4, -2.4]} intensity={0.42} />
      <directionalLight position={[0, -2, 1.5]} intensity={0.24} />

      <Figure>
        <Organs />
        <Circulation />
        <BodyShellInterior />
        <BodyShell />
      </Figure>

      {/* The ground is invisible except where the figure shadows it, so the
          background stays flat white with nothing but the figure on it. */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.004, 0]} raycast={() => null}>
        <planeGeometry args={[8, 8]} />
        <shadowMaterial transparent opacity={0.15} />
      </mesh>

      <CameraRig />
    </>
  )
}

export function Stage() {
  return (
    <Canvas
      flat
      shadows="soft"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      camera={{ position: HOME.position, fov: 42, near: 0.01, far: 60 }}
      onCreated={({ gl }) => {
        // The canvas has a complete keyboard-reachable DOM equivalent in the
        // organ list, so screen readers should not announce it as a graphic.
        // R3F forwards unknown props to its wrapper div, so this is set here.
        gl.domElement.setAttribute('aria-hidden', 'true')
        gl.domElement.setAttribute('tabindex', '-1')
      }}
    >
      <SceneContents />
    </Canvas>
  )
}
