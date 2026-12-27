import { Router } from 'express'
import {
  getProducts,
  getProductById,
  postProduct,
  putProduct,
  removeProduct,
} from '../controllers/productController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'
import { validate } from '../middleware/validateMiddleware.js'
import {
  productIdParamsSchema,
  productListQuerySchema,
  productBodySchema,
} from '../validators/productValidator.js'

const router = Router()

router.use(authMiddleware)

router.get('/', validate({ query: productListQuerySchema }), getProducts)
router.get('/:id', validate({ params: productIdParamsSchema }), getProductById)

router.post(
  '/',
  requireRole('Admin'),
  validate({ body: productBodySchema }),
  postProduct
)
router.put(
  '/:id',
  requireRole('Admin'),
  validate({ params: productIdParamsSchema, body: productBodySchema }),
  putProduct
)
router.delete(
  '/:id',
  requireRole('Admin'),
  validate({ params: productIdParamsSchema }),
  removeProduct
)

export default router
