/**
 * Shared timing guard between organ picking and the canvas double-click.
 *
 * A double-click on an organ produces both an organ click and a DOM
 * `dblclick`. Without this, selecting an organ would also fly the camera into
 * the body. Organ handlers stamp the time; the double-click handler ignores
 * anything that lands inside the window.
 */
export const pickGuard = {
  lastOrganPointerAt: -10,
  /** Seconds after an organ pick during which a double-click is suppressed. */
  window: 0.45,
}

export const stampOrganPick = () => {
  pickGuard.lastOrganPointerAt = performance.now() / 1000
}

export const organPickRecent = () =>
  performance.now() / 1000 - pickGuard.lastOrganPointerAt < pickGuard.window
