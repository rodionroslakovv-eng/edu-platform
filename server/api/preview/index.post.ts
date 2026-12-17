import { z } from 'zod'
import { selectedSubjectsSchema, startPreview } from '../../utils/billing'

const input = z.object({
  sample: z.boolean().default(false),
  name: z.string().trim().max(50).optional(),
  subjects: selectedSubjectsSchema.optional()
})

export default defineEventHandler(async (event) => {
  const body = input.safeParse(await readBody(event) ?? {})
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Invalid preview profile' })
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  startPreview(event, body.data)
  return { ok: true }
})
