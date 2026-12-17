import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { promisify } from 'node:util'
import { expect, test } from '@playwright/test'

const run = promisify(execFile)

test('registration, sign-in and verified PostgreSQL subject purchase', async ({ page }) => {
  test.skip(process.env.FEMO_E2E_POSTGRES !== '1', 'Requires the isolated test PostgreSQL and auth configuration')

  const id = randomUUID()
  const email = `learner-${id}@example.test`
  const password = `CI-${id}`
  const selected = '/subscribe?subject=geometry,biology'
  await page.goto(selected)
  await page.getByRole('link', { name: 'Создать аккаунт' }).click()
  await page.getByLabel('Имя', { exact: true }).fill('Ученик FEMO')
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Выбрать предметы' }).click()
  await expect(page).toHaveURL(selected)
  await expect(page.getByRole('button', { name: /Геометрия/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: /Биология/ })).toHaveAttribute('aria-pressed', 'true')
  const newAccount = await (await page.request.get('/api/learning')).json()
  expect(newAccount.account).toMatchObject({ name: 'Ученик FEMO', preview: false })
  expect(newAccount.courses).toEqual([])
  expect((await page.request.get('/subjects/biology/ecosystems')).status()).toBe(403)

  const created = await page.request.post('/api/subscription/orders', {
    data: { subjects: ['biology', 'geometry'], amount: 1 }
  })
  expect(created.ok(), await created.text()).toBe(true)
  const order = await created.json()
  expect(order.status).toBe('pending')
  expect(order.amount).toBe(7980)
  expect((await page.request.post(`/api/subscription/orders/${order.id}/preview`)).status()).toBe(404)
  expect((await page.request.get('/subjects/biology/ecosystems')).status()).toBe(403)

  const confirm = (receipt: string, amount: string) => run(process.execPath, ['scripts/confirm-subscription.mjs', order.id, receipt, amount])
  await expect(confirm(`test-${id}`, '1')).rejects.toThrow(/does not match/)
  await confirm(`test-${id}`, String(order.amount))
  const duplicate = await confirm(`test-${id}`, String(order.amount))
  expect(duplicate.stdout).toContain('already confirmed')
  await expect(confirm(`wrong-${id}`, String(order.amount))).rejects.toThrow(/different receipt/)

  const workspace = await (await page.request.get('/api/learning')).json()
  expect(workspace.courses.map((course: { slug: string }) => course.slug)).toEqual(['geometry', 'biology'])
  expect((await page.request.get('/subjects/biology/ecosystems')).status()).toBe(200)
  expect((await page.request.get('/subjects/geometry/lines-and-angles')).status()).toBe(200)
  expect((await page.request.get('/subjects/physics/motion')).status()).toBe(403)

  await page.goto('/profile')
  await page.getByRole('button', { name: 'Выйти из аккаунта' }).click()
  await expect(page).toHaveURL('/')
  await page.goto('/login')
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page).toHaveURL('/home')
  const catalog = page.getByRole('region', { name: 'Предметы' })
  await expect(catalog.getByRole('link')).toHaveCount(2)
})
