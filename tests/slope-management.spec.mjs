import {test, expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {installPlayer} from './player.mjs'
import {openLibrary} from './start.mjs'

const button = (page,name) => page.getByRole('button',{name,exact:true})
const click = (page,name) => button(page,name).click()
const dialog = page => page.getByRole('dialog')
const card = (page,title) => page.locator('.slope-card').filter({hasText:title})

test.beforeEach(async ({page})=>{
  await page.route('https://www.youtube.com/iframe_api',route=>route.fulfill({
    contentType:'application/javascript',
    body:'('+installPlayer.toString().replace('?? 60','?? 498')+')()',
  }))
  await openLibrary(page)
})

test('deletion keeps notes, timestamp links and backup integrity, including after refresh',async({page},info)=>{
  await page.setViewportSize({width:360,height:810})
  const del = page.getByRole('button',{name:/Delete slope Solve/})
  await del.click()
  await expect(dialog(page)).toContainText('Solve a 3x3')
  await click(dialog(page),'Cancel')
  await expect(card(page,'Rubik')).toHaveCount(1)
  await card(page,'Rubik').click()
  await click(page,'Quick Spark')
  await page.getByLabel('Note content').fill('Keep my puzzle idea')
  await click(page,'Save to Lodge')
  await expect(dialog(page)).toHaveCount(0)
  await click(page,'Delete slope')
  await page.screenshot({path:info.outputPath('confirm.png')})
  await click(dialog(page),'Delete slope')
  await expect(page.getByText('Slope deleted')).toBeVisible()
  await page.reload()
  await expect(card(page,'Rubik')).toHaveCount(0)
  await expect(page.locator('.slope-card')).toHaveCount(2)
  await click(page,'Lodge')
  await page.getByLabel('Filter by slope').selectOption('inbox')
  await expect(page.getByText('Keep my puzzle idea')).toBeVisible()
  await click(page,'Video Timestamps')
  await expect(page.locator('a.stamp-link')).toHaveAttribute('href','https://www.youtube.com/watch?v=7Ron6MN45LY&t=134s')
  await click(page,'Basecamp')
  const download=page.waitForEvent('download')
  await click(page,'Export Backup')
  const file=await download
  const data=JSON.parse(await readFile(await file.path(),'utf8'))
  expect(data.slopes).toHaveLength(2)
  expect(data.notes).toHaveLength(4)
  expect(data.notes.some(n=>n.slopeId==='cube')).toBe(false)
  await page.locator('input[type=file]').setInputFiles(await file.path())
  await dialog(page).getByRole('radio',{name:/Replace All/}).check()
  await click(dialog(page),'Replace All')
  await expect(page.getByText('Backup restored.')).toBeVisible()
  await click(page,'Slopes')
  await page.getByRole('button',{name:/Delete slope Blender/}).click()
  await click(dialog(page),'Delete slope')
  await expect(page.locator('.slope-card')).toHaveCount(1)
  await page.getByRole('button',{name:/Delete slope Origami/}).click()
  await click(dialog(page),'Delete slope')
  await page.reload()
  await expect(page.getByText('No active slopes')).toBeVisible()
  await expect(page.locator('.slope-card')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360)
})

async function addVideo(page) {
  await click(page,'Basecamp')
  await click(page,'Connect built-in coach')
  await expect(page.locator('.coach-state')).toContainText('Built-in coach')
  await click(page,'Slopes')
  await click(page,'Chart New Slope')
  await dialog(page).getByLabel('Skill name').fill('UI UX')
  await dialog(page).getByLabel(/YouTube URL/).fill('https://youtu.be/ODpB9-MCa5s')
  await click(dialog(page),'Chart New Slope')
}

function lesson(end) {
  return {difficulty:{tier:'green',reason:'Starts with the basics.'},
    checkpoints:[[32,139],[218,312],[312,407],[407,end]].map(([startSec,endSec],i)=>({
      title:'Concept '+i, startSec,endSec,steps:['Practice the example.'],whatHappens:'The example is drawn.',
      whyItMatters:'This clarifies the layout.',keyMoves:'Sketch',gateCheckDrill:'Try a variation.',
    }))}
}

test('the 8:18 UI/UX tutorial keeps all four checkpoints when the last ends at 8:19',async({page})=>{
  let end=499
  await page.route('**/api/coach',r=>r.fulfill({json:r.request().postDataJSON().task==='test'?{status:'ready'}:lesson(end)}))
  await addVideo(page)
  await expect(page.locator('.gate-title')).toHaveCount(4)
  await expect(page.locator('.gate-title').last()).toContainText('06:47 – 08:18')
  await click(page,'Mark Complete')
  end=550
  await click(page,'Re-chart Run')
  await click(dialog(page),'Replace checkpoints')
  await expect(page.getByRole('alert')).toContainText('invalid timestamps')
  await expect(page.getByText('Completed · Undo')).toBeVisible()
  await page.reload()
  await card(page,'UI UX').click()
  await expect(page.locator('.gate-title').last()).toContainText('06:47 – 08:18')
})

test('a late AI response cannot bring a deleted slope back',async({page})=>{
  let release
  const gate = new Promise(resolve=>{release=resolve})
  await page.route('**/api/coach',async r=>{
    if (r.request().postDataJSON().task==='test') return r.fulfill({json:{status:'ready'}})
    await gate
    await r.fulfill({json:lesson(498)})
  })
  await addVideo(page)
  await expect(page.locator('.charting')).toBeVisible()
  await click(page,'Delete slope')
  await click(dialog(page),'Delete slope')
  await expect(page.getByText('Slope deleted')).toBeVisible()
  const response=page.waitForResponse('**/api/coach')
  release()
  await response
  await click(page,'Basecamp')
  await expect(button(page,'Export Backup')).toBeEnabled()
  await page.reload()
  await expect(page.locator('.slope-card')).toHaveCount(3)
  await expect(card(page,'UI UX')).toHaveCount(0)
})


test('new video keeps valid steps if another step exceeds the player duration',async({page})=>{
  let calls=0
  await page.route('**/api/coach',r=>{
    if (r.request().postDataJSON().task==='test') return r.fulfill({json:{status:'ready'}})
    calls++
    return r.fulfill({json:lesson(550)})
  })
  await addVideo(page)
  await expect(page.locator('.gate-title')).toHaveCount(3)
  await expect(page.getByText(/Some steps had incomplete/)).toBeVisible()
  await page.reload()
  await card(page,'UI UX').click()
  await expect(page.locator('.gate-title')).toHaveCount(3)
  expect(calls).toBe(1)
})

test('a one-second duration correction while Gemini is working preserves analysis and rating',async({page})=>{
  let release
  const gate=new Promise(resolve=>{ release=resolve })
  await page.route('**/api/coach',async r=>{
    if (r.request().postDataJSON().task==='test') return r.fulfill({json:{status:'ready'}})
    await gate
    await r.fulfill({json:lesson(498)})
  })
  await addVideo(page)
  await expect(page.locator('.charting')).toBeVisible()
  await page.evaluate(()=>{ window.player.length=497; window.player.playVideo() })
  await expect(page.getByText('08:17',{exact:false}).first()).toBeVisible()
  release()
  await expect(page.locator('.gate-title')).toHaveCount(4)
  await expect(page.locator('.gate-title').last()).toContainText('06:47 – 08:17')
  await expect(page.locator('.practice-tier')).toHaveText('Beginner')
  await page.reload()
  await card(page,'UI UX').click()
  await expect(page.locator('.gate-title')).toHaveCount(4)
  await expect(page.locator('.practice-tier')).toHaveText('Beginner')
})
