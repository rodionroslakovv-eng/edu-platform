import { readOrder } from '../../../utils/billing'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  return readOrder(event, getRouterParam(event, 'id') ?? '')
})
