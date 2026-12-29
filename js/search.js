/**
 * OpenTACOTable — Redesigned Food Search & Nutritional Details View
 *
 * 3-column desktop workspace (Page 1 mockup) + clean mobile layout (Page 2 mockup).
 * Uses Tabler Icons (js/icons.js) and preserves all TACO special values.
 */

import { getAllFoods, getCategories, getFoodById, getMetadata, getPreparations, searchFoods } from './database.js';
import { calculateFoodNutrients, calculateMacroDistribution } from './nutrition-calculator.js';
import { CATEGORY_DISPLAY_ORDER, foodIconChip, getCategoryMeta, icon } from './icons.js';
import {
  NUTRIENT_GROUPS,
  SPECIAL_VALUE_LABELS,
  capitalize,
  debounce,
  escapeHtml,
  formatCalcValueHtml,
  formatNumber,
  formatRawValueHtml,
  parseGrams,
} from './utils.js';

const PAGE_SIZE = 30;
const MOBILE_QUICK_CATS = [
  'Cereais e derivados',
  'Leguminosas e derivados',
  'Frutas e derivados',
  'Carnes e derivados',
  'Verduras, hortaliças e derivados',
  'Leite e derivados',
  'Pescados e frutos do mar',
];

let state = {
  query: '',
  category: '',
  preparation: '',
  selectedFoodId: null,
  portionGrams: 100,
  visibleCount: PAGE_SIZE,
};

let callbacks = {
  onCompareFood: null,
  onAddFoodToPlan: null,
  openModal: null,
  closeModal: null,
};

let containerEl = null;

export function initSearchView(container, cbs = {}) {
  containerEl = container;
  callbacks = { ...callbacks, ...cbs };

  // Pre-select a classic representative food (Feijão carioca cozido) or first item
  const allFoods = getAllFoods();
  const preferred = allFoods.find((f) => f.name.toLowerCase() === 'feijão, carioca, cozido');
  state.selectedFoodId = preferred ? preferred.id : allFoods[0]?.id || null;

  bindHeaderSearch();
  renderShell();
  renderResults();
  renderDetailPanel();
}

function bindHeaderSearch() {
  const headerForm = document.getElementById('header-search-form');
  const headerInput = document.getElementById('header-search-input');
  if (!headerInput || !headerForm) return;

  const meta = getMetadata();
  if (meta?.total_foods) {
    headerInput.placeholder = `Buscar em ${meta.total_foods} alimentos`;
  }

  const debouncedHeader = debounce(() => {
    state.query = headerInput.value;
    state.visibleCount = PAGE_SIZE;
    syncMobileSearchInput();
    renderResults();
  }, 120);

  headerInput.addEventListener('input', debouncedHeader);
  headerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.query = headerInput.value;
    state.visibleCount = PAGE_SIZE;
    syncMobileSearchInput();
    renderResults();
  });
}

function syncHeaderSearchInput() {
  const headerInput = document.getElementById('header-search-input');
  if (headerInput && headerInput.value !== state.query) {
    headerInput.value = state.query;
  }
}

function syncMobileSearchInput() {
  const mobileInput = containerEl?.querySelector('#mobile-search-input');
  if (mobileInput && mobileInput.value !== state.query) {
    mobileInput.value = state.query;
  }
}

export function handleExternalSearchQuery(query) {
  state.query = query;
  state.visibleCount = PAGE_SIZE;
  syncHeaderSearchInput();
  syncMobileSearchInput();
  renderResults();
}

export function focusSearchInput() {
  const isMobile = window.innerWidth <= 720;
  const target = isMobile
    ? containerEl?.querySelector('#mobile-search-input')
    : document.getElementById('header-search-input');
  target?.focus();
}

function getOrderedCategories() {
  const existing = new Set(getCategories());
  const ordered = CATEGORY_DISPLAY_ORDER.filter((c) => existing.has(c));
  existing.forEach((c) => {
    if (!ordered.includes(c)) ordered.push(c);
  });
  return ordered;
}

function renderShell() {
  const meta = getMetadata();
  const categories = getOrderedCategories();
  const preparations = getPreparations();

  const groupItemsHtml = categories
    .map((cat) => {
      const catMeta = getCategoryMeta(cat);
      const isActive = state.category === cat;
      return `
        <button
          type="button"
          class="group-item${isActive ? ' active' : ''}"
          data-cat="${escapeHtml(cat)}"
          title="${escapeHtml(cat)}"
          aria-pressed="${isActive}"
        >
          ${icon(catMeta.icon, { size: 17, strokeWidth: 1.85 })}
          <span>${escapeHtml(catMeta.short)}</span>
        </button>
      `;
    })
    .join('');

  const mobileChipsHtml = [
    `<button type="button" class="mobile-cat-chip${!state.category ? ' active' : ''}" data-mobile-cat="">Todos</button>`,
    ...MOBILE_QUICK_CATS.filter((c) => categories.includes(c)).map((cat) => {
      const catMeta = getCategoryMeta(cat);
      return `<button type="button" class="mobile-cat-chip${state.category === cat ? ' active' : ''}" data-mobile-cat="${escapeHtml(cat)}">${escapeHtml(catMeta.short)}</button>`;
    }),
    ...categories
      .filter((c) => !MOBILE_QUICK_CATS.includes(c))
      .map((cat) => {
        const catMeta = getCategoryMeta(cat);
        return `<button type="button" class="mobile-cat-chip${state.category === cat ? ' active' : ''}" data-mobile-cat="${escapeHtml(cat)}">${escapeHtml(catMeta.short)}</button>`;
      }),
  ].join('');

  const prepOptions = preparations
    .map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(capitalize(p))}</option>`)
    .join('');

  containerEl.innerHTML = `
    <div class="search-shell">
      <!-- Mobile-only search & category chips -->
      <div class="mobile-search-box">
        <label for="mobile-search-input" class="sr-only">Buscar alimentos</label>
        <input
          type="search"
          id="mobile-search-input"
          placeholder="Buscar em ${meta?.total_foods || 597} alimentos"
          autocomplete="off"
          value="${escapeHtml(state.query)}"
        >
      </div>
      <div class="mobile-category-chips" role="tablist" aria-label="Filtrar por grupo alimentar">
        ${mobileChipsHtml}
      </div>

      <!-- Left Group Sidebar (Desktop) -->
      <aside class="group-sidebar" aria-label="Grupos alimentares">
        <div class="group-list" id="group-list">
          <button
            type="button"
            class="group-item${!state.category ? ' active' : ''}"
            data-cat=""
            aria-pressed="${!state.category}"
          >
            ${icon('layout-grid', { size: 17, strokeWidth: 1.9 })}
            <span>Todos os grupos</span>
          </button>
          ${groupItemsHtml}
        </div>
        <div class="group-more-hint" id="group-more-hint">mais grupos abaixo</div>
      </aside>

      <!-- Center Food Table -->
      <div class="search-center">
        <div class="search-center-bar">
          <div class="search-center-meta">
            <span>Valores por 100 g de parte comestível</span>
            <span id="search-result-count" class="sr-only" aria-live="polite"></span>
          </div>
          <div class="search-center-controls">
            <button type="button" id="search-clear-btn" class="search-clear-link hidden">Limpar filtros</button>
            <label for="filter-preparation" class="sr-only">Filtrar por preparo</label>
            <select id="filter-preparation" class="select-field" aria-label="Filtrar por preparo">
              <option value="">Qualquer preparo</option>
              ${prepOptions}
            </select>
          </div>
        </div>

        <div id="search-results-area"></div>
      </div>

      <!-- Right Sticky Detail Panel -->
      <aside class="search-detail-panel" aria-label="Detalhes nutricionais do alimento selecionado">
        <div class="detail-sticky" id="search-detail-area"></div>
      </aside>
    </div>
  `;

  // Bind group sidebar buttons
  containerEl.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.category = btn.dataset.cat;
      state.visibleCount = PAGE_SIZE;
      updateActiveCategoryUI();
      renderResults();
    });
  });

  // Bind mobile category chips
  containerEl.querySelectorAll('[data-mobile-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.category = btn.dataset.mobileCat;
      state.visibleCount = PAGE_SIZE;
      updateActiveCategoryUI();
      renderResults();
    });
  });

  // Hide "mais grupos abaixo" when scrolled to bottom
  const groupList = containerEl.querySelector('#group-list');
  const moreHint = containerEl.querySelector('#group-more-hint');
  const updateMoreHint = () => {
    if (!groupList || !moreHint) return;
    const hasOverflow = groupList.scrollHeight > groupList.clientHeight + 6;
    const atBottom = groupList.scrollTop + groupList.clientHeight >= groupList.scrollHeight - 8;
    moreHint.classList.toggle('hidden', !hasOverflow || atBottom);
  };
  groupList?.addEventListener('scroll', updateMoreHint);
  window.addEventListener('resize', updateMoreHint);
  requestAnimationFrame(updateMoreHint);

  // Mobile search input
  const mobileInput = containerEl.querySelector('#mobile-search-input');
  if (mobileInput) {
    const debouncedMobile = debounce(() => {
      state.query = mobileInput.value;
      state.visibleCount = PAGE_SIZE;
      syncHeaderSearchInput();
      renderResults();
    }, 120);
    mobileInput.addEventListener('input', debouncedMobile);
  }

  // Preparation dropdown
  const prepSelect = containerEl.querySelector('#filter-preparation');
  if (prepSelect) {
    prepSelect.value = state.preparation;
    prepSelect.addEventListener('change', () => {
      state.preparation = prepSelect.value;
      state.visibleCount = PAGE_SIZE;
      renderResults();
    });
  }

  // Clear filters button
  containerEl.querySelector('#search-clear-btn')?.addEventListener('click', clearFilters);
}

function updateActiveCategoryUI() {
  containerEl.querySelectorAll('[data-cat]').forEach((btn) => {
    const active = btn.dataset.cat === state.category;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  containerEl.querySelectorAll('[data-mobile-cat]').forEach((btn) => {
    const active = btn.dataset.mobileCat === state.category;
    btn.classList.toggle('active', active);
  });
}

function clearFilters() {
  state.query = '';
  state.category = '';
  state.preparation = '';
  state.visibleCount = PAGE_SIZE;
  syncHeaderSearchInput();
  syncMobileSearchInput();
  const prepSelect = containerEl?.querySelector('#filter-preparation');
  if (prepSelect) prepSelect.value = '';
  updateActiveCategoryUI();
  renderResults();
}

function formatTableCell(val, decimals = 1) {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return { text: formatNumber(val, decimals), muted: false, title: '' };
  }
  if (val === 'Tr') {
    return { text: 'Tr', muted: true, title: SPECIAL_VALUE_LABELS.Tr.description };
  }
  if (val === '*') {
    return { text: '*', muted: true, title: SPECIAL_VALUE_LABELS['*'].description };
  }
  if (val === 'NA') {
    return { text: '–', muted: true, title: `NA — ${SPECIAL_VALUE_LABELS.NA.description}` };
  }
  return { text: '–', muted: true, title: SPECIAL_VALUE_LABELS.missing.description };
}

function renderResults() {
  const resultsArea = containerEl?.querySelector('#search-results-area');
  const countEl = containerEl?.querySelector('#search-result-count');
  const clearBtn = containerEl?.querySelector('#search-clear-btn');
  if (!resultsArea) return;

  const hasFilters = Boolean(state.query.trim() || state.category || state.preparation);
  clearBtn?.classList.toggle('hidden', !hasFilters);

  const matches = searchFoods({
    query: state.query,
    category: state.category,
    preparation: state.preparation,
  });

  if (countEl) {
    countEl.textContent = `${matches.length} ${matches.length === 1 ? 'alimento encontrado' : 'alimentos encontrados'}`;
  }

  if (matches.length === 0) {
    resultsArea.innerHTML = `
      <div class="empty-state" style="margin:0 1rem;">
        <div class="empty-state-icon">${icon('search', { size: 22 })}</div>
        <h3>Nenhum alimento encontrado</h3>
        <p>Tente buscar com outros termos ou remova o filtro de grupo alimentar e preparo.</p>
        <button type="button" class="btn btn-secondary btn-sm" id="empty-clear-btn">Limpar filtros</button>
      </div>
    `;
    resultsArea.querySelector('#empty-clear-btn')?.addEventListener('click', clearFilters);
    return;
  }

  // Ensure selected food is in view when current selection doesn't exist
  if (!state.selectedFoodId || !getFoodById(state.selectedFoodId)) {
    state.selectedFoodId = matches[0].id;
    renderDetailPanel();
  }

  const visible = matches.slice(0, state.visibleCount);
  const remaining = matches.length - visible.length;

  // Max protein in visible rows for mini proportional bars
  const maxProt = Math.max(
    1,
    ...visible.map((f) => (typeof f.nutrients.protein_g === 'number' ? f.nutrients.protein_g : 0))
  );

  const rowsHtml = visible
    .map((food) => {
      const n = food.nutrients;
      const isSelected = food.id === state.selectedFoodId;
      const kcal = formatTableCell(n.energy_kcal, 1);
      const prot = formatTableCell(n.protein_g, 1);
      const carb = formatTableCell(n.carbohydrates_g, 1);
      const fat = formatTableCell(n.lipids_g, 1);
      const fiber = formatTableCell(n.fiber_g, 1);
      const protPct =
        typeof n.protein_g === 'number' && n.protein_g > 0
          ? Math.max(4, Math.min(100, (n.protein_g / maxProt) * 100))
          : 0;

      return `
        <tr class="${isSelected ? 'selected' : ''}" data-food-row="${escapeHtml(food.id)}" tabindex="0" aria-selected="${isSelected}">
          <td>
            <div class="food-row-cell">
              ${foodIconChip(food.category, 'md')}
              <span class="food-row-name">${escapeHtml(food.name)}</span>
            </div>
          </td>
          <td class="num col-kcal${kcal.muted ? ' num-muted' : ''}"${kcal.title ? ` title="${escapeHtml(kcal.title)}"` : ''}>${escapeHtml(kcal.text)}</td>
          <td class="col-prot-bar" aria-hidden="true">
            <span class="prot-mini-track"><span class="prot-mini-fill" style="width:${protPct.toFixed(1)}%"></span></span>
          </td>
          <td class="num col-macro${prot.muted ? ' num-muted' : ''}"${prot.title ? ` title="${escapeHtml(prot.title)}"` : ''}>${escapeHtml(prot.text)}</td>
          <td class="num col-macro${carb.muted ? ' num-muted' : ''}"${carb.title ? ` title="${escapeHtml(carb.title)}"` : ''}>${escapeHtml(carb.text)}</td>
          <td class="num col-macro${fat.muted ? ' num-muted' : ''}"${fat.title ? ` title="${escapeHtml(fat.title)}"` : ''}>${escapeHtml(fat.text)}</td>
          <td class="num col-macro${fiber.muted ? ' num-muted' : ''}"${fiber.title ? ` title="${escapeHtml(fiber.title)}"` : ''}>${escapeHtml(fiber.text)}</td>
        </tr>
      `;
    })
    .join('');

  const loadMoreHtml =
    remaining > 0
      ? `
        <div class="load-more-wrap">
          <span class="load-more-info">Mostrando ${visible.length} de ${matches.length} alimentos</span>
          <button type="button" class="btn btn-secondary btn-sm" id="load-more-btn">
            Carregar mais (${Math.min(remaining, PAGE_SIZE)})
          </button>
        </div>
      `
      : matches.length > PAGE_SIZE
        ? `<div class="load-more-wrap"><span class="load-more-info">Todos os ${matches.length} alimentos exibidos.</span></div>`
        : '';

  resultsArea.innerHTML = `
    <div class="food-table-wrap">
      <table class="food-table" aria-label="Lista de alimentos da Tabela TACO">
        <thead>
          <tr>
            <th>Alimento</th>
            <th class="num">kcal</th>
            <th class="col-prot-bar" aria-label="Indicador de proteínas"></th>
            <th class="num">Prot. (g)</th>
            <th class="num">Carb. (g)</th>
            <th class="num">Gord. (g)</th>
            <th class="num">Fibra (g)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    ${loadMoreHtml}
  `;

  resultsArea.querySelectorAll('[data-food-row]').forEach((row) => {
    const selectRow = () => {
      state.selectedFoodId = row.dataset.foodRow;
      resultsArea.querySelectorAll('[data-food-row].selected').forEach((r) => {
        r.classList.remove('selected');
        r.setAttribute('aria-selected', 'false');
      });
      row.classList.add('selected');
      row.setAttribute('aria-selected', 'true');
      renderDetailPanel();

      // On mobile, smoothly scroll the detail panel into view when tapping a food
      if (window.innerWidth <= 720) {
        containerEl.querySelector('.search-detail-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };

    row.addEventListener('click', selectRow);
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectRow();
      }
    });
  });

  resultsArea.querySelector('#load-more-btn')?.addEventListener('click', () => {
    state.visibleCount += PAGE_SIZE;
    renderResults();
  });
}

function buildMacroBarHtml(macroDist) {
  if (!macroDist.available) {
    return `
      <div class="macro-bar-section">
        <span class="macro-bar-title">De onde vem a energia (estimativa 4-4-9)</span>
        <div class="macro-bar-empty">Proporção indisponível: um ou mais macronutrientes possuem dado ausente, traço (Tr) ou em reavaliação (*) na TACO.</div>
      </div>
    `;
  }

  const byKey = {};
  macroDist.items.forEach((it) => {
    byKey[it.key] = it;
  });

  const p = byKey.protein_g || { pctKcal: 0 };
  const c = byKey.carbohydrates_g || { pctKcal: 0 };
  const l = byKey.lipids_g || { pctKcal: 0 };

  return `
    <div class="macro-bar-section">
      <span class="macro-bar-title">De onde vem a energia (estimativa 4-4-9)</span>
      <div class="macro-stacked-bar" role="img" aria-label="Proteínas ${Math.round(p.pctKcal)}%, Carboidratos ${Math.round(c.pctKcal)}%, Gorduras ${Math.round(l.pctKcal)}%">
        ${p.pctKcal > 0 ? `<div class="macro-seg macro-seg-protein" style="width:${p.pctKcal.toFixed(1)}%"></div>` : ''}
        ${c.pctKcal > 0 ? `<div class="macro-seg macro-seg-carb" style="width:${c.pctKcal.toFixed(1)}%"></div>` : ''}
        ${l.pctKcal > 0 ? `<div class="macro-seg macro-seg-lipid" style="width:${l.pctKcal.toFixed(1)}%"></div>` : ''}
      </div>
      <div class="macro-legend-row">
        <div class="macro-legend-item">
          <span class="macro-legend-dot protein"></span>
          <span class="macro-legend-text"><span>Proteínas</span><strong>${Math.round(p.pctKcal)}%</strong></span>
        </div>
        <div class="macro-legend-item">
          <span class="macro-legend-dot carb"></span>
          <span class="macro-legend-text"><span>Carboidratos</span><strong>${Math.round(c.pctKcal)}%</strong></span>
        </div>
        <div class="macro-legend-item">
          <span class="macro-legend-dot lipid"></span>
          <span class="macro-legend-text"><span>Gorduras</span><strong>${Math.round(l.pctKcal)}%</strong></span>
        </div>
      </div>
    </div>
  `;
}

function renderDetailPanel() {
  const detailArea = containerEl?.querySelector('#search-detail-area');
  if (!detailArea) return;

  const food = state.selectedFoodId ? getFoodById(state.selectedFoodId) : null;
  if (!food) {
    detailArea.innerHTML = `
      <div class="empty-state">
        <p style="margin:0;">Selecione um alimento na lista para visualizar seus dados nutricionais.</p>
      </div>
    `;
    return;
  }

  const grams = state.portionGrams;
  const calced = calculateFoodNutrients(food, grams, [
    'energy_kcal',
    'protein_g',
    'carbohydrates_g',
    'lipids_g',
    'fiber_g',
  ]);

  const macroDist = calculateMacroDistribution(calced, 1);

  const energyDisplay =
    calced.energy_kcal?.status === 'numeric'
      ? `<strong>${escapeHtml(formatNumber(calced.energy_kcal.value, 0))}</strong><span>kcal</span>`
      : `<strong>–</strong><span>${escapeHtml(calced.energy_kcal?.status === 'trace' ? 'Tr' : 'Indisp.')}</span>`;

  detailArea.innerHTML = `
    <div class="nutrition-label-card">
      <h2 class="nl-title">${escapeHtml(food.name)}</h2>
      <p class="nl-portion" id="detail-portion-label">Porção de ${escapeHtml(formatNumber(grams, 0))} g</p>

      <div class="nl-rule-thick" aria-hidden="true"></div>

      <div class="nl-energy-row">
        <span class="nl-energy-label">Energia</span>
        <div class="nl-energy-val" id="detail-energy-val">${energyDisplay}</div>
      </div>

      <div class="nl-rows">
        <div class="nl-row">
          <span class="nl-row-label">Proteínas</span>
          <span class="nl-row-val" id="detail-prot-val">${formatCalcValueHtml(calced.protein_g, 'g', 1)}</span>
        </div>
        <div class="nl-row">
          <span class="nl-row-label">Carboidratos</span>
          <span class="nl-row-val" id="detail-carb-val">${formatCalcValueHtml(calced.carbohydrates_g, 'g', 1)}</span>
        </div>
        <div class="nl-row">
          <span class="nl-row-label">Gorduras totais</span>
          <span class="nl-row-val" id="detail-lipid-val">${formatCalcValueHtml(calced.lipids_g, 'g', 1)}</span>
        </div>
        <div class="nl-row">
          <span class="nl-row-label">Fibra alimentar</span>
          <span class="nl-row-val" id="detail-fiber-val">${formatCalcValueHtml(calced.fiber_g, 'g', 1)}</span>
        </div>
      </div>

      <button type="button" class="nl-full-link" id="detail-full-modal-btn">
        ${icon('info-circle', { size: 14 })}
        <span>Ver tabela completa (minerais, vitaminas…)</span>
      </button>
    </div>

    <div id="detail-macro-bar">${buildMacroBarHtml(macroDist)}</div>

    <div class="detail-qty-row">
      <label for="detail-qty-input">Quantidade (g)</label>
      <input
        type="number"
        id="detail-qty-input"
        class="input-field detail-qty-input"
        min="0"
        max="5000"
        step="1"
        value="${escapeHtml(String(grams))}"
      >
    </div>

    <div class="detail-actions">
      <button type="button" class="btn btn-primary btn-lg btn-block" id="detail-add-plan-btn">
        ${icon('plus', { size: 18 })}
        <span>Adicionar ao plano</span>
      </button>
      <button type="button" class="btn btn-secondary btn-lg btn-block btn-compare-secondary" id="detail-compare-btn">
        ${icon('arrows-left-right', { size: 17 })}
        <span>Comparar com outro</span>
      </button>
    </div>

    <p class="detail-source-note">Fonte: TACO, 4ª ed., NEPA/UNICAMP (2011)</p>
  `;

  // Live portion scaler without losing input focus
  const qtyInput = detailArea.querySelector('#detail-qty-input');
  qtyInput?.addEventListener('input', () => {
    state.portionGrams = parseGrams(qtyInput.value);
    const updated = calculateFoodNutrients(food, state.portionGrams, [
      'energy_kcal',
      'protein_g',
      'carbohydrates_g',
      'lipids_g',
      'fiber_g',
    ]);
    const updatedMacroDist = calculateMacroDistribution(updated, 1);

    detailArea.querySelector('#detail-portion-label').textContent = `Porção de ${formatNumber(state.portionGrams, 0)} g`;
    detailArea.querySelector('#detail-energy-val').innerHTML =
      updated.energy_kcal?.status === 'numeric'
        ? `<strong>${escapeHtml(formatNumber(updated.energy_kcal.value, 0))}</strong><span>kcal</span>`
        : `<strong>–</strong><span>${escapeHtml(updated.energy_kcal?.status === 'trace' ? 'Tr' : 'Indisp.')}</span>`;
    detailArea.querySelector('#detail-prot-val').innerHTML = formatCalcValueHtml(updated.protein_g, 'g', 1);
    detailArea.querySelector('#detail-carb-val').innerHTML = formatCalcValueHtml(updated.carbohydrates_g, 'g', 1);
    detailArea.querySelector('#detail-lipid-val').innerHTML = formatCalcValueHtml(updated.lipids_g, 'g', 1);
    detailArea.querySelector('#detail-fiber-val').innerHTML = formatCalcValueHtml(updated.fiber_g, 'g', 1);
    detailArea.querySelector('#detail-macro-bar').innerHTML = buildMacroBarHtml(updatedMacroDist);
  });

  detailArea.querySelector('#detail-full-modal-btn')?.addEventListener('click', () => {
    openFoodDetailModal(food);
  });

  detailArea.querySelector('#detail-add-plan-btn')?.addEventListener('click', () => {
    if (callbacks.onAddFoodToPlan) {
      callbacks.onAddFoodToPlan(food, state.portionGrams || 100);
    }
  });

  detailArea.querySelector('#detail-compare-btn')?.addEventListener('click', () => {
    if (callbacks.onCompareFood) {
      callbacks.onCompareFood(food);
    }
  });
}

export function openFoodDetailModal(food) {
  if (!food || !callbacks.openModal) return;
  const n = food.nutrients;

  const groupsHtml = NUTRIENT_GROUPS.map((group) => {
    const entries = group.nutrients.filter((meta) => {
      if (!group.optional) return true;
      return Object.prototype.hasOwnProperty.call(n, meta.key) && n[meta.key] !== null && n[meta.key] !== undefined;
    });
    if (entries.length === 0) return '';

    return `
      <div class="nutrient-group">
        <h3>${escapeHtml(group.title)}</h3>
        <div class="nutrient-grid">
          ${entries
            .map(
              (meta) => `
              <div class="nutrient-row">
                <span class="nutrient-row-name">${escapeHtml(meta.label)}</span>
                <span class="nutrient-row-val">${formatRawValueHtml(n[meta.key], meta.unit, meta.decimals)}</span>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    `;
  }).join('');

  const bodyHtml = `
    <div class="notice-banner notice-info">
      ${icon('info-circle', { size: 17 })}
      <span>Todos os valores abaixo correspondem a <strong>100 g de parte comestível</strong> segundo a Tabela TACO (NEPA/UNICAMP).</span>
    </div>

    <div class="detail-highlights">
      <div class="detail-highlight-box"><div class="lbl">Calorias</div><div class="val">${formatRawValueHtml(n.energy_kcal, 'kcal', 1)}</div></div>
      <div class="detail-highlight-box"><div class="lbl">Carboidratos</div><div class="val">${formatRawValueHtml(n.carbohydrates_g, 'g', 1)}</div></div>
      <div class="detail-highlight-box"><div class="lbl">Proteínas</div><div class="val">${formatRawValueHtml(n.protein_g, 'g', 1)}</div></div>
      <div class="detail-highlight-box"><div class="lbl">Lipídios</div><div class="val">${formatRawValueHtml(n.lipids_g, 'g', 1)}</div></div>
      <div class="detail-highlight-box"><div class="lbl">Fibras</div><div class="val">${formatRawValueHtml(n.fiber_g, 'g', 1)}</div></div>
    </div>

    ${groupsHtml}

    <div class="legend-box">
      <strong>Legenda da base TACO:</strong>
      <strong>${SPECIAL_VALUE_LABELS.Tr.short}</strong> = ${escapeHtml(SPECIAL_VALUE_LABELS.Tr.description)} ·
      <strong>${SPECIAL_VALUE_LABELS.NA.short}</strong> = ${escapeHtml(SPECIAL_VALUE_LABELS.NA.description)} ·
      <strong>${SPECIAL_VALUE_LABELS['*'].short}</strong> = ${escapeHtml(SPECIAL_VALUE_LABELS['*'].description)} ·
      <strong>${SPECIAL_VALUE_LABELS.missing.short}</strong> = ${escapeHtml(SPECIAL_VALUE_LABELS.missing.description)}
    </div>
  `;

  const subtitleHtml = `
    <div style="display:flex;flex-wrap:wrap;gap:0.35rem;margin-top:0.35rem;">
      <span class="badge badge-category">${escapeHtml(food.category)}</span>
      ${food.preparation ? `<span class="badge badge-prep">${escapeHtml(capitalize(food.preparation))}</span>` : ''}
      <span class="badge badge-info">TACO #${food.taco_id}</span>
    </div>
  `;

  const footerHtml = `
    <button type="button" class="btn btn-secondary" data-modal-action="compare">${icon('arrows-left-right', { size: 15 })} Comparar</button>
    <button type="button" class="btn btn-primary" data-modal-action="add-plan">${icon('plus', { size: 15 })} Adicionar ao plano</button>
    <button type="button" class="btn btn-ghost" data-modal-close>Fechar</button>
  `;

  callbacks.openModal({
    title: food.name,
    subtitleHtml,
    bodyHtml,
    footerHtml,
    onMount: (modalEl) => {
      modalEl.querySelector('[data-modal-action="compare"]')?.addEventListener('click', () => {
        callbacks.closeModal();
        if (callbacks.onCompareFood) callbacks.onCompareFood(food);
      });
      modalEl.querySelector('[data-modal-action="add-plan"]')?.addEventListener('click', () => {
        callbacks.closeModal();
        if (callbacks.onAddFoodToPlan) callbacks.onAddFoodToPlan(food, state.portionGrams || 100);
      });
    },
  });
}
