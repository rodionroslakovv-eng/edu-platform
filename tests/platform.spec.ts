import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { entryQuestions } from '../app/data/entry-assessment'
import { courseTests } from '../server/data/assessments'
import { additionalExamples } from '../server/data/additional-examples'
import { courses } from '../server/data/curriculum'
import { physicsFormulaLabs } from '../server/data/physics-formulas'
import type { LearningAccess } from '../shared/learning'
import { lessonPath } from '../shared/learning'

async function openPreview(page: Page) {
  await page.goto('/home')
  await page.getByRole('button', { name: 'Посмотреть демо' }).click()
  await expect(page.getByRole('heading', { name: 'Мои предметы', exact: true })).toBeVisible()
}

async function solveFormula(page: Page, path: string) {
  const { exercise, formulas } = physicsFormulaLabs[path]!
  const formula = formulas.find(item => item.id === exercise.correct)!
  await page.getByRole('radio', { name: formula.equation, exact: true }).check()
  await page.getByRole('button', { name: 'Проверить формулу' }).click()
  const inputs = page.locator('.formula-fields .formula-input')
  await expect(inputs).toHaveCount(3)
  const [first, second, result] = await inputs.evaluateAll(elements => elements.map((element) => {
    const { left, right, top, width } = element.getBoundingClientRect()
    return { left, right, top, width }
  }))
  expect(Math.abs(first!.top - second!.top)).toBeLessThan(1)
  expect(Math.abs(first!.width - second!.width)).toBeLessThan(1)
  expect(Math.abs(first!.left - result!.left)).toBeLessThan(1)
  expect(Math.abs(second!.right - result!.right)).toBeLessThan(1)
  for (const field of [...exercise.fields, exercise.result]) {
    await page.getByLabel(field.label, { exact: true }).fill(String(field.answer).replace('.', ',').replace('-', '−'))
  }
  await page.getByRole('button', { name: 'Проверить расчёт' }).click()
}

test('public homepage opens before the cabinet and mini-games are absent', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мир точных и естественных наук')
  await expect(page.getByRole('img', { name: 'Лисёнок Фемо' })).toHaveAttribute('src', '/images/femo.webp')
  await expect(page.getByRole('img', { name: /Лабораторная колба/ })).toBeVisible()
  await expect.poll(() => page.locator('.science-art').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await expect(page.getByRole('navigation', { name: 'Основная навигация' })).toHaveCount(0)
  await expect(page.getByRole('banner').getByRole('link', { name: 'Подписка', exact: true })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Предметы', exact: true })).toBeInViewport({ ratio: 0.99 })
  const previewHeading = page.getByRole('heading', { name: 'Попробуй задачу', exact: true })
  await expect(previewHeading).not.toBeInViewport()
  await previewHeading.scrollIntoViewIfNeeded()
  await expect(previewHeading).toBeInViewport()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const preview = page.getByRole('region', { name: 'Попробуй урок' })
  await preview.getByRole('button', { name: '4 м/с', exact: true }).click()
  await expect(preview.getByText('80 м / 120 м', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '6 м/с', exact: true }).click()
  await expect(preview.getByText('120 м / 120 м', { exact: true })).toBeVisible()
  await expect(page.getByText('Верно. Скорость равна 120 ÷ 20 = 6 м/с.')).toBeVisible()
  await preview.getByRole('button', { name: 'Выбрать другой предмет' }).click()
  await expect(preview.getByRole('button', { name: 'Физика', exact: true })).toBeFocused()
  await expect(preview.getByRole('group', { name: 'Выбери предмет' }).getByRole('button')).toHaveCount(5)
  for (const [subject, answer] of [['Алгебра', '32'], ['Геометрия', '120°'], ['Химия', '6'], ['Биология', 'Выбрать на сцене: Трава']] as const) {
    const tab = preview.getByRole('button', { name: subject, exact: true })
    await tab.click()
    await expect(tab).toHaveAttribute('aria-pressed', 'true')
    await preview.getByRole('button', { name: answer, exact: true }).click()
    await expect(preview.getByText(/^Верно\./)).toBeVisible()
  }
  await expect(preview.getByText('Свет → трава → кузнечик → лягушка', { exact: true })).toBeVisible()
  await expect(preview.getByRole('progressbar', { name: 'Решённые задачи' })).toHaveAttribute('value', '5')
  await expect(page.getByRole('region', { name: 'Предметы' }).getByRole('link')).toHaveCount(5)
  await page.getByRole('link', { name: 'Кабинет', exact: true }).click()
  await expect(page).toHaveURL('/home')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Учебный кабинет')
  await expect(page.getByRole('navigation', { name: 'Основная навигация' }).locator('a[href="/"], a[href="/subscribe"]')).toHaveCount(0)
  expect((await page.request.get('/mini-games')).status()).toBe(404)
  expect((await page.request.get('/images/femo-path-hero.png')).status()).toBe(404)
})

test('open diagnostics recommend a subject without granting access', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('region', { name: 'Мир точных и естественных наук' }).getByRole('link', { name: 'Пройти диагностику', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Входная диагностика' })).toBeVisible()
  for (const [index, item] of entryQuestions.entries()) {
    const selected = index === 0 ? (item.answer + 1) % item.options.length : item.answer
    await page.getByRole('radio', { name: item.options[selected], exact: true }).check()
    await page.getByRole('button', { name: index === entryQuestions.length - 1 ? 'Посмотреть результат' : 'Следующий вопрос' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Результат по предметам' })).toBeVisible()
  const physics = page.getByRole('listitem').filter({ hasText: 'Физика' })
  await expect(physics).toContainText('1 из 2')
  await page.getByRole('link', { name: 'Выбрать предметы' }).click()
  await expect(page).toHaveURL(/\/subscribe\?subject=physics$/)
  await expect(page.getByRole('button', { name: /Физика/ })).toHaveAttribute('aria-pressed', 'true')
  expect((await page.request.get('/subjects/physics/motion')).status()).toBe(403)
})

test('unsigned or unpaid users cannot read protected course content', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  expect((await page.goto('/subjects/physics/motion'))?.status()).toBe(403)
  await expect(page.getByRole('heading', { name: 'Предмет ещё не открыт' })).toBeVisible()
  await expect(page.getByText(/Подключи предмет «Физика»/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.getByRole('link', { name: 'Подключить предмет' }).click()
  await expect(page).toHaveURL('/subscribe?subject=physics')
  await expect(page.getByRole('button', { name: /^Физика/ })).toHaveAttribute('aria-pressed', 'true')
  const guest = await (await page.request.get('/api/learning')).json()
  expect(guest.courses).toEqual([])
  expect(guest.assessments).toEqual([])
  expect(guest.guides).toEqual({})
  expect((await page.request.post('/api/subscription/orders', { data: { subjects: ['biology'] } })).status()).toBe(401)

  await page.setViewportSize({ width: 1280, height: 720 })
  await openPreview(page)
  const catalog = page.getByRole('region', { name: 'Предметы' })
  await expect(catalog.getByRole('link')).toHaveCount(2)
  await expect(catalog.getByRole('link', { name: /Физика/ })).toBeVisible()
  await expect(catalog.getByRole('link', { name: /Алгебра/ })).toBeVisible()
  await expect(page.getByText('Химия', { exact: true })).toHaveCount(0)
  const navigation = page.getByRole('navigation', { name: 'Основная навигация' })
  await expect(navigation.getByRole('link').first()).toHaveText('Диагностика')
  await expect(navigation.getByRole('link').nth(1)).toHaveText('Мой путь')
  await expect(navigation.locator('a[href^="/subjects/"]')).toHaveCount(0)
  await expect(navigation.locator('a[href="/"], a[href="/subscribe"]')).toHaveCount(0)
  expect((await page.request.get('/subjects/chemistry/substances')).status()).toBe(403)
  expect((await page.request.get('/tests/biology')).status()).toBe(403)
  const preview = await (await page.request.get('/api/learning')).json()
  expect(preview.courses.map((course: { slug: string }) => course.slug)).toEqual(['physics', 'algebra'])
  expect(Object.keys(preview.guides).every(path => /physics|algebra/.test(path))).toBe(true)
  expect(preview.assessments.every((assessment: { questions: { path: string }[] }) => assessment.questions.every(question => /physics|algebra/.test(question.path)))).toBe(true)
})

test('checkout opens exactly the chosen subject after demo confirmation', async ({ page }) => {
  await page.goto('/subscribe')
  await page.getByRole('button', { name: /Химия/ }).click()
  await expect(page.getByText('Выбрано 1 из 5')).toBeVisible()
  await page.getByRole('button', { name: 'Попробовать в демо' }).click()
  await expect(page.getByText('3 990 ₸', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Оформить подписку' }).click()
  await expect(page.getByRole('button', { name: 'Подтвердить в демо' })).toBeVisible()
  expect((await page.request.get('/subjects/chemistry/substances')).status()).toBe(403)
  await page.getByRole('button', { name: 'Подтвердить в демо' }).click()
  await page.getByRole('link', { name: 'Открыть кабинет' }).click()
  const catalog = page.getByRole('region', { name: 'Предметы' })
  await expect(catalog.getByRole('link')).toHaveCount(1)
  await expect(catalog.getByRole('link', { name: /Химия/ })).toBeVisible()
  await expect(catalog.getByRole('link', { name: /Биология/ })).toHaveCount(0)
  expect((await page.request.get('/subjects/chemistry/substances')).status()).toBe(200)
  expect((await page.request.get('/subjects/biology/ecosystems')).status()).toBe(403)
})

test('registration keeps the subject choice and starts with an empty demo account', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/subscribe?subject=geometry')
  await page.getByRole('link', { name: 'Создать демо-аккаунт' }).click()
  await expect(page).toHaveURL(/\/register\?/)
  await expect(page.getByRole('textbox', { name: 'Имя', exact: true })).toBeVisible()
  await expect(page.getByLabel('Электронная почта')).toHaveCount(0)
  await page.getByRole('textbox', { name: 'Имя', exact: true }).fill('Дана')
  await page.getByRole('button', { name: 'Выбрать предметы' }).click()
  await expect(page).toHaveURL('/subscribe?subject=geometry')
  await expect(page.getByRole('button', { name: /Геометрия/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: /Физика/ })).toHaveAttribute('aria-pressed', 'false')
  const workspace = await (await page.request.get('/api/learning')).json()
  expect(workspace.account).toMatchObject({ name: 'Дана', preview: true })
  expect(workspace.courses).toEqual([])
  await page.goto('/path')
  await expect(page.getByRole('link', { name: 'Выбрать предметы', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('lesson practice and subject test persist within an open subscription', async ({ page }) => {
  const course = courses[0]!
  const lesson = course.lessons[0]!
  await openPreview(page)
  await page.getByRole('navigation', { name: 'Основная навигация' }).getByRole('link', { name: 'Мой путь' }).click()
  const subjects = page.getByRole('list', { name: 'Подключённые предметы' })
  await expect(subjects.getByRole('link')).toHaveCount(2)
  await subjects.getByRole('link', { name: /Физика/ }).click()
  await expect(page).toHaveURL('/subjects/physics')
  await expect(page.getByRole('heading', { name: 'Маршрут', level: 2, exact: true })).toBeVisible()
  const curriculum = page.getByRole('list', { name: 'Темы по порядку' })
  const currentCapsule = curriculum.locator('a[aria-current="step"]')
  await expect(curriculum.locator('a:not([data-state="placeholder"])')).toHaveCount(course.lessons.length)
  await expect(currentCapsule).toHaveAttribute('href', lessonPath(course, lesson))
  await expect(currentCapsule.getByText('Открыть урок', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Найти урок' }).click()
  const search = page.getByRole('dialog', { name: 'Найти урок' })
  await search.getByRole('searchbox').fill('физика механическое')
  await search.getByRole('link', { name: new RegExp(lesson.title) }).click()
  await expect(page).toHaveURL(lessonPath(course, lesson))
  await expect(page.getByRole('navigation', { name: 'Основная навигация' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: lesson.title, exact: true })).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'С чем сравниваем?' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Смотрим из автобуса' })).toHaveCount(0)
  await expect(page.getByRole('slider')).toHaveCount(0)
  await page.getByRole('button', { name: 'Дальше в объяснении' }).click()
  await expect(page.getByRole('heading', { name: 'Смотрим из автобуса', level: 1 })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Смотрим из автобуса', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Дальше в объяснении' }).click()
  await expect(page.getByRole('heading', { name: 'Смотрим с тротуара', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Дальше в объяснении' }).click()
  await page.getByRole('button', { name: 'Дальше в объяснении' }).click()
  await page.getByRole('button', { name: 'К прогнозу' }).click()
  await expect(page.getByRole('button', { name: 'К модели' })).toBeDisabled()
  await page.getByRole('button', { name: 'Относительно водителя', exact: true }).click()
  await page.getByRole('button', { name: 'К модели' }).click()
  await expect(page.getByRole('heading', { name: 'Объект отсчёта', level: 1 })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Объект отсчёта', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'К формулам' }).click()
  await expect(page.getByRole('button', { name: 'К разбору' })).toBeDisabled()
  await solveFormula(page, '/subjects/physics/motion')
  await page.getByRole('button', { name: 'К разбору' }).click()
  await expect(page.getByRole('heading', { name: 'Как решить задачу?' })).toBeVisible()
  for (const [index, step] of lesson.example.steps.entries()) {
    if (index) await page.getByRole('button', { name: 'Следующий шаг решения' }).click()
    await expect(page.locator('.capsule-primary')).toBeDisabled()
    await page.getByRole('button', { name: ['Покоится', 'Движется', 'От тела отсчёта'][index], exact: true }).click()
    await expect(page.locator('.walkthrough-feedback')).toContainText(step)
  }
  for (const [caseIndex, example] of additionalExamples[lesson.slug]!.entries()) {
    await page.getByRole('button', { name: 'Следующая ситуация' }).click()
    await expect(page.getByRole('heading', { name: example.title })).toBeVisible()
    await expect(page.locator('.case-notes')).toContainText(example.prompt)
    for (const [step, task] of example.questions.entries()) {
      if (step) await page.getByRole('button', { name: 'Следующий шаг решения' }).click()
      const choices = page.locator('.walkthrough-choices button')
      if (!caseIndex && !step) {
        await choices.nth((task.answer + 1) % task.options.length).click()
        await expect(page.locator('.walkthrough-feedback')).toContainText(task.hint)
      }
      await expect(page.locator('.capsule-primary')).toBeDisabled()
      await choices.nth(task.answer).click()
      await expect(page.locator('.case-notes')).toContainText(example.steps[step]!)
      if (!caseIndex && step === 1) {
        await page.reload()
        await expect(page.locator('.case-notes .recorded')).toHaveCount(2)
        await page.getByRole('button', { name: 'Назад', exact: true }).click()
      }
    }
  }
  await page.getByRole('button', { name: 'Дальше', exact: true }).click()
  await expect(page.getByRole('button', { name: 'К задачам' })).toBeDisabled()
  await page.getByLabel('Сиденье', { exact: true }).selectOption('0')
  await page.getByLabel('Остановка на улице').selectOption('1')
  await page.getByLabel('Пассажир на соседнем сиденье').selectOption('0')
  await page.getByRole('button', { name: 'Проверить себя' }).click()
  await page.getByText('Сверить объяснение', { exact: true }).click()
  await page.getByRole('button', { name: 'К задачам' }).click()
  for (const [index, question] of lesson.questions.entries()) {
    await page.getByRole('radio', { name: question.options[question.answer], exact: true }).check()
    await page.getByRole('button', { name: 'Проверить' }).click()
    if (!index) {
      await page.reload()
      await expect(page.getByRole('radio', { name: question.options[question.answer], exact: true })).toBeChecked()
      await expect(page.getByText(question.explanation)).toBeVisible()
    }
    await page.getByRole('button', { name: index === lesson.questions.length - 1 ? 'Завершить капсулу' : 'Следующая задача' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Капсула пройдена' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Следующая капсула', exact: true })).toBeInViewport({ ratio: 1 })
  await page.goto('/subjects/physics')
  await expect(curriculum.getByRole('listitem').first()).toContainText('Пройден')
  await expect(currentCapsule).toHaveAttribute('href', lessonPath(course, course.lessons[1]!))
  await expect(currentCapsule.getByText('Открыть урок', { exact: true })).toBeVisible()
  await page.goto('/path')
  await expect(subjects.getByRole('progressbar', { name: 'Прогресс по предмету Физика' })).toHaveAttribute('value', '50')
  await expect(subjects.getByRole('progressbar', { name: 'Прогресс по предмету Алгебра' })).toHaveAttribute('value', '0')
  await page.goto('/progress')
  await expect(page.getByText('1 из 4', { exact: true })).toBeVisible()
  await page.goto('/tests/physics')
  await page.getByRole('button', { name: 'Начать', exact: true }).click()
  const assessment = courseTests.find(item => item.id === 'physics')!
  for (const [index, question] of assessment.questions.entries()) {
    await page.getByRole('radio', { name: question.options[question.answer], exact: true }).check()
    await page.getByRole('button', { name: index === assessment.questions.length - 1 ? 'Показать результат' : 'Дальше' }).click()
  }
  await page.reload()
  await expect(page.getByText('Последний результат 4 из 4.')).toBeVisible()
})

test('study plan opens the program of each enrolled subject at 320px', async ({ page, request }) => {
  const slugs = courses.map(course => course.slug)
  expect((await page.request.post('/api/preview', { data: { sample: false } })).ok()).toBe(true)
  const checkout = await page.request.post('/api/subscription/orders', { data: { subjects: slugs } })
  expect(checkout.ok()).toBe(true)
  const order = await checkout.json()
  expect((await page.request.post(`/api/subscription/orders/${order.id}/preview`)).ok()).toBe(true)

  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/path')
  const subjects = page.getByRole('list', { name: 'Подключённые предметы' })
  const menuTrigger = page.locator('summary[aria-label="Разделы FEMO"]')
  const mobileNavigation = page.getByRole('navigation', { name: 'Разделы FEMO' })
  await expect(subjects.getByRole('link')).toHaveCount(5)
  for (const course of courses) {
    const card = subjects.getByRole('link', { name: new RegExp(course.title) })
    await expect(subjects.getByRole('progressbar', { name: `Прогресс по предмету ${course.title}` })).toHaveAttribute('value', '0')
    await card.click()
    await expect(page).toHaveURL(`/subjects/${course.slug}`)
    await expect(page.getByRole('heading', { name: 'Маршрут', level: 2, exact: true })).toBeVisible()
    const lesson = course.lessons[0]!
    const route = page.getByRole('list', { name: 'Темы по порядку' })
    const currentCapsule = route.locator('a[aria-current="step"]')
    await expect(currentCapsule).toHaveAttribute('href', lessonPath(course, lesson))
    await expect(currentCapsule).toContainText(lesson.title)
    await expect(page.getByRole('button', { name: 'К текущей капсуле', exact: true })).toHaveCount(0)
    const openLesson = currentCapsule.getByText('Открыть урок', { exact: true })
    await expect(openLesson).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    if (course.slug === 'physics') {
      const footer = page.locator('.learning-program-continuation')
      const back = footer.getByRole('button', { name: 'Назад' })
      const forward = footer.getByRole('button', { name: 'Дальше' })
      await expect(back).toHaveCount(0)
      for (const topic of ['Масса и силы', 'Давление', 'Работа и энергия']) {
        await forward.click()
        await expect(page.locator('#chapter-heading')).toHaveText(topic)
      }
      await expect(forward).toHaveCount(0)
      for (const topic of ['Давление', 'Масса и силы', 'Механика']) {
        await back.click()
        await expect(page.locator('#chapter-heading')).toHaveText(topic)
      }
      const search = page.getByRole('dialog', { name: 'Найти урок' })
      await page.getByRole('button', { name: 'Найти урок' }).click()
      await expect(search).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(search).toHaveCount(0)
      const map = page.getByRole('region', { name: 'Карта маршрута', exact: true })
      const mapToggle = page.getByRole('button', { name: /^(Развернуть|Свернуть) карту$/ })
      const backToPath = page.getByRole('main').getByRole('link', { name: 'Мой путь', exact: true })
      await expect(backToPath).toBeInViewport({ ratio: 1 })
      await expect(mapToggle).toBeInViewport({ ratio: 1 })
      await expect(page.getByRole('region', { name: 'Маршрут капсул' })).toBeInViewport({ ratio: 0.99 })
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(700)
      await expect(mapToggle).toHaveAttribute('aria-expanded', 'false')
      await page.locator('.learning-route-map').click({ position: { x: 12, y: 16 } })
      await expect(map).toBeVisible()
      await expect(mapToggle).toHaveAttribute('aria-expanded', 'true')
      await expect(map).toHaveAttribute('data-wheel-zoom', 'true')
      await expect(map).toBeInViewport({ ratio: 0.99 })
      await expect(backToPath).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(700)
      await expect(page.getByRole('dialog', { name: 'Карта маршрута' })).toHaveCount(0)
      await menuTrigger.click()
      await expect(mobileNavigation.getByRole('link', { name: 'Мой путь' })).toBeVisible()
      await expect(map).toBeVisible()
      await menuTrigger.click()
      await expect(mobileNavigation).toBeHidden()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
      const mappedLesson = map.getByRole('link', { name: new RegExp(lesson.title) })
      await expect(mappedLesson).toHaveAttribute('href', lessonPath(course, lesson))
      await mapToggle.click()
      await expect(mapToggle).toHaveAttribute('aria-expanded', 'false')
      await expect(map).toHaveCount(0)
      await mapToggle.click()
      await mappedLesson.click()
      await expect(page).toHaveURL(lessonPath(course, lesson))
      await page.goto(`/subjects/${course.slug}`)
      await openLesson.click()
      await expect(page).toHaveURL(lessonPath(course, lesson))

      await page.goto('/subjects/physics')
      await page.getByRole('button', { name: 'Найти урок' }).click()
      await expect(search).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(search).toHaveCount(0)
      await mapToggle.click()
      const demoCapsules = map.locator('a[href^="/subjects/physics/preview/"]')
      await expect(demoCapsules).toHaveCount(30)
      const firstDemo = demoCapsules.first()
      const demoPath = '/subjects/physics/preview/03'
      await expect(firstDemo).toHaveAttribute('href', demoPath)
      expect((await request.get(demoPath)).status()).toBe(403)
      await firstDemo.click()
      await expect(page).toHaveURL(demoPath)
      await expect(page.getByRole('heading', { name: 'Равномерное движение', level: 1, exact: true })).toBeVisible()
      await expect(page.getByText('Пустая демо-капсула', { exact: true })).toBeVisible()
      await page.getByRole('link', { name: 'К программе', exact: true }).click()
      await expect(page).toHaveURL('/subjects/physics')
      await expect(page.getByRole('progressbar', { name: 'Прогресс по предмету Физика' })).toHaveAttribute('value', '0')
      await expect(page.getByText('0 из 2 пройдено', { exact: true })).toBeVisible()
      await expect(currentCapsule).toHaveAttribute('href', lessonPath(course, lesson))
    }
    await page.goto('/path')
  }
  await menuTrigger.click()
  await expect(mobileNavigation.getByRole('link').first()).toHaveText('Диагностика')
  await expect(mobileNavigation.getByRole('link').nth(1)).toHaveText('Мой путь')
  await expect(mobileNavigation.locator('a[href^="/subjects/"]')).toHaveCount(0)
})

test('a long subject opens at the saved position and pages through one section at a time', async ({ page }) => {
  await openPreview(page)
  const learner = await (await page.request.get('/api/learning')).json() as LearningAccess
  expect(learner.account).not.toBeNull()
  const course = courses[0]!
  const template = course.lessons[0]!
  const lessons = Array.from({ length: 54 }, (_, index) => ({
    ...template,
    slug: `cap-${index + 1}`,
    title: `Проверочная капсула ${index + 1}`,
    topic: index < 12 ? 'Первый раздел' : index < 40 ? 'Второй раздел' : 'Третий раздел'
  }))
  await page.addInitScript(({ key, paths }) => {
    localStorage.setItem(key, JSON.stringify(paths))
  }, {
    key: `femo7-completed-lessons:${learner.account!.id}`,
    paths: lessons.slice(0, 21).map(lesson => lessonPath(course, lesson))
  })
  await page.route('**/api/learning', async (route) => {
    const response = await route.fetch()
    const state = await response.json() as LearningAccess
    await route.fulfill({
      response,
      json: { ...state, courses: state.courses.map(item => item.slug === course.slug ? { ...item, lessons } : item) }
    })
  })

  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/path')
  await page.getByRole('button', { name: 'Найти урок' }).click()
  await expect(page.getByRole('dialog', { name: 'Найти урок' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('list', { name: 'Подключённые предметы' }).getByRole('link', { name: /Физика/ }).click()

  await expect(page.getByRole('heading', { name: 'Маршрут', level: 2, exact: true })).toBeVisible()
  await expect(page.getByRole('table')).toHaveCount(0)
  const section = page.getByRole('heading', { name: 'Второй раздел', level: 3, exact: true })
  const sectionPicker = page.getByRole('combobox', { name: 'Раздел программы', exact: true })
  const rangePicker = page.getByRole('combobox', { name: 'Диапазон капсул', exact: true })
  const restore = page.getByRole('button', { name: 'К текущей капсуле', exact: true })
  const visible = page.getByRole('list', { name: 'Темы по порядку' })
  const currentCapsule = visible.locator('a[aria-current="step"]')
  await expect(section).toBeVisible()
  await expect(sectionPicker).toHaveCount(1)
  await expect(sectionPicker).toHaveValue('1')
  await expect(rangePicker).toHaveValue('1')
  await expect(visible).toHaveJSProperty('tagName', 'OL')
  await expect(visible).toHaveAttribute('start', '21')
  await expect(visible.getByRole('listitem')).toHaveCount(8)
  await expect(currentCapsule).toHaveAttribute('href', '/subjects/physics/cap-22')
  await expect(currentCapsule).toContainText('Проверочная капсула 22')
  await expect(currentCapsule.getByText('Открыть урок', { exact: true })).toBeVisible()
  await expect(currentCapsule).toBeInViewport({ ratio: 0.95 })
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(740)
  await restore.click()
  await expect(currentCapsule).toBeInViewport()
  await expect(sectionPicker).toHaveValue('1')
  await expect(rangePicker).toHaveValue('1')

  await page.getByRole('button', { name: 'Следующие капсулы', exact: true }).click()
  await expect(visible.getByRole('link', { name: /Проверочная капсула 29/ })).toBeVisible()
  await expect(currentCapsule).toHaveCount(0)
  await restore.click()
  await expect(currentCapsule).toHaveAttribute('href', '/subjects/physics/cap-22')

  await rangePicker.selectOption('0')
  await expect(visible).toHaveAttribute('start', '13')
  await expect(page.getByRole('button', { name: 'Предыдущие капсулы', exact: true })).toBeDisabled()
  await sectionPicker.selectOption('2')
  await expect(page.getByRole('heading', { name: 'Третий раздел', exact: true })).toBeVisible()
  await expect(visible).toHaveAttribute('start', '41')
  await expect(visible.getByRole('link', { name: /Проверочная капсула 41/ })).toBeVisible()
  await page.locator('.route-back').click()
  await expect(visible).toHaveAttribute('start', '37')
  await page.locator('.route-back').click()
  await expect(visible).toHaveAttribute('start', '29')
  await page.locator('.route-forward').click()
  await page.locator('.route-forward').click()
  await expect(visible).toHaveAttribute('start', '41')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await page.setViewportSize({ width: 1440, height: 860 })
  await expect(sectionPicker).toHaveCount(1)
  await expect(sectionPicker).toBeVisible()
  await restore.click()
  await expect(section).toBeVisible()
  await expect(sectionPicker).toHaveValue('1')
  await expect(rangePicker).toHaveValue('1')
  await expect(currentCapsule).toHaveAttribute('href', '/subjects/physics/cap-22')

  const mapToggle = page.getByRole('button', { name: /^(Развернуть|Свернуть) карту$/ })
  const map = page.getByRole('region', { name: 'Карта маршрута', exact: true })
  const subjectTitle = page.getByRole('heading', { level: 1, name: course.title })
  const compactTitle = (await subjectTitle.boundingBox())!
  const compactMap = (await page.locator('.learning-route-map').boundingBox())!
  const compactOutline = await page.locator('.constellation-lines polygon').getAttribute('points')
  expect(compactOutline?.split(' ')).toHaveLength(54)
  await expect(page.locator('.constellation-lines polyline')).toHaveAttribute('points', /^(\S+ ){7}\S+$/)
  const compactPoints = await visible.locator('a.subject-route-node').evaluateAll(links => links.map(link => ({
    path: link.getAttribute('href'),
    x: link.getAttribute('data-x'),
    y: link.getAttribute('data-y'),
    left: getComputedStyle(link).left,
    top: getComputedStyle(link).top
  })))
  expect(compactPoints).toHaveLength(8)
  expect(new Set(compactPoints.map(({ x, y }) => `${x},${y}`)).size).toBe(8)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (this: Element, ...options: Parameters<Element['animate']>) {
      const animation = animate.apply(this, options)
      const map = this.closest('#subject-route-map')
      const effect = animation.effect
      if (map && effect instanceof KeyframeEffect) {
        const frames = new Set(effect.getKeyframes().map(frame => `${frame.clipPath} ${frame.transform}`))
        if (frames.size > 1 && Number(effect.getTiming().duration) > 0) {
          map.setAttribute('data-test-route-animated', 'true')
        }
      }
      return animation
    }
  })
  await mapToggle.click()
  await expect(map).toBeVisible()
  await expect(mapToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('heading', { name: 'Маршрут', level: 2, exact: true })).toHaveCount(0)
  await expect(section).toHaveCount(0)
  await expect(sectionPicker).toHaveCount(0)
  await expect(rangePicker).toHaveCount(0)
  await expect(map).toHaveAttribute('data-test-route-animated', 'true')
  await map.evaluate(async (element) => {
    const program = element.closest('.learning-program')!
    const transitions = program.getAnimations({ subtree: true }).filter(animation => Number.isFinite(animation.effect?.getComputedTiming().endTime))
    await Promise.allSettled(transitions.map(animation => animation.finished))
  })
  const inlinePlacement = await map.evaluate((element) => {
    const mapBounds = element.getBoundingClientRect()
    const headerBounds = document.querySelector('.learning-program-header')!.getBoundingClientRect()
    const mainBounds = element.closest('main')!.getBoundingClientRect()
    return {
      width: mapBounds.width,
      height: mapBounds.height,
      top: mapBounds.top,
      belowHeader: mapBounds.top >= headerBounds.bottom,
      insideMain: mapBounds.left >= mainBounds.left && mapBounds.right <= mainBounds.right,
      modalOpen: document.querySelector(':modal, [aria-modal="true"]') !== null
    }
  })
  expect(inlinePlacement).toMatchObject({ belowHeader: true, insideMain: true, modalOpen: false })
  expect(inlinePlacement.width).toBeGreaterThan(compactMap.width)
  expect(inlinePlacement.height).toBeGreaterThan(compactMap.height + 120)
  expect(inlinePlacement.top).toBeLessThan(compactMap.y)
  expect((await subjectTitle.boundingBox())!.y).toBeLessThan(compactTitle.y)
  const mapCapsules = map.locator('a[href^="/subjects/physics/cap-"]')
  await expect(mapCapsules).toHaveCount(54)
  await expect(map.locator('.constellation-lines polygon')).toHaveAttribute('points', compactOutline!)
  await expect(mapCapsules.first()).toHaveAttribute('href', '/subjects/physics/cap-1')
  await expect(mapCapsules.last()).toHaveAttribute('href', '/subjects/physics/cap-54')
  await expect(map.locator('a[aria-current="step"]')).toHaveAttribute('href', '/subjects/physics/cap-22')
  const orbit = await mapCapsules.evaluateAll(links => links.map((link) => {
    const bounds = link.getBoundingClientRect()
    return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
  }))
  const center = {
    x: orbit.reduce((sum, point) => sum + point.x, 0) / orbit.length,
    y: orbit.reduce((sum, point) => sum + point.y, 0) / orbit.length
  }
  const radii = orbit.map(point => Math.hypot(point.x - center.x, point.y - center.y))
  expect(Math.min(...radii)).toBeGreaterThan(100)
  expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(1)
  for (const point of orbit) {
    expect(point.x).toBeGreaterThan(0)
    expect(point.x).toBeLessThan(1440)
    expect(point.y).toBeGreaterThan(inlinePlacement.top)
    expect(point.y).toBeLessThan(860)
  }
  await map.getByRole('button', { name: 'К текущей капсуле', exact: true }).click()
  await expect(map.locator('a[aria-current="step"]')).toBeInViewport()
  const mapArea = map.getByRole('region', { name: 'Область карты', exact: true })
  await expect(mapArea).toBeInViewport({ ratio: 0.99 })
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(860)
  await expect(map).not.toHaveAttribute('data-wheel-zoom', 'true')
  function findMapBackground(element: Element) {
    const box = element.getBoundingClientRect()
    const left = Math.max(0, box.left)
    const right = Math.min(innerWidth, box.right)
    const top = Math.max(0, box.top)
    const bottom = Math.min(innerHeight, box.bottom)
    const before = element.scrollTop
    const max = element.scrollHeight - element.clientHeight
    const delta = before < max - 80 ? -72 : 72
    for (let y = top + 90; y < bottom - 90; y += 23) {
      for (let x = left + 16; x < right - 16; x += 19) {
        const target = document.elementFromPoint(x, y)
        if (target && element.contains(target) && !target.closest('a, button, input, select')) return { x, y, delta, before, max }
      }
    }
    return null
  }
  const wheelTarget = await mapArea.evaluate(findMapBackground)
  expect(wheelTarget).not.toBeNull()
  await page.mouse.click(wheelTarget!.x, wheelTarget!.y)
  await expect(map).toHaveAttribute('data-wheel-zoom', 'true')
  const pageScrollBeforeZoom = await page.evaluate(() => scrollY)
  const initialMapHeight = await mapArea.evaluate(element => element.scrollHeight)
  await page.mouse.wheel(0, -180)
  await expect.poll(() => mapArea.evaluate(element => element.scrollHeight)).toBeGreaterThan(initialMapHeight)
  expect(await page.evaluate(() => scrollY)).toBe(pageScrollBeforeZoom)
  const zoomedMapHeight = await mapArea.evaluate(element => element.scrollHeight)
  await page.mouse.wheel(0, 180)
  await expect.poll(() => mapArea.evaluate(element => element.scrollHeight)).toBeLessThan(zoomedMapHeight)

  const drag = await mapArea.evaluate(findMapBackground)
  expect(drag).not.toBeNull()
  expect(drag!.max).toBeGreaterThan(80)
  await page.mouse.move(drag!.x, drag!.y)
  await page.mouse.down()
  await page.mouse.move(drag!.x, drag!.y + drag!.delta, { steps: 6 })
  await page.mouse.up()
  await expect.poll(() => mapArea.evaluate(element => element.scrollTop)).not.toBe(drag!.before)

  await subjectTitle.click()
  await expect(map).not.toHaveAttribute('data-wheel-zoom', 'true')
  await expect(map).toBeVisible()
  await map.getByRole('button', { name: 'Закрыть карту', exact: true }).click()
  await expect(map).toHaveCount(0)
  await expect(mapToggle).toBeFocused()
  await expect(mapToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(section).toBeVisible()
  await expect(sectionPicker).toHaveValue('1')
  await expect(rangePicker).toHaveValue('1')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  const mapElement = page.locator('#subject-route-map')
  await mapElement.evaluate(element => element.removeAttribute('data-test-route-animated'))
  await mapToggle.click()
  await expect(map).toBeVisible()
  await expect(mapArea).toBeFocused()
  await expect(map).not.toHaveAttribute('data-test-route-animated')
  await page.getByRole('navigation', { name: 'Основная навигация' }).getByRole('link', { name: 'Мой путь' }).click()
  await expect(page).toHaveURL('/path')
})

test('reduced motion keeps the physics model still until it is resumed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 820 })
  await openPreview(page)
  await page.goto('/subjects/physics/motion#forecast')
  await page.getByRole('button', { name: 'Относительно водителя', exact: true }).click()
  await page.getByRole('button', { name: 'К модели' }).click()
  await expect(page.getByRole('status')).toContainText('Верно')
  const model = page.locator('.lesson-model')
  const canvas = model.locator('canvas')
  const play = model.getByRole('button', { name: 'Воспроизвести' })
  await expect(canvas).toBeVisible()
  await expect(play).toBeVisible()

  const image = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())
  const firstFrame = await image()
  const alternatives = page.getByRole('group', { name: 'С чем сравниваем пассажира' }).getByRole('button')
  await expect(alternatives).toHaveCount(2)
  await alternatives.last().click()
  await expect(alternatives.last()).toHaveAttribute('aria-pressed', 'true')
  expect(await image()).not.toBe(firstFrame)
  const still = await image()

  await play.click()
  await expect.poll(image).not.toBe(still)
  await model.getByRole('button', { name: 'Пауза' }).click()
  await expect(model.getByRole('button', { name: 'Продолжить движение' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('the capsule keeps the running model to the left of one explanation at a time', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 760 })
  await openPreview(page)
  await page.goto('/subjects/physics/motion')
  const canvas = page.locator('.lesson-model canvas')
  await expect(canvas).toBeVisible()
  await expect(page.getByRole('heading', { name: 'С чем сравниваем?' })).toBeVisible()
  await expect(page.getByRole('slider')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Пауза', exact: true })).toBeVisible()
  const image = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())
  const start = await image()
  await expect.poll(image).not.toBe(start)
  const firstCanvas = await canvas.elementHandle()
  const continueExplanation = page.getByRole('button', { name: 'Дальше в объяснении' })
  await expect(continueExplanation).toBeInViewport({ ratio: 1 })
  await continueExplanation.click()
  await expect(page.getByRole('heading', { name: 'Смотрим из автобуса' })).toBeVisible()
  await expect(continueExplanation).toBeInViewport({ ratio: 1 })
  await continueExplanation.click()
  await expect(page.getByRole('heading', { name: 'Смотрим с тротуара' })).toBeVisible()
  await expect(page.locator('.lesson-lab-readout')).toContainText('относительно улицы')
  await continueExplanation.click()
  await continueExplanation.click()
  await expect(page.getByRole('button', { name: 'К прогнозу' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Определение и примеры' }).click()
  await expect(page.getByRole('dialog', { name: 'Определение и примеры' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Определение и примеры' })).toHaveCount(0)

  await page.setViewportSize({ width: 2250, height: 900 })
  const frame = page.locator('.capsule-workspace.capsule-frame')
  await expect(frame.getByRole('heading', { name: 'Можно ли двигаться и вернуться в начало?' })).toBeVisible()
  await expect(frame.locator('.lesson-model canvas')).toBeVisible()
  const readFrame = () => frame.evaluate((element) => {
    function bounds(target: Element) {
      const { left, right, top, bottom, width } = target.getBoundingClientRect()
      return { left, right, top: top + window.scrollY, bottom: bottom + window.scrollY, width }
    }

    return {
      frame: bounds(element),
      progress: bounds(element.parentElement!.querySelector('.capsule-progress')!),
      model: bounds(element.querySelector('.capsule-model-pane')!),
      sheet: bounds(element.querySelector('.capsule-sheet')!),
      footer: bounds(element.querySelector('.capsule-actions')!)
    }
  })
  const introduction = await readFrame()
  expect(introduction.frame.width).toBeLessThanOrEqual(1560)
  const initialWidth = (await canvas.boundingBox())!.width
  expect(initialWidth).toBeGreaterThan(800)
  await page.getByRole('button', { name: 'Развернуть модель' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect((await canvas.boundingBox())!.width).toBeGreaterThan(initialWidth)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Развернуть модель' })).toBeFocused()
  expect(await firstCanvas?.evaluate(element => element.isConnected)).toBe(true)

  function expectFrameArrangement(layout: typeof introduction) {
    for (const region of ['frame', 'progress'] as const) {
      for (const property of ['left', 'width', 'top'] as const) {
        expect(Math.abs(layout[region][property] - introduction[region][property])).toBeLessThan(1)
      }
    }
    expect(layout.progress.bottom).toBeLessThanOrEqual(layout.frame.top + 1)
    for (const region of [layout.model, layout.sheet, layout.footer]) {
      expect(region.left).toBeGreaterThanOrEqual(layout.frame.left - 1)
      expect(region.right).toBeLessThanOrEqual(layout.frame.right + 1)
      expect(region.top).toBeGreaterThanOrEqual(layout.frame.top - 1)
      expect(region.bottom).toBeLessThanOrEqual(layout.frame.bottom + 1)
    }
    expect(layout.model.right).toBeLessThanOrEqual(layout.sheet.left + 1)
    expect(layout.footer.left).toBeLessThan(layout.model.left + layout.model.width / 2)
    expect(layout.footer.right).toBeGreaterThan(layout.sheet.left + layout.sheet.width / 2)
    expect(layout.footer.top).toBeGreaterThanOrEqual(Math.max(layout.model.bottom, layout.sheet.bottom) - 1)
  }

  expectFrameArrangement(introduction)
  await page.getByRole('button', { name: 'К прогнозу' }).click()
  await page.getByRole('button', { name: 'Относительно водителя', exact: true }).click()
  await page.getByRole('button', { name: 'К модели' }).click()
  const timeline = page.getByRole('slider', { name: 'Момент поездки' })
  await expect(timeline).toHaveValue('100', { timeout: 7000 })
  await page.getByRole('button', { name: 'Воспроизвести' }).click()
  await expect.poll(async () => Number(await timeline.inputValue())).toBeLessThan(50)

  await page.getByRole('button', { name: 'К формулам' }).click()
  await expect(frame.getByRole('heading', { name: 'Формулы по теме' })).toBeVisible()
  await expect(frame.getByRole('group', { name: 'Выбери формулу' })).toBeVisible()
  await expect(frame.getByRole('button', { name: 'Проверить формулу' })).toBeVisible()
  const openExample = frame.getByRole('button', { name: 'К разбору' })
  await expect(openExample).toBeDisabled()
  expectFrameArrangement(await readFrame())
  await solveFormula(page, '/subjects/physics/motion')
  await expect(frame.getByText(/Верно.*−18 м/)).toBeVisible()
  await expect(openExample).toBeEnabled()
  expectFrameArrangement(await readFrame())
  await openExample.click()
  const heading = frame.getByRole('heading', { name: 'Как решить задачу?' })
  await expect(heading).toBeVisible()
  await expect(frame.getByRole('button', { name: 'Следующий шаг решения', exact: true })).toBeVisible()
  expectFrameArrangement(await readFrame())
  const canvasBox = await canvas.boundingBox()
  const headingBox = await heading.boundingBox()
  expect(canvasBox!.x + canvasBox!.width).toBeLessThan(headingBox!.x)
  expect(await firstCanvas?.evaluate(element => element.isConnected)).toBe(true)
  // The one-shot animation may have ended while solving the formula.
  const replay = frame.getByRole('button', { name: 'Воспроизвести', exact: true })
  if (await replay.isVisible()) await replay.click()
  const afterStep = await image()
  await expect.poll(image).not.toBe(afterStep)
})

test('the pond animates independently of the light control and keeps its labels readable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 })
  await openPreview(page)
  const checkout = await page.request.post('/api/subscription/orders', { data: { subjects: ['biology'] } })
  const order = await checkout.json()
  expect((await page.request.post(`/api/subscription/orders/${order.id}/preview`)).ok()).toBe(true)
  await page.goto('/subjects/biology/ecosystems#forecast')
  await page.getByRole('button', { name: 'Количество света', exact: true }).click()
  await page.getByRole('button', { name: 'К модели' }).click()

  const model = page.locator('.lesson-model')
  const canvas = model.locator('canvas')
  const slider = model.getByRole('slider', { name: 'Освещённость в модели' })
  const picture = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())
  const brightness = () => canvas.evaluate((element: HTMLCanvasElement) => {
    const [red, green, blue] = element.getContext('2d')!.getImageData(8, 8, 1, 1).data
    return red! + green! + blue!
  })
  await expect(model.getByRole('slider')).toHaveCount(1)
  await expect(model.getByText('Водоросли', { exact: true })).toBeVisible()
  await expect(model.getByText('Рыбы', { exact: true })).toBeVisible()
  await expect(model.getByText('Свет 70%', { exact: true })).toBeVisible()
  const firstFrame = await picture()
  await expect.poll(picture).not.toBe(firstFrame)
  await expect(slider).toHaveValue('70')

  await model.getByRole('button', { name: 'Неживые', exact: true }).click()
  await expect(model.getByText('Вода', { exact: true })).toBeVisible()
  await expect(model.getByText('Рыбы', { exact: true })).toHaveCount(0)
  await slider.press('Home')
  await expect(model.getByText('Свет 0%', { exact: true })).toBeVisible()
  const dimFrame = await picture()
  await expect.poll(picture).not.toBe(dimFrame)
  await expect(slider).toHaveValue('0')

  await model.getByRole('button', { name: 'Пауза', exact: true }).click()
  await expect(model.getByRole('button', { name: 'Продолжить движение' })).toBeVisible()
  const pausedFrame = await picture()
  const dark = await brightness()
  await expect.poll(picture).toBe(pausedFrame)
  await slider.press('End')
  await expect(model.getByText('Свет 100%', { exact: true })).toBeVisible()
  await expect.poll(brightness).toBeGreaterThan(dark)

  await page.setViewportSize({ width: 1366, height: 680 })
  await expect(canvas).toBeInViewport({ ratio: 0.99 })
  await expect(slider).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('status')).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'К разбору', exact: true })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(680)

  await page.getByRole('button', { name: 'К разбору', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Как решить задачу?' })).toBeInViewport({ ratio: 1 })
  await model.getByText('Управление моделью', { exact: true }).click()
  await expect(slider).toBeInViewport({ ratio: 1 })
  const temperature = model.getByRole('slider', { name: 'Температура воды' })
  await temperature.fill('12')
  await expect(model.getByText('Вода 12 °C')).toBeVisible()
  const singleFeeder = await picture()
  await model.getByRole('button', { name: 'Две кормушки' }).click()
  await expect.poll(picture).not.toBe(singleFeeder)
  await page.getByRole('button', { name: 'Показать подсказку' }).click()
  await expect(page.getByRole('status')).toContainText('пустом аквариуме')
  await expect(page.getByRole('button', { name: 'Следующий шаг решения' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Следующий шаг решения' })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(680)
})

test('every capsule stage keeps its actions inside the viewport on desktop and mobile', async ({ page }) => {
  test.setTimeout(120000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect((await page.request.post('/api/preview', { data: { sample: false } })).ok()).toBe(true)
  const checkout = await page.request.post('/api/subscription/orders', { data: { subjects: courses.map(course => course.slug) } })
  expect(checkout.ok()).toBe(true)
  const order = await checkout.json()
  expect((await page.request.post(`/api/subscription/orders/${order.id}/preview`)).ok()).toBe(true)
  const access = await (await page.request.get('/api/learning')).json() as LearningAccess
  expect(access.courses.map(course => course.slug)).toEqual(courses.map(course => course.slug))

  for (const course of access.courses) {
    for (const lesson of course.lessons) {
      const path = lessonPath(course, lesson)
      const guide = access.guides[path]
      const opening = guide?.explanation?.steps.map((_, index) => index ? `intro-${index + 1}` : 'intro') ?? ['intro']
      const stages = [
        ...opening,
        ...(guide?.experiment && guide.illustration ? ['forecast'] : []),
        ...(guide?.illustration ? ['model'] : []),
        ...(guide?.formulaLab ? ['formula'] : []),
        'example',
        ...(guide?.additionalExamples ?? []).map((_, i) => `example-${i + 2}`),
        ...(guide ? ['reflection'] : []),
        ...(lesson.questions.length ? ['practice'] : [])
      ]
      await page.goto(path)
      if (guide?.illustration) await expect(page.locator('.lesson-model canvas')).toBeVisible()
      for (const [index, stage] of stages.entries()) {
        await page.evaluate((id) => {
          window.location.hash = id
        }, stage)
        await expect(page.locator('#' + stage)).toBeVisible()
        const block = index < opening.length ? 0 : stage === 'practice' ? 2 : 1
        await expect(page.locator('.capsule-progress li').nth(block)).toHaveAttribute('aria-current', 'step')
        if (block === 2) await expect(page.locator('.capsule-model-pane')).toHaveCount(0)
        if (stage === 'forecast') {
          const next = page.getByRole('button', { name: 'К модели' })
          await expect(next).toBeDisabled()
          await page.locator('.capsule-prediction button').first().click()
          await expect(next).toBeEnabled()
        }
        for (const viewport of [{ width: 1366, height: 680 }, { width: 390, height: 820 }]) {
          const { width, height } = viewport
          await page.setViewportSize(viewport)
          const context = `${path}#${stage} at ${width}×${height}`
          await expect(page.locator('.capsule-actions'), context).toBeInViewport({ ratio: 1 })
          const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight, scrollY])
          expect(size, context).toEqual([width, height, 0])
          if (width === 1366) {
            const overflow = await page.locator('.capsule-sheet, .capsule-model-pane:visible').evaluateAll(panes =>
              Math.max(...panes.map(pane => pane.scrollHeight - pane.clientHeight)))
            expect(overflow, context).toBeLessThanOrEqual(2)
          }
        }
      }
    }
  }
})

test('geometry gives a forecast verdict and starts the worked example at the stated angle', async ({ page }) => {
  await openPreview(page)
  const checkout = await page.request.post('/api/subscription/orders', { data: { subjects: ['geometry'] } })
  const order = await checkout.json()
  expect((await page.request.post(`/api/subscription/orders/${order.id}/preview`)).ok()).toBe(true)
  await page.goto('/subjects/geometry/lines-and-angles#forecast')
  await page.getByRole('button', { name: 'Острым', exact: true }).click()
  await page.getByRole('button', { name: 'К модели' }).click()
  const verdict = page.getByRole('status')
  await expect(verdict).toContainText('Прогноз не совпал')
  await expect(page).toHaveURL(/\/geometry\/lines-and-angles$/)
  await page.reload()
  await expect(verdict).toContainText('Тупым')
  const replay = page.getByRole('button', { name: 'Воспроизвести' })
  await expect(replay).toBeVisible({ timeout: 7000 })
  const angle = page.locator('.lesson-lab-readout strong')
  await expect(angle).toHaveText('35°')
  await page.getByRole('slider', { name: 'Раскрытие угла' }).fill('95')
  await page.waitForTimeout(3000)
  await expect(angle).toHaveText('95°')
  await replay.click()
  await expect(angle).not.toHaveText('95°')
  await expect(replay).toBeVisible({ timeout: 7000 })
  await expect(angle).toHaveText('95°')
  await page.getByRole('button', { name: 'К разбору' }).click()
  await expect(page.getByText('Шаг 1 из 2', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Следующий шаг решения' })).toBeDisabled()
  await page.getByRole('button', { name: 'L', exact: true }).click()
  await expect(page.getByText(/Среднюю букву|Читаем среднюю букву/)).toBeVisible()
  await expect(page.locator('.lesson-lab-readout')).toContainText('116°')
  await page.getByRole('button', { name: 'Следующий шаг решения' }).click()
  await expect(page.locator('.lesson-lab-readout')).toContainText('116°')
})

test('physics formula help shows units and the speed exercise accepts a decimal comma', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await openPreview(page)
  await page.goto('/subjects/physics/speed#formula')
  await page.getByRole('button', { name: 'Формулы', exact: true }).click()
  const formulas = page.getByRole('dialog', { name: 'Формулы по теме' })
  await expect(formulas.getByText('v̄ = s / t', { exact: true })).toBeVisible()
  await expect(formulas.getByText('t (ч) = t (мин) / 60', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(formulas).toHaveCount(0)
  await page.getByRole('radio', { name: 's = v · t', exact: true }).check()
  await page.getByRole('button', { name: 'Проверить формулу' }).click()
  await expect(page.getByRole('status')).toHaveText('Формула не подходит для этой величины.')
  await page.getByRole('button', { name: 'Показать подсказку', exact: true }).click()
  await expect(page.getByText('Как выбрать формулу', { exact: true })).toBeVisible()
  await expect(page.getByText(/слева стоит средняя скорость v̄/)).toBeVisible()
  await page.getByRole('button', { name: 'Скрыть подсказку', exact: true }).click()
  await expect(page.getByText('Как выбрать формулу', { exact: true })).toBeHidden()
  await solveFormula(page, '/subjects/physics/speed')
  await expect(page.getByText(/Верно.*20 км\/ч/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'К разбору' })).toBeEnabled()
})

test('a calculation hint follows the first incorrect field until the formula exercise is solved', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await openPreview(page)
  await page.goto('/subjects/physics/motion#formula')
  await page.getByRole('radio', { name: 'Δx = x₂ − x₁', exact: true }).check()
  await page.getByRole('button', { name: 'Проверить формулу', exact: true }).click()
  const initial = page.getByLabel('Начальная координата x₁', { exact: true })
  const final = page.getByLabel('Конечная координата x₂', { exact: true })
  const answer = page.getByLabel('Перемещение Δx', { exact: true })
  const check = page.getByRole('button', { name: 'Проверить расчёт', exact: true })
  const next = page.getByRole('button', { name: 'К разбору', exact: true })
  await initial.fill('30')
  await final.fill('0')
  await answer.fill('30')
  await expect(page.getByRole('button', { name: 'Показать подсказку', exact: true })).toHaveCount(0)
  await check.click()
  await expect(final).toBeFocused()
  await expect(next).toBeDisabled()
  await page.getByRole('button', { name: 'Показать подсказку', exact: true }).click()
  await expect(page.getByText(/у которой велосипедист остановился/)).toBeVisible()
  await final.fill('12')
  await expect(page.getByText(/у которой велосипедист остановился/)).toBeHidden()
  await expect(page.getByText(/результат будет отрицательным/)).toBeVisible()
  await check.click()
  await expect(answer).toBeFocused()
  await answer.fill('−18')
  await check.click()
  await expect(page.getByText(/Верно.*−18 м/)).toBeVisible()
  await expect(next).toBeEnabled()
})

test('changing an experiment changes its result and transfer tasks give feedback', async ({ page }) => {
  await openPreview(page)
  await page.goto('/subjects/physics/speed#model')
  const stop = page.getByRole('slider', { name: 'Длительность остановки' })
  await stop.fill('15')
  await expect(page.getByText(/9 км за 45 мин.*12 км\/ч/)).toBeVisible()
  await page.getByRole('slider', { name: 'Момент поездки' }).fill('50')
  await expect(page.getByText('22,5 мин / 4,5 км', { exact: true })).toBeVisible()

  await page.goto('/subjects/physics/speed#reflection')
  const answer = page.getByRole('textbox', { name: /Твой ответ/ })
  await answer.fill('24')
  await page.getByRole('button', { name: 'Проверить себя' }).click()
  await expect(page.getByRole('status')).toContainText('45 минут')
  await answer.fill('16')
  await page.getByRole('button', { name: 'Проверить себя' }).click()
  await expect(page.getByRole('status')).toContainText('Верно.')

  await page.goto('/subjects/physics/motion#reflection')
  await page.getByLabel('Сиденье', { exact: true }).selectOption('0')
  await page.getByLabel('Остановка на улице').selectOption('1')
  await page.getByLabel('Пассажир на соседнем сиденье').selectOption('0')
  await page.getByRole('button', { name: 'Проверить себя' }).click()
  await expect(page.getByRole('status')).toContainText('Верно.')
})

test('review links open the first unsolved exercise directly on a narrow screen', async ({ page }) => {
  await openPreview(page)
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/trainer')
  await page.getByRole('link', { name: 'Перейти к практике' }).click()
  const lesson = courses[0]!.lessons[0]!
  const question = lesson.questions[0]!
  await expect(page.getByRole('heading', { name: question.prompt })).toBeVisible()
  await page.getByRole('radio', { name: question.options[(question.answer + 1) % question.options.length], exact: true }).check()
  await page.getByRole('button', { name: 'Проверить' }).click()
  await expect(page.getByText(question.explanation)).toBeVisible()
  await page.getByRole('button', { name: 'Повторить задачу' }).click()
  await expect(page.getByRole('radio', { name: question.options[question.answer], exact: true })).toBeEnabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  for (const [index, task] of lesson.questions.entries()) {
    await page.getByRole('radio', { name: task.options[task.answer], exact: true }).check()
    await page.getByRole('button', { name: 'Проверить' }).click()
    await page.getByRole('button', { name: index === lesson.questions.length - 1 ? 'Завершить капсулу' : 'Следующая задача' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Капсула пройдена' })).toBeVisible()
  await page.goto('/review')
  await expect(page.getByRole('heading', { name: 'Темы с ошибками' })).toBeVisible()
  await page.getByRole('link', { name: new RegExp(lesson.title) }).click()
  await expect(page.getByRole('heading', { name: question.prompt })).toBeVisible()
})

test('mobile landing and checkout fit the screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await expect(page.getByRole('region', { name: 'Предметы', exact: true })).toBeInViewport({ ratio: 0.99 })
  await expect(page.getByRole('heading', { name: 'Попробуй задачу', exact: true })).not.toBeInViewport()
  await page.getByRole('region', { name: 'Предметы' }).getByRole('link', { name: /Физика/ }).click()
  await expect(page.getByRole('heading', { name: 'Собери свою подписку' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})

test('profile remembers the theme and the weekly goal shares plans with the schedule', async ({ page }) => {
  await openPreview(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/profile')
  const root = page.locator('html')
  await page.getByRole('button', { name: 'Тёмная' }).click()
  await expect(root).toHaveClass(/dark/)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Тёмная' })).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/')
  const method = page.locator('.studio-method')
  await expect(method).toHaveCSS('background-image', 'none')
  await expect(method).toHaveCSS('background-color', 'rgb(24, 35, 53)')
  await expect(method.locator('li').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.goto('/review')
  const steps = page.locator('.review-next-step')
  await expect(steps).toHaveCount(2)
  for (const step of await steps.all()) {
    const contrast = await step.evaluate((card) => {
      const luminance = (rgb: string) => rgb.match(/\d+/g)!.slice(0, 3).reduce((sum, channel, i) => {
        const c = Number(channel) / 255
        return sum + [0.2126, 0.7152, 0.0722][i]! * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
      }, 0)
      const background = luminance(getComputedStyle(card).backgroundColor)
      return (luminance(getComputedStyle(card.querySelector('small')!).color) + 0.05) / (background + 0.05)
    })
    expect(contrast).toBeGreaterThanOrEqual(4.5)
  }
  await page.goto('/goal')
  await expect(root).toHaveClass(/dark/)
  await expect(page.locator('.week-days button')).toHaveCount(7)
  await page.locator('.studio-options button').filter({ hasText: /^2$/ }).click()
  await expect(page.locator('.goal-row')).toHaveCount(2)
  const first = page.locator('.goal-row').first()
  const href = await first.locator('a').getAttribute('href')
  await first.getByRole('button', { name: /Добавить/ }).click()
  await expect(first.getByRole('button', { name: /Убрать/ })).toBeVisible()
  await page.goto('/schedule')
  await expect(page.locator(`.studio-schedule a[href="${href}"]`)).toBeVisible()
  await page.goto('/goal')
  await first.getByRole('button', { name: /Убрать/ }).click()
  await expect(first.getByRole('button', { name: /Добавить/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Системная' }).click()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(root).toHaveClass(/dark/)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(root).toHaveClass(/light/)
  await page.getByRole('button', { name: 'Светлая' }).click()
  await expect(root).toHaveClass(/light/)
})
