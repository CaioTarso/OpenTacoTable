import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  calculateSingleNutrient,
  calculateFoodNutrients,
  sumFoodsNutrients,
  calculateMeal,
  calculateMealPlan,
  compareNutrientValues,
  aggregateNutrientResults,
} from '../js/nutrition-calculator.js';

import {
  STORAGE_KEY,
  createEmptyPlan,
  loadPlans,
  upsertPlan,
  getPlanById,
  deletePlanById,
  duplicatePlanById,
} from '../js/storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const tacoFoods = JSON.parse(fs.readFileSync(path.join(rootDir, 'data/taco.json'), 'utf8'));
const tacoMeta = JSON.parse(fs.readFileSync(path.join(rootDir, 'data/metadata.json'), 'utf8'));
const foodMap = new Map(tacoFoods.map((f) => [f.id, f]));
const getFoodById = (id) => foodMap.get(id) || null;

// In-memory LocalStorage mock
function createMockStorage({ failSetWith = null, failGetWith = null } = {}) {
  const map = new Map();
  return {
    getItem(k) {
      if (failGetWith) throw failGetWith;
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      if (failSetWith) throw failSetWith;
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    _raw: map,
  };
}

test('TACO JSON integrity & metadata consistency', () => {
  assert.equal(tacoFoods.length, 597);
  assert.equal(tacoMeta.total_foods, 597);
  assert.equal(tacoMeta.total_categories, 15);

  const ids = new Set();
  const categories = new Set();
  const allowedStrings = new Set(['Tr', 'NA', '*']);
  let negCarbs = 0;

  for (const food of tacoFoods) {
    assert.ok(food.id && !ids.has(food.id), `Duplicate or missing id: ${food.id}`);
    ids.add(food.id);
    categories.add(food.category);
    assert.equal(food.reference, 'TACO');
    assert.equal(food.reference_grams, 100);

    for (const [k, v] of Object.entries(food.nutrients)) {
      if (v === null) continue;
      if (typeof v === 'number') {
        assert.ok(Number.isFinite(v), `Non-finite number in ${food.id}.${k}`);
        if (k === 'carbohydrates_g' && v < 0) negCarbs += 1;
      } else {
        assert.ok(allowedStrings.has(v), `Unexpected string ${v} in ${food.id}.${k}`);
      }
    }
  }

  assert.equal(categories.size, 15);
  assert.equal(negCarbs, 4);
});

test('Nutrition calculator: 50g, 100g, 150g using real TACO food (Arroz tipo 1 cozido)', () => {
  const arroz = getFoodById('food_003');
  assert.ok(arroz);
  assert.equal(arroz.name, 'Arroz, tipo 1, cozido');

  const kcal100 = arroz.nutrients.energy_kcal;
  assert.ok(typeof kcal100 === 'number' && kcal100 > 128 && kcal100 < 129);

  const c50 = calculateSingleNutrient(kcal100, 50);
  const c100 = calculateSingleNutrient(kcal100, 100);
  const c150 = calculateSingleNutrient(kcal100, 150);

  // Full floating-point precision preserved without premature rounding
  assert.equal(c50.status, 'numeric');
  assert.equal(c50.value, (kcal100 * 50) / 100);
  assert.equal(c100.value, kcal100);
  assert.equal(c150.value, (kcal100 * 150) / 100);
});

test('Nutrition calculator: distinguishes 0, Tr, NA, *, and null', () => {
  const zero = calculateSingleNutrient(0, 150);
  assert.equal(zero.status, 'numeric');
  assert.equal(zero.value, 0);
  assert.equal(zero.complete, true);

  const tr = calculateSingleNutrient('Tr', 150);
  assert.equal(tr.status, 'trace');
  assert.equal(tr.value, null);
  assert.equal(tr.complete, false);

  const na = calculateSingleNutrient('NA', 150);
  assert.equal(na.status, 'na');
  assert.equal(na.value, null);
  assert.equal(na.complete, false);

  const star = calculateSingleNutrient('*', 150);
  assert.equal(star.status, 'reevaluation');
  assert.equal(star.value, null);
  assert.equal(star.complete, false);

  const missing = calculateSingleNutrient(null, 150);
  assert.equal(missing.status, 'missing');
  assert.equal(missing.value, null);
  assert.equal(missing.complete, false);
});

test('Nutrition calculator: sum of two real foods (including NA fiber)', () => {
  const arroz = getFoodById('food_003'); // fiber numeric
  const frango = tacoFoods.find((f) => f.name.includes('Frango, peito, sem pele, grelhado'));
  assert.ok(arroz && frango);
  assert.equal(frango.nutrients.fiber_g, 'NA');

  const totals = sumFoodsNutrients([
    { food: arroz, grams: 150 },
    { food: frango, grams: 120 },
  ]);

  assert.equal(totals.energy_kcal.status, 'numeric');
  const expectedKcal = (arroz.nutrients.energy_kcal * 150) / 100 + (frango.nutrients.energy_kcal * 120) / 100;
  assert.equal(totals.energy_kcal.value, expectedKcal);

  // Fiber: arroz numeric + frango NA -> numeric with naCount=1
  assert.equal(totals.fiber_g.status, 'numeric');
  assert.equal(totals.fiber_g.naCount, 1);
  assert.equal(totals.fiber_g.value, (arroz.nutrients.fiber_g * 150) / 100);
});

test('Nutrition calculator: partial totals & suppressed percentages when data is incomplete', () => {
  const arroz = getFoodById('food_003');
  const leiteStar = getFoodById('food_458'); // Leite, de vaca, integral (macros marked '*')
  assert.equal(leiteStar.nutrients.energy_kcal, '*');

  const plan = createEmptyPlan({
    person: { name: 'Teste Incompleto' },
    meals: [
      {
        id: 'm1',
        name: 'Almoço',
        items: [
          { id: 'i1', foodId: arroz.id, grams: 100 },
          { id: 'i2', foodId: leiteStar.id, grams: 200 },
        ],
      },
    ],
  });

  const calc = calculateMealPlan(plan, getFoodById);
  assert.equal(calc.totals.energy_kcal.status, 'partial');
  assert.equal(calc.totals.energy_kcal.value, arroz.nutrients.energy_kcal);
  assert.equal(calc.totals.energy_kcal.reevaluationCount, 1);
  assert.equal(calc.totals.energy_kcal.complete, false);

  // Percentages MUST be suppressed when data is incomplete (Spec 9.2)
  assert.equal(calc.macroDistribution.available, false);
  assert.equal(calc.macroDistribution.reason, 'incomplete');
  assert.equal(calc.mealCalorieShares.available, false);
  assert.equal(calc.mealCalorieShares.reason, 'incomplete');
});

test('Nutrition calculator: multiple meals sum & valid percentages when complete', () => {
  const arroz = getFoodById('food_003');
  const feijao = tacoFoods.find((f) => f.name.includes('Feijão, carioca, cozido'));
  const frango = tacoFoods.find((f) => f.name.includes('Frango, peito, sem pele, grelhado'));
  assert.ok(arroz && feijao && frango);

  const plan = createEmptyPlan({
    person: { name: 'Teste Completo' },
    meals: [
      {
        id: 'm1',
        name: 'Almoço',
        items: [
          { id: 'i1', foodId: arroz.id, grams: 150 },
          { id: 'i2', foodId: feijao.id, grams: 100 },
        ],
      },
      {
        id: 'm2',
        name: 'Jantar',
        items: [{ id: 'i3', foodId: frango.id, grams: 150 }],
      },
    ],
  });

  const meal1 = calculateMeal(plan.meals[0], getFoodById);
  const meal2 = calculateMeal(plan.meals[1], getFoodById);
  const calc = calculateMealPlan(plan, getFoodById);

  assert.equal(
    calc.totals.energy_kcal.value,
    meal1.totals.energy_kcal.value + meal2.totals.energy_kcal.value
  );
  assert.equal(calc.macroDistribution.available, true);
  const pctSum = calc.macroDistribution.items.reduce((s, it) => s + it.pctKcal, 0);
  assert.ok(Math.abs(pctSum - 100) < 1e-9);

  assert.equal(calc.mealCalorieShares.available, true);
  const shareSum = calc.mealCalorieShares.items.reduce((s, it) => s + it.pct, 0);
  assert.ok(Math.abs(shareSum - 100) < 1e-9);
});

test('Nutrition calculator: compareNutrientValues neutral behavior', () => {
  const a = calculateSingleNutrient(128, 150);
  const b = calculateSingleNutrient(100, 100);
  const comp = compareNutrientValues(a, b);
  assert.equal(comp.comparable, true);
  assert.equal(comp.diff, 92);

  const missingComp = compareNutrientValues(a, calculateSingleNutrient('Tr', 100));
  assert.equal(missingComp.comparable, false);
  assert.equal(missingComp.diff, null);
});

test('Nutrition calculator: aggregate all-special combinations', () => {
  assert.equal(aggregateNutrientResults([calculateSingleNutrient('NA', 100)]).status, 'na');
  assert.equal(aggregateNutrientResults([calculateSingleNutrient('Tr', 100)]).status, 'trace');
  assert.equal(aggregateNutrientResults([calculateSingleNutrient(null, 100)]).status, 'missing');
  assert.equal(aggregateNutrientResults([calculateSingleNutrient('*', 100)]).status, 'reevaluation');
  assert.equal(
    aggregateNutrientResults([
      calculateSingleNutrient(0, 100),
      calculateSingleNutrient(0, 50),
    ]).status,
    'numeric'
  );
  assert.equal(
    aggregateNutrientResults([
      calculateSingleNutrient(0, 100),
      calculateSingleNutrient(null, 50),
    ]).status,
    'partial'
  );
});

test('Storage CRUD: create, reload, edit, duplicate, delete, no cached totals', () => {
  const storage = createMockStorage();
  const plan = createEmptyPlan({
    person: { name: 'Ana Silva', age: '29', weightKg: '62' },
    meals: [
      { id: 'meal_1', name: 'Almoço', items: [{ id: 'it_1', foodId: 'food_003', grams: 150 }] },
    ],
  });
  // Inject fake cached totals to verify storage strips them
  plan.totals = { energy_kcal: 9999 };

  const saved = upsertPlan(plan, storage);
  assert.equal(saved.ok, true);
  const rawStored = JSON.parse(storage.getItem(STORAGE_KEY));
  assert.equal(rawStored.length, 1);
  assert.equal(rawStored[0].totals, undefined);

  // Recover
  const recovered = getPlanById(plan.id, storage);
  assert.equal(recovered.ok, true);
  assert.equal(recovered.plan.person.name, 'Ana Silva');
  assert.equal(recovered.plan.meals[0].items[0].grams, 150);

  // Edit
  recovered.plan.meals[0].items[0].grams = 200;
  upsertPlan(recovered.plan, storage);
  assert.equal(getPlanById(plan.id, storage).plan.meals[0].items[0].grams, 200);

  // Duplicate
  const dup = duplicatePlanById(plan.id, storage);
  assert.equal(dup.ok, true);
  assert.notEqual(dup.plan.id, plan.id);
  assert.notEqual(dup.plan.meals[0].id, plan.meals[0].id);
  assert.notEqual(dup.plan.meals[0].items[0].id, plan.meals[0].items[0].id);
  assert.ok(dup.plan.person.name.includes('(cópia)'));
  assert.equal(loadPlans(storage).plans.length, 2);

  // Delete
  const del = deletePlanById(plan.id, storage);
  assert.equal(del.ok, true);
  assert.equal(del.plans.length, 1);
  assert.equal(getPlanById(plan.id, storage).plan, null);
});

test('Storage error handling: corrupt JSON & QuotaExceededError', () => {
  const corruptStorage = createMockStorage();
  corruptStorage.setItem(STORAGE_KEY, '{not-valid-json');
  const readCorrupt = loadPlans(corruptStorage);
  assert.equal(readCorrupt.ok, false);
  assert.ok(readCorrupt.error.includes('Erro ao ler'));

  const quotaErr = new Error('Quota exceeded');
  quotaErr.name = 'QuotaExceededError';
  const fullStorage = createMockStorage({ failSetWith: quotaErr });
  const plan = createEmptyPlan({ person: { name: 'Teste Quota' } });
  const saveRes = upsertPlan(plan, fullStorage);
  assert.equal(saveRes.ok, false);
  assert.ok(saveRes.error.includes('Limite de armazenamento'));
});

test('Food calculation for genuine zero lipid/cholesterol values', () => {
  const foodWithZero = tacoFoods.find((f) =>
    Object.values(f.nutrients).some((v) => v === 0)
  );
  assert.ok(foodWithZero);
  const zeroKey = Object.keys(foodWithZero.nutrients).find((k) => foodWithZero.nutrients[k] === 0);
  const calced = calculateFoodNutrients(foodWithZero, 150, [zeroKey]);
  assert.equal(calced[zeroKey].status, 'numeric');
  assert.equal(calced[zeroKey].value, 0);
  assert.equal(calced[zeroKey].complete, true);
});
