import mongoose from 'mongoose';

/**
 * Macronutrient distribution as % of total calories.
 * proteinPct + carbsPct + fatPct should equal 100.
 */
const macroSplitSchema = new mongoose.Schema(
  {
    proteinPct: { type: Number, required: true, min: 0, max: 100 },
    carbsPct: { type: Number, required: true, min: 0, max: 100 },
    fatPct: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false },
);

const goalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    type: {
      type: String,
      enum: ['lose', 'maintain', 'gain'],
      default: 'maintain',
      required: true,
    },
    /** Calorías diarias objetivo. Si no se setea, se calcula desde el perfil. */
    targetCalories: { type: Number, min: 800, max: 6000 },
    /** Reparto de macros en porcentaje. */
    macroSplit: {
      type: macroSplitSchema,
      default: () => ({ proteinPct: 30, carbsPct: 40, fatPct: 30 }),
    },
    /** Peso objetivo (kg). */
    targetWeightKg: { type: Number, min: 20, max: 400 },
    /** Ritmo deseado kg/semana (positivo gana, negativo pierde). */
    weeklyRateKg: { type: Number, default: 0 },
    notes: { type: String, default: '' },
  },
  { timestamps: true },
);

export const Goal = mongoose.model('Goal', goalSchema);
