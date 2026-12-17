import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from './drizzle'
import * as schema from '../database/schema'

function createAuth(secret: string, baseURL: string) {
  return betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    emailAndPassword: {
      enabled: true
    }
  })
}

let auth: ReturnType<typeof createAuth> | undefined

export function isPublicDemo() {
  return process.env.FEMO_PUBLIC_DEMO === '1'
}

export function getAuth() {
  const { BETTER_AUTH_SECRET, BETTER_AUTH_URL, DATABASE_URL } = process.env
  if (isPublicDemo() || !BETTER_AUTH_SECRET || !BETTER_AUTH_URL || !DATABASE_URL) return

  auth ??= createAuth(BETTER_AUTH_SECRET, BETTER_AUTH_URL)
  return auth
}
