import { z } from 'zod';
import { asyncHandler } from '../middleware/errorHandler.js';

const profileSchema = z.object({
  firstName: z.string().max(80).optional(),
  lastName: z.string().max(80).optional(),
  birthDate: z.union([z.string().datetime(), z.string().date()]).optional(),
  sex: z.enum(['male', 'female', 'other']).optional(),
  heightCm: z.number().min(50).max(260).optional(),
  weightKg: z.number().min(20).max(400).optional(),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active', 'veryActive']).optional(),
  timezone: z.string().optional(),
});

export const getProfile = asyncHandler(async (req, res) => {
  res.json({ profile: req.user.profile });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const data = profileSchema.parse(req.body);
  Object.assign(req.user.profile, data);
  await req.user.save();
  res.json({ profile: req.user.profile });
});
