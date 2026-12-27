export async function openLibrary(page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip tour', exact: true }).click()
}
