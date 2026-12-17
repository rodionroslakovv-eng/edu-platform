import { endPreview } from '../../utils/billing'

export default defineEventHandler((event) => {
  endPreview(event)
  return { ok: true }
})
