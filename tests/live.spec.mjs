import { openLibrary } from './start.mjs'
import { test, expect } from '@playwright/test'

for (const title of ['Rubik', 'Origami', 'Blender']) {
  test('live YouTube practice · ' + title, async ({ page }, info) => {
    test.skip(!process.env.SKILEARN_LIVE, 'Requires YouTube access')
    test.setTimeout(75000)
    await openLibrary(page)
    await page.locator('.slope-card').filter({ hasText: title }).click()
    const btn = name => page.getByRole('button', {name, exact: true})
    try {
      await expect(btn('Play')).toBeEnabled({timeout: 30000})
      await btn('Play').click()
      await expect(btn('Pause')).toBeVisible({timeout: 20000})
      await btn('Pause').click()
      await expect(btn('Play')).toBeVisible()
      await expect(page.locator('.gate-title')).toHaveCount(title === 'Blender' ? 3 : 4)
      for (const rate of ['1.25×', '1.5×', '0.5×', '0.75×', '1×']) {
        await btn('Playback speed').click()
        await expect(btn('Playback speed')).toHaveText(rate)
      }
      await page.locator('.gate-title').first().click()
      await btn('Edit times').click()
      await page.getByLabel('Start', {exact: true}).fill('00:15')
      await page.getByLabel('End', {exact: true}).fill('00:19')
      await btn('Save times').click()
      await btn('A–B loop').click()
      if (await btn('Play').isVisible()) await btn('Play').click()
      await expect(page.locator('.timer')).toContainText('00:18', {timeout: 12000})
      await expect(page.locator('.timer')).toContainText('00:15', {timeout: 7000})
      await btn('Pause').click()
    } finally {
      await page.screenshot({path: info.outputPath('live.png')})
    }
  })
}


test('live YouTube seeks to the sample Lodge timestamp', async ({ page }, info) => {
  test.skip(!process.env.SKILEARN_LIVE, 'Requires YouTube access')
  test.setTimeout(55000)
  await openLibrary(page)
  const button = name => page.getByRole('button', { name, exact:true })
  await button('Lodge').click()
  await page.locator('.stamp-link').click()
  try {
    await expect(button('Note at timestamp')).toBeEnabled({timeout:30000})
    // Capture from YouTube's getCurrentTime, independently of the displayed seek target.
    await expect(async () => {
      await button('Note at timestamp').click()
      await expect(page.locator('.quick-note')).toContainText(/Note at 02:1[4-6]/, {timeout:400})
    }).toPass({timeout:13000})
  } finally {
    await page.screenshot({path:info.outputPath('lodge-jump.png')})
  }
})

test('live YouTube resumes playback from a newly saved Lodge note', async ({ page }, info) => {
  test.skip(!process.env.SKILEARN_LIVE, 'Requires YouTube access')
  test.setTimeout(85000)
  await openLibrary(page)
  const button = name => page.getByRole('button', { name, exact:true })
  await page.locator('.slope-card').filter({hasText:'Rubik'}).click()
  await button('Play').click()
  await button('Pause').click({timeout:25000})
  await page.getByLabel('Seek video').fill('15')
  await expect(async () => {
    await button('Note at timestamp').click()
    await expect(page.locator('.quick-note')).toContainText('Note at 00:15',{timeout:400})
  }).toPass({timeout:10000})
  await page.getByLabel('Note at 00:15').fill('Check my first move')
  await button('Save to Lodge').click()
  await expect(page.getByText('Note saved to the Lodge.')).toBeVisible()
  await button('Lodge').click()
  await page.locator('.stamp-link').filter({hasText:'00:15'}).click()
  try {
    await expect(page.locator('.transport .play')).toBeEnabled({ timeout:30000 })
    if (await button('Play').isVisible()) await button('Play').click()
    await expect(page.locator('.timer')).toContainText(/00:1[6-9]/, {timeout:18000})
    await button('Pause').click()
  } finally {
    await page.screenshot({path:info.outputPath('lodge-resume.png')})
  }
})
