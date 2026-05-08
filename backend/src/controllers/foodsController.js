import { z } from 'zod';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getProductByBarcode, searchProducts } from '../services/openFoodFacts.js';

const searchSchema = z.object({
  q: z.string().min(1, 'q is required'),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(20),
});

export const search = asyncHandler(async (req, res) => {
  const { q, page, pageSize } = searchSchema.parse(req.query);
  const result = await searchProducts(q, page, pageSize);
  res.json(result);
});

export const getByBarcode = asyncHandler(async (req, res) => {
  const product = await getProductByBarcode(req.params.barcode);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json({ product });
});
