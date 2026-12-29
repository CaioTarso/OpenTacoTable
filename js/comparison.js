/**
 * OpenTACOTable — Redesigned Side-by-Side Nutritional Comparison View
 *
 * Diverging butterfly bar comparison (Desktop Page 3 & Mobile Page 5 mockups).
 * Strictly neutral — never labels either food as "healthier".
 */

import { getAllFoods, getFoodById, searchFoods } from './database.js';
import { calculateSingleNutrient, compareNutrientValues } from './nutrition-calculator.js';
import { foodIconChip, icon } from './icons.js';
import {
  NUTRIENT_GROUPS,
  capitalize,
  escapeHtml,
  formatCalcValueHtml,
  formatNumber,
  formatRawValueHtml,
  parseGrams,
} from './utils.js';

const BUTTERFLY_NUTRIENTS = [
  { key: 'energy_kcal', label: 'Energia', mobileLabel: 'Energia (kcal)', unit: 'kcal', decimals: 1 },
  { key: 'protein_g', label: 'Proteínas', mobileLabel: 'Proteínas (g)', unit: 'g', decimals: 1 },
  { key: 'carbohydrates_g', label: 'Carboidratos', mobileLabel: 'Carboidratos (g)', unit: 'g', decimals: 1 },
  { key: 'lipids_g', label: 'Gorduras totais', mobileLabel: 'Gorduras (g)', unit: 'g', decimals: 1 },
  { key: 'fiber_g', label: 'Fibra alimentar', mobileLabel: 'Fibra (g)', unit: 'g', decimals: 1 },
  { key: 'calcium_mg', label: 'Cálcio', mobileLabel: 'Cálcio (mg)', unit: 'mg', decimals: 1 },
  { key: 'iron_mg', label: 'Ferro', mobileLabel: 'Ferro (mg)', unit: 'mg', decimals: 1 },
  { key: 'sodium_mg', label: 'Sódio', mobileLabel: 'Sódio (mg)', unit: 'mg', decimals: 1 },
];

let state = {
  foodAId: null,
  foodBId: null,
  gramsA: 100,
  gramsB: 100,
  showFullTable: false,
  initializedDefaults: false,
};

let containerEl = null;
let callbacks = {
  openModal: null,
  closeModal: null,
};

const mobileMq = typeof window !== 'undefined' ? window.matchMedia('(max-width: 720px)') : null;
mobileMq?.addEventListener?.('change', () => {
  if (containerEl && !containerEl.classList.contains('hidden')) render();
});

export function initComparisonView(container, cbs = {}) {
  containerEl = container;
  callbacks = { ...callbacks, ...cbs };

  // Pre-select an informative default pair matching the mockup on first visit
  if (!state.initializedDefaults && !state.foodAId && !state.foodBId) {
    const all = getAllFoods();
    const carioca = all.find((f) => f.name.toLowerCase() === 'feijão, carioca, cozido');
    const preto = all.find((f) => f.name.toLowerCase() === 'feijão, preto, cozido');
    state.foodAId = carioca?.id || all[0]?.id || null;
    state.foodBId = preto?.id || all[1]?.id || null;
    state.initializedDefaults = true;
  }

  render();
}

export function setComparisonFood(food) {
  if (!food) return;
  state.initializedDefaults = true;
  if (!state.foodAId) {
    state.foodAId = food.id;
  } else if (state.foodAId !== food.id) {
    state.foodBId = food.id;
  }
  if (containerEl) render();
}

function swapFoods() {
  const tmpId = state.foodAId;
  const tmpG = state.gramsA;
  state.foodAId = state.foodBId;
  state.gramsA = state.gramsB;
  state.foodBId = tmpId;
  state.gramsB = tmpG;
  render();
}

function openSlotPickerModal(slot) {
  if (!callbacks.openModal) return;
  const slotLabel = slot === 'a' ? 'Alimento A' : 'Alimento B';

  callbacks.openModal({
    title: `Escolher ${slotLabel}`,
    bodyHtml: `
      <div class="picker-search-wrap">
        <label for="compare-modal-search" class="sr-only">Buscar alimento na TACO</label>
        <input
          type="search"
          id="compare-modal-search"
          class="input-field"
          placeholder="Buscar alimento (ex.: arroz, frango, banana…)"
          autocomplete="off"
        >
      </div>
      <div class="picker-list" id="compare-modal-list" role="listbox"></div>
    `,
    footerHtml: `<button type="button" class="btn btn-ghost" data-modal-close>Cancelar</button>`,
    onMount: (modalEl) => {
      const searchInput = modalEl.querySelector('#compare-modal-search');
      const listEl = modalEl.querySelector('#compare-modal-list');

      const renderOptions = (query) => {
        const matches = searchFoods({ query, limit: 25 });
        if (matches.length === 0) {
          listEl.innerHTML = `<div class="picker-empty">Nenhum alimento encontrado na base TACO.</div>`;
          return;
        }
        listEl.innerHTML = matches
          .map(
            (f) => `
            <button type="button" class="picker-option" role="option" data-pick-id="${escapeHtml(f.id)}">
              <span class="picker-option-left">
                ${foodIconChip(f.category, 'sm')}
                <span>
                  <span class="picker-opt-name">${escapeHtml(f.name)}</span>
                  <span class="picker-opt-meta">${escapeHtml(f.category)}${f.preparation ? ` · ${escapeHtml(capitalize(f.preparation))}` : ''}</span>
                </span>
              </span>
              <span class="picker-opt-kcal">${formatRawValueHtml(f.nutrients.energy_kcal, 'kcal', 1)}</span>
            </button>
          `
          )
          .join('');

        listEl.querySelectorAll('[data-pick-id]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (slot === 'a') state.foodAId = btn.dataset.pickId;
            else state.foodBId = btn.dataset.pickId;
            callbacks.closeModal();
            render();
          });
        });
      };

      searchInput.addEventListener('input', () => renderOptions(searchInput.value));
      renderOptions('');
      setTimeout(() => searchInput.focus(), 50);
    },
  });
}

function buildSlotCard(slot, food, grams) {
  const label = slot === 'a' ? 'Alimento A' : 'Alimento B';
  const isMobileHint = window.innerWidth <= 720;
  const subLabel = isMobileHint ? `${label}, toque para trocar` : label;

  return `
    <div class="compare-card compare-card-${slot}">
      <button
        type="button"
        class="compare-card-trigger"
        data-open-picker="${slot}"
        aria-label="${food ? `Trocar ${label}: ${food.name}` : `Selecionar ${label}`}"
      >
        ${food ? foodIconChip(food.category, 'lg') : `<span class="food-icon-chip food-icon-chip-lg" style="background:var(--bg-muted);color:var(--text-tertiary);">${icon('plus', { size: 18 })}</span>`}
        <span class="compare-card-text">
          <span class="compare-card-label">${escapeHtml(subLabel)}</span>
          ${
            food
              ? `<span class="compare-card-name" title="${escapeHtml(food.name)}">${escapeHtml(food.name)}</span>`
              : `<span class="compare-card-placeholder">Escolher alimento…</span>`
          }
        </span>
      </button>

      <div class="compare-card-controls">
        ${
          food
            ? `
            <div class="compare-grams-field">
              <label for="compare-grams-${slot}">Gramas</label>
              <div class="compare-grams-input-wrap">
                <input
                  type="number"
                  id="compare-grams-${slot}"
                  class="input-field compare-grams-input"
                  min="0"
                  max="5000"
                  step="1"
                  value="${escapeHtml(String(grams))}"
                >
                <span class="compare-grams-unit">g</span>
              </div>
            </div>
          `
            : ''
        }
        <button type="button" class="btn btn-secondary compare-card-swap-btn" data-open-picker="${slot}">
          ${food ? 'Trocar' : 'Escolher'}
        </button>
      </div>
    </div>
  `;
}

function render() {
  if (!containerEl) return;
  const foodA = state.foodAId ? getFoodById(state.foodAId) : null;
  const foodB = state.foodBId ? getFoodById(state.foodBId) : null;
  const isMobile = window.innerWidth <= 720;

  containerEl.innerHTML = `
    <div class="compare-page">
      <div class="compare-header">
        <h1>${isMobile ? 'Comparar' : 'Comparar alimentos'}</h1>
        ${
          isMobile
            ? `<button type="button" class="btn btn-secondary" id="compare-invert-mobile-btn" ${!foodA && !foodB ? 'disabled' : ''}>
                ${icon('arrows-left-right', { size: 16 })}
                <span>Inverter</span>
              </button>`
            : `<button type="button" class="btn btn-secondary btn-sm" id="compare-clear-btn" ${!foodA && !foodB ? 'disabled' : ''}>
                Limpar seleção
              </button>`
        }
      </div>

      <div class="compare-slots-row">
        ${buildSlotCard('a', foodA, state.gramsA)}
        <div class="compare-swap-wrap">
          <button
            type="button"
            class="btn btn-secondary btn-circle"
            id="compare-swap-btn"
            title="Inverter Alimento A e Alimento B"
            aria-label="Inverter Alimento A e Alimento B"
            ${!foodA && !foodB ? 'disabled' : ''}
          >
            ${icon('arrows-left-right', { size: 18 })}
          </button>
        </div>
        ${buildSlotCard('b', foodB, state.gramsB)}
      </div>

      <div id="compare-results-area"></div>
    </div>
  `;

  containerEl.querySelectorAll('[data-open-picker]').forEach((btn) => {
    btn.addEventListener('click', () => openSlotPickerModal(btn.dataset.openPicker));
  });

  containerEl.querySelector('#compare-swap-btn')?.addEventListener('click', swapFoods);
  containerEl.querySelector('#compare-invert-mobile-btn')?.addEventListener('click', swapFoods);

  containerEl.querySelector('#compare-clear-btn')?.addEventListener('click', () => {
    state.foodAId = null;
    state.foodBId = null;
    state.gramsA = 100;
    state.gramsB = 100;
    render();
  });

  containerEl.querySelector('#compare-grams-a')?.addEventListener('input', (e) => {
    state.gramsA = parseGrams(e.target.value);
    renderResults();
  });

  containerEl.querySelector('#compare-grams-b')?.addEventListener('input', (e) => {
    state.gramsB = parseGrams(e.target.value);
    renderResults();
  });

  renderResults();
}

function renderResults() {
  const area = containerEl?.querySelector('#compare-results-area');
  if (!area) return;

  const foodA = state.foodAId ? getFoodById(state.foodAId) : null;
  const foodB = state.foodBId ? getFoodById(state.foodBId) : null;

  if (!foodA || !foodB) {
    area.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${icon('arrows-left-right', { size: 22 })}</div>
        <h3>Selecione dois alimentos para comparar</h3>
        <p>Clique nos cartões acima para escolher o Alimento A e o Alimento B da base oficial TACO.</p>
      </div>
    `;
    return;
  }

  const isMobile = window.innerWidth <= 720;

  const butterflyRowsHtml = BUTTERFLY_NUTRIENTS.map((meta) => {
    const rA = calculateSingleNutrient(foodA.nutrients[meta.key], state.gramsA, foodA.reference_grams || 100);
    const rB = calculateSingleNutrient(foodB.nutrients[meta.key], state.gramsB, foodB.reference_grams || 100);
    const comp = compareNutrientValues(rA, rB);

    const maxVal = comp.comparable ? Math.max(Math.abs(rA.value), Math.abs(rB.value), 0.0001) : 1;
    const widthA =
      rA.status === 'numeric' && comp.comparable
        ? Math.max(rA.value > 0 ? 4 : 0, Math.min(100, (Math.max(0, rA.value) / maxVal) * 100))
        : 0;
    const widthB =
      rB.status === 'numeric' && comp.comparable
        ? Math.max(rB.value > 0 ? 4 : 0, Math.min(100, (Math.max(0, rB.value) / maxVal) * 100))
        : 0;

    const unitSuffix = isMobile ? '' : ` ${meta.unit}`;
    const valAHtml = formatCalcValueHtml(rA, unitSuffix.trim(), meta.decimals);
    const valBHtml = formatCalcValueHtml(rB, unitSuffix.trim(), meta.decimals);

    const diffText = comp.comparable
      ? `diferença ${formatNumber(Math.abs(comp.diff), meta.decimals)} ${meta.unit}`
      : 'indisponível';

    return `
      <div class="butterfly-row">
        <div class="butterfly-val butterfly-val-a">${valAHtml}</div>
        <div class="butterfly-track-a" aria-hidden="true">
          <div class="butterfly-bar butterfly-bar-a" style="width:${widthA.toFixed(1)}%"></div>
        </div>
        <div class="butterfly-center">
          <span class="butterfly-label">${escapeHtml(isMobile ? meta.mobileLabel : meta.label)}</span>
          <span class="butterfly-diff">${escapeHtml(diffText)}</span>
        </div>
        <div class="butterfly-track-b" aria-hidden="true">
          <div class="butterfly-bar butterfly-bar-b" style="width:${widthB.toFixed(1)}%"></div>
        </div>
        <div class="butterfly-val butterfly-val-b">${valBHtml}</div>
      </div>
    `;
  }).join('');

  const fullTableHtml = state.showFullTable ? buildFullComparisonTable(foodA, foodB) : '';

  area.innerHTML = `
    <div class="butterfly-list" role="region" aria-label="Comparação nutricional gráfica">
      ${butterflyRowsHtml}
    </div>

    <div class="compare-extra-bar">
      <button type="button" class="btn btn-secondary btn-sm" id="toggle-full-compare-btn">
        ${icon('chart-bar', { size: 15 })}
        <span>${state.showFullTable ? 'Ocultar tabela completa' : 'Ver todos os nutrientes (TACO)'}</span>
      </button>
      <button type="button" class="btn btn-ghost btn-sm" id="compare-reset-100g-btn">
        Padronizar ambos para 100 g
      </button>
    </div>

    ${fullTableHtml}
  `;

  area.querySelector('#toggle-full-compare-btn')?.addEventListener('click', () => {
    state.showFullTable = !state.showFullTable;
    renderResults();
  });

  area.querySelector('#compare-reset-100g-btn')?.addEventListener('click', () => {
    state.gramsA = 100;
    state.gramsB = 100;
    render();
  });
}

function buildFullComparisonTable(foodA, foodB) {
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
        const rA = calculateSingleNutrient(foodA.nutrients[meta.key], state.gramsA, foodA.reference_grams || 100);
        const rB = calculateSingleNutrient(foodB.nutrients[meta.key], state.gramsB, foodB.reference_grams || 100);
        const comp = compareNutrientValues(rA, rB);
        const diffHtml = comp.comparable
          ? `<span class="tabular-nums">${comp.diff > 0 ? '+' : ''}${formatNumber(comp.diff, meta.decimals)} ${escapeHtml(meta.unit)}</span>`
          : `<span class="badge-special">Indisp.</span>`;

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

  return `
    <div class="table-wrap compare-full-table">
      <table class="data-table">
        <thead>
          <tr>
            <th>Nutriente</th>
            <th class="num">A (${formatNumber(state.gramsA, 0)} g)</th>
            <th class="num">B (${formatNumber(state.gramsB, 0)} g)</th>
            <th class="num">Diferença (A − B)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}
