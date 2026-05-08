import { Router } from 'express';
import { getGoals, updateGoals } from '../controllers/goalsController.js';

export const goalsRouter = Router();

goalsRouter.get('/', getGoals);
goalsRouter.put('/', updateGoals);
