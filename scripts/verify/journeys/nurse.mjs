#!/usr/bin/env node
/**
 * The A&E nurse bench (perform: nurse), done right the way a player does it. History first, then signs,
 * then the other ten stations. Every step must pass its goals when Next is pressed.
 * node scripts/verify/journeys/nurse.mjs
 */
import { finish, launch, openBench } from '../lib.mjs'

const LINES = [
  'Takes the focused obstetric history',
  'Spots the signs of imminent birth',
  'Stays, explains, and prepares here instead of transferring',
  'Puts her in the dorsal recumbent position',
  'Sets up the sterile field in order',
  'Coaches the push with the contraction',
  'Times, dries, scores, clamps after 60 seconds, and hands the baby over',
  'Palpates for a second twin, then gives syntometrine IM',
  'Sees the signs of placental separation',
  'Checks vessels, insertion, membranes, cotyledons, and weight',
  'Collects cord blood, red bottle first, then purple, and labels both',
  'Checks the mother and transfers with an escort',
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

const ctx = await openBench(h.url, 'nurse', 'nurse')
const { page } = ctx
const stops = []
const next = stepper(ctx, 'nurse', stops)
let facts = {}
try {
  const click = async (id) => {
    await page.getByTestId(id).click()
  }
  const askQuestion = async (id) => {
    const btn = page.getByTestId(id)
    const tag = await btn.evaluate((el) => el.tagName)
    if (tag !== 'BUTTON') throw new Error(`${id} should be a question button, not a picture hit (${tag})`)
    await btn.click()
  }
  await askQuestion('nurse-ask-contractions')
  await askQuestion('nurse-ask-membrane')
  await askQuestion('nurse-ask-gravida')
  await askQuestion('nurse-ask-maturity')
  await askQuestion('nurse-ask-antenatal')
  await askQuestion('nurse-ask-medical')
  await askQuestion('nurse-ask-allergy')
  await ctx.shot('01-history')
  const nextLabel = async (want) => {
    const text = (await page.getByTestId('nurse-next').innerText()).replace(/\s+/g, ' ').replace(/▶/g, '').trim()
    if (text !== want) throw new Error(`next button should read "${want}", got "${text}"`)
    const nextBox = await page.getByTestId('nurse-next').boundingBox()
    const goalsBox = await page.getByTestId('nurse-goals').boundingBox()
    const backBox = await page.getByTestId('nurse-back').boundingBox()
    if (!nextBox || !goalsBox || !backBox) throw new Error('missing next/goals/back boxes')
    if (!(nextBox.y > goalsBox.y + goalsBox.height - 1 && nextBox.y > backBox.y + backBox.height - 1)) {
      throw new Error(`Next step should sit below the goals card and Back/Redo (next y=${nextBox.y}, goals bottom=${goalsBox.y + goalsBox.height}, back bottom=${backBox.y + backBox.height})`)
    }
  }
  await nextLabel('Next step: Signs')
  await next()
  await click('nurse-sign-crowning')
  await click('nurse-sign-perineum')
  await click('nurse-sign-anus')
  await click('nurse-sign-push')
  await ctx.shot('02-signs')
  await next()
  await click('nurse-plan-b')
  await ctx.shot('03-plan')
  await next()
  await click('nurse-position-a')
  await ctx.shot('04-position')
  await next()
  const performFieldAction = async (fromId, toId, scrub = false) => {
    const from = page.getByTestId(fromId)
    const to = page.getByTestId(toId)
    await from.scrollIntoViewIfNeeded()
    const a = await from.boundingBox()
    if (!a) throw new Error(`missing box ${fromId}`)
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    await to.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' }))
    const b = await to.boundingBox()
    if (!b) throw new Error(`missing box ${toId}`)
    const cx = b.x + b.width / 2
    const cy = b.y + b.height / 2
    await page.mouse.move(cx, cy, { steps: 14 })
    if (scrub) {
      for (const dx of [-24, 24, -24, 24, -18, 18]) await page.mouse.move(cx + dx, cy, { steps: 5 })
    }
    await page.mouse.up()
    await page.waitForTimeout(60)
    if ((await to.getAttribute('data-on')) === null) throw new Error(`${toId} did not complete action from ${fromId}`)
  }
  await performFieldAction('nurse-field-ppe', 'nurse-field-target-nurse')
  await performFieldAction('nurse-field-cleanse', 'nurse-field-target-perineum', true)
  await performFieldAction('nurse-field-drape', 'nurse-field-target-buttocks')
  await performFieldAction('nurse-field-pad', 'nurse-field-target-anus')
  await performFieldAction('nurse-field-dish', 'nurse-field-target-field')
  await ctx.shot('05-field')
  await next()
  const drag = async (fromId, toId) => {
    const from = page.getByTestId(fromId)
    const to = page.getByTestId(toId)
    await from.scrollIntoViewIfNeeded()
    const a = await from.boundingBox()
    if (!a) throw new Error(`missing box ${fromId}`)
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    await to.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' }))
    const b = await to.boundingBox()
    if (!b) throw new Error(`missing box ${toId}`)
    await page.mouse.move(b.x + b.width / 2, b.y + Math.min(28, b.height / 2), { steps: 16 })
    await page.mouse.up()
    await page.waitForTimeout(40)
    const placed = await to.getAttribute('data-placed')
    const want = fromId.replace('nurse-', '')
    if (placed !== want) throw new Error(`${toId} should hold ${want}, holds ${placed}`)
  }
  const notChip = async (id) => {
    const cls = (await page.getByTestId(id).getAttribute('class')) ?? ''
    if (cls.includes('nurse-ask-q')) throw new Error(`${id} is still a choice chip`)
  }
  const rub = async (id) => {
    const el = page.getByTestId(id)
    await el.scrollIntoViewIfNeeded()
    const b = await el.boundingBox()
    if (!b) throw new Error(`missing box ${id}`)
    const x = b.x + b.width / 2
    const y = b.y + Math.min(b.height / 2, 36)
    await page.mouse.move(x - 20, y)
    await page.mouse.down()
    for (const dx of [24, -24, 24, -24, 24]) await page.mouse.move(x + dx, y, { steps: 6 })
    await page.mouse.up()
    await page.waitForTimeout(40)
    if ((await el.getAttribute('data-on')) === null) throw new Error(`${id} did not register the rub`)
  }
  const carry = async (fromId, toId) => {
    const from = page.getByTestId(fromId)
    const to = page.getByTestId(toId)
    await from.scrollIntoViewIfNeeded()
    const a = await from.boundingBox()
    if (!a) throw new Error(`missing box ${fromId}`)
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    await to.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' }))
    const b = await to.boundingBox()
    if (!b) throw new Error(`missing box ${toId}`)
    await page.mouse.move(b.x + b.width / 2, b.y + Math.min(28, b.height / 2), { steps: 16 })
    await page.mouse.up()
    await page.waitForTimeout(40)
    if ((await to.getAttribute('data-on')) === null) throw new Error(`${toId} did not take the drop from ${fromId}`)
  }
  const lift = async (id) => {
    const el = page.getByTestId(id)
    await el.scrollIntoViewIfNeeded()
    const b = await el.boundingBox()
    if (!b) throw new Error(`missing box ${id}`)
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await page.mouse.down()
    await page.mouse.move(b.x + b.width / 2 + 10, b.y + b.height / 2, { steps: 6 })
    await page.mouse.up()
    await page.waitForTimeout(40)
    if ((await el.getAttribute('data-on')) === null) throw new Error(`${id} was not picked up`)
  }
  const coach = async (id, phase) => {
    for (let attempt = 0; attempt < 2; attempt++) {
      await page.waitForFunction((want) => document.querySelector('[data-testid="nurse-ctg"]')?.getAttribute('data-phase') === want, phase, { timeout: 15000 })
      await click(id)
      if ((await page.getByTestId(id).getAttribute('data-on')) !== null) return
    }
    throw new Error(`${id} was not accepted on the ${phase} wave`)
  }
  await notChip('nurse-push-rise')
  await coach('nurse-push-rise', 'rise')
  await coach('nurse-push-fade', 'fade')
  await page.waitForFunction(() => {
    const cv = document.querySelector('[data-testid="nurse-ctg"] canvas')
    if (!(cv instanceof HTMLCanvasElement)) return false
    const c = cv.getContext('2d')
    if (!c || cv.width < 10 || cv.height < 10) return false
    const data = c.getImageData(0, 0, cv.width, cv.height).data
    let n = 0
    for (let i = 0; i < data.length; i += 16) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      if ((g > 160 && g > r + 40) || (b > 150 && b > r + 30)) n += 1
    }
    return n >= 20
  }, null, { timeout: 5000 })
  await page.evaluate(() => {
    const el = document.querySelector('[data-testid="nurse-bench"] > div')
    if (el) el.scrollTop = 0
  })
  await ctx.shot('06-push')
  await next()
  await notChip('nurse-newborn-time')
  await click('nurse-newborn-time')
  await rub('nurse-baby')
  await click('nurse-newborn-apgar')
  await page.waitForFunction(() => Number(document.querySelector('[data-testid="nurse-birth-clock"]')?.getAttribute('data-seconds') || 0) >= 60, null, { timeout: 20000 })
  await click('nurse-newborn-cord')
  await click('nurse-newborn-handover')
  await ctx.shot('07-newborn')
  await next()
  await rub('nurse-drug-abdomen')
  await click('nurse-drug-thigh')
  await ctx.shot('08-drug')
  await next()
  await notChip('nurse-sep-cord')
  await click('nurse-sep-cord')
  await click('nurse-sep-blood')
  await click('nurse-sep-abdomen')
  await click('nurse-sep-placenta')
  await ctx.shot('09-separation')
  await next()
  await click('nurse-placenta-vessels')
  await click('nurse-placenta-insertion')
  await click('nurse-placenta-complete')
  await drag('nurse-placenta-weight', 'nurse-scale')
  await ctx.shot('10-placenta')
  await next()
  await lift('nurse-blood-syringe')
  await carry('nurse-blood-syringe', 'nurse-blood-vein')
  await carry('nurse-blood-syringe', 'nurse-blood-red')
  await carry('nurse-blood-syringe', 'nurse-blood-purple')
  await carry('nurse-blood-label', 'nurse-blood-bottles')
  await ctx.shot('11-blood')
  await next()
  await rub('nurse-mum-abdomen')
  await click('nurse-mum-vitals')
  await click('nurse-mum-tear')
  await click('nurse-mum-loss')
  await click('nurse-mum-list')
  await click('nurse-mum-call')
  await click('nurse-mum-escort')
  await ctx.shot('12-mother')
  await next()
  await page.getByTestId('nurse-check-done').click()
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
