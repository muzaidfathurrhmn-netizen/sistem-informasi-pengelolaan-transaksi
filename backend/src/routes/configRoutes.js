import { Router } from 'express'
import { getConfigs } from '../controllers/configController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'

const router = Router()

router.get('/', authMiddleware, getConfigs)

export default router
