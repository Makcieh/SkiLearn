import { test, expect } from '@playwright/test'
import { openLibrary } from './start.mjs'

test.use({ viewport: {width:1440, height:900}, reducedMotion: 'no-preference' })

test('pointer motion and card edge hovers leave the mountains and hit areas steady', async ({page}) => {
  await openLibrary(page)
  await page.evaluate(() => document.fonts.ready)
  const positions = () => page.locator('.mountains .near, .mountains .distant')
    .evaluateAll(layers => layers.map(layer => getComputedStyle(layer).transform))
  const initial = await positions()
  await page.evaluate(() => {
    window.motionChanges = 0
    const observer = new MutationObserver(rows => window.motionChanges += rows.length)
    for (const layer of document.querySelectorAll('.mountains .near, .mountains .distant')) {
      observer.observe(layer, { attributes:true, attributeFilter:['style', 'transform'] })
      layer.addEventListener('transitionrun', () => window.motionChanges++)
    }
  })
  for (const selector of ['.slope-card', '.heading .primary', '.spark-button']) {
    const control = page.locator(selector).first()
    const before = await control.boundingBox()
    const x = before.x + before.width/2
    const y = before.y + before.height/2
    await page.mouse.move(x,y,{steps:6})
    for(let i=0;i<8;i++) await page.mouse.move(x + (i%2 ? 1 : -1),y)
    await control.evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)))
    expect(await control.boundingBox()).toEqual(before)
    await page.mouse.move(x, before.y + before.height - 1)
    expect(await control.evaluate(node => node.matches(':hover'))).toBe(true)
    expect(await positions()).toEqual(initial)
  }
  expect(await page.evaluate(() => window.motionChanges)).toBe(0)
})

test('parallax follows only scroll position and respects reduced motion', async ({page}) => {
  await openLibrary(page)
  await page.getByRole('button',{name:'Discover',exact:true}).click()
  const near = page.locator('.mountains .near')
  const distant = page.locator('.mountains .distant')
  const rise = layer => layer.evaluate(node => new DOMMatrixReadOnly(getComputedStyle(node).transform).m42)
  await page.evaluate(() => window.scrollTo(0, 300))
  await expect.poll(() => rise(near)).toBeLessThan(0)
  expect(await rise(distant)).toBeLessThan(0)
  expect(await rise(near)).toBeLessThan(await rise(distant))
  const height = await rise(near)
  await page.mouse.move(1350, 300, {steps:10})
  expect(await rise(near)).toBeCloseTo(height, 3)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(near).toHaveCSS('transform','none')
  await expect(distant).toHaveCSS('transform','none')
  await expect(page.locator('.scene i').first()).toBeHidden()
})
