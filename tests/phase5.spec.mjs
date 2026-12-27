import { openLibrary } from './start.mjs'
import { test, expect, chromium } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { installPlayer } from './player.mjs'

const button = (page, name) => page.getByRole('button', { name, exact:true })
const click = (page, name) => button(page,name).click()
const open = (page, title) => page.locator('.slope-card').filter({hasText:title}).click()
const dialog = page => page.getByRole('dialog')

test.beforeEach(async ({ page }) => {
  await page.route('https://www.youtube.com/iframe_api', route => route.fulfill({
    contentType:'application/javascript',body:'(' + installPlayer.toString() + ')()'
  }))
  await openLibrary(page)
  await expect(page.locator('.slope-card')).toHaveCount(3)
})

async function addTopic(page) {
  await click(page,'Chart New Slope')
  await dialog(page).getByLabel('Skill name').fill('Watercolor peaks')
  await click(dialog(page),'Chart New Slope')
  await expect(page.locator('.gate-title')).toHaveCount(4)
  await page.locator('.complete').click()
  await expect(page.locator('.complete')).toHaveAttribute('aria-pressed','true')
  await click(page,'Quick Spark')
  await dialog(page).getByLabel('Note content').fill('Try indigo wash')
  await click(dialog(page),'Save to Lodge')
  await expect(page.getByText('Saved to Lodge')).toBeVisible()
}

async function download(page) {
  const wait = page.waitForEvent('download')
  await click(page,'Export Backup')
  const file = await wait
  expect(file.suggestedFilename()).toMatch(/^skilearn-backup-\d{4}-\d\d-\d\d\.json$/)
  await expect(page.locator('.backup-age')).toContainText('today')
  return JSON.parse(await readFile(await file.path(),'utf8'))
}

async function upload(page,data) {
  await page.locator('input[type=file]').setInputFiles({
    name:'backup.json', mimeType:'application/json',
    buffer:Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)),
  })
}

test('private profile restores notes, cached checkpoints, settings and progress without the key',async ({page,browser},info) => {
  await addTopic(page)
  await click(page,'Basecamp')
  await click(page,'Aurora Night')
  await expect(page.locator('.sky-button')).toHaveText('Aurora Night')
  await page.locator('.personal-coach summary').click()
  await page.getByLabel('Gemini API key').fill('NEVER_INCLUDE_THIS_TEST_VALUE')
  await click(page,'Save settings')
  await expect(page.getByText(/Settings saved/)).toBeVisible()
  await expect(page.locator('.backup-age.due')).toBeVisible()
  const data = await download(page)
  expect(JSON.stringify(data)).not.toMatch(/geminiApiKey|NEVER_INCLUDE_THIS_TEST_VALUE/)
  expect(data.version).toBe(1)
  expect(data.notes).toHaveLength(4)
  expect(data.slopes).toHaveLength(4)
  const profile = await browser.newContext({baseURL:new URL(page.url()).origin,viewport:{width:360,height:790}})
  try {
    const fresh = await profile.newPage()
    await openLibrary(fresh)
    await click(fresh,'Basecamp')
    await upload(fresh,data)
    await expect(dialog(fresh)).toContainText('Found 4 slopes, 4 Lodge notes and 1 cached AI run.')
    await dialog(fresh).getByRole('radio',{name:/Replace All/}).check()
    await fresh.screenshot({path:info.outputPath('restore.png')})
    await click(dialog(fresh),'Replace All')
    await expect(fresh.getByText('Backup restored.')).toBeVisible()
    await expect(fresh.getByLabel('Gemini API key')).toHaveValue('')
    await fresh.reload()
    await expect(fresh.locator('.sky-button')).toHaveText('Aurora Night')
    await expect(fresh.locator('.slope-card')).toHaveCount(4)
    await expect(fresh.locator('.slope-card').first()).toContainText('1 of 4 checkpoints')
    await click(fresh,'Lodge')
    await expect(fresh.getByText('Try indigo wash')).toBeVisible()
    await click(fresh,'Basecamp')
    const again = await download(fresh)
    expect(again.slopes).toEqual(data.slopes)
    expect(again.notes).toEqual(data.notes)
  } finally { await profile.close() }
})

test('invalid JSON, versions, unsafe links and nested corruption cannot replace local work',async ({page}) => {
  await addTopic(page)
  await click(page,'Basecamp')
  const data = await download(page)
  const invalid = structuredClone(data)
  invalid.slopes[0].videos[0].runs[0].checkpoints[0].endSec = -1
  const url = structuredClone(data)
  url.slopes.find(s => s.id==='cube').videos[0].youtubeUrl = 'javascript:void(0)'
  for (const payload of ['{', {version:1}, {...data, version:2},invalid,url,
    {...data,settings:{...data.settings,geminiApiKey:'forbidden'}},
    {...data, notes:[...data.notes,data.notes[0]]}]) {
    await upload(page,payload)
    await expect(page.getByRole('alert')).toContainText('Nothing has changed')
    await expect(dialog(page)).toHaveCount(0)
  }
  await upload(page,data)
  await click(dialog(page),'Cancel')
  await page.reload()
  await expect(page.locator('.slope-card')).toHaveCount(4)
  await click(page,'Basecamp')
  const saved = await download(page)
  expect(saved.slopes).toEqual(data.slopes)
  expect(saved.notes).toEqual(data.notes)
})

test('guarded reset and repeated merge keep missing data, newest edits and local preferences',async ({page}) => {
  await addTopic(page)
  await click(page,'Basecamp')
  await click(page,'Dawn Glow')
  await expect(page.locator('.sky-button')).toHaveText('Dawn Glow')
  const data = await download(page)
  await page.getByText('Danger Zone').click()
  await click(page,'Reset to Demo Data')
  await click(dialog(page),'Cancel')
  await expect(page.locator('.backup dd').first()).toHaveText('4')
  await click(page,'Reset to Demo Data')
  await click(dialog(page),'Reset library')
  await expect(page.getByText('Demo data restored.')).toBeVisible()
  await expect(page.locator('.backup dd').first()).toHaveText('3')
  await expect(page.locator('.backup-age.due')).toBeVisible()
  await click(page,'Alto Sunset')
  await expect(page.locator('.sky-button')).toHaveText('Alto Sunset')
  await upload(page,data)
  await click(dialog(page),'Merge')
  await expect(page.locator('.backup dd').first()).toHaveText('4')
  await click(page,'Slopes')
  await open(page,'Watercolor')
  await page.locator('.gate-title').nth(1).click()
  await page.locator('.complete').click()
  await click(page,'Lodge')
  await click(page.locator('.lodge-note').filter({hasText:'Try indigo wash'}),'Edit note')
  await dialog(page).getByLabel('Note content').fill('Newer wash')
  await click(dialog(page),'Save changes')
  await expect(page.getByText('Newer wash')).toBeVisible()
  await click(page,'Basecamp')
  await upload(page,data)
  await click(dialog(page),'Merge')
  await expect(page.getByText('Libraries merged.')).toBeVisible()
  const merged = await download(page)
  expect(merged.settings.skyTheme).toBe('sunset')
  expect(merged.slopes).toHaveLength(4)
  expect(merged.notes).toHaveLength(4)
  expect(merged.notes.some(n=>n.content==='Newer wash')).toBe(true)
  expect(merged.slopes.find(s=>s.id==='cube').videos).toHaveLength(1)
  expect(merged.slopes.find(s=>s.title==='Watercolor peaks').videos[0].runs[0].checkpoints.filter(c=>c.completed)).toHaveLength(2)
  const fork = data.slopes.find(s=>s.title==='Watercolor peaks')
  const gates = fork.videos[0].runs[0].checkpoints
  const when = new Date().toISOString()
  fork.updatedAt = when
  Object.assign(gates[0], {completed:false, completedAt:undefined, progressUpdatedAt:when})
  Object.assign(gates[2], {completed:true, completedAt:when, progressUpdatedAt:when})
  await upload(page,data)
  await click(dialog(page),'Merge')
  await expect(dialog(page)).toHaveCount(0)
  const both = await download(page)
  const progress = both.slopes.find(s=>s.title==='Watercolor peaks').videos[0].runs[0].checkpoints
  expect(progress.map(g=>g.completed)).toEqual([false,true,true,false])
  await click(page,'Lodge')
  await page.locator('.stamp-link').click()
  await expect(page.locator('.timer')).toContainText('02:14')
})

test('two-week backup reminder and protected local key', async ({page})=>{
  await click(page,'Basecamp')
  await page.locator('.personal-coach summary').click()
  await page.getByLabel('Gemini API key').fill('local-key-fixture')
  await click(page,'Save settings')
  await expect(page.getByText(/Settings saved/)).toBeVisible()
  const data = await download(page)
  data.settings.lastBackupAt = new Date(Date.now()-14*86400000).toISOString()
  await upload(page,data)
  await dialog(page).getByRole('radio',{name:/Replace All/}).check()
  await click(dialog(page),'Replace All')
  await expect(page.locator('.backup-age.due')).toContainText('14 days ago')
  await expect(page.getByLabel('Gemini API key')).toHaveValue('local-key-fixture')
  await download(page)
  await expect(page.locator('.backup-age.due')).toHaveCount(0)
})

test('standalone assets, service worker and offline cold start', async ({page,context}) => {
  await addTopic(page)
  const manifest = await page.evaluate(async ()=> {
    await navigator.serviceWorker.ready
    return (await fetch(document.querySelector('link[rel=manifest]').href)).json()
  })
  // Edge does not permit app installation in Playwright's private contexts.
  // Use a fresh, temporary regular profile for the installation audit.
  const regular = await chromium.launchPersistentContext('', {
    channel: process.platform === 'win32' ? 'msedge' : 'chromium',
  })
  try {
    const installPage = regular.pages()[0]
    await installPage.goto(page.url())
    await installPage.evaluate(async () => { await navigator.serviceWorker.ready })
    const session = await regular.newCDPSession(installPage)
    const installation = await session.send('Page.getInstallabilityErrors')
    expect(installation.installabilityErrors).toEqual([])
  } finally { await regular.close() }
  expect(manifest.display).toBe('standalone')
  expect(manifest.theme_color).toBe('#1B2340')
  for (const icon of manifest.icons) {
    const size = await page.evaluate(async src=>{
      const img = new Image()
      img.src=src
      await img.decode()
      return img.naturalWidth+'x'+img.naturalHeight
    },icon.src)
    expect(size).toBe(icon.sizes)
  }
  const url = page.url()
  const offline = await context.newPage()
  await page.close()
  await context.setOffline(true)
  await offline.goto(url)
  await expect(offline.locator('.slope-card')).toHaveCount(4)
  await open(offline,'Watercolor')
  await expect(offline.locator('.gate-title')).toHaveCount(4)
  await click(offline,'Lodge')
  await expect(offline.getByText('Try indigo wash')).toBeVisible()
  await offline.locator('.stamp-link').click()
  await expect(offline.locator('.video-message')).toContainText('offline')
  await expect(offline.locator('.gate-title')).toHaveCount(4)
})

test('practice shortcuts, bounded shifts, persistence and typing guards',async ({page})=>{
  await open(page,'Rubik')
  await expect(button(page,'Play')).toBeEnabled()
  await page.keyboard.press('Space')
  await expect(button(page,'Pause')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(button(page,'Play')).toBeVisible()
  await page.keyboard.press('l')
  await expect(button(page,'A–B loop')).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('[')
  await expect(page.locator('.bounds')).toContainText('00:00')
  await page.keyboard.press(']')
  await expect(page.locator('.bounds')).toContainText('00:05')
  await expect(page.locator('.bounds')).toContainText('02:19')
  await page.keyboard.press('[')
  await expect(page.locator('.bounds')).toContainText('02:14')
  await page.keyboard.press(']')
  await page.keyboard.press('n')
  const note = page.getByLabel('Note at 00:05')
  await expect(note).toBeFocused()
  await note.pressSequentially('l n []')
  await expect(note).toHaveValue('l n []')
  await expect(button(page,'A–B loop')).toHaveAttribute('aria-pressed','true')
  await expect(button(page,'Play')).toBeVisible()
  await page.reload()
  await open(page,'Rubik')
  await expect(page.locator('.bounds')).toContainText('00:05')
})

for (const width of [360,390,1366]) {
  test('backup layout ' + width,async ({page},info)=>{
    await page.setViewportSize({width,height:width===360 ? 740:860})
    await page.emulateMedia({reducedMotion:'reduce'})
    await click(page,'Basecamp')
    for(const theme of ['Alpine Day','Dawn Glow','Alto Sunset','Aurora Night']){
      await page.locator('.sky-button').click()
      await click(page.locator('#sky-picker'),theme)
      await expect(page.locator('.sky-button')).toHaveText(theme)
      await page.screenshot({path:info.outputPath(theme+'.png')})
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
      expect(await page.locator('button').evaluateAll(buttons=>buttons.filter(b=>b.offsetWidth && !b.textContent.trim() && !b.ariaLabel).length)).toBe(0)
    }
    if(width<768) {
      await click(page,'Slopes')
      await open(page,'Blender')
      await expect(button(page,'Play')).toBeEnabled()
      await page.evaluate(()=>window.scrollTo(0,500))
      await expect.poll(()=>page.locator('.screen').evaluate(el=>el.getBoundingClientRect().top)).toBe(62)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
      const transport = await page.locator('.transport').boundingBox()
      expect(transport.y).toBeGreaterThan(240)
      expect(transport.y + transport.height).toBeLessThan(460)
      await page.screenshot({path:info.outputPath('practice.png')})
    }
  })
}
