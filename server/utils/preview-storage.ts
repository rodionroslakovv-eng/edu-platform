import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { SubjectSlug, SubscriptionOrder } from '../../shared/learning'

export const previewLifetime = 8 * 3600

export interface PreviewSession {
  name: string
  expiresAt: number
  subjects: Partial<Record<SubjectSlug, string>>
  orders: Map<string, SubscriptionOrder>
}

type StoredPreview = Omit<PreviewSession, 'orders'> & { orders: [string, SubscriptionOrder][] }

const directory = resolve('.data', 'femo-preview')

function sessionPath(port: string, id: string) {
  const hash = createHash('sha256').update(id).digest('hex')
  return join(directory, port, `${hash}.json`)
}

export function readPreview(port: string, id: string): PreviewSession | undefined {
  if (!/^[A-Za-z0-9_-]{32}$/.test(id)) return
  try {
    const data = JSON.parse(readFileSync(sessionPath(port, id), 'utf8')) as StoredPreview
    return { ...data, orders: new Map(data.orders) }
  } catch (error) {
    if (error instanceof SyntaxError || (error as NodeJS.ErrnoException).code === 'ENOENT') return
    throw error
  }
}

export function savePreview(port: string, id: string, { name, expiresAt, subjects, orders }: PreviewSession) {
  mkdirSync(join(directory, port), { recursive: true, mode: 0o700 })
  const path = sessionPath(port, id)
  const temporary = `${path}.${randomUUID()}.tmp`
  try {
    const data: StoredPreview = { name, expiresAt, subjects, orders: [...orders] }
    writeFileSync(temporary, JSON.stringify(data), { mode: 0o600, flag: 'wx' })
    renameSync(temporary, path)
  } finally {
    rmSync(temporary, { force: true })
  }
}

export function removePreview(port: string, id: string) {
  rmSync(sessionPath(port, id), { force: true })
}

export function prunePreviews(port: string, now: number) {
  const folder = join(directory, port)
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  for (const file of readdirSync(folder, { withFileTypes: true })) {
    if (!file.isFile() || !/^[a-f0-9]{64}\.json$/.test(file.name)) continue
    const path = join(folder, file.name)
    const edited = statSync(path, { throwIfNoEntry: false })?.mtimeMs
    if (edited !== undefined && edited + previewLifetime * 1000 <= now) rmSync(path, { force: true })
  }
}
