import crypto from 'node:crypto'

export const requestIdMiddleware = (req, res, next) => {
  const incomingId = req.headers['x-request-id']
  const requestId =
    typeof incomingId === 'string' && incomingId.trim().length > 0
      ? incomingId.trim().slice(0, 100)
      : crypto.randomUUID()

  req.requestId = requestId
  res.setHeader('X-Request-Id', requestId)
  next()
}
