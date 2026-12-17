import { makeOrder } from '../../../utils/billing'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  return makeOrder(event)
})
