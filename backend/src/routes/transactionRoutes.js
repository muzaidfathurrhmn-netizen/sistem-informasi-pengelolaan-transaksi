import { Router } from 'express'
import {
  getTransactions,
  getTransactionById,
  exportTransactions,
  postTransaction,
} from '../controllers/transactionController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { validate } from '../middleware/validateMiddleware.js'
import {
  transactionIdParamsSchema,
  transactionFilterSchema,
  transactionListQuerySchema,
  createTransactionBodySchema,
} from '../validators/transactionValidator.js'

const router = Router()

router.use(authMiddleware)

// Penting: /export harus didaftarkan SEBELUM /:id agar tidak tertangkap sebagai parameter ID
router.get('/export', validate({ query: transactionFilterSchema }), exportTransactions)
router.get('/', validate({ query: transactionListQuerySchema }), getTransactions)
router.get('/:id', validate({ params: transactionIdParamsSchema }), getTransactionById)

router.post(
  '/',
  validate({ body: createTransactionBodySchema }),
  postTransaction
)

export default router
