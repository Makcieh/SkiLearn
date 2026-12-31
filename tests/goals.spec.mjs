import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const click = (page,name) => page.getByRole('button',{name,exact:true}).click()
const goal = 'Launch my design portfolio'
const steps = ['Choose three projects','Write a case study','Publish the site']
const toggle = (page,name) => page.getByRole('checkbox',{name, exact:true}).click()
const history = page => page.getByRole('button',{name:/^Achievements/}).click()

async function start(page) {
  await page.goto('/')
  await click(page,'Skip tour')
  await expect(page.locator('.wins li')).toHaveCount(0)
}
async function create(page,title,items=[]) {
  await page.getByLabel('What do you want to achieve?').fill(title)
  await page.getByLabel(/Checklist ·/).fill(items.join('\n'))
  await page.getByLabel(/Target date/).fill('2030-03-18')
  await click(page,'Create goal')
  await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible()
}

for (const width of [360,768,1440]) test('goal checklist and dated history at '+width,async({page},info)=>{
  await page.setViewportSize({width,height:width===360?760:900})
  const calls=[]
  page.on('request',r=>{if (/youtube|api\/coach|googleapis/.test(r.url())) calls.push(r.url())})
  await start(page)
  await page.screenshot({path:info.outputPath('start.png'),fullPage:true})
  await create(page,goal,steps)
  await toggle(page,steps[0])
  await expect(page.locator('.goal-meta')).toContainText('33%')
  await page.reload()
  await expect(page.getByLabel(steps[0])).toBeChecked()
  await expect(page.getByRole('button',{name:'Edit goal '+goal})).toHaveCSS('white-space','nowrap')
  await page.screenshot({path:info.outputPath('progress.png'),fullPage:true})
  if (width === 360) {
    await expect(page.locator('.add-step button')).toBeVisible()
    const overlap = await page.evaluate(()=>{
      const spark=document.querySelector('.spark-button').getBoundingClientRect()
      const add=document.querySelector('.add-step button').getBoundingClientRect()
      return spark.bottom>add.top && spark.top<add.bottom
    })
    expect(overlap).toBe(false)
  }
  await toggle(page,steps[1])
  await toggle(page,steps[2])
  await expect(page.locator('.goal-meta')).toContainText('Achieved')
  await expect(page.locator('.goal-meta')).toContainText('100%')
  await click(page,'New goal')
  await create(page,'Run my first 5K')
  await click(page,'In progress')
  await expect(page.locator('.goal-card')).toHaveCount(1)
  await click(page,'Achieved')
  await expect(page.locator('.goal-card')).toContainText(goal)
  await click(page,'All goals')
  await toggle(page,'Mark goal achieved')
  await history(page)
  await expect(page.locator('.wins li')).toHaveCount(5)
  await page.screenshot({path:info.outputPath('history.png'),fullPage:true})
  await page.getByLabel('Search achievements').fill('publish')
  await expect(page.locator('.wins li')).toHaveCount(1)
  await click(page,'Checklists')
  await toggle(page,steps[1])
  await history(page)
  await expect(page.locator('.wins li')).toHaveCount(3)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
  expect(calls).toEqual([])
})

test('editing, adding steps and confirmed goal deletion',async({page})=>{
  await start(page)
  await create(page,goal,steps)
  await toggle(page,steps[0])
  await page.getByLabel('Add step to '+goal).fill('Share with a friend')
  await click(page,'Add')
  await expect(page.locator('.goal-meta')).toContainText('25%')
  await click(page,'Edit goal '+goal)
  await page.getByLabel('Step 1',{exact:true}).fill('Choose five projects')
  await click(page,'Remove step '+steps[1])
  await click(page,'Save changes')
  await expect(page.getByLabel('Choose five projects')).toBeChecked()
  await expect(page.locator('.goal-meta')).toContainText('33%')
  for (const action of ['Cancel','Delete goal']) {
    await click(page,'Edit goal '+goal)
    await click(page,'Delete goal')
    await click(page,action)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await page.reload()
  await expect(page.getByText('Set your first goal')).toBeVisible()
})

test('offline goals, old backups, merge and restore',async({page,context})=>{
  await start(page)
  await page.evaluate(async()=>{await navigator.serviceWorker.ready})
  await create(page,goal,steps)
  await toggle(page,steps[0])
  await expect(page.locator('.goal-meta')).toContainText('33%')
  await context.setOffline(true)
  await page.reload()
  await toggle(page,steps[1])
  await expect(page.locator('.goal-meta')).toContainText('67%')
  await context.setOffline(false)
  await click(page,'Basecamp')
  const download=page.waitForEvent('download')
  await click(page,'Export Backup')
  const backup=JSON.parse(await readFile(await (await download).path(),'utf8'))
  expect(backup.goals[0].steps[1].completedAt).toBeTruthy()
  const upload=async data=>page.locator('input[type=file]').setInputFiles({
    name:'ski.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data)),
  })
  await upload({...backup,goals:[...backup.goals,...backup.goals]})
  await expect(page.getByRole('alert')).toContainText('Nothing has changed')
  const legacy={...backup}
  delete legacy.goals
  await upload(legacy)
  await click(page,'Merge')
  await expect(page.getByText('Libraries merged.')).toBeVisible()
  await click(page,'Goals')
  await toggle(page,steps[0])
  await click(page,'Basecamp')
  await upload(backup)
  await click(page,'Merge')
  await expect(page.getByText('Libraries merged.')).toBeVisible()
  await click(page,'Goals')
  await expect(page.getByLabel(steps[0])).not.toBeChecked()
  await click(page,'Basecamp')
  await upload(backup)
  await page.getByRole('radio',{name:/Replace All/}).check()
  await click(page,'Replace All')
  await expect(page.getByText('Backup restored.')).toBeVisible()
  await click(page,'Goals')
  await expect(page.getByLabel(steps[0])).toBeChecked()
  await expect(page.locator('.goal-meta')).toContainText('67%')
})

test('personal practice counts without counting prefilled demo checkpoints',async({page})=>{
  await start(page)
  await click(page,'Slopes')
  await click(page,'Chart New Slope')
  const dialog=page.getByRole('dialog')
  await dialog.getByLabel('Skill name').fill('Bird drawing')
  await click(dialog,'Chart New Slope')
  await click(page,'Mark Complete')
  await click(page,'Goals')
  await history(page)
  await expect(page.locator('.wins li')).toHaveCount(1)
  await expect(page.locator('.wins li')).toContainText('Bird drawing')
})
