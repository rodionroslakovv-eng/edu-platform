import { confirmPreviewOrder } from '../../../../utils/billing'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  return confirmPreviewOrder(event, getRouterParam(event, 'id') ?? '')
})
