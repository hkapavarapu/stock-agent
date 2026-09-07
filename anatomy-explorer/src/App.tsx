/**
 * Layout, global keyboard handling and the double-click gesture.
 *
 * The canvas is one half of the interface; the DOM rail beside it is the other
 * half, and both drive the same store. Nothing here holds view state of its
 * own.
 */
import { useCallback, useEffect } from 'react'
import { Stage } from './scene/Stage'
import { DetailPanel } from './ui/DetailPanel'
import { OrganList } from './ui/OrganList'
import { Controls, Hints } from './ui/Controls'
import { useViewStore } from './store/viewStore'
import { useReducedMotion } from './hooks/useReducedMotion'
import { organPickRecent } from './scene/pickGuard'

export default function App() {
  const selected = useViewStore((s) => s.selectedOrgan)
  const viewState = useViewStore((s) => s.viewState)
  const reducedMotion = useReducedMotion()

  // Esc is the universal escape hatch, valid from every state.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const tag = (document.activeElement?.tagName ?? '').toLowerCase()
      if (tag === 'input' || tag === 'textarea') return
      useViewStore.getState().exitToHome()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Double-click flies in, or back out. An organ pick fires its own click and
  // a dblclick together, so recent picks are ignored here.
  const onDoubleClick = useCallback(() => {
    if (organPickRecent()) return
    const store = useViewStore.getState()
    if (store.viewState === 'interior') store.exitToHome()
    else store.enterInterior()
  }, [])

  return (
    <div className="app" data-view={viewState} data-panel={selected ? '' : undefined}>
      <div className="canvas-wrap" onDoubleClick={onDoubleClick}>
        <Stage />
      </div>

      <header className="masthead">
        <h1>Human Anatomy Explorer</h1>
        <p>An interactive, translucent tour of the body and what keeps it working.</p>
      </header>

      <OrganList />

      <div className="hint-bar">
        <Hints />
      </div>

      <Controls reducedMotion={reducedMotion} />

      {/* Panel content is announced when it opens. */}
      <div
        className="panel-region"
        role="region"
        aria-live="polite"
        aria-label="Organ detail"
        data-open={selected ? '' : undefined}
      >
        {selected && <DetailPanel id={selected} />}
      </div>
    </div>
  )
}
