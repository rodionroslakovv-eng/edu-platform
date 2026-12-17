import type { FetchCreateContextFnOptions } from '@trpc/server/adapters/fetch'
import { getAuth } from '../utils/auth'

export async function createContext({ req }: FetchCreateContextFnOptions) {
  const session = await getAuth()?.api.getSession({ headers: req.headers })
  return { user: session?.user }
}

export type Context = Awaited<ReturnType<typeof createContext>>
