import { Router } from 'express';
import { authRouter } from './auth.js';
import { profileRouter } from './profile.js';
import { goalsRouter } from './goals.js';
import { diaryRouter } from './diary.js';
import { foodsRouter } from './foods.js';
import { requireAuth } from '../middleware/auth.js';

export const router = Router();

router.use('/auth', authRouter);
router.use('/profile', requireAuth, profileRouter);
router.use('/goals', requireAuth, goalsRouter);
router.use('/diary', requireAuth, diaryRouter);
router.use('/foods', requireAuth, foodsRouter);
