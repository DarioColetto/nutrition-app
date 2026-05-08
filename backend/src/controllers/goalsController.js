import { z } from 'zod';
import { Goal } from '../models/Goal.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  ageFromBirthDate,
  bmrMifflinStJeor,
  calorieTarget,
  macroGrams,
  tdee,
} from '../utils/nutrition.js';

const macroSplitSchema = z
  .object({
    proteinPct: z.number().min(0).max(100),
    carbsPct: z.number().min(0).max(100),
    fatPct: z.number().min(0).max(100),
  })
  .refine((v) => Math.round(v.proteinPct + v.carbsPct + v.fatPct) === 100, {
    message: 'Macro split must add up to 100%',
  });

const goalSchema = z.object({
  type: z.enum(['lose', 'maintain', 'gain']),
  targetCalories: z.number().min(800).max(6000).optional(),
  macroSplit: macroSplitSchema.optional(),
  targetWeightKg: z.number().min(20).max(400).optional(),
  weeklyRateKg: z.number().min(-1.5).max(1.5).optional(),
  notes: z.string().max(500).optional(),
});

/** Construye un objeto con TDEE calculado + macros sugeridos a partir del perfil + goal. */
function computeDerived(user, goal) {
  const profile = user.profile || {};
  if (!profile.weightKg || !profile.heightCm) {
    return { suggested: null };
  }
  const ageYears = ageFromBirthDate(profile.birthDate);
  const bmr = bmrMifflinStJeor({
    sex: profile.sex,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    ageYears,
  });
  const tdeeKcal = tdee(bmr, profile.activityLevel);
  const targetCalories =
    goal.targetCalories ?? calorieTarget(tdeeKcal, goal.type, goal.weeklyRateKg ?? 0);
  const macros = macroGrams(targetCalories, goal.macroSplit);
  return {
    suggested: {
      bmr: Math.round(bmr),
      tdee: Math.round(tdeeKcal),
      targetCalories,
      macros,
    },
  };
}

export const getGoals = asyncHandler(async (req, res) => {
  let goal = await Goal.findOne({ user: req.user._id });
  if (!goal) {
    goal = await Goal.create({ user: req.user._id });
  }
  const derived = computeDerived(req.user, goal);
  res.json({ goal, ...derived });
});

export const updateGoals = asyncHandler(async (req, res) => {
  const data = goalSchema.parse(req.body);
  const goal = await Goal.findOneAndUpdate({ user: req.user._id }, data, {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
  });
  const derived = computeDerived(req.user, goal);
  res.json({ goal, ...derived });
});
