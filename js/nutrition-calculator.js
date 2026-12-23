/**
 * OpenTACOTable — Independent Nutrition Calculation Engine
 *
 * Pure ES6 module (no DOM dependencies) so it can run identically in both
 * browsers and automated Node.js tests.
 *
 * Core formula (Spec 8.1):
 *   calculated = (valuePer100g * grams) / 100
 *
 * Precision & special value rules (Spec 8.5):
 *   - Numeric values (including genuine 0) participate in calculations without internal rounding.
 *   - 'Tr' (Traço), 'NA' (Não aplicável), '*' (Em reavaliação), and null/undefined (Não analisado)
 *     are NEVER silently converted to 0.
 *   - Aggregations expose exact status and counts so the UI/PDF can distinguish exact totals
 *     from partial/incomplete totals.
 */

export const CORE_CALC_KEYS = [
  'energy_kcal',
  'carbohydrates_g',
  'protein_g',
  'lipids_g',
  'fiber_g',
];

/**
 * Classifies a raw TACO nutrient cell value.
 * @param {*} raw
 * @returns {'numeric'|'trace'|'na'|'reevaluation'|'missing'}
 */
export function classifyRawValue(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return 'numeric';
  }
  if (raw === 'Tr') return 'trace';
  if (raw === 'NA') return 'na';
  if (raw === '*') return 'reevaluation';
  return 'missing';
}

/**
 * Calculates a single nutrient value for a given gram amount.
 * Preserves full floating-point precision and original special markers.
 */
export function calculateSingleNutrient(rawValue, grams, referenceGrams = 100) {
  const safeGrams = typeof grams === 'number' && Number.isFinite(grams) && grams >= 0 ? grams : 0;
  const status = classifyRawValue(rawValue);

  if (status === 'numeric') {
    const exactValue = (rawValue * safeGrams) / referenceGrams;
    return {
      value: exactValue,
      status: 'numeric',
      complete: true,
      raw: rawValue,
      numericCount: 1,
      missingCount: 0,
      reevaluationCount: 0,
      traceCount: 0,
      naCount: 0,
    };
  }

  return {
    value: null,
    status,
    complete: false,
    raw: rawValue ?? null,
    numericCount: 0,
    missingCount: status === 'missing' ? 1 : 0,
    reevaluationCount: status === 'reevaluation' ? 1 : 0,
    traceCount: status === 'trace' ? 1 : 0,
    naCount: status === 'na' ? 1 : 0,
  };
}

/**
 * Calculates all nutrients available on a food object for a specified gram amount.
 * @param {object} food
 * @param {number} grams
 * @param {string[]|null} keys Optional subset of nutrient keys to compute
 */
export function calculateFoodNutrients(food, grams, keys = null) {
  if (!food || !food.nutrients) return {};
  const refGrams = food.reference_grams || 100;
  const targetKeys = keys || Object.keys(food.nutrients);
  const result = {};
  for (const key of targetKeys) {
    result[key] = calculateSingleNutrient(food.nutrients[key], grams, refGrams);
  }
  return result;
}

/**
 * Aggregates an array of single-nutrient calculation objects with full fidelity.
 * Never coerces 'Tr', 'NA', '*', or missing values to 0.
 *
 * Semantics:
 *  - Empty array -> numeric 0 (nothing added)
 *  - Every item numeric (including 0) -> status: 'numeric', complete: true
 *  - Some numeric + only 'NA' (no missing, '*', or 'Tr') -> status: 'numeric', naCount > 0, complete: true
 *    (e.g., fiber of rice + chicken breast where fiber is NA)
 *  - Some numeric + any missing, '*', or 'Tr' -> status: 'partial', value: sum of numeric items, complete: false
 *  - Zero numeric items:
 *      * all NA -> status: 'na'
 *      * all Tr -> status: 'trace'
 *      * any missing -> status: 'missing'
 *      * else any reevaluation -> status: 'reevaluation'
 *      * else (mix of Tr and NA) -> status: 'trace'
 */
export function aggregateNutrientResults(results) {
  if (!results || results.length === 0) {
    return {
      value: 0,
      status: 'numeric',
      complete: true,
      numericCount: 0,
      missingCount: 0,
      reevaluationCount: 0,
      traceCount: 0,
      naCount: 0,
    };
  }

  let sum = 0;
  let numericCount = 0;
  let missingCount = 0;
  let reevaluationCount = 0;
  let traceCount = 0;
  let naCount = 0;

  for (const item of results) {
    if (!item) {
      missingCount += 1;
      continue;
    }
    if (item.status === 'numeric' && typeof item.value === 'number' && Number.isFinite(item.value)) {
      sum += item.value;
      numericCount += 1;
    } else if (item.status === 'partial' && typeof item.value === 'number' && Number.isFinite(item.value)) {
      sum += item.value;
      numericCount += item.numericCount || 1;
      missingCount += item.missingCount || 0;
      reevaluationCount += item.reevaluationCount || 0;
      traceCount += item.traceCount || 0;
      naCount += item.naCount || 0;
    } else if (item.status === 'trace') {
      traceCount += item.traceCount || 1;
    } else if (item.status === 'na') {
      naCount += item.naCount || 1;
    } else if (item.status === 'reevaluation') {
      reevaluationCount += item.reevaluationCount || 1;
    } else {
      missingCount += item.missingCount || 1;
    }
  }

  const hasUnknown = missingCount > 0 || reevaluationCount > 0 || traceCount > 0;
  const counts = {
    numericCount,
    missingCount,
    reevaluationCount,
    traceCount,
    naCount,
  };

  if (numericCount > 0) {
    if (!hasUnknown) {
      return { value: sum, status: 'numeric', complete: true, ...counts };
    }
    return { value: sum, status: 'partial', complete: false, ...counts };
  }

  if (missingCount > 0) {
    return { value: null, status: 'missing', complete: false, ...counts };
  }
  if (reevaluationCount > 0) {
    return { value: null, status: 'reevaluation', complete: false, ...counts };
  }
  if (traceCount > 0) {
    return { value: null, status: 'trace', complete: false, ...counts };
  }
  if (naCount > 0) {
    return { value: null, status: 'na', complete: false, ...counts };
  }
  return { value: 0, status: 'numeric', complete: true, ...counts };
}

/**
 * Sums multiple foods with quantities for the specified nutrient keys.
 * @param {Array<{food: object, grams: number}>} entries
 * @param {string[]} keys
 */
export function sumFoodsNutrients(entries, keys = CORE_CALC_KEYS) {
  const perKeyLists = {};
  for (const key of keys) perKeyLists[key] = [];

  for (const entry of entries) {
    if (!entry || !entry.food) continue;
    const calced = calculateFoodNutrients(entry.food, entry.grams, keys);
    for (const key of keys) {
      perKeyLists[key].push(calced[key]);
    }
  }

  const totals = {};
  for (const key of keys) {
    totals[key] = aggregateNutrientResults(perKeyLists[key]);
  }
  return totals;
}

/**
 * Calculates full breakdown for a meal given a food lookup function.
 * @param {object} meal Meal object with { id, name, items: [{ id, foodId, grams }] }
 * @param {function(string): object|null} getFoodById
 * @param {string[]} keys
 */
export function calculateMeal(meal, getFoodById, keys = CORE_CALC_KEYS) {
  const items = [];
  const nutrientLists = {};
  for (const key of keys) nutrientLists[key] = [];
  let missingFoodCount = 0;

  for (const item of meal.items || []) {
    const food = getFoodById(item.foodId);
    if (!food) {
      missingFoodCount += 1;
      for (const key of keys) {
        nutrientLists[key].push({
          value: null,
          status: 'missing',
          complete: false,
          missingCount: 1,
          reevaluationCount: 0,
          traceCount: 0,
          naCount: 0,
        });
      }
      items.push({
        item,
        food: null,
        nutrients: null,
      });
      continue;
    }

    const calced = calculateFoodNutrients(food, item.grams, keys);
    for (const key of keys) {
      nutrientLists[key].push(calced[key]);
    }
    items.push({
      item,
      food,
      nutrients: calced,
    });
  }

  const totals = {};
  for (const key of keys) {
    totals[key] = aggregateNutrientResults(nutrientLists[key]);
  }

  return {
    meal,
    items,
    totals,
    missingFoodCount,
    totalGrams: (meal.items || []).reduce((s, it) => s + (Number(it.grams) || 0), 0),
  };
}

/**
 * Calculates full daily breakdown across all meals in a plan.
 */
export function calculateMealPlan(plan, getFoodById, keys = CORE_CALC_KEYS) {
  const mealResults = (plan?.meals || []).map((meal) => calculateMeal(meal, getFoodById, keys));
  const dailyTotals = {};

  for (const key of keys) {
    const activeMealTotals = mealResults
      .filter((m) => (m.meal.items || []).length > 0)
      .map((m) => m.totals[key]);
    dailyTotals[key] = aggregateNutrientResults(activeMealTotals);
  }

  const totalItems = mealResults.reduce((sum, m) => sum + m.items.length, 0);
  const macroDistribution = calculateMacroDistribution(dailyTotals, totalItems);
  const mealCalorieShares = calculateMealCalorieShares(mealResults, dailyTotals.energy_kcal);

  return {
    meals: mealResults,
    totals: dailyTotals,
    totalItems,
    macroDistribution,
    mealCalorieShares,
  };
}

/**
 * Computes macronutrient distribution (grams share and kcal share using 4/4/9 Atwater factors).
 * Strictly returns { available: false } if any macro has missing, reevaluation, or incomplete data
 * (Spec 9.2). Trace ('Tr') is below quantification; we still flag completeness strictly.
 */
export function calculateMacroDistribution(dailyTotals, totalItems = 0) {
  if (totalItems === 0) {
    return { available: false, reason: 'empty' };
  }

  const carb = dailyTotals.carbohydrates_g;
  const prot = dailyTotals.protein_g;
  const lip = dailyTotals.lipids_g;

  const isStrictlyComputable = (r) =>
    r &&
    (r.status === 'numeric' || r.status === 'na') &&
    (r.missingCount || 0) === 0 &&
    (r.reevaluationCount || 0) === 0 &&
    (r.traceCount || 0) === 0;

  if (!isStrictlyComputable(carb) || !isStrictlyComputable(prot) || !isStrictlyComputable(lip)) {
    return {
      available: false,
      reason: 'incomplete',
    };
  }

  const cGrams = Math.max(0, carb.value || 0);
  const pGrams = Math.max(0, prot.value || 0);
  const lGrams = Math.max(0, lip.value || 0);
  const totalGrams = cGrams + pGrams + lGrams;

  const cKcal = cGrams * 4;
  const pKcal = pGrams * 4;
  const lKcal = lGrams * 9;
  const totalMacroKcal = cKcal + pKcal + lKcal;

  if (totalGrams <= 0 || totalMacroKcal <= 0) {
    return { available: false, reason: 'zero' };
  }

  return {
    available: true,
    totalGrams,
    totalMacroKcal,
    items: [
      {
        key: 'carbohydrates_g',
        label: 'Carboidratos',
        grams: cGrams,
        kcal: cKcal,
        pctGrams: (cGrams / totalGrams) * 100,
        pctKcal: (cKcal / totalMacroKcal) * 100,
      },
      {
        key: 'protein_g',
        label: 'Proteínas',
        grams: pGrams,
        kcal: pKcal,
        pctGrams: (pGrams / totalGrams) * 100,
        pctKcal: (pKcal / totalMacroKcal) * 100,
      },
      {
        key: 'lipids_g',
        label: 'Lipídios',
        grams: lGrams,
        kcal: lKcal,
        pctGrams: (lGrams / totalGrams) * 100,
        pctKcal: (lKcal / totalMacroKcal) * 100,
      },
    ],
  };
}

/**
 * Computes percentage share of each meal in the total daily calories.
 * Suppresses percentages if the daily energy total is incomplete (Spec 9.2).
 */
export function calculateMealCalorieShares(mealResults, dailyEnergyTotal) {
  const nonEmpty = mealResults.filter((m) => (m.meal.items || []).length > 0);
  if (nonEmpty.length === 0) {
    return { available: false, reason: 'empty', items: [] };
  }

  if (
    !dailyEnergyTotal ||
    dailyEnergyTotal.status !== 'numeric' ||
    typeof dailyEnergyTotal.value !== 'number' ||
    dailyEnergyTotal.value <= 0
  ) {
    return { available: false, reason: 'incomplete', items: [] };
  }

  const totalKcal = dailyEnergyTotal.value;
  return {
    available: true,
    totalKcal,
    items: mealResults.map((m) => {
      const kcal = m.totals.energy_kcal.status === 'numeric' ? m.totals.energy_kcal.value : 0;
      return {
        mealId: m.meal.id,
        mealName: m.meal.name,
        kcal,
        pct: totalKcal > 0 ? (kcal / totalKcal) * 100 : 0,
      };
    }),
  };
}

/**
 * Neutral comparison between two calculated nutrient values (foodA vs foodB).
 * Never assigns a value judgment ("healthier").
 */
export function compareNutrientValues(resA, resB) {
  const canCompare =
    resA &&
    resB &&
    resA.status === 'numeric' &&
    resB.status === 'numeric' &&
    typeof resA.value === 'number' &&
    typeof resB.value === 'number';

  if (!canCompare) {
    return {
      comparable: false,
      diff: null,
      pctDiff: null,
    };
  }

  const diff = resA.value - resB.value;
  return {
    comparable: true,
    diff,
    pctDiff: resB.value !== 0 ? (diff / resB.value) * 100 : null,
  };
}
