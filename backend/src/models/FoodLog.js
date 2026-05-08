import mongoose from 'mongoose';

/**
 * Snapshot nutricional de un alimento al momento de registrarlo.
 * Todos los valores están normalizados PARA LA PORCIÓN INGERIDA (no por 100g).
 */
const nutrientsSchema = new mongoose.Schema(
  {
    calories: { type: Number, default: 0 },
    proteinG: { type: Number, default: 0 },
    carbsG: { type: Number, default: 0 },
    fatG: { type: Number, default: 0 },
    fiberG: { type: Number, default: 0 },
    sugarsG: { type: Number, default: 0 },
    sodiumMg: { type: Number, default: 0 },
    saturatedFatG: { type: Number, default: 0 },
    /** Map flexible para vitaminas / minerales adicionales (key -> mg / µg). */
    micros: {
      type: Map,
      of: Number,
      default: () => new Map(),
    },
  },
  { _id: false },
);

const foodLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    /** YYYY-MM-DD en la zona horaria del usuario. */
    date: { type: String, required: true, index: true },
    meal: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner', 'snack'],
      required: true,
    },
    /** Origen del alimento. */
    source: {
      type: String,
      enum: ['off', 'custom'],
      default: 'off',
    },
    /** Código de barras (Open Food Facts). */
    barcode: { type: String },
    productName: { type: String, required: true },
    brand: { type: String },
    servingSizeG: { type: Number, required: true, min: 0 },
    servings: { type: Number, default: 1, min: 0 },
    nutrients: { type: nutrientsSchema, default: () => ({}) },
  },
  { timestamps: true },
);

foodLogSchema.index({ user: 1, date: 1, meal: 1 });

export const FoodLog = mongoose.model('FoodLog', foodLogSchema);
