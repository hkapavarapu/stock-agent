/**
 * Scene controls and the interaction hints.
 *
 * Every control here is a real button driving a store transition, so the whole
 * state machine is operable from the keyboard with no pointer at all.
 */
import { useViewStore } from '../store/viewStore'

export function Controls({ reducedMotion }: { reducedMotion: boolean }) {
  const viewState = useViewStore((s) => s.viewState)
  const bloodFlow = useViewStore((s) => s.bloodFlow)
  const toggleBloodFlow = useViewStore((s) => s.toggleBloodFlow)
  const exitToHome = useViewStore((s) => s.exitToHome)
  const enterInterior = useViewStore((s) => s.enterInterior)

  const inside = viewState === 'interior'

  return (
    <div className="controls">
      <button type="button" className="control" onClick={exitToHome}>
        Reset view
      </button>
      <button
        type="button"
        className="control"
        onClick={() => (inside ? exitToHome() : enterInterior())}
      >
        {inside ? 'Exit interior' : 'Enter interior'}
      </button>
      <button
        type="button"
        className="control"
        onClick={toggleBloodFlow}
        aria-pressed={bloodFlow}
        disabled={reducedMotion}
        title={reducedMotion ? 'Blood flow is stilled because reduced motion is on' : undefined}
      >
        {bloodFlow ? 'Hide blood flow' : 'Show blood flow'}
      </button>
    </div>
  )
}

export function Hints() {
  const viewState = useViewStore((s) => s.viewState)

  if (viewState === 'interior') {
    return (
      <p className="hints">
        Drag to look. <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows to move,{' '}
        <kbd>Q</kbd>/<kbd>E</kbd> for down and up, <kbd>Shift</kbd> to go faster.{' '}
        <kbd>Esc</kbd> to come back out.
      </p>
    )
  }

  return (
    <p className="hints">
      Drag to rotate, scroll to zoom. Click an organ for detail. Double-click to fly inside.
    </p>
  )
}
