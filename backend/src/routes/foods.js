import { Router } from 'express';
import { getByBarcode, search } from '../controllers/foodsController.js';

export const foodsRouter = Router();

foodsRouter.get('/search', search);
foodsRouter.get('/:barcode', getByBarcode);
