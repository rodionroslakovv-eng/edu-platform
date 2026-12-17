import { getAuth } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const session = await getAuth()?.api.getSession({ headers: event.headers })

  if (!session?.user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  return session.user
})
