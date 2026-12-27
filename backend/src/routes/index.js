import { Router } from 'express'
import healthRoutes from './healthRoutes.js'
import authRoutes from './authRoutes.js'
import configRoutes from './configRoutes.js'
import dashboardRoutes from './dashboardRoutes.js'
import productRoutes from './productRoutes.js'
import destinationNumberRoutes from './destinationNumberRoutes.js'
import transactionRoutes from './transactionRoutes.js'
import validationRoutes from './validationRoutes.js'
import validationLogRoutes from './validationLogRoutes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/configs', configRoutes)
router.use('/dashboard', dashboardRoutes)
router.use('/products', productRoutes)
router.use('/destination-numbers', destinationNumberRoutes)
router.use('/transactions', transactionRoutes)
router.use('/validations', validationRoutes)
router.use('/validation-logs', validationLogRoutes)

export default router
