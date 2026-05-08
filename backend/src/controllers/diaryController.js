import { z } from 'zod';
import { FoodLog } from '../models/FoodLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const nutrientsSchema = z
  .object({
    calories: z.number().min(0).default(0),
    proteinG: z.number().min(0).default(0),
    carbsG: z.number().min(0).default(0),
    fatG: z.number().min(0).default(0),
    fiberG: z.number().min(0).default(0),
    sugarsG: z.number().min(0).default(0),
    sodiumMg: z.number().min(0).default(0),
    saturatedFatG: z.number().min(0).default(0),
    micros: z.record(z.number()).optional(),
  })
  .partial();

const createSchema = z.object({
  date: z.string().regex(dateRegex, 'date must be YYYY-MM-DD'),
  meal: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  source: z.enum(['off', 'custom']).default('off'),
  barcode: z.string().optional(),
  productName: z.string().min(1),
  brand: z.string().optional(),
  servingSizeG: z.number().positive(),
  servings: z.number().positive().default(1),
  nutrients: nutrientsSchema,
});

const updateSchema = createSchema.partial();

function summarize(entries) {
  const initial = {
    calories: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
    fiberG: 0,
    sugarsG: 0,
    sodiumMg: 0,
    saturatedFatG: 0,
    micros: {},
  };
  for (const e of entries) {
    const n = e.nutrients || {};
    initial.calories += n.calories || 0;
    initial.proteinG += n.proteinG || 0;
    initial.carbsG += n.carbsG || 0;
    initial.fatG += n.fatG || 0;
    initial.fiberG += n.fiberG || 0;
    initial.sugarsG += n.sugarsG || 0;
    initial.sodiumMg += n.sodiumMg || 0;
    initial.saturatedFatG += n.saturatedFatG || 0;
    if (n.micros) {
      const microsObj = n.micros instanceof Map ? Object.fromEntries(n.micros) : n.micros;
      for (const [k, v] of Object.entries(microsObj)) {
        initial.micros[k] = (initial.micros[k] || 0) + (v || 0);
      }
    }
  }
  // Round to 2 decimals
  for (const key of Object.keys(initial)) {
    if (typeof initial[key] === 'number') initial[key] = Math.round(initial[key] * 100) / 100;
  }
  return initial;
}

export const getDay = asyncHandler(async (req, res) => {
  const date = req.query.date;
  if (!date || !dateRegex.test(date)) {
    return res.status(400).json({ message: 'Query param "date" must be YYYY-MM-DD' });
  }
  const entries = await FoodLog.find({ user: req.user._id, date }).sort({ createdAt: 1 });
  const meals = { breakfast: [], lunch: [], dinner: [], snack: [] };
  for (const e of entries) meals[e.meal].push(e);
  const totals = summarize(entries);
  const perMeal = Object.fromEntries(
    Object.entries(meals).map(([meal, list]) => [meal, summarize(list)]),
  );
  res.json({ date, entries, meals, perMeal, totals });
});

export const createEntry = asyncHandler(async (req, res) => {
  const data = createSchema.parse(req.body);
  const entry = await FoodLog.create({ ...data, user: req.user._id });
  res.status(201).json({ entry });
});

export const updateEntry = asyncHandler(async (req, res) => {
  const data = updateSchema.parse(req.body);
  const entry = await FoodLog.findOneAndUpdate(
    { _id: req.params.entryId, user: req.user._id },
    data,
    { new: true },
  );
  if (!entry) return res.status(404).json({ message: 'Entry not found' });
  res.json({ entry });
});

export const deleteEntry = asyncHandler(async (req, res) => {
  const result = await FoodLog.findOneAndDelete({
    _id: req.params.entryId,
    user: req.user._id,
  });
  if (!result) return res.status(404).json({ message: 'Entry not found' });
  res.json({ ok: true });
});
