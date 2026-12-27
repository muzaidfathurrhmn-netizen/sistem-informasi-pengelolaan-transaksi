import { AppError } from '../utils/AppError.js'

/**
 * Middleware validasi request (body, query, params) berbasis schema Zod.
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 */
export const validate = (schemas = {}) => (req, _res, next) => {
  const details = []

  for (const target of ['params', 'query', 'body']) {
    const schema = schemas[target]
    if (!schema) continue

    const result = schema.safeParse(req[target])
    if (!result.success) {
      for (const issue of result.error.issues) {
        details.push({
          field: issue.path.join('.') || target,
          message: issue.message,
        })
      }
    } else {
      req[target] = result.data
    }
  }

  if (details.length > 0) {
    return next(
      new AppError(
        'Validasi input gagal.',
        422,
        'VALIDATION_ERROR',
        details
      )
    )
  }

  return next()
}
