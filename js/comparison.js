/**
 * OpenTACOTable — Side-by-Side Nutritional Comparison Module
 *
 * Allows comparing two TACO foods neutrally (never labels one as "healthier"),
 * per 100 g or for custom gram amounts entered by the user.
 */

import { getFoodById, searchFoods } from './database.js';
import { calculateSingleNutrient, compareNutrientValues } from './nutrition-calculator.js';
import {
  ALL_NUTRIENT_META,
  CORE_SUMMARY_KEYS,
  NUTRIENT_GROUPS,
  capitalize,
  escapeHtml,
  formatCalcValueHtml,
  formatNumber,
  formatRawValueHtml,
  parseGrams,
} from './utils.js';

let state = {
  foodAId: null,
  foodBId: null,
  gramsA: 100,
  gramsB: 100,
  mode: 'custom', // 'custom' | '100g'
};

let containerEl = null;

// Single delegated listener to close comparison dropdowns on outside click
document.addEventListener('click', (e) => {
  if (!containerEl) return;
  if (!e.target.closest('[data-picker-slot]')) {
    containerEl.querySelectorAll('[data-picker-slot] .food-picker-dropdown').forEach((d) => {
      d.classList.add('hidden');
    });
  }
});

export function initComparisonView(container) {
  containerEl = container;
  render();
}

/**
 * Sets a food from another view (e.g., search results) into slot A or B.
 */
export function setComparisonFood(food) {
  if (!food) return;
  if (!state.foodAId || (state.foodAId && state.foodBId)) {
    if (state.foodAId === food.id) return;
    if (!state.foodAId) {
      state.foodAId = food.id;
    } else {
      state.foodBId = food.id;
    }
  } else if (state.foodAId !== food.id) {
    state.foodBId = food.id;
  }
  if (containerEl) render();
}

function render() {
  const foodA = state.foodAId ? getFoodById(state.foodAId) : null;
  const foodB = state.foodBId ? getFoodById(state.foodBId) : null;

  containerEl.innerHTML = `
    <div class="page-header">
      <div class="container page-header-inner">
        <div>
          <h1>Comparação Nutricional</h1>
          <p>Compare dois alimentos da Tabela TACO lado a lado, por 100 g ou pelas quantidades desejadas em gramas. As diferenças são exibidas de forma neutra.</p>
        </div>
        ${
          foodA || foodB
            ? `<div class="page-header-actions">
                <button type="button" class="btn btn-secondary btn-sm" id="compare-clear-btn">Limpar seleção</button>
              </div>`
            : ''
        }
      </div>
    </div>

    <div class="container">
      <div class="compare-selector-grid">
        ${buildSlotHtml('a', 'Alimento A', foodA, state.gramsA)}
        <div class="compare-swap-col">
          <button type="button" class="btn btn-secondary btn-icon-lg" id="compare-swap-btn" title="Inverter alimentos" aria-label="Inverter alimento A e alimento B" ${!foodA && !foodB ? 'disabled' : ''}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="17 1 21 5 17 9"></polyline>
              <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
              <polyline points="7 23 3 19 7 15"></polyline>
              <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
            </svg>
          </button>
        </div>
        ${buildSlotHtml('b', 'Alimento B', foodB, state.gramsB)}
      </div>

      <div id="compare-output"></div>
    </div>
  `;

  bindSlotPicker('a');
  bindSlotPicker('b');

  containerEl.querySelector('#compare-swap-btn')?.addEventListener('click', () => {
    const tmpId = state.foodAId;
    const tmpGrams = state.gramsA;
    state.foodAId = state.foodBId;
    state.gramsA = state.gramsB;
    state.foodBId = tmpId;
    state.gramsB = tmpGrams;
    render();
  });

  containerEl.querySelector('#compare-clear-btn')?.addEventListener('click', () => {
    state.foodAId = null;
    state.foodBId = null;
    state.gramsA = 100;
    state.gramsB = 100;
    render();
  });

  renderComparisonResults();
}

function buildSlotHtml(slot, label, food, grams) {
  return `
    <div class="card compare-slot compare-slot-${slot}">
      <div class="compare-slot-header">
        <span class="compare-slot-label">${escapeHtml(label)}</span>
        ${
          food
            ? `<button type="button" class="btn btn-ghost btn-sm" data-clear-slot="${slot}" aria-label="Remover ${escapeHtml(label)}">Remover</button>`
            : ''
        }
      </div>

      <div class="food-picker" data-picker-slot="${slot}">
        <label for="compare-search-${slot}" class="sr-only">Buscar ${escapeHtml(label)}</label>
        <input
          type="search"
          id="compare-search-${slot}"
          class="input-field food-picker-input"
          placeholder="Buscar alimento da TACO…"
          autocomplete="off"
          value="${food ? escapeHtml(food.name) : ''}"
        >
        <div class="food-picker-dropdown hidden" id="compare-dropdown-${slot}" role="listbox"></div>
      </div>

      ${
        food
          ? `
          <div class="compare-selected-info">
            <div>
              <span class="badge badge-category">${escapeHtml(food.category)}</span>
              ${food.preparation ? `<span class="badge badge-prep">${escapeHtml(capitalize(food.preparation))}</span>` : ''}
            </div>
            <div class="compare-grams-row">
              <label for="compare-grams-${slot}">Quantidade:</label>
              <input
                type="number"
                id="compare-grams-${slot}"
                class="input-field grams-input"
                min="0"
                max="5000"
                step="1"
                value="${escapeHtml(String(grams))}"
              >
              <span>g</span>
            </div>
          </div>
        `
          : `<p style="margin-top:0.65rem;font-size:0.8rem;color:var(--text-tertiary);">Digite para pesquisar e selecionar um alimento oficial.</p>`
      }
    </div>
  `;
}

function bindSlotPicker(slot) {
  const input = containerEl.querySelector(`#compare-search-${slot}`);
  const dropdown = containerEl.querySelector(`#compare-dropdown-${slot}`);
  const clearBtn = containerEl.querySelector(`[data-clear-slot="${slot}"]`);
  const gramsInput = containerEl.querySelector(`#compare-grams-${slot}`);

  if (!input || !dropdown) return;

  const populateDropdown = (query) => {
    const matches = searchFoods({ query, limit: 15 });
    if (matches.length === 0) {
      dropdown.innerHTML = `<div class="picker-empty">Nenhum alimento encontrado.</div>`;
    } else {
      dropdown.innerHTML = matches
        .map(
          (f) => `
          <button type="button" class="food-picker-option" role="option" data-food-id="${escapeHtml(f.id)}">
            <span>
              <span class="picker-opt-name">${escapeHtml(f.name)}</span>
              <span class="picker-opt-meta">${escapeHtml(f.category)}${f.preparation ? ` · ${escapeHtml(capitalize(f.preparation))}` : ''}</span>
            </span>
            <span class="picker-opt-kcal">${formatRawValueHtml(f.nutrients.energy_kcal, 'kcal', 1)}</span>
          </button>
        `
        )
        .join('');

      dropdown.querySelectorAll('[data-food-id]').forEach((opt) => {
        opt.addEventListener('click', () => {
          if (slot === 'a') {
            state.foodAId = opt.dataset.foodId;
          } else {
            state.foodBId = opt.dataset.foodId;
          }
          dropdown.classList.add('hidden');
          render();
        });
      });
    }
    dropdown.classList.remove('hidden');
  };

  input.addEventListener('focus', () => {
    const currentFood = slot === 'a' ? getFoodById(state.foodAId) : getFoodById(state.foodBId);
    const query = currentFood && input.value === currentFood.name ? '' : input.value;
    populateDropdown(query);
  });

  input.addEventListener('input', () => {
    populateDropdown(input.value);
  });

  clearBtn?.addEventListener('click', () => {
    if (slot === 'a') state.foodAId = null;
    else state.foodBId = null;
    render();
  });

  gramsInput?.addEventListener('input', () => {
    const g = parseGrams(gramsInput.value);
    if (slot === 'a') state.gramsA = g;
    else state.gramsB = g;
    renderComparisonResults();
  });
}

function renderComparisonResults() {
  const output = containerEl.querySelector('#compare-output');
  if (!output) return;

  const foodA = state.foodAId ? getFoodById(state.foodAId) : null;
  const foodB = state.foodBId ? getFoodById(state.foodBId) : null;

  if (!foodA || !foodB) {
    output.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M16 3h5v5"></path>
            <path d="M4 20L21 3"></path>
            <path d="M21 16v5h-5"></path>
            <path d="M15 15l6 6"></path>
          </svg>
        </div>
        <h3>Selecione dois alimentos para comparar</h3>
        <p>${!foodA && !foodB ? 'Use os campos acima para escolher o Alimento A e o Alimento B da base TACO.' : 'Falta selecionar mais um alimento para exibir a comparação completa lado a lado.'}</p>
      </div>
    `;
    return;
  }

  const gA = state.mode === '100g' ? 100 : state.gramsA;
  const gB = state.mode === '100g' ? 100 : state.gramsB;

  const barsHtml = CORE_SUMMARY_KEYS.map((key) => {
    const meta = ALL_NUTRIENT_META[key];
    const rA = calculateSingleNutrient(foodA.nutrients[key], gA, foodA.reference_grams || 100);
    const rB = calculateSingleNutrient(foodB.nutrients[key], gB, foodB.reference_grams || 100);

    const comp = compareNutrientValues(rA, rB);
    const maxVal = comp.comparable ? Math.max(Math.abs(rA.value), Math.abs(rB.value), 0.0001) : 1;
    const widthA = comp.comparable ? Math.min(100, Math.max(0, (Math.max(0, rA.value) / maxVal) * 100)) : 0;
    const widthB = comp.comparable ? Math.min(100, Math.max(0, (Math.max(0, rB.value) / maxVal) * 100)) : 0;

    return `
      <div class="compare-bar-row">
        <div class="compare-bar-head">
          <span class="compare-bar-name">${escapeHtml(meta.label)}</span>
          <span class="compare-bar-vals">
            A: <strong>${formatCalcValueHtml(rA, meta.unit, meta.decimals)}</strong> ·
            B: <strong>${formatCalcValueHtml(rB, meta.unit, meta.decimals)}</strong>
          </span>
        </div>
        ${
          comp.comparable
            ? `
            <div class="dual-bar-track" aria-hidden="true">
              <div class="bar-track"><div class="bar-fill bar-fill-a" style="width:${widthA.toFixed(1)}%"></div></div>
              <div class="bar-track"><div class="bar-fill bar-fill-b" style="width:${widthB.toFixed(1)}%"></div></div>
            </div>
          `
            : `<p style="font-size:0.78rem;color:var(--text-tertiary);">Comparação indisponível (um ou ambos os alimentos não possuem valor numérico na TACO).</p>`
        }
      </div>
    `;
  }).join('');

  const rowsHtml = NUTRIENT_GROUPS.map((group) => {
    const entries = group.nutrients.filter((meta) => {
      if (!group.optional) return true;
      return (
        Object.prototype.hasOwnProperty.call(foodA.nutrients, meta.key) ||
        Object.prototype.hasOwnProperty.call(foodB.nutrients, meta.key)
      );
    });
    if (entries.length === 0) return '';

    const sectionRow = `<tr class="table-section-row"><td colspan="4">${escapeHtml(group.title)}</td></tr>`;
    const bodyRows = entries
      .map((meta) => {
        const rA = calculateSingleNutrient(foodA.nutrients[meta.key], gA, foodA.reference_grams || 100);
        const rB = calculateSingleNutrient(foodB.nutrients[meta.key], gB, foodB.reference_grams || 100);
        const comp = compareNutrientValues(rA, rB);

        let diffHtml = `<span class="badge-special">Comparação indisponível</span>`;
        if (comp.comparable) {
          const sign = comp.diff > 0 ? '+' : '';
          diffHtml = `<span class="tabular-nums">${sign}${formatNumber(comp.diff, meta.decimals)} ${escapeHtml(meta.unit)}</span>`;
        }

        return `
          <tr>
            <td>${escapeHtml(meta.label)}</td>
            <td class="num">${formatCalcValueHtml(rA, meta.unit, meta.decimals)}</td>
            <td class="num">${formatCalcValueHtml(rB, meta.unit, meta.decimals)}</td>
            <td class="num">${diffHtml}</td>
          </tr>
        `;
      })
      .join('');

    return sectionRow + bodyRows;
  }).join('');

  output.innerHTML = `
    <div class="compare-mode-bar">
      <div class="segmented-control" role="group" aria-label="Base de comparação">
        <button type="button" id="mode-custom-btn" class="${state.mode === 'custom' ? 'active' : ''}">
          Por quantidade informada (${formatNumber(state.gramsA, 0)} g vs ${formatNumber(state.gramsB, 0)} g)
        </button>
        <button type="button" id="mode-100g-btn" class="${state.mode === '100g' ? 'active' : ''}">
          Por 100 g
        </button>
      </div>
      <span style="font-size:0.8rem;color:var(--text-secondary);">Diferença exibida como <strong>A − B</strong></span>
    </div>

    <div class="card card-padded compare-bars-card">
      <div class="compare-bars-legend">
        <span class="legend-item"><span class="legend-swatch swatch-a"></span>A: ${escapeHtml(foodA.name)} (${formatNumber(gA, 0)} g)</span>
        <span class="legend-item"><span class="legend-swatch swatch-b"></span>B: ${escapeHtml(foodB.name)} (${formatNumber(gB, 0)} g)</span>
      </div>
      ${barsHtml}
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Nutriente</th>
            <th class="num">Alimento A (${formatNumber(gA, 0)} g)</th>
            <th class="num">Alimento B (${formatNumber(gB, 0)} g)</th>
            <th class="num">Diferença (A − B)</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>
  `;

  output.querySelector('#mode-custom-btn')?.addEventListener('click', () => {
    state.mode = 'custom';
    renderComparisonResults();
  });

  output.querySelector('#mode-100g-btn')?.addEventListener('click', () => {
    state.mode = '100g';
    renderComparisonResults();
  });
}
