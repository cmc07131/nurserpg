#!/usr/bin/env node
/**
 * The midwife bench (perform: midwife), done right the way a player does it. The first clamp is a tap on the
 * cord picture at 4 cm. Every step must pass its goals when Next is pressed.
 * node scripts/verify/journeys/midwife.mjs
 */
import { finish, launch, openBench } from '../lib.mjs'

const LINES = [
  'Controls the crowning head and guards the perineum',
  'Feels for a nuchal cord and finds none',
  'Delivers the shoulders with gentle traction, anterior then posterior',
  'Delivers the trunk and the legs',
  'Clamps at least 2.5 cm from the umbilicus and cuts between the clamps',
  'Delivers the placenta by controlled cord traction and hands care to the nurse',
]

const h = await launch()
let ok = true

/** Next, and the step must have passed its goals: a review opening is a failure of the journey. */
function stepper(ctx, prefix, stops) {
  return async () => {
    const at = await ctx.step()
    await ctx.page.getByTestId(`${prefix}-next`).click()
    await ctx.page.waitForTimeout(150)
    if (await ctx.page.locator('[data-review]').count()) {
      stops.push({ at, goals: (await ctx.page.getByTestId(`${prefix}-goals`).innerText()).replace(/\n+/g, ' | ') })
      await ctx.page.getByTestId(`${prefix}-review-anyway`).click()
      await ctx.page.waitForTimeout(150)
    }
  }
}

const ctx = await openBench(h.url, 'midwife', 'midwife')
const { page } = ctx
const stops = []
const next = stepper(ctx, 'midwife', stops)
let facts = {}
try {
  const click = async (id) => {
    await page.getByTestId(id).click()
  }
  await click('midwife-crown-head')
  await click('midwife-crown-perineum')
  await ctx.shot('01-crown')
  await next()
  await click('midwife-nuchal-feel')
  await ctx.shot('02-nuchal')
  await next()
  await click('midwife-shoulders-off')
  await click('midwife-shoulders-sides')
  await click('midwife-shoulders-down')
  await click('midwife-shoulders-up')
  await ctx.shot('03-shoulders')
  await next()
  await ctx.shot('04a-trunk-start')
  await click('midwife-trunk-neck')
  await ctx.shot('04b-trunk-supported')
  await click('midwife-trunk-body')
  await ctx.shot('04-trunk')
  await next()
  // CLAMP_PICTURE: umbilicus x=48, cord y=62, 20 px per cm. 128 is 4.0 cm, past 2.5.
  await ctx.tap('midwife-clamp-picture', 240, 120, 128, 62)
  await click('midwife-clamp-far')
  await click('midwife-clamp-cut')
  await ctx.shot('05-clamp')
  await next()
  await click('midwife-cct-guard')
  await click('midwife-cct-cord')
  await click('midwife-cct-pull')
  await click('midwife-cct-twist')
  await ctx.shot('06-placenta')
  await next()
  await page.getByTestId('midwife-check-done').click()
  await page.waitForTimeout(200)
  const result = await page.evaluate(() => window.__result)
  const marks = result?.marks ?? []
  const missing = LINES.filter((line) => !marks.includes(line))
  facts = { stops, marks, missing, faults: result?.faults ?? [] }
  ok = (await finish(ctx, stops.length === 0 && missing.length === 0, facts)) && ok
} catch (e) {
  await ctx.shot('error').catch(() => undefined)
  ok = (await finish(ctx, false, { ...facts, stops, error: String(e) })) && false
}
h.stop()
process.exit(ok ? 0 : 1)
