import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/profileController.js';

export const profileRouter = Router();

profileRouter.get('/', getProfile);
profileRouter.put('/', updateProfile);
