/**
 * The keyboard-reachable parallel navigation.
 *
 * Not a fallback. This is the same interface as picking an organ in the 3D
 * scene, reached differently: the buttons call the same store transitions the
 * raycast handlers do, and hovering one highlights the mesh exactly as
 * hovering the mesh does.
 */
import { ORGAN_ORDER, ORGANS } from '../data/organs'
import { useViewStore } from '../store/viewStore'

export function OrganList() {
  const selected = useViewStore((s) => s.selectedOrgan)
  const hovered = useViewStore((s) => s.hoveredOrgan)
  const toggleOrgan = useViewStore((s) => s.toggleOrgan)
  const setHovered = useViewStore((s) => s.setHovered)

  return (
    <nav className="organ-list" aria-label="Organs and body systems">
      <h2 className="rail-heading">Explore</h2>
      <ul>
        {ORGAN_ORDER.map((id) => {
          const isSelected = selected === id
          return (
            <li key={id}>
              <button
                type="button"
                className="organ-button"
                aria-pressed={isSelected}
                data-active={isSelected || hovered === id ? '' : undefined}
                onClick={() => toggleOrgan(id)}
                onMouseEnter={() => setHovered(id)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(id)}
                onBlur={() => setHovered(null)}
              >
                {ORGANS[id].name}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
