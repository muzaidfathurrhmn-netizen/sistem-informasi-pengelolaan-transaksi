import { Router } from 'express'
import { login, logout, me } from '../controllers/authController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { validate } from '../middleware/validateMiddleware.js'
import { loginRateLimiter } from '../middleware/rateLimitMiddleware.js'
import { loginSchema } from '../validators/authValidator.js'

const router = Router()

router.post('/login', loginRateLimiter, validate({ body: loginSchema }), login)
router.post('/logout', authMiddleware, logout)
router.get('/me', authMiddleware, me)

export default router
