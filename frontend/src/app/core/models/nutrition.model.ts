import { GoalType, Meal } from './user.model';

export interface Nutrients {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  sugarsG?: number;
  sodiumMg?: number;
  saturatedFatG?: number;
  micros?: Record<string, number>;
}

export interface MacroSplit {
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}

export interface Goal {
  _id: string;
  user: string;
  type: GoalType;
  targetCalories?: number;
  macroSplit: MacroSplit;
  targetWeightKg?: number;
  weeklyRateKg?: number;
  notes?: string;
}

export interface GoalSuggested {
  bmr: number;
  tdee: number;
  targetCalories: number;
  macros: { proteinG: number; carbsG: number; fatG: number };
}

export interface GoalResponse {
  goal: Goal;
  suggested: GoalSuggested | null;
}

export interface FoodLogEntry {
  _id: string;
  user: string;
  date: string; // YYYY-MM-DD
  meal: Meal;
  source: 'off' | 'custom';
  barcode?: string;
  productName: string;
  brand?: string;
  servingSizeG: number;
  servings: number;
  nutrients: Nutrients;
  createdAt: string;
  updatedAt: string;
}

export interface DiaryDayResponse {
  date: string;
  entries: FoodLogEntry[];
  meals: Record<Meal, FoodLogEntry[]>;
  perMeal: Record<Meal, Nutrients>;
  totals: Nutrients;
}

export interface OffProductSummary {
  barcode: string;
  productName: string;
  brand?: string;
  servingSizeG: number;
  imageUrl?: string | null;
  nutrientsPer100g: Nutrients;
}

export interface OffSearchResponse {
  page: number;
  pageSize: number;
  total: number;
  products: OffProductSummary[];
}

export const MEALS: { key: Meal; label: string; icon: string }[] = [
  { key: 'breakfast', label: 'Desayuno', icon: 'free_breakfast' },
  { key: 'lunch', label: 'Almuerzo', icon: 'lunch_dining' },
  { key: 'dinner', label: 'Cena', icon: 'dinner_dining' },
  { key: 'snack', label: 'Snacks', icon: 'cookie' },
];
