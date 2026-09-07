/**
 * Runnable acceptance checks for the brief's criteria.
 *
 *   npm run build && npm run preview        # in one terminal
 *   npm run acceptance                      # in another
 *
 * Set ACCEPTANCE_URL to point at a different server, and CHROMIUM_PATH if
 * Playwright's bundled browser is not where it expects. WebGL runs on
 * SwiftShader so the run is headless-safe and reproducible; that makes the
 * frame rate low, which is why the timing checks below measure elapsed
 * wall-clock rather than counting frames.
 *
 * Two notes on method, because naive pixel diffs lie here:
 *  - The blood flows continuously, so any two frames differ. Rotation checks
 *    turn the flow off first.
 *  - Hover and focus styling on a DOM control changes the frame too, so the
 *    pointer is parked and focus dropped before every comparison.
 */
import { chromium } from 'playwright'

const URL = process.env.ACCEPTANCE_URL ?? 'http://127.0.0.1:4173/'
const EXECUTABLE = process.env.CHROMIUM_PATH || undefined
const LAUNCH = {
  ...(EXECUTABLE ? { executablePath: EXECUTABLE } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
}

let failures = 0
const ok = (label, pass, extra = '') => {
  if (!pass) failures++
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}${extra ? '  — ' + extra : ''}`)
}

const errors = []
const watch = (page) => {
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`)
  })
}

/**
 * Count pixels differing between two PNG captures. Decoding happens in a
 * separate blank page, so the app's own console stays clean and the capture
 * loop is never slowed by it. Exact equality is too strict for timing checks:
 * easing leaves sub-pixel residue for a frame or two, while a rotating figure
 * moves thousands of pixels at once.
 */
const diffPixels = (helper, a, b) =>
  helper.evaluate(async ([x, y]) => {
    const load = (d) =>
      new Promise((r) => {
        const i = new Image()
        i.onload = () => r(i)
        i.src = 'data:image/png;base64,' + d
      })
    const [ia, ib] = await Promise.all([load(x), load(y)])
    const c = document.createElement('canvas')
    c.width = ia.width
    c.height = ia.height
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(ia, 0, 0)
    const da = g.getImageData(0, 0, c.width, c.height).data
    g.clearRect(0, 0, c.width, c.height)
    g.drawImage(ib, 0, 0)
    const db = g.getImageData(0, 0, c.width, c.height).data
    let n = 0
    for (let i = 0; i < da.length; i += 4) {
      if (
        Math.abs(da[i] - db[i]) > 3 ||
        Math.abs(da[i + 1] - db[i + 1]) > 3 ||
        Math.abs(da[i + 2] - db[i + 2]) > 3
      ) n++
    }
    return n
  }, [a, b])

/** Park the pointer off the controls and drop focus, so styling never pollutes a diff. */
const neutral = async (page) => {
  await page.mouse.move(980, 240)
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur())
  await page.waitForTimeout(250)
}

const browser = await chromium.launch(LAUNCH)

/* ------------------------------------------------------------------ *
 * Keyboard access, panel content and every path back to idle
 * ------------------------------------------------------------------ */
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
  watch(page)
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(2500)

  let reached = null
  for (let i = 0; i < 40 && !reached; i++) {
    await page.keyboard.press('Tab')
    const cls = await page.evaluate(() => document.activeElement?.className ?? '')
    if (cls.includes('organ-button')) reached = await page.evaluate(() => document.activeElement.textContent)
  }
  ok('keyboard reaches the organ list', !!reached, reached ?? 'never focused an organ button')

  await page.keyboard.press('Enter')
  await page.waitForTimeout(700)
  ok('Enter opens the detail panel', (await page.textContent('#panel-heading')) === reached)
  ok('focus moves into the new panel content', await page.evaluate(() => document.activeElement?.id === 'panel-heading'))
  ok('panel sits in a polite live region', (await page.getAttribute('.panel-region', 'aria-live')) === 'polite')
  ok('canvas is hidden from screen readers', (await page.getAttribute('canvas', 'aria-hidden')) === 'true')

  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)

  const names = await page.$$eval('.organ-button', (b) => b.map((x) => x.textContent.trim()))
  let allOpen = true
  for (const n of names) {
    await page.getByRole('button', { name: n, exact: true }).click()
    await page.waitForTimeout(160)
    if ((await page.textContent('#panel-heading').catch(() => null)) !== n) {
      allOpen = false
      console.log('   could not open:', n)
    }
  }
  ok(`all ${names.length} organs open their own detail`, allOpen)

  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)
  ok('Escape closes the panel', (await page.$('#panel-heading')) === null)

  const hint = () => page.textContent('.hints')
  await page.getByRole('button', { name: 'Liver', exact: true }).click()
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'Enter interior' }).click()
  await page.waitForTimeout(2200)
  ok('organSelected -> interior', (await hint()).includes('Drag to look'))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(2200)
  ok('interior -> idle via Escape', (await hint()).includes('Drag to rotate'))

  await page.mouse.dblclick(1150, 400)
  await page.waitForTimeout(2200)
  ok('double-click on empty space enters the interior', (await hint()).includes('Drag to look'))
  await page.mouse.dblclick(1150, 400)
  await page.waitForTimeout(2200)
  ok('double-click again exits the interior', (await hint()).includes('Drag to rotate'))

  const heart = await page.evaluate(() => {
    const r = document.querySelector('canvas').getBoundingClientRect()
    return { x: r.width / 2 - 6, y: r.height / 2 - 148 }
  })
  await page.mouse.dblclick(heart.x, heart.y)
  await page.waitForTimeout(1200)
  ok('double-click on an organ selects it rather than flying inside', (await hint()).includes('Drag to rotate'))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(800)

  await page.getByRole('button', { name: 'Hide blood flow' }).click()
  await page.waitForTimeout(300)
  ok('blood flow toggles off', !!(await page.$('button:has-text("Show blood flow")')))
  await page.getByRole('button', { name: 'Show blood flow' }).click()
  await page.close()
}

/* ------------------------------------------------------------------ *
 * Hover: label, cursor, and the rail mirroring the scene
 * ------------------------------------------------------------------ */
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
  watch(page)
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(2500)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)

  const r = await page.evaluate(() => {
    const b = document.querySelector('canvas').getBoundingClientRect()
    return { w: b.width, h: b.height }
  })
  const x = r.w / 2 + 20
  const y = r.h / 2 - 75
  await page.mouse.move(x, y)
  await page.waitForTimeout(700)
  ok('hovering an organ shows a floating label', !!(await page.textContent('.organ-label').catch(() => null)))
  ok('cursor becomes a pointer', (await page.evaluate(() => getComputedStyle(document.body).cursor)) === 'pointer')
  ok('the rail mirrors the hover', await page.evaluate(() => !!document.querySelector('.organ-button[data-active]')))
  await page.mouse.click(x, y)
  await page.waitForTimeout(1200)
  ok('clicking the mesh opens its panel', !!(await page.textContent('#panel-heading').catch(() => null)))
  await page.mouse.move(20, 500)
  await page.waitForTimeout(500)
  ok('cursor resets on pointer-out', (await page.evaluate(() => getComputedStyle(document.body).cursor)) !== 'pointer')
  await page.close()
}

/* ------------------------------------------------------------------ *
 * Idle auto-rotation, with the flow stilled so only rotation moves
 * ------------------------------------------------------------------ */
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  watch(page)
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(2200)
  await page.getByRole('button', { name: 'Hide blood flow' }).click()
  await neutral(page)
  const shot = async () => (await page.locator('canvas').screenshot()).toString('base64')

  // Escape restarts the idle delay without moving the camera, so the time from
  // there until the figure visibly turns is the delay itself. Frames are
  // captured first and compared afterwards, so decoding never skews the clock.
  await page.keyboard.press('Escape')
  const t0 = Date.now()
  const series = [{ t: 0, img: await shot() }]
  while (Date.now() - t0 < 7000) {
    await page.waitForTimeout(150)
    series.push({ t: (Date.now() - t0) / 1000, img: await shot() })
  }
  const helper = await browser.newPage()
  const MOVED = 2500
  let resumedAt = null
  for (const f of series.slice(1)) {
    if ((await diffPixels(helper, series[0].img, f.img)) > MOVED) { resumedAt = f.t; break }
  }
  await helper.close()
  console.log(`      auto-rotation resumed ${resumedAt === null ? 'never' : resumedAt.toFixed(1) + 's'} after the last input`)
  ok('figure holds still inside the idle delay', resumedAt !== null && resumedAt >= 2.5, `${resumedAt ?? 'never moved'}`)
  ok('auto-rotation resumes after the idle delay', resumedAt !== null && resumedAt <= 5.0, `${resumedAt ?? 'never moved'}`)

  // Holding the pointer down pins the figure for as long as it is held, well
  // past the idle delay. The pointer is not moved, so orbit easing contributes
  // nothing and any drift would be the figure turning.
  await page.mouse.move(600, 400)
  await page.mouse.down()
  await page.waitForTimeout(1500)
  const held = await shot()
  await page.waitForTimeout(4000)
  const stillHeld = await shot()
  await page.mouse.up()
  const helper2 = await browser.newPage()
  const drift = await diffPixels(helper2, held, stillHeld)
  await helper2.close()
  ok('auto-rotation pauses while dragging', drift < MOVED, `${drift} px drifted over 4s`)
  await page.close()
}

/* ------------------------------------------------------------------ *
 * Camera: orbit, clamped dolly, free flight, and exact returns home
 * ------------------------------------------------------------------ */
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' })
  watch(page)
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(2000)
  const shot = async () => (await page.locator('canvas').screenshot()).toString('base64')
  const settle = async (tries = 40) => {
    let prev = await shot()
    for (let i = 0; i < tries; i++) {
      await page.waitForTimeout(180)
      const next = await shot()
      if (next === prev) return next
      prev = next
    }
    return prev
  }
  const wheel = async (dy, n) => {
    await page.mouse.move(600, 400)
    for (let i = 0; i < n; i++) await page.mouse.wheel(0, dy)
    await neutral(page)
  }

  await neutral(page)
  const home = await settle()

  await page.mouse.move(600, 400)
  await page.mouse.down()
  await page.mouse.move(780, 400, { steps: 14 })
  await page.mouse.up()
  await neutral(page)
  const orbited = await settle()
  ok('dragging orbits the camera', orbited !== home)

  await wheel(-240, 5)
  const dollied = await settle()
  ok('scroll dollies the camera in', dollied !== orbited)

  await wheel(-300, 60)
  const near = await settle()
  await wheel(-300, 20)
  ok('dolly is clamped at the near limit', near === (await settle()))

  await wheel(300, 80)
  const far = await settle()
  await wheel(300, 20)
  ok('dolly is clamped at the far limit', far === (await settle()))

  await page.getByRole('button', { name: 'Reset view' }).click()
  await neutral(page)
  ok('reset returns to the exact home camera', (await settle()) === home)

  await page.getByRole('button', { name: 'Enter interior' }).click()
  await page.waitForTimeout(1000)
  await neutral(page)
  const inside = await settle()
  ok('interior is a different view', inside !== home)

  await page.keyboard.down('w')
  await page.waitForTimeout(1000)
  await page.keyboard.up('w')
  const flown = await settle()
  ok('W flies the camera forward', flown !== inside)

  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(800)
  await page.keyboard.up('ArrowLeft')
  const strafed = await settle()
  ok('arrow keys also move', strafed !== flown)

  await page.mouse.move(600, 400)
  await page.mouse.down()
  await page.mouse.move(770, 440, { steps: 14 })
  await page.mouse.up()
  await neutral(page)
  ok('drag looks around inside', (await settle()) !== strafed)

  await page.keyboard.press('Escape')
  await neutral(page)
  ok('exit returns to the exact home camera', (await settle()) === home)

  await page.getByRole('button', { name: 'Spleen', exact: true }).click()
  await page.waitForTimeout(600)
  await page.keyboard.press('Escape')
  await neutral(page)
  ok('organ focus round trip returns to the exact home camera', (await settle()) === home)
  await page.close()
}

/* ------------------------------------------------------------------ *
 * prefers-reduced-motion: instant, and completely still
 * ------------------------------------------------------------------ */
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 }, reducedMotion: 'reduce' })
  watch(page)
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(2000)
  const shot = async () => (await page.locator('canvas').screenshot()).toString('base64')

  ok('blood flow control is stilled', (await page.getAttribute('button:has-text("blood flow")', 'disabled')) !== null)
  const a = await shot()
  await page.waitForTimeout(1400)
  ok('scene is completely still', a === (await shot()))

  await page.getByRole('button', { name: 'Kidneys', exact: true }).click()
  await page.waitForTimeout(180)
  const early = await shot()
  await page.waitForTimeout(1200)
  ok('organ focus is instant, not tweened', early === (await shot()))
  ok('panel still opens', (await page.textContent('#panel-heading')) === 'Kidneys')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(700)
  ok('Escape still returns home', (await page.$('#panel-heading')) === null)
  await page.close()
}

/* ------------------------------------------------------------------ *
 * Render budget and allocation behaviour
 * ------------------------------------------------------------------ */
{
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  watch(page)
  await page.addInitScript(() => {
    window.__gpu = { calls: 0, tris: 0, frames: 0 }
    const P = WebGL2RenderingContext.prototype
    const de = P.drawElements
    const dei = P.drawElementsInstanced
    const da = P.drawArrays
    P.drawElements = function (m, c, ...r) { window.__gpu.calls++; window.__gpu.tris += c / 3; return de.call(this, m, c, ...r) }
    P.drawElementsInstanced = function (m, c, t, o, n) { window.__gpu.calls++; window.__gpu.tris += (c / 3) * n; return dei.call(this, m, c, t, o, n) }
    P.drawArrays = function (m, f, c) { window.__gpu.calls++; window.__gpu.tris += c / 3; return da.call(this, m, f, c) }
    const tick = () => { window.__gpu.frames++; requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
  })
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(4000)

  await page.evaluate(() => Object.assign(window.__gpu, { calls: 0, tris: 0, frames: 0 }))
  await page.waitForTimeout(3000)
  const g = await page.evaluate(() => ({ ...window.__gpu }))
  const calls = g.calls / g.frames
  const tris = g.tris / g.frames
  console.log(`      draw calls/frame ${calls.toFixed(1)}   triangles/frame ${Math.round(tris).toLocaleString()}`)
  ok('draw calls stay within budget', calls <= 40, `${calls.toFixed(1)} per frame`)
  ok('triangle count stays within budget', tris <= 250000, `${Math.round(tris).toLocaleString()} per frame`)

  const h1 = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0)
  await page.waitForTimeout(8000)
  const h2 = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0)
  const growth = (h2 - h1) / 1e6
  console.log(`      heap over 8s of animation ${(h1 / 1e6).toFixed(1)}MB -> ${(h2 / 1e6).toFixed(1)}MB`)
  ok('frame loop does not allocate', h1 === 0 || growth < 8, `${growth.toFixed(1)}MB growth`)
  await page.close()
}

ok('zero console errors or warnings', errors.length === 0, errors.join(' | '))

await browser.close()
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed')
process.exit(failures ? 1 : 0)
