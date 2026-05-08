/**
 * Mifflin–St Jeor BMR.
 * @param {{sex:'male'|'female'|'other', weightKg:number, heightCm:number, ageYears:number}} p
 */
export function bmrMifflinStJeor({ sex, weightKg, heightCm, ageYears }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  if (sex === 'male') return base + 5;
  if (sex === 'female') return base - 161;
  // Promedio para 'other'
  return base - 78;
}

export const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
};

/** TDEE = BMR * factor de actividad */
export function tdee(bmr, activityLevel = 'moderate') {
  return bmr * (ACTIVITY_FACTORS[activityLevel] ?? 1.55);
}

/**
 * Calorías diarias sugeridas según objetivo.
 * - lose: -500 kcal/día (~0.5kg/sem)
 * - maintain: TDEE
 * - gain: +400 kcal/día
 */
export function calorieTarget(tdeeKcal, goalType = 'maintain', weeklyRateKg = 0) {
  // 1 kg de grasa ≈ 7700 kcal -> daily delta = (rate * 7700) / 7
  const fromRate = (weeklyRateKg * 7700) / 7;
  if (Number.isFinite(fromRate) && fromRate !== 0) return Math.round(tdeeKcal + fromRate);
  if (goalType === 'lose') return Math.round(tdeeKcal - 500);
  if (goalType === 'gain') return Math.round(tdeeKcal + 400);
  return Math.round(tdeeKcal);
}

/** Reparte calorías en gramos de macros usando un split en porcentaje. */
export function macroGrams(targetCalories, split) {
  const { proteinPct, carbsPct, fatPct } = split;
  return {
    proteinG: Math.round((targetCalories * (proteinPct / 100)) / 4),
    carbsG: Math.round((targetCalories * (carbsPct / 100)) / 4),
    fatG: Math.round((targetCalories * (fatPct / 100)) / 9),
  };
}

export function ageFromBirthDate(birthDate) {
  if (!birthDate) return 30;
  const diffMs = Date.now() - new Date(birthDate).getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
}
