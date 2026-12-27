import { Router } from 'express'
import { getLogs } from '../controllers/validationController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { validate } from '../middleware/validateMiddleware.js'
import { validationLogQuerySchema } from '../validators/validationValidator.js'

const router = Router()

router.use(authMiddleware)

router.get('/', validate({ query: validationLogQuerySchema }), getLogs)

export default router
