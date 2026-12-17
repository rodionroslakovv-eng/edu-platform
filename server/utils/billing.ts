import type { H3Event } from 'h3'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { and, eq, gt } from 'drizzle-orm'
import { z } from 'zod'
import type { SubjectSlug, SubscriptionOrder } from '../../shared/learning'
import { subjectSlugs, subscriptionDays } from '../../shared/learning'
import { subjectSubscription, subscriptionOrder } from '../database/schema'
import { getAuth, isPublicDemo } from './auth'
import { db } from './drizzle'
import { previewLifetime, prunePreviews, readPreview, removePreview, savePreview } from './preview-storage'

const previewCookie = 'femo7-preview'
const guestCookie = 'femo7-guest'
const previewPrice = 3990
const accessDaysMs = subscriptionDays * 86_400_000

export const selectedSubjectsSchema = z.array(z.enum(subjectSlugs)).min(1).max(subjectSlugs.length)
  .refine(subjects => new Set(subjects).size === subjects.length)

export function checkoutSettings() {
  const price = Number(process.env.FEMO_SUBJECT_MONTHLY_KZT)
  const pricePerSubject = Number.isInteger(price) && price > 0 && price <= 1_000_000 ? price : null
  const parsed = URL.parse(process.env.FEMO_KASPI_PAY_URL ?? '')
  const isKaspi = parsed?.hostname === 'kaspi.kz' || parsed?.hostname.endsWith('.kaspi.kz')
  return {
    pricePerSubject,
    paymentUrl: isKaspi && parsed?.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : null
  }
}

export function allowPreview(event: H3Event) {
  const address = getRequestIP(event)
  return !isPublicDemo() && process.env.FEMO_PREVIEW_MODE === '1'
    && process.env.NITRO_HOST === '127.0.0.1'
    && (!address || address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1')
    && ['127.0.0.1', 'localhost', '[::1]'].includes(getRequestURL(event).hostname)
}

function previewSession(event: H3Event) {
  if (!allowPreview(event)) return
  const id = getCookie(event, previewCookie)
  if (!id) return
  const port = getRequestURL(event).port || '80'
  const checked = readPreview(port, id)
  if (checked && checked.expiresAt > Date.now()) return { id, port, ...checked }
}

function previewSubscriptions(slugs: SubjectSlug[], now: number): Partial<Record<SubjectSlug, string>> {
  const end = new Date(now + accessDaysMs).toISOString()
  return Object.fromEntries(slugs.map(slug => [slug, end]))
}

function publicGuestSession(event: H3Event) {
  const [id, ...slugs] = (getCookie(event, guestCookie) ?? '').split('.')
  if (!id || !/^[A-Za-z0-9_-]{32}$/.test(id)) return
  const selection = selectedSubjectsSchema.safeParse(slugs)
  // Keep the guest ID from an older session so choosing subjects preserves browser progress.
  return { id, subjects: selection.success ? selection.data : undefined }
}

export function startPreview(event: H3Event, { sample, name = '', subjects }: { sample: boolean, name?: string, subjects?: SubjectSlug[] }) {
  const publicGuest = isPublicDemo()
  if (!publicGuest && !allowPreview(event)) throw createError({ statusCode: 404 })
  const url = getRequestURL(event)
  const origin = getRequestHeader(event, 'origin')
  if (origin && origin !== url.origin) throw createError({ statusCode: 403 })

  if (publicGuest) {
    if (!subjects) throw createError({ statusCode: 400, statusMessage: 'Select subjects for guest access' })
    const id = publicGuestSession(event)?.id ?? randomBytes(24).toString('base64url')
    setCookie(event, guestCookie, [id, ...subjects].join('.'), {
      httpOnly: true,
      sameSite: 'strict',
      secure: url.protocol === 'https:',
      path: '/',
      maxAge: previewLifetime
    })
    return
  }

  const port = url.port || '80'
  const now = Date.now()
  prunePreviews(port, now)
  const id = randomBytes(24).toString('base64url')
  savePreview(port, id, {
    name,
    expiresAt: now + previewLifetime * 1000,
    subjects: sample ? previewSubscriptions(['physics', 'algebra'], now) : {},
    orders: new Map()
  })
  setCookie(event, previewCookie, id, { httpOnly: true, sameSite: 'strict', path: '/', maxAge: previewLifetime })
}

export function endPreview(event: H3Event) {
  if (isPublicDemo()) {
    deleteCookie(event, guestCookie, { path: '/' })
    return
  }
  const preview = previewSession(event)
  if (preview) removePreview(preview.port, preview.id)
  deleteCookie(event, previewCookie, { path: '/' })
}

export async function readLearner(event: H3Event) {
  if (isPublicDemo()) {
    const guest = publicGuestSession(event)
    return guest?.subjects ? { id: `guest:${createHash('sha256').update(guest.id).digest('hex')}`, name: '', preview: true } : null
  }
  const auth = getAuth()
  const session = await auth?.api.getSession({ headers: event.headers })
  if (session?.user) return { id: session.user.id, name: session.user.name, preview: false }
  const preview = previewSession(event)
  return preview ? { id: `preview:${createHash('sha256').update(preview.id).digest('hex')}`, name: preview.name, preview: true } : null
}

export async function readSubscriptions(event: H3Event, account: Awaited<ReturnType<typeof readLearner>>): Promise<Partial<Record<SubjectSlug, string>>> {
  const result: Partial<Record<SubjectSlug, string>> = {}
  if (!account) return result
  if (isPublicDemo()) return previewSubscriptions(publicGuestSession(event)?.subjects ?? [], Date.now())
  const now = new Date()
  if (account.preview) {
    const preview = previewSession(event)
    for (const slug of subjectSlugs) {
      const expires = preview?.subjects[slug]
      if (expires && new Date(expires) > now) result[slug] = expires
    }
    return result
  }
  const rows = await db.select().from(subjectSubscription).where(and(
    eq(subjectSubscription.userId, account.id),
    gt(subjectSubscription.expiresAt, now)
  ))
  for (const row of rows) result[row.subject] = row.expiresAt.toISOString()
  return result
}

const orderSelection = z.object({ subjects: selectedSubjectsSchema })

export async function makeOrder(event: H3Event): Promise<SubscriptionOrder> {
  if (isPublicDemo()) throw createError({ statusCode: 404 })
  const origin = getRequestHeader(event, 'origin')
  if (origin && origin !== getRequestURL(event).origin) throw createError({ statusCode: 403 })
  const account = await readLearner(event)
  if (!account) throw createError({ statusCode: 401 })
  const input = orderSelection.safeParse(await readBody(event))
  if (!input.success) {
    throw createError({ statusCode: 400, statusMessage: 'Select unique subjects' })
  }

  const selected = subjectSlugs.filter(slug => input.data.subjects.includes(slug))
  const id = randomUUID()
  if (account.preview) {
    const preview = previewSession(event)
    if (!preview) throw createError({ statusCode: 401 })
    const order = { id, subjects: selected, amount: previewPrice * selected.length, status: 'pending', paymentUrl: null } satisfies SubscriptionOrder
    preview.orders.set(id, order)
    savePreview(preview.port, preview.id, preview)
    return order
  }
  const { pricePerSubject, paymentUrl } = checkoutSettings()
  if (!pricePerSubject || !paymentUrl) throw createError({ statusCode: 503, statusMessage: 'Checkout is unavailable' })
  const amount = pricePerSubject * selected.length
  await db.insert(subscriptionOrder).values({ id, userId: account.id, subjects: selected, amount })
  return { id, subjects: selected, amount, status: 'pending', paymentUrl }
}

export async function readOrder(event: H3Event, id: string): Promise<SubscriptionOrder> {
  const account = await readLearner(event)
  if (!account) throw createError({ statusCode: 401 })
  if (account.preview) {
    const order = previewSession(event)?.orders.get(id)
    if (!order) throw createError({ statusCode: 404 })
    return order
  }
  const [row] = await db.select().from(subscriptionOrder).where(and(eq(subscriptionOrder.id, id), eq(subscriptionOrder.userId, account.id)))
  if (!row) throw createError({ statusCode: 404 })
  return {
    id: row.id,
    subjects: row.subjects,
    amount: row.amount,
    status: row.paidAt ? 'paid' : 'pending',
    paymentUrl: row.paidAt ? null : checkoutSettings().paymentUrl
  }
}

export function confirmPreviewOrder(event: H3Event, id: string) {
  const preview = previewSession(event)
  const order = preview?.orders.get(id)
  if (!preview || !order) throw createError({ statusCode: 404 })
  const origin = getRequestHeader(event, 'origin')
  if (origin && origin !== getRequestURL(event).origin) throw createError({ statusCode: 403 })
  if (order.status === 'paid') return order

  const now = Date.now()
  for (const slug of order.subjects) {
    const last = Date.parse(preview.subjects[slug] ?? '') || now
    preview.subjects[slug] = new Date(Math.max(now, last) + accessDaysMs).toISOString()
  }
  order.status = 'paid'
  savePreview(preview.port, preview.id, preview)
  return order
}

export function getPreviewPrice() {
  return previewPrice
}
