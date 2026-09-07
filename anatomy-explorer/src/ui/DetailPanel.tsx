/**
 * The organ detail panel. Slides in from the right, scrolls, and reads its
 * entire contents from `src/data/organs.ts`. No anatomy text lives here.
 *
 * The panel is inside an ARIA live region declared by its parent, so opening
 * it is announced. Focus moves to the heading on open so a keyboard user
 * lands in the new content rather than staying on the list.
 */
import { useEffect, useRef } from 'react'
import { DISCLAIMER, ORGANS, type OrganId } from '../data/organs'
import { useViewStore } from '../store/viewStore'

export function DetailPanel({ id }: { id: OrganId }) {
  const organ = ORGANS[id]
  const clearSelection = useViewStore((s) => s.clearSelection)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
    scrollRef.current?.scrollTo({ top: 0 })
  }, [id])

  return (
    <aside className="panel" aria-labelledby="panel-heading">
      <div className="panel-scroll" ref={scrollRef}>
        <button className="panel-close" onClick={clearSelection} aria-label="Close detail panel">
          Close
        </button>

        <p className="panel-eyebrow">{organ.system}</p>
        <h2 className="panel-title" id="panel-heading" tabIndex={-1} ref={headingRef}>
          {organ.name}
        </h2>
        <p className="panel-summary">{organ.summary}</p>

        <section className="panel-section">
          <h3>What it does</h3>
          {organ.whatItDoes.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </section>

        <section className="panel-section">
          <h3>Keeping it healthy</h3>
          <dl className="panel-defs">
            {organ.keepingItHealthy.map((s) => (
              <div key={s.heading}>
                <dt>{s.heading}</dt>
                <dd>{s.body}</dd>
              </div>
            ))}
          </dl>
          {organ.treatmentNote && <p className="panel-note">{organ.treatmentNote}</p>}
        </section>

        <section className="panel-section">
          <h3>Common conditions</h3>
          <ul className="panel-list">
            {organ.commonConditions.map((c) => (
              <li key={c.name}>
                <span className="panel-term">{c.name}</span>
                <span className="panel-desc">{c.description}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel-section">
          <h3>Warning signs</h3>
          <p className="panel-lede">Symptoms that warrant seeing a doctor.</p>
          <ul className="panel-signs">
            {organ.warningSigns.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </section>
      </div>

      <p className="panel-disclaimer">{DISCLAIMER}</p>
    </aside>
  )
}
