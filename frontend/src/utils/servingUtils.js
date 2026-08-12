/**
 * Utility functions for food serving formatting, pluralization,
 * and food-type-aware quantity stepping.
 */

// Formats a number without unnecessary trailing zeros (e.g. 1.0 -> "1", 2.50 -> "2.5", 2.5000004 -> "2.5")
export const formatQuantity = (num) => {
  if (num === null || num === undefined || isNaN(num)) return '1';
  const parsed = Number(num);
  // Round to max 2 decimal places to avoid floating point inaccuracies (e.g. 0.1 + 0.2)
  const fixed = Number(Math.round(Number(parsed + 'e2')) + 'e-2');
  return fixed.toString();
};

// Map of irregular or standard plural forms
const PLURAL_MAP = {
  piece: 'pieces',
  pieces: 'pieces',
  slice: 'slices',
  slices: 'slices',
  serving: 'servings',
  servings: 'servings',
  item: 'items',
  items: 'items',
  bowl: 'bowls',
  bowls: 'bowls',
  glass: 'glasses',
  glasses: 'glasses',
  cup: 'cups',
  cups: 'cups',
  scoop: 'scoops',
  scoops: 'scoops',
  egg: 'eggs',
  eggs: 'eggs',
  biscuit: 'biscuits',
  biscuits: 'biscuits',
  cookie: 'cookies',
  cookies: 'cookies',
  roti: 'rotis',
  rotis: 'rotis',
  chapati: 'chapatis',
  chapatis: 'chapatis',
  pancake: 'pancakes',
  pancakes: 'pancakes',
  wrap: 'wraps',
  wraps: 'wraps',
  bar: 'bars',
  bars: 'bars',
  portion: 'portions',
  portions: 'portions',
  tablet: 'tablets',
  tablets: 'tablets',
  capsule: 'capsules',
  capsules: 'capsules',
  muffin: 'muffins',
  muffins: 'muffins',
  fruit: 'fruits',
  fruits: 'fruits'
};

// Map from plural to singular form
const SINGULAR_MAP = {
  pieces: 'piece',
  slices: 'slice',
  servings: 'serving',
  items: 'item',
  bowls: 'bowl',
  glasses: 'glass',
  cups: 'cup',
  scoops: 'scoop',
  eggs: 'egg',
  biscuits: 'biscuit',
  cookies: 'cookie',
  rotis: 'roti',
  chapatis: 'chapati',
  pancakes: 'pancake',
  wraps: 'wrap',
  bars: 'bar',
  portions: 'portion',
  tablets: 'tablet',
  capsules: 'capsule',
  muffins: 'muffin',
  fruits: 'fruit'
};

// Units that should never be pluralized (weight/volume/standard abbreviations)
const NON_PLURAL_UNITS = new Set([
  'g', 'gm', 'gms', 'gram', 'grams',
  'kg', 'kgs', 'kilogram', 'kilograms',
  'ml', 'milliliter', 'milliliters',
  'l', 'liter', 'liters',
  'oz', 'ounce', 'ounces',
  'lb', 'lbs',
  'tbsp', 'tablespoon', 'tablespoons',
  'tsp', 'teaspoon', 'teaspoons',
  'kcal', 'cal', 'calories'
]);

/**
 * Correctly pluralizes or singularizes a unit according to the amount.
 * Example:
 *  pluralizeUnit('piece', 1) -> 'piece'
 *  pluralizeUnit('piece', 2) -> 'pieces'
 *  pluralizeUnit('pieces', 1) -> 'piece'
 *  pluralizeUnit('g', 150) -> 'g'
 */
export const pluralizeUnit = (unit, amount) => {
  if (!unit || typeof unit !== 'string') return 'serving';
  const cleanUnit = unit.trim();
  const lower = cleanUnit.toLowerCase();

  // If unit is in non-plural set (like g, ml, tbsp), keep it as is
  if (NON_PLURAL_UNITS.has(lower)) {
    if (lower === 'gm' || lower === 'gms' || lower === 'grams' || lower === 'gram') return 'g';
    if (lower === 'milliliter' || lower === 'milliliters') return 'ml';
    if (lower === 'tablespoon' || lower === 'tablespoons') return 'tbsp';
    if (lower === 'teaspoon' || lower === 'teaspoons') return 'tsp';
    return cleanUnit;
  }

  const num = Number(amount);
  if (num === 1) {
    return SINGULAR_MAP[lower] || cleanUnit;
  } else {
    return PLURAL_MAP[lower] || (lower.endsWith('s') ? cleanUnit : `${cleanUnit}s`);
  }
};

/**
 * Formats the actual logged serving amount.
 * Never uses Math.round() on the total amount.
 * Example:
 *  formatServingDisplay(1, 'piece', 2.5) -> "2.5 pieces"
 *  formatServingDisplay(3, 'piece', 2.5) -> "7.5 pieces"
 *  formatServingDisplay(100, 'g', 1.5)   -> "150 g"
 *  formatServingDisplay(1, 'egg', 1)     -> "1 egg"
 *  formatServingDisplay(1, 'egg', 3)     -> "3 eggs"
 */
export const formatServingDisplay = (servingSize, servingUnit, quantity) => {
  const size = Number(servingSize) > 0 ? Number(servingSize) : 1;
  const qty = Number(quantity) > 0 ? Number(quantity) : 1;
  const unit = servingUnit || 'serving';

  const totalAmount = Number(Math.round(Number((size * qty) + 'e2')) + 'e-2');
  const formattedAmount = formatQuantity(totalAmount);
  const formattedUnit = pluralizeUnit(unit, totalAmount);

  return `${formattedAmount} ${formattedUnit}`;
};

// Countable whole units that naturally increment by 1
const COUNTABLE_UNITS = new Set([
  'piece', 'pieces', 'item', 'items', 'slice', 'slices',
  'egg', 'eggs', 'roti', 'rotis', 'chapati', 'chapatis',
  'fruit', 'fruits', 'biscuit', 'biscuits', 'cookie', 'cookies',
  'pancake', 'pancakes', 'wrap', 'wraps', 'bar', 'bars',
  'tablet', 'tablets', 'capsule', 'capsules', 'muffin', 'muffins'
]);

// Keywords in food names that indicate countable items even if unit is generic
const COUNTABLE_NAME_KEYWORDS = [
  'roti', 'chapati', 'egg', 'banana', 'apple', 'orange', 'bread',
  'paratha', 'dosa', 'idli', 'puri', 'poori', 'biscuit', 'cookie',
  'muffin', 'pancake', 'wrap', 'toast', 'burger', 'sandwich',
  'cutlet', 'samosa', 'ladoo', 'laddu', 'gulab jamun'
];

/**
 * Returns the appropriate quantity step (1 for countable whole items, 0.5 for others).
 */
export const getQuantityStep = (itemOrFood) => {
  if (!itemOrFood) return 0.5;

  const food = itemOrFood.food || itemOrFood;
  const unit = (food.servingUnit || itemOrFood.servingUnit || '').toLowerCase().trim();
  const name = (food.name || itemOrFood.name || '').toLowerCase();

  // If the unit is an explicit countable whole unit
  if (COUNTABLE_UNITS.has(unit)) {
    return 1;
  }

  // If unit is generic (serving, portion, unit, or empty) and name is a known countable food
  if ((!unit || unit === 'serving' || unit === 'servings' || unit === 'portion' || unit === 'item') &&
      COUNTABLE_NAME_KEYWORDS.some(kw => name.includes(kw))) {
    return 1;
  }

  // Weight, volume, scoops, bowls, liquids, default to 0.5
  return 0.5;
};

/**
 * Validates and normalizes quantity input.
 * Ensures the value is positive, finite, not NaN, and rounded to max 2 decimal places.
 */
export const validateAndNormalizeQuantity = (rawVal, step = 0.5, min = 0.1) => {
  if (rawVal === '' || rawVal === null || rawVal === undefined) return min;
  const parsed = parseFloat(rawVal);
  if (isNaN(parsed) || !isFinite(parsed) || parsed <= 0) return min;

  // Round to 2 decimal places to avoid floating point issues
  const rounded = Number(Math.round(Number(parsed + 'e2')) + 'e-2');
  return Math.max(min, rounded);
};
