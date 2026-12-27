import {test,expect} from '@playwright/test'
import {openLibrary} from './start.mjs'
import {installPlayer} from './player.mjs'
import worker from '../src/coachWorker.ts'

const button = (page,name) => page.getByRole('button',{name,exact:true})
const click = (page,name) => button(page,name).click()

test('Worker accepts only bounded SkiLearn tasks and protects the site key',async () => {
  const secret = 'fixture-not-a-real-credential'
  const env = {GEMINI_API_KEY:secret, COACH_LIMIT:{limit:async () => ({success:true})}}
  const site = 'https://example.org'
  const send = (body, bindings=env, origin=site) => worker.fetch(new Request(site + '/api/coach',{
    method:'POST',body:JSON.stringify(body),headers:{Origin:origin,'Content-Type':'application/json'},
  }),bindings)
  const test = {task:'test'}
  expect((await send(test,{})).status).toBe(503)
  expect((await send(test,env,'https://other.example')).status).toBe(403)
  expect((await send(test,{...env,COACH_LIMIT:{limit:async()=>({success:false})}})).status).toBe(429)
  expect((await send({...test, model:'other'})).status).toBe(400)
  const media = {url:'https://www.youtube.com/watch?v=ABCDEFGHIJK',clip:{startSec:1800,endSec:3600}}
  expect((await send({task:'rate',media:{...media,url:'https://example.org/other'}})).status).toBe(400)
  expect((await send({task:'rate',media:{...media,clip:{startSec:0,endSec:9999}}})).status).toBe(413)
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url,init) => {
    const request = new Request(url,init)
    const input = await request.json()
    calls.push(input)
    if (calls.length === 4) return Response.json({error:{code:503,message:'Temporarily unavailable'}},{status:503})
    if (calls.length === 3) return Response.json({error:{code:403,message:secret}},{status:403})
    const text = JSON.stringify(input.input[0].type==='video' ? {checkpoints:[
      {startTime:'30:45',endTime:'1:00:00'}, {startTime:'30:60',endTime:'3400'},
    ]} : {status:'ready'})
    return Response.json({id:'test',object:'interaction',status:'completed',model:input.model,
      steps:[{type:'model_output',content:[{type:'text',text}]}]})
  }
  try {
    const result = await send(test)
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({status:'ready'})
    expect(result.headers.get('cache-control')).toBe('no-store')
    const video = await send({task:'video',media,skillTitle:'Drawing'})
    expect((await video.json()).checkpoints).toEqual([
      {startSec:1845,endSec:3600}, {startSec:null,endSec:null},
    ])
    expect(calls[1].input[0].processing).toEqual({type:'static',start_offset:'1800s',end_offset:'3600s'})
    expect(calls[1].store).toBe(false)
    const failed = await send(test)
    expect(failed.status).toBe(403)
    expect(await failed.text()).not.toContain(secret)
    const unavailable = await send(test)
    expect(unavailable.status).toBe(503)
    expect(await unavailable.json()).toEqual({code:'provider_busy'})
    const checkpoints = calls[1].response_format.schema.properties.checkpoints
    expect(checkpoints.items.properties.startTime.type).toBe('string')
    expect(checkpoints.items.properties.endTime.type).toBe('string')
    expect(checkpoints).not.toHaveProperty('maxItems')
    expect(checkpoints.items.properties.steps).not.toHaveProperty('maxItems')
  } finally { globalThis.fetch = original }
})

test('built-in connection tests first, survives reload and never sends the personal key',async ({page},info)=>{
  await page.route('https://www.youtube.com/iframe_api',route=>route.fulfill({
    contentType:'application/javascript',body:'('+installPlayer.toString()+')()',
  }))
  const calls = []
  await page.route('**/api/coach',route=>{
    const data=route.request().postDataJSON()
    calls.push(data)
    if (calls.length===1) return route.fulfill({status:503,json:{}})
    if (calls.length===2) return route.fulfill({status:503,json:{code:'provider_busy'}})
    if (data.task==='test') return route.fulfill({json:{status:'ready'}})
    return route.fulfill({json:{difficulty:{tier:'blue',reason:'Combines two shading methods.'},checkpoints:[{
      title:'Outline the wing',startSec:4,endSec:21,whatHappens:'The wing is drawn.',whyItMatters:'Shape comes first.',
      keyMoves:'Contour',steps:['Trace the silhouette.'],gateCheckDrill:'Draw it from memory.',
    }]}})
  })
  await openLibrary(page)
  await click(page,'Basecamp')
  await page.screenshot({path:info.outputPath('basecamp.png'),fullPage:true})
  await page.locator('.personal-coach summary').click()
  await page.getByLabel('Gemini API key').fill('personal-test-only')
  await click(page,'Save settings')
  await expect(page.locator('.coach-state')).toContainText('Personal key')
  await click(page,'Connect built-in coach')
  await expect(page.getByRole('alert')).toContainText('not configured')
  await expect(page.locator('.coach-state')).toContainText('Personal key')
  await click(page,'Connect built-in coach')
  await expect(page.getByRole('alert')).toContainText('temporarily unavailable')
  await expect(page.locator('.coach-state')).toContainText('Personal key')
  await click(page,'Connect built-in coach')
  await expect(page.locator('.coach-state')).toContainText('Built-in coach')
  await page.reload()
  await click(page,'Chart New Slope')
  const dialog=page.getByRole('dialog')
  await dialog.getByLabel('Skill name').fill('Drawing')
  await dialog.getByLabel(/YouTube URL/).fill('https://youtu.be/12345678901')
  await click(dialog,'Chart New Slope')
  await expect(page.getByText('Outline the wing')).toBeVisible()
  expect(calls.map(c=>c.task)).toEqual(['test','test','test','video'])
  expect(JSON.stringify(calls)).not.toMatch(/personal-test-only|geminiApiKey|model|prompt/)
  expect(calls[3].media.clip).toEqual({startSec:0,endSec:2700})
  await click(page,'Basecamp')
  await click(page,'Use Demo Mode')
  await expect(page.locator('.coach-state')).toContainText('Demo Mode')
})

test('shuffle rotates, persists and yields to a fixed sky', async ({page},info)=>{
  await page.setViewportSize({width:360,height:800})
  await page.clock.install()
  await openLibrary(page)
  await click(page,'Basecamp')
  await click(page,'Shuffle')
  await expect(button(page,'Shuffle')).toHaveAttribute('aria-pressed','true')
  const sky = page.locator('.sky-button')
  const before = await sky.textContent()
  await page.clock.fastForward('15:00')
  await expect(sky).not.toHaveText(before)
  await page.reload()
  await click(page,'Basecamp')
  await expect(button(page,'Shuffle')).toHaveAttribute('aria-pressed','true')
  await page.screenshot({path:info.outputPath('shuffle.png'),fullPage:true})
  await click(page,'Aurora Night')
  await page.clock.fastForward('15:00')
  await expect(sky).toHaveText('Aurora Night')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360)
})

test('artwork picker, thumbnail persistence and offline fallback at 360px',async ({page},info)=>{
  await page.setViewportSize({width:360,height:800})
  await page.route('https://www.youtube.com/iframe_api',route=>route.abort())
  let offline=false
  await page.route('https://i.ytimg.com/**',route=>offline?route.abort():route.fulfill({
    contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="navy"/></svg>'
  }))
  await openLibrary(page)
  await click(page,'Chart New Slope')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Skill name').fill('Chess')
  await dialog.getByLabel(/YouTube URL/).fill('https://youtu.be/ABCDEFGHIJK')
  await dialog.locator('.art-picker summary').click()
  await click(dialog,'YouTube')
  await button(dialog,'YouTube').scrollIntoViewIfNeeded()
  await page.screenshot({path:info.outputPath('picker.png')})
  await click(dialog,'Chart New Slope')
  await click(page,'My Slopes')
  const cover=page.locator('.slope-card').filter({hasText:'Chess'}).locator('.cover')
  await expect(cover.locator('img')).toHaveAttribute('src',/ABCDEFGHIJK/)
  await page.reload()
  await expect(cover.locator('img')).toBeVisible()
  offline=true
  await page.reload()
  await expect(cover.locator('svg.cover-art')).toBeVisible()
  await click(page,'Change cover art for Chess')
  await page.screenshot({path:info.outputPath('art.png')})
  await click(dialog,'Coffee')
  await page.reload()
  await click(page,'Change cover art for Chess')
  await expect(button(dialog,'Coffee')).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360)
})


test('a late duration update keeps a pending assessment of an unchanged chapter', async ({page})=>{
  await page.route('https://www.youtube.com/iframe_api',route=>route.fulfill({
    contentType:'application/javascript',body:'('+installPlayer.toString()+')()',
  }))
  let release
  const hold = new Promise(resolve => { release = resolve })
  await page.route('**/api/coach', async route=>{
    if (route.request().postDataJSON().task === 'test') return route.fulfill({json:{status:'ready'}})
    await hold
    return route.fulfill({json:{difficulty:{tier:'green',reason:'Every turn is demonstrated.'},checkpoints:[{
      title:'Match the edge',startSec:20,endSec:59,whatHappens:'The instructor aligns the edge.',whyItMatters:'Side colors must match.',
      keyMoves:'Turn twice',steps:['Match the side.'],gateCheckDrill:'Check the cross.',
    }]}})
  })
  await openLibrary(page)
  await click(page,'Basecamp')
  await click(page,'Connect built-in coach')
  await expect(page.locator('.coach-state')).toContainText('Built-in coach')
  await click(page,'Slopes')
  await page.locator('.slope-card').filter({hasText:'Rubik'}).click()
  await expect(button(page,'Play')).toBeEnabled()
  await click(page,'Paste YouTube Chapters')
  await page.getByLabel('Chapter timestamps').fill('00:00 First steps\n01:00 Remainder')
  await click(page,'Apply chapters')
  await click(page,'Re-chart Run')
  await click(page,'Replace checkpoints')
  await expect(page.locator('.charting')).toBeVisible()
  await page.evaluate(()=>{ window.player.length = 603; window.player.events.onStateChange({data:2}) })
  await expect(page.locator('.timer')).toContainText('10:03')
  release()
  await expect(page.locator('.gate-title')).toContainText('Match the edge')
  await expect(page.locator('.level-details summary')).toContainText('Beginner')
})
