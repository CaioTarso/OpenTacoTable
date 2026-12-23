/**
 * OpenTACOTable — LocalStorage Persistence Module
 *
 * Stores meal plans locally under the key `opentacotable_plans`.
 * Only raw references (person data, meals, foodId, grams) are persisted;
 * nutritional totals are always recalculated dynamically from the TACO base.
 *
 * Accepts an optional `storage` adapter so unit tests can run in Node.js.
 */

import { generateId } from './utils.js';

export const STORAGE_KEY = 'opentacotable_plans';

export const DEFAULT_MEAL_NAMES = [
  'Café da manhã',
  'Lanche da manhã',
  'Almoço',
  'Lanche da tarde',
  'Jantar',
  'Ceia',
];

function getDefaultStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function createEmptyPlan(overrides = {}) {
  const now = new Date().toISOString();
  return {
    id: generateId('plan'),
    person: {
      name: '',
      age: '',
      sex: '',
      weightKg: '',
      heightCm: '',
      notes: '',
      ...(overrides.person || {}),
    },
    meals:
      overrides.meals ||
      DEFAULT_MEAL_NAMES.map((name) => ({
        id: generateId('meal'),
        name,
        items: [],
      })),
    createdAt: overrides.createdAt || now,
    updatedAt: overrides.updatedAt || now,
  };
}

/**
 * Strips any derived/cached nutritional totals before saving so the stored
 * payload remains clean and strictly recalculable.
 */
function sanitizePlanForStorage(plan) {
  return {
    id: String(plan.id || generateId('plan')),
    person: {
      name: String(plan.person?.name ?? ''),
      age: plan.person?.age ?? '',
      sex: String(plan.person?.sex ?? ''),
      weightKg: plan.person?.weightKg ?? '',
      heightCm: plan.person?.heightCm ?? '',
      notes: String(plan.person?.notes ?? ''),
    },
    meals: Array.isArray(plan.meals)
      ? plan.meals.map((m) => ({
          id: String(m.id || generateId('meal')),
          name: String(m.name || 'Refeição'),
          items: Array.isArray(m.items)
            ? m.items.map((it) => ({
                id: String(it.id || generateId('item')),
                foodId: String(it.foodId),
                grams: Number.isFinite(Number(it.grams)) && Number(it.grams) >= 0 ? Number(it.grams) : 0,
              }))
            : [],
        }))
      : [],
    createdAt: plan.createdAt || new Date().toISOString(),
    updatedAt: plan.updatedAt || new Date().toISOString(),
  };
}

export function loadPlans(storage = getDefaultStorage()) {
  if (!storage) {
    return { ok: false, plans: [], error: 'LocalStorage não está disponível neste ambiente.' };
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ok: true, plans: [], error: null };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        ok: false,
        plans: [],
        error: 'Os dados salvos no navegador estão em formato inválido.',
      };
    }
    const plans = parsed
      .filter((p) => p && typeof p === 'object' && p.id)
      .map(sanitizePlanForStorage);
    return { ok: true, plans, error: null };
  } catch (err) {
    return {
      ok: false,
      plans: [],
      error: `Erro ao ler os planos salvos: ${err?.message || 'falha desconhecida'}.`,
    };
  }
}

export function saveAllPlans(plans, storage = getDefaultStorage()) {
  if (!storage) {
    return { ok: false, error: 'LocalStorage não está disponível neste navegador.' };
  }
  try {
    const sanitized = plans.map(sanitizePlanForStorage);
    storage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    return { ok: true, error: null };
  } catch (err) {
    const isQuota =
      err?.name === 'QuotaExceededError' ||
      err?.code === 22 ||
      err?.code === 1014 ||
      String(err?.message || '').toLowerCase().includes('quota');
    return {
      ok: false,
      error: isQuota
        ? 'Limite de armazenamento do navegador atingido. Exporte seus planos em PDF e remova planos antigos.'
        : `Não foi possível salvar no navegador: ${err?.message || 'falha desconhecida'}.`,
    };
  }
}

export function upsertPlan(plan, storage = getDefaultStorage()) {
  const loaded = loadPlans(storage);
  if (!loaded.ok && loaded.plans.length === 0 && loaded.error?.includes('formato inválido')) {
    return { ok: false, plans: [], error: loaded.error };
  }
  const plans = loaded.plans;
  const now = new Date().toISOString();
  const cleanPlan = sanitizePlanForStorage({
    ...plan,
    updatedAt: now,
    createdAt: plan.createdAt || now,
  });

  const idx = plans.findIndex((p) => p.id === cleanPlan.id);
  if (idx >= 0) {
    plans[idx] = cleanPlan;
  } else {
    plans.unshift(cleanPlan);
  }

  const saved = saveAllPlans(plans, storage);
  return { ok: saved.ok, plan: cleanPlan, plans, error: saved.error };
}

export function getPlanById(id, storage = getDefaultStorage()) {
  const { ok, plans, error } = loadPlans(storage);
  if (!ok) return { ok: false, plan: null, error };
  const plan = plans.find((p) => p.id === id) || null;
  return { ok: true, plan, error: null };
}

export function deletePlanById(id, storage = getDefaultStorage()) {
  const loaded = loadPlans(storage);
  if (!loaded.ok) return { ok: false, plans: loaded.plans, error: loaded.error };
  const remaining = loaded.plans.filter((p) => p.id !== id);
  const saved = saveAllPlans(remaining, storage);
  return { ok: saved.ok, plans: remaining, error: saved.error };
}

export function duplicatePlanById(id, storage = getDefaultStorage()) {
  const loaded = loadPlans(storage);
  if (!loaded.ok) return { ok: false, plan: null, plans: loaded.plans, error: loaded.error };
  const original = loaded.plans.find((p) => p.id === id);
  if (!original) {
    return { ok: false, plan: null, plans: loaded.plans, error: 'Plano não encontrado.' };
  }
  const now = new Date().toISOString();
  const copy = sanitizePlanForStorage({
    ...original,
    id: generateId('plan'),
    person: {
      ...original.person,
      name: `${original.person.name || 'Sem nome'} (cópia)`,
    },
    meals: original.meals.map((m) => ({
      ...m,
      id: generateId('meal'),
      items: m.items.map((it) => ({
        ...it,
        id: generateId('item'),
      })),
    })),
    createdAt: now,
    updatedAt: now,
  });

  const nextPlans = [copy, ...loaded.plans];
  const saved = saveAllPlans(nextPlans, storage);
  return { ok: saved.ok, plan: copy, plans: nextPlans, error: saved.error };
}
