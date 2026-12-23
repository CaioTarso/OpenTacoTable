/**
 * OpenTACOTable — Local TACO Database Loader & Search Index
 *
 * Loads data/taco.json and data/metadata.json exclusively from local project assets.
 * No external API calls are made.
 */

import { normalizeText } from './utils.js';

let foods = [];
let foodsById = new Map();
let metadata = null;
let categories = [];
let preparations = [];
let searchIndex = new Map();
let loadPromise = null;

export async function loadDatabase() {
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const [foodsRes, metaRes] = await Promise.all([
      fetch('./data/taco.json'),
      fetch('./data/metadata.json'),
    ]);

    if (!foodsRes.ok) {
      throw new Error(`Não foi possível carregar a base TACO (HTTP ${foodsRes.status}).`);
    }
    if (!metaRes.ok) {
      throw new Error(`Não foi possível carregar os metadados da TACO (HTTP ${metaRes.status}).`);
    }

    foods = await foodsRes.json();
    metadata = await metaRes.json();

    foodsById = new Map();
    searchIndex = new Map();
    const catSet = new Set();
    const prepSet = new Set();

    for (const food of foods) {
      foodsById.set(food.id, food);
      catSet.add(food.category);
      if (food.preparation) prepSet.add(food.preparation);
      searchIndex.set(
        food.id,
        normalizeText(`${food.name} ${food.category} ${food.preparation || ''} ${food.base_name || ''}`)
      );
    }

    categories = Array.from(catSet).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    preparations = Array.from(prepSet).sort((a, b) => a.localeCompare(b, 'pt-BR'));

    return { foods, metadata, categories, preparations };
  })();

  return loadPromise;
}

export function getAllFoods() {
  return foods;
}

export function getMetadata() {
  return metadata;
}

export function getCategories() {
  return categories;
}

export function getPreparations() {
  return preparations;
}

export function getFoodById(id) {
  return foodsById.get(id) || null;
}

/**
 * Accent-insensitive, case-insensitive, partial multi-word search.
 * All whitespace-separated query tokens must appear in the indexed text.
 */
export function searchFoods({ query = '', category = '', preparation = '', limit = null } = {}) {
  const normalizedQuery = normalizeText(query);
  const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

  const matches = [];
  for (const food of foods) {
    if (category && food.category !== category) continue;
    if (preparation && food.preparation !== preparation) continue;

    if (tokens.length > 0) {
      const haystack = searchIndex.get(food.id) || '';
      let allMatch = true;
      for (const token of tokens) {
        if (!haystack.includes(token)) {
          allMatch = false;
          break;
        }
      }
      if (!allMatch) continue;
    }

    matches.push(food);
  }

  // When searching by text, gently prioritize matches where name starts with the query
  if (tokens.length > 0) {
    matches.sort((a, b) => {
      const na = normalizeText(a.name);
      const nb = normalizeText(b.name);
      const aStarts = na.startsWith(normalizedQuery) ? 0 : 1;
      const bStarts = nb.startsWith(normalizedQuery) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      const aFirstToken = na.startsWith(tokens[0]) ? 0 : 1;
      const bFirstToken = nb.startsWith(tokens[0]) ? 0 : 1;
      if (aFirstToken !== bFirstToken) return aFirstToken - bFirstToken;
      return a.name.localeCompare(b.name, 'pt-BR');
    });
  }

  if (typeof limit === 'number' && limit > 0) {
    return matches.slice(0, limit);
  }
  return matches;
}
