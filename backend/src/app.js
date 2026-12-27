import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './config/env.js'
import { requestIdMiddleware } from './middleware/requestId.js'
import { notFoundHandler } from './middleware/notFoundHandler.js'
import { errorHandler } from './middleware/errorHandler.js'
import { AppError } from './utils/AppError.js'
import apiV1Routes from './routes/index.js'

const app = express()

// Security headers
app.use(helmet())

// CORS berbasis whitelist environment variable
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new AppError('Origin tidak diizinkan oleh kebijakan CORS.', 403, 'CORS_ORIGIN_DENIED'))
    },
    credentials: true,
  })
)

// Request ID untuk korelasi log & error
app.use(requestIdMiddleware)

// HTTP logger (nonaktifkan log bising saat mode test)
if (env.NODE_ENV !== 'test') {
  morgan.token('request-id', (req) => req.requestId || '-')
  app.use(morgan(':method :url :status :response-time ms - reqId=:request-id'))
}

// Body parser dengan batas ukuran aman
app.use(express.json({ limit: '100kb' }))
app.use(express.urlencoded({ extended: false, limit: '100kb' }))

// Routes API v1
app.use('/api/v1', apiV1Routes)

// Fallback 404 & global error handler
app.use(notFoundHandler)
app.use(errorHandler)

export default app
