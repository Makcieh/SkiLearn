export async function openLibrary(page) {
  await page.goto('/#slopes')
  await page.getByRole('button', { name: 'Skip tour', exact: true }).click()
}
