import { Router } from 'express'
import {
  getQueue,
  postApprove,
  postReject,
} from '../controllers/validationController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { validate } from '../middleware/validateMiddleware.js'
import {
  transactionIdParamsSchema,
  queueListQuerySchema,
  approveBodySchema,
  rejectBodySchema,
} from '../validators/validationValidator.js'

const router = Router()

router.use(authMiddleware)

router.get('/queue', validate({ query: queueListQuerySchema }), getQueue)

router.post(
  '/:transactionId/approve',
  validate({ params: transactionIdParamsSchema, body: approveBodySchema }),
  postApprove
)

router.post(
  '/:transactionId/reject',
  validate({ params: transactionIdParamsSchema, body: rejectBodySchema }),
  postReject
)

export default router
