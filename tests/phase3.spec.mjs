import { openLibrary } from './start.mjs'
import { test, expect } from '@playwright/test'
import { installPlayer } from './player.mjs'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const click = (page, name) => button(page, name).click()
const open = (page, title) => page.locator('.slope-card').filter({ hasText: title }).click()
const runs = page => page.getByRole('group', {name: 'Runs'}).getByRole('button')
const endpoint = 'https://generativelanguage.googleapis.com/**'
const difficulty = {tier:'blue', reason:'The artist combines perspective and shading without reviewing either technique.'}
const fixtureKey = 'test-only-nonsecret'

async function create(page, title, video = '') {
  await click(page, 'Chart New Slope')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Skill name').fill(title)
  if (video) await dialog.getByLabel(/YouTube URL/).fill('https://youtu.be/' + video)
  await click(dialog, 'Chart New Slope')
}

async function enable(page) {
  await click(page, 'Basecamp')
  await page.getByRole('switch').uncheck()
  await page.getByLabel('Gemini API key').fill(fixtureKey)
  await page.getByLabel('Gemini model').fill('gemini-3.8-flash')
  await click(page, 'Save settings')
  await expect(page.getByText('Settings saved on this device.')).toBeVisible()
}

const steps = (start = 0) => Array.from({length: 4}, (_, i) => ({
  title: 'Live step ' + (i+1), instructions: 'Compare your result to the example.',
  whatHappens: 'The outline changes direction at the wing.', whyItMatters: 'The angle defines the wing tip.',
  steps: ['Locate the tip.', 'Draw the outer edge.'],
  keyMoves: 'Follow the edge', gateCheckDrill: 'Can you repeat the move?',
  startSec: start + i*10, endSec: start + (i+1)*10,
}))

async function intercept(page, handler) {
  const requests = []
  await page.route(endpoint, async route => {
    const req = route.request()
    if (req.method() === 'OPTIONS') return route.fulfill({status: 204})
    const request = req.postDataJSON()
    requests.push(request)
    const output = handler(request)
    if (typeof output === 'number') return route.fulfill({status:output, json:{error:{code:output,message:'Request failed'}}})
    const text = typeof output === 'string' ? output : JSON.stringify(output)
    await route.fulfill({json:{
      id: 'result', object: 'interaction', status: 'completed', model: request.model,
      steps: [{type:'model_output', content:[{type:'text',text}]}],
    }})
  })
  return requests
}

test.beforeEach(async ({page}) => {
  await page.route('https://www.youtube.com/iframe_api', route => route.fulfill({
    contentType: 'application/javascript', body: '(' + installPlayer.toString() + ')()',
  }))
  await openLibrary(page)
})

test('demo topic, search links, follow-ups and safety reminder on mobile', async ({page},info) => {
  await page.setViewportSize({width:375,height:812})
  const calls = await intercept(page, () => 500)
  await click(page,'Basecamp')
  await page.screenshot({path:info.outputPath('basecamp.png')})
  await expect(page.getByRole('switch')).toBeChecked()
  await expect(page.getByLabel('Gemini model')).toHaveValue('gemini-4-hydrogen')
  await page.getByRole('switch').uncheck()
  await click(page,'Test Connection')
  await expect(page.getByText(/Demo ready/)).toBeVisible()
  await click(page,'Save settings')
  await expect(page.getByText(/Settings saved/)).toBeVisible()
  await click(page,'Slopes')
  await create(page,'Watercolor painting')
  await expect(page.getByText('Charting your slope…')).toBeVisible()
  await expect(page.locator('.gate-title')).toHaveCount(4)
  await expect(page.locator('.recommendations a')).toHaveCount(3)
  await expect(page.getByText('Find the big shapes')).toBeVisible()
  await click(page,'I’m Stuck (AI Coach)')
  await expect(page.locator('.starters button')).toHaveCount(3)
  await page.screenshot({path:info.outputPath('coach.png')})
  await click(page,'Break this step down slower')
  await expect(page.locator('.conversation .coach')).toContainText('Circle')
  await page.getByLabel('Ask the coach').fill('What if I have wrist pain?')
  await click(page, 'Send question')
  await expect(page.locator('.caution')).toBeVisible()
  await expect(page.locator('.conversation .coach').last()).toContainText('Following up')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  expect(calls).toHaveLength(0)
})

test('no key keeps new videos and runs manual, without simulated timings', async ({page},info) => {
  const requests = await intercept(page, () => 500)
  await create(page,'Latte art','12345678901')
  await expect(button(page,'Set up Gemini')).toBeVisible()
  await expect(page.locator('.practice-tier')).toHaveText('Rate difficulty')
  await expect(page.locator('.gate-title')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.slope-card').filter({hasText:'Latte art'})).toContainText('Unrated')
  await open(page,'Latte art')
  await expect(button(page,'Chart checkpoint')).toBeVisible()
  await expect(page.locator('.gate-title')).toHaveCount(0)
  await click(page,'My Slopes')
  await open(page,'Blender')
  await click(page,'Chart Next Run')
  await expect(button(page,'Set up Gemini')).toBeVisible()
  await expect(page.locator('.gate-title')).toHaveCount(0)
  await page.screenshot({path:info.outputPath('marathon.png')})
  await click(page,'Chart checkpoint')
  await page.getByLabel('Checkpoint title').fill('Round the corners')
  await page.getByLabel('Instructions').fill('Select an edge and apply a bevel.')
  await click(page,'Save checkpoint')
  await click(page,'Start plus 5 seconds')
  await page.reload()
  await open(page,'Blender')
  await runs(page).nth(1).click()
  await expect(page.locator('.gate.current')).toContainText('30:05')
  expect(requests).toHaveLength(0)
})

test('existing sample upgrade preserves edits after errors and caches a real response', async ({page},info) => {
  await page.setViewportSize({width:360,height:800})
  const calls = await intercept(page, () => result)
  let result = 429
  await create(page,'Bird drawing','12345678901')
  await click(page,'Chart checkpoint')
  await page.getByLabel('Checkpoint title').fill('Pick a small target')
  await page.getByLabel('Instructions').fill('Saved work')
  await click(page,'Save checkpoint')
  await click(page,'Mark Complete')
  await expect(page.getByText('Completed · Undo')).toBeVisible()
  await page.evaluate(() => new Promise((resolve,reject) => {
    const db = indexedDB.open('skilearn')
    db.onsuccess = () => {
      const tx = db.result.transaction('slopes','readwrite')
      const store = tx.objectStore('slopes')
      const all = store.getAll()
      all.onsuccess = () => {
        const slope = all.result.find(s => s.title === 'Bird drawing')
        slope.videos[0].runs[0].source = 'demo'
        store.put(slope)
      }
      tx.oncomplete = () => { db.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
  }))
  await page.reload()
  await click(page,'Completed')
  await open(page,'Bird drawing')
  await expect(page.getByText(/saved sample/)).toBeVisible()
  await click(page,'Set up Gemini')
  await page.getByRole('switch').uncheck()
  await page.getByLabel('Gemini API key').fill(fixtureKey)
  await page.screenshot({path:info.outputPath('setup.png')})
  await click(page,'Save settings')
  await click(page,'Upgrade sample trail')
  await click(page,'Keep current trail')
  expect(calls).toHaveLength(0)
  await click(page,'Upgrade sample trail')
  await click(page,'Replace checkpoints')
  await expect(page.getByRole('alert')).toContainText('limit')
  await expect(page.getByText('Completed · Undo')).toBeVisible()
  result = {difficulty, checkpoints:[steps()[0], {...steps()[1],startSec:34,endSec:89}]}
  await click(page,'Retry analysis')
  await click(page,'Replace checkpoints')
  await expect(page.locator('.gate-title')).toHaveCount(2)
  await expect(page.locator('.gate-title').last()).toContainText('00:34 – 01:29')
  await expect(page.getByText('Pick a small target')).toHaveCount(0)
  await page.reload()
  await open(page,'Bird drawing')
  await expect(page.getByText('What happens')).toBeVisible()
  await expect(page.locator('.gate-body')).toContainText('The angle defines the wing tip.')
  await expect(page.locator('.gate-body')).toContainText('2. Draw the outer edge.')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.screenshot({path:info.outputPath('steps.png'), fullPage:true})
  expect(calls).toHaveLength(2)
})

test('empty or incomplete analysis stays empty, then a chapter supports more than eight checkpoints', async ({page}) => {
  let result = {checkpoints:[]}
  const calls = await intercept(page, () => result)
  await enable(page)
  await click(page,'Slopes')
  await create(page,'Drawing','12345678901')
  await expect(page.getByRole('alert')).toContainText('identify a lesson')
  result = {checkpoints:[{...steps()[0], whatHappens:''}]}
  await click(page,'Retry analysis')
  await expect(page.getByRole('alert')).toContainText('missing steps')
  await expect(page.locator('.gate-title')).toHaveCount(0)
  await click(page,'Paste YouTube Chapters')
  await page.getByLabel('Chapter timestamps').fill('00:00 Intro\n01:30 Wing shape')
  await click(page,'Apply chapters')
  result = {difficulty, checkpoints:[...steps(90),...steps(130),...steps(170)]}
  await runs(page).last().click()
  await expect(page.locator('.gate-title')).toHaveCount(12)
  expect(calls.at(-1).input[0].processing).toEqual({type:'static',start_offset:'90s',end_offset:'2700s'})
  expect(calls.at(-1).input.at(-1).text).toContain('Wing shape')
})

test('real SDK serializes clips, uncut video, history and stateless responses', async ({page}) => {
  const requests = await intercept(page, req => {
    const schema = req.response_format.schema.properties
    if (schema.status) return {status:'ready'}
    if (schema.answer) return {answer:'Try a smaller motion.',caution:false}
    if (schema.summary) return {summary:'Remember the first step.'}
    return {difficulty, checkpoints:steps(req.input[0].processing?.start_offset ? 1800 : 0)}
  })
  await enable(page)
  await page.reload()
  await click(page,'Basecamp')
  await expect(page.getByLabel('Gemini API key')).toHaveAttribute('type','password')
  await expect(page.getByLabel('Gemini model')).toHaveValue('gemini-3.8-flash')
  await click(page,'Test Connection')
  await expect(page.getByText('Connected to gemini-3.8-flash.')).toBeVisible()
  await click(page,'Slopes')
  await open(page,'Blender')
  await runs(page).nth(1).click()
  await expect(page.getByText('Live step 1')).toBeVisible()
  expect(requests.at(-1).input[0]).toMatchObject({
    type:'video', uri:'https://www.youtube.com/watch?v=mHnoznNqlis',
    processing:{type:'static',start_offset:'1800s',end_offset:'3600s'},
  })
  await page.reload()
  await open(page,'Blender')
  await runs(page).nth(1).click()
  await expect(page.getByText('Live step 1')).toBeVisible()
  expect(requests).toHaveLength(2)
  await click(page,'My Slopes')
  await create(page,'Sketch a bird','12345678901')
  await expect(page.locator('.gate-title')).toHaveCount(4)
  expect(requests.at(-1).input[0]).toEqual({type:'video',uri:'https://www.youtube.com/watch?v=12345678901',processing:{type:'static'}})
  await click(page,'Mark Complete')
  await click(page,'1-Minute Warm-Up')
  await click(page,'Generate warm-up')
  await expect(page.getByText('Remember the first step.')).toBeVisible()
  const completed = requests.at(-1).input.at(-1).text
  expect(completed).toContain('Live step 1')
  expect(completed).not.toContain('Live step 2')
  await click(page,'Jump to 00:10')
  await page.evaluate(() => window.player.time = 13)
  await click(page,'I’m Stuck (AI Coach)')
  await click(page,'Give me a 2-minute practice drill')
  await expect(page.getByText('Try a smaller motion.')).toBeVisible()
  expect(requests.at(-1).input[0].processing).toMatchObject({start_offset:'10s',end_offset:'20s'})
  await page.getByLabel('Ask the coach').fill('What next?')
  await click(page,'Send question')
  await expect(page.locator('.conversation .coach')).toHaveCount(2)
  const prompt = requests.at(-1).input.at(-1).text
  for (const fragment of ['Try a smaller motion.', 'What next?', 'Live step 2', 'Follow the edge','The angle defines the wing tip.','"currentSecond":13']) expect(prompt).toContain(fragment)
  for (const body of requests) {
    expect(body.model).toBe('gemini-3.8-flash')
    expect(body.store).toBe(false)
    expect(JSON.stringify(body)).not.toContain(fixtureKey)
  }
})

test('quota error, notes fallback, invalid responses and no progress loss', async ({page}) => {
  let result = 429
  const calls = await intercept(page, () => result)
  await enable(page)
  await click(page,'Slopes')
  await create(page,'Model a cabin','ABCDEFGHIJK')
  await expect(page.getByRole('alert')).toContainText('limit')
  await click(page,'Paste Notes')
  await page.getByLabel('Notes or transcript').fill('Draw the base. Place the roof.')
  result = {checkpoints:steps(),queries:['cabin model','cabin basics','cabin tips']}
  await click(page,'Chart from notes')
  await expect(page.locator('.recommendations a')).toHaveCount(3)
  expect(calls.at(-1).input[0].text).toContain('Draw the base.')
  await click(page,'My Slopes')
  await open(page,'Blender')
  result = {checkpoints:steps(0)}
  await runs(page).nth(1).click()
  await expect(page.getByRole('alert')).toContainText('invalid timestamps')
  await expect(page.locator('.gate-title')).toHaveCount(0)
  await runs(page).first().click()
  await click(page,'Mark Complete')
  result = '{bad json'
  await click(page,'Re-chart Run')
  await click(page,'Replace checkpoints')
  await expect(page.getByRole('alert')).toContainText('invalid timestamps')
  await expect(page.getByText('Completed · Undo')).toBeVisible()
  await click(page,'Use local demo')
  await expect(page.locator('.recommendations a')).toHaveCount(3)
  expect(calls).toHaveLength(4)
})


test('pasted topic notes and a blocked embed can both start a separate plan', async ({page}) => {
  await page.setViewportSize({width:360,height:760})
  await click(page,'Chart New Slope')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Skill name').fill('Pen and ink')
  await dialog.getByText('Start from notes or a transcript').click()
  await dialog.getByLabel('Notes or transcript').fill('Outline the big shapes. Add shadows.')
  await click(dialog,'Chart New Slope')
  await expect(page.locator('.current .gate-title')).toContainText('Outline the big shapes')
  await click(page,'My Slopes')
  await create(page,'Sketching','unavailable')
  await expect(page.getByText(/creator has disabled/)).toBeVisible()
  await click(page,'Use Topic Mode')
  await expect(page.locator('.recommendations a')).toHaveCount(3)
  await expect(page.getByRole('group',{name:'Videos'}).getByRole('button')).toHaveCount(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})


test('automatic difficulty, explanation, manual override and independent video ratings', async ({page},info) => {
  await page.setViewportSize({width:360,height:800})
  const calls = await intercept(page, req => ({
    checkpoints:steps(),
    difficulty:req.input[0].uri.endsWith('12345678901') ? difficulty :
      {tier:'diamond', reason:'The final sequence requires precise control.'},
  }))
  await enable(page)
  await click(page,'Slopes')
  await click(page,'Chart New Slope')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Skill name').fill('Drawing')
  await dialog.getByLabel(/YouTube URL/).fill('https://youtu.be/12345678901')
  await expect(dialog.getByRole('radio',{name:'Auto'})).toBeChecked()
  await page.screenshot({path:info.outputPath('auto.png')})
  await click(dialog,'Chart New Slope')
  const badge = page.locator('.practice-tier')
  await expect(badge).toHaveText('Intermediate')
  expect(calls).toHaveLength(1)
  expect(calls[0].input.at(-1).text).not.toContain('"level"')
  await page.locator('.level-details summary').click()
  await expect(page.getByText(difficulty.reason)).toBeVisible()
  await badge.click()
  await page.screenshot({path:info.outputPath('rating.png')})
  await dialog.getByText('Beginner',{exact:true}).click()
  await click(dialog,'Close')
  await expect(badge).toHaveText('Beginner')
  await click(page,'My Slopes')
  await page.reload()
  await expect(page.locator('.slope-card').filter({hasText:'Drawing'})).toContainText('Beginner')
  await open(page,'Drawing')
  await expect(badge).toHaveText('Beginner')
  await click(page,'Add Video')
  await dialog.getByLabel('YouTube URL').fill('https://youtu.be/ABCDEFGHIJK')
  await click(dialog,'Add Video')
  await expect(badge).toHaveText('Mastery')
  await runs(page).nth(1).click()
  await expect(page.getByRole('alert')).toContainText('invalid timestamps')
  await expect(badge).toHaveText('Rate difficulty')
  await runs(page).first().click()
  await expect(badge).toHaveText('Mastery')
  await click(page,'Drawing')
  await expect(badge).toHaveText('Beginner')
  await badge.click()
  await dialog.getByText('Auto',{exact:true}).click()
  await click(dialog,'Close')
  await expect(badge).toHaveText('Intermediate')
  await click(page,'My Slopes')
  await expect(page.locator('.slope-card').filter({hasText:'Drawing'})).toContainText('Intermediate')
  expect(calls).toHaveLength(3)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('rating an old run is non-destructive and validates the response',async ({page}) => {
  let result = {tier:'advanced',reason:'Unrecognized'}
  const calls = await intercept(page, () => result)
  await enable(page)
  await click(page,'Slopes')
  await open(page,'Blender')
  await click(page,'Mark Complete')
  await click(page,'End minus 5 seconds')
  const original = await page.locator('.gate-title').allTextContents()
  const badge = page.locator('.practice-tier')
  await badge.click()
  await click(page,'Rate this run')
  await expect(page.getByRole('alert')).toContainText('invalid difficulty')
  result = {tier:'green', reason:'The instructor demonstrates every mouse gesture from scratch.'}
  await click(page,'Rate this run')
  await expect(page.locator('.level-result')).toContainText(result.reason)
  expect(calls.at(-1).input[0].processing).toMatchObject({start_offset:'0s',end_offset:'1800s'})
  await expect(badge).toHaveText('Intermediate')
  await page.getByRole('dialog').getByText('Auto',{exact:true}).click()
  await click(page,'Close')
  await page.reload()
  await open(page,'Blender')
  await expect(badge).toHaveText('Beginner')
  expect(await page.locator('.gate-title').allTextContents()).toEqual(original)
  await expect(page.getByText('Completed · Undo')).toBeVisible()
  expect(calls).toHaveLength(2)
  await click(page,'My Slopes')
  await click(page,'Basecamp')
  const pending = page.waitForEvent('download')
  await click(page,'Export Backup')
  const file = await pending
  const {readFile} = await import('node:fs/promises')
  const backup = JSON.parse(await readFile(await file.path(),'utf8'))
  const video = backup.slopes.find(s => s.id === 'blender').videos[0]
  expect(video.difficultyMode).toBe('auto')
  expect(video.runs[0].difficulty).toEqual(result)
})
