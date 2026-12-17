const privatePage = /^\/(?:home|login|subscribe|path|subjects|diagnostic|tests|trainer|review|olympiads|progress|goal|schedule|quests|achievements|profile|parent)(?:\/|$)/

export default defineEventHandler((event) => {
  if (privatePage.test(getRequestURL(event).pathname)) {
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
  }
})
