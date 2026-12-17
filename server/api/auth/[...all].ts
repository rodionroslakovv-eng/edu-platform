import { getAuth } from '~~/server/utils/auth'

export default defineEventHandler((event) => {
  const auth = getAuth()
  if (!auth) throw createError({ statusCode: 503, statusMessage: 'Authentication is not configured' })
  return auth.handler(toWebRequest(event))
})
