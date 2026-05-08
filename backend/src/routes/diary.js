import { Router } from 'express';
import {
  createEntry,
  deleteEntry,
  getDay,
  updateEntry,
} from '../controllers/diaryController.js';

export const diaryRouter = Router();

diaryRouter.get('/', getDay);
diaryRouter.post('/', createEntry);
diaryRouter.patch('/:entryId', updateEntry);
diaryRouter.delete('/:entryId', deleteEntry);
