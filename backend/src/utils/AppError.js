export class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} [statusCode=500]
   * @param {string} [errorCode='INTERNAL_ERROR']
   * @param {Array<{field?: string, message: string}>} [errors=[]]
   */
  constructor(
    message,
    statusCode = 500,
    errorCode = 'INTERNAL_ERROR',
    errors = []
  ) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.errorCode = errorCode
    this.errors = errors
    this.isOperational = true
    Error.captureStackTrace?.(this, this.constructor)
  }
}
