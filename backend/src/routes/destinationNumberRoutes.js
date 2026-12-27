import { Router } from 'express'
import {
  getDestinationNumbers,
  getDestinationNumberById,
  postDestinationNumber,
  putDestinationNumber,
  removeDestinationNumber,
} from '../controllers/destinationNumberController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'
import { validate } from '../middleware/validateMiddleware.js'
import {
  destinationIdParamsSchema,
  destinationListQuerySchema,
  destinationBodySchema,
} from '../validators/destinationNumberValidator.js'

const router = Router()

router.use(authMiddleware)

router.get(
  '/',
  validate({ query: destinationListQuerySchema }),
  getDestinationNumbers
)
router.get(
  '/:id',
  validate({ params: destinationIdParamsSchema }),
  getDestinationNumberById
)

router.post(
  '/',
  requireRole('Admin'),
  validate({ body: destinationBodySchema }),
  postDestinationNumber
)
router.put(
  '/:id',
  requireRole('Admin'),
  validate({ params: destinationIdParamsSchema, body: destinationBodySchema }),
  putDestinationNumber
)
router.delete(
  '/:id',
  requireRole('Admin'),
  validate({ params: destinationIdParamsSchema }),
  removeDestinationNumber
)

export default router
