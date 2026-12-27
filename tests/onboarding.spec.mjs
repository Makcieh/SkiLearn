import { test, expect } from '@playwright/test'

const click = (page, name) => page.getByRole('button', {name, exact: true}).click()
const tour = page => page.getByRole('dialog')
const first = 'Welcome to SkiLearn'

async function checkHome(page) {
  await expect(page.getByRole('heading',{name:'My Slopes'})).toBeVisible()
  await expect(tour(page)).toHaveCount(0)
  await expect(page.locator('.slope-card')).toHaveCount(3)
}

for (const width of [360, 390, 1280]) {
  test('welcome and practice at ' + width, async ({page},info) => {
    const height = width === 360 ? 640 : 820
    await page.setViewportSize({width,height})
    if (width === 360) await page.emulateMedia({reducedMotion:'reduce'})
    const outbound = []
    page.on('request', req => {
      if (/youtube|googleapis/.test(req.url())) outbound.push(req.url())
    })
    await page.goto('/')
    const dialog = tour(page)
    await expect(dialog).toHaveAccessibleName(first)
    await expect(dialog.getByRole('heading')).toBeFocused()
    for (const step of [1,2,3]) {
      await expect(dialog).toContainText('Step ' + step + ' of 3')
      if (step === 2) {
        await click(page, 'Try A–B')
        await expect(dialog.getByRole('button',{name:'Loop on'})).toHaveAttribute('aria-pressed','true')
        await expect(dialog.locator('.tour-track span')).toHaveCSS('animation-name',width===360?'none':'practice-loop')
      }
      await page.screenshot({path:info.outputPath('step-'+step+'.png')})
      expect(await dialog.evaluate(node=>node.scrollWidth-node.clientWidth)).toBe(0)
      const bounds = await dialog.locator('.primary').boundingBox()
      expect(bounds.y+bounds.height).toBeLessThan(height)
      if (step < 3) await click(page,'Next')
    }
    await click(page,'Back')
    await expect(dialog).toContainText('Step 2 of 3')
    await click(page,'Next')
    await click(page,'Explore slopes')
    await checkHome(page)
    await page.reload()
    await checkHome(page)
    expect(outbound).toEqual([])
  })
}

test('skipping and replaying the tour keep the library and Basecamp settings intact', async ({page}) => {
  await page.goto('/')
  await click(page,'Skip tour')
  await page.reload()
  await checkHome(page)
  await click(page,'Basecamp')
  await expect(page.getByText('SkiLearn v0.9.2')).toBeVisible()
  await page.locator('.personal-coach summary').click()
  const model = page.getByLabel('Gemini model')
  await model.fill('draft-model')
  await click(page,'Replay tour')
  await expect(tour(page)).toHaveAccessibleName(first)
  await click(page,'Next')
  await click(page,'Next')
  await click(page,'Finish tour')
  await expect(model).toHaveValue('draft-model')
  await expect(page.getByRole('button',{name:'Replay tour'})).toBeFocused()
  await page.reload()
  await checkHome(page)
})

test('an unfinished first tour returns until dismissed with Escape', async ({page}) => {
  await page.goto('/')
  await click(page,'Next')
  await page.reload()
  await expect(tour(page)).toHaveAccessibleName(first)
  await page.keyboard.press('Escape')
  await checkHome(page)
  await page.reload()
  await checkHome(page)
})

test('an existing pre-tour library opens without interruption', async ({page})=>{
  await page.goto('/peak.svg')
  await page.evaluate(() => new Promise((resolve,reject)=>{
    const request=indexedDB.open('skilearn',2)
    request.onupgradeneeded=()=>{
      const db=request.result
      db.createObjectStore('slopes',{keyPath:'id'})
      db.createObjectStore('notes',{keyPath:'id'}).add({
        id:'before',type:'spark',content:'An older note',createdAt:new Date().toISOString(),
      })
      db.createObjectStore('settings').add({
        skyTheme:'sunset',geminiApiKey:'',geminiModel:'gemini-4-hydrogen',demoMode:true,inactivityDays:21,
      },'app')
    }
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{request.result.close();resolve()}
  }))
  await page.goto('/')
  await expect(page.locator('.sky-button')).toHaveText('Alto Sunset')
  await expect(tour(page)).toHaveCount(0)
  await click(page,'Lodge')
  await expect(page.getByText('An older note')).toBeVisible()
  await click(page,'Basecamp')
  await click(page,'Replay tour')
  await expect(tour(page)).toHaveAccessibleName(first)
})
