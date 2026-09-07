/* oxlint-disable react/immutability --
 * Materials, uniforms and object matrices are mutated in place inside
 * `useFrame`. That is deliberate and is the correct pattern here: routing
 * per-frame values through React state would re-render the tree sixty times a
 * second and lose the frame budget entirely. The mutated objects are created
 * by `useMemo` in this file, are owned by this component alone, and are
 * disposed on unmount.
 */
/**
 * The translucent skin shell.
 *
 * A Fresnel falloff does the work: alpha rises toward the silhouette and
 * approaches zero across surfaces facing the camera, so the figure's outline
 * is legible while the interior reads straight through it. That is cheaper
 * and more controllable than a transmissive material, and it holds 60fps on
 * integrated graphics.
 *
 * The shell never receives raycasts. Without that, the skin would eat every
 * click meant for the organs behind it.
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, Color, DoubleSide, NormalBlending, ShaderMaterial } from 'three'
import { damp } from 'maath/easing'
import { buildBodyShell } from '../models/geometry'
import { useViewStore } from '../store/viewStore'
import { motionPreference } from '../hooks/useReducedMotion'

const vertexShader = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewW;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewW = normalize(cameraPosition - worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uPower;
  uniform float uBase;
  varying vec3 vNormalW;
  varying vec3 vViewW;
  void main() {
    float facing = abs(dot(normalize(vNormalW), normalize(vViewW)));
    float rim = pow(1.0 - facing, uPower);
    float alpha = (rim + uBase) * uOpacity;
    if (alpha < 0.0025) discard;
    gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 1.0));
  }
`

/** Skin opacity per view state. Inside the body, the shell all but disappears. */
const OPACITY: Record<string, number> = {
  idle: 1,
  orbiting: 1,
  organSelected: 0.42,
  interior: 0.06,
}

export function BodyShell() {
  const geometry = useMemo(() => buildBodyShell(), [])
  const matRef = useRef<ShaderMaterial>(null)

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uColor: { value: new Color('#b8806f') },
          uOpacity: { value: 1 },
          uPower: { value: 2.4 },
          uBase: { value: 0.035 },
        },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        // Normal blending reads correctly on a white ground; additive washes out.
        blending: NormalBlending,
      }),
    [],
  )

  useEffect(() => {
    matRef.current = material
    return () => {
      material.dispose()
      geometry.dispose()
    }
  }, [material, geometry])

  useFrame((_, dt) => {
    const target = OPACITY[useViewStore.getState().viewState] ?? 1
    const u = material.uniforms.uOpacity
    if (motionPreference.reduced) u.value = target
    else damp(u, 'value', target, 0.28, dt)
  })

  return (
    // Drawn last and never picked, so it blends over the interior without
    // stealing pointer events from the organs.
    <mesh geometry={geometry} castShadow raycast={() => null} renderOrder={20} frustumCulled={false}>
      <primitive object={material} attach="material" />
    </mesh>
  )
}

/**
 * A faint inner surface, drawn back-faces-only. It gives the shell a sense of
 * volume from inside during free-flow without adding a second full material.
 */
export function BodyShellInterior() {
  const geometry = useMemo(() => buildBodyShell(), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} raycast={() => null} renderOrder={19} frustumCulled={false}>
      <meshBasicMaterial color="#f4e6e0" side={BackSide} transparent opacity={0.08} depthWrite={false} />
    </mesh>
  )
}
