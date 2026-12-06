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
  await click('nurse-field-ppe')
  await click('nurse-field-cleanse')
  await click('nurse-field-drape')
  await click('nurse-field-pad')
  await click('nurse-field-dish')
  await ctx.shot('05-field')
  await next()
  await click('nurse-push-rise')
  await click('nurse-push-fade')
  await ctx.shot('06-push')
  await next()
  await click('nurse-newborn-time')
  await click('nurse-newborn-dry')
  await click('nurse-newborn-apgar')
  await click('nurse-newborn-cord')
  await click('nurse-newborn-handover')
  await ctx.shot('07-newborn')
  await next()
  await click('nurse-drug-palpate')
  await click('nurse-drug-give')
  await ctx.shot('08-drug')
  await next()
  await click('nurse-sep-cord')
  await click('nurse-sep-blood')
  await click('nurse-sep-abdomen')
  await click('nurse-sep-placenta')
  await ctx.shot('09-separation')
  await next()
  await click('nurse-placenta-vessels')
  await click('nurse-placenta-insertion')
  await click('nurse-placenta-complete')
  await click('nurse-placenta-weight')
  await ctx.shot('10-placenta')
  await next()
  await click('nurse-blood-syringe')
  await click('nurse-blood-draw')
  await click('nurse-blood-red')
  await click('nurse-blood-purple')
  await click('nurse-blood-label')
  await ctx.shot('11-blood')
  await next()
  await click('nurse-mum-abdomen')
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
