/**
 * OpenTACOTable — Food Search & Nutritional Details Module
 */

import { getCategories, getPreparations, getMetadata, searchFoods, getFoodById } from './database.js';
import {
  NUTRIENT_GROUPS,
  SPECIAL_VALUE_LABELS,
  capitalize,
  debounce,
  escapeHtml,
  formatRawValueHtml,
} from './utils.js';

const PAGE_SIZE = 24;

let state = {
  query: '',
  category: '',
  preparation: '',
  viewMode: 'cards', // 'cards' | 'table'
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
  renderShell();
  renderResults();
}

function renderShell() {
  const meta = getMetadata();
  const categories = getCategories();
  const preparations = getPreparations();

  const catOptions = categories
    .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
    .join('');

  const prepOptions = preparations
    .map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(capitalize(p))}</option>`)
    .join('');

  containerEl.innerHTML = `
    <div class="hero-search">
      <div class="container hero-content">
        <div class="hero-eyebrow">
          <span class="hero-eyebrow-dot" aria-hidden="true"></span>
          <span>${escapeHtml(meta?.edition || '4ª edição')} · ${escapeHtml(String(meta?.year || '2011'))}</span>
        </div>
        <h1 class="hero-title">Consulte a composição real dos <em>alimentos brasileiros</em></h1>
        <p class="hero-description">Pesquise rapidamente os nutrientes oficiais da Tabela TACO (NEPA/UNICAMP) por 100 g de parte comestível, sem cadastro e direto no navegador.</p>

        <form id="search-form" class="search-box-primary" role="search" aria-label="Pesquisar alimentos na TACO">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <label for="search-input" class="sr-only">Nome do alimento</label>
          <input
            type="search"
            id="search-input"
            name="q"
            placeholder="Ex.: arroz integral, frango grelhado, feijão carioca, banana…"
            autocomplete="off"
            value="${escapeHtml(state.query)}"
          >
          <button type="submit" class="btn btn-primary">Pesquisar</button>
        </form>

        <div class="hero-stats">
          <span class="hero-stat"><strong>${meta?.total_foods || 597}</strong> alimentos oficiais</span>
          <span class="hero-stat"><strong>${categories.length}</strong> grupos alimentares</span>
          <span class="hero-stat"><strong>100%</strong> local e gratuito</span>
        </div>
      </div>
    </div>

    <div class="container search-workspace">
      <div class="filter-toolbar">
        <div class="filter-group">
          <label for="filter-category" class="sr-only">Filtrar por categoria</label>
          <select id="filter-category" class="select-field" aria-label="Filtrar por categoria">
            <option value="">Todas as categorias</option>
            ${catOptions}
          </select>

          <label for="filter-preparation" class="sr-only">Filtrar por modo de preparo</label>
          <select id="filter-preparation" class="select-field" aria-label="Filtrar por modo de preparo">
            <option value="">Todos os preparos</option>
            ${prepOptions}
          </select>

          <button type="button" id="clear-filters-btn" class="btn btn-ghost btn-sm hidden">
            Limpar filtros
          </button>
        </div>

        <div class="toolbar-right">
          <span id="search-result-count" class="result-count" aria-live="polite"></span>
          <div class="view-toggle" role="group" aria-label="Modo de visualização">
            <button type="button" id="view-cards-btn" class="${state.viewMode === 'cards' ? 'active' : ''}" title="Visualizar em cards" aria-label="Visualizar em cards" aria-pressed="${state.viewMode === 'cards'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1"></rect>
                <rect x="14" y="3" width="7" height="7" rx="1"></rect>
                <rect x="3" y="14" width="7" height="7" rx="1"></rect>
                <rect x="14" y="14" width="7" height="7" rx="1"></rect>
              </svg>
            </button>
            <button type="button" id="view-table-btn" class="${state.viewMode === 'table' ? 'active' : ''}" title="Visualizar em tabela" aria-label="Visualizar em tabela" aria-pressed="${state.viewMode === 'table'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div id="search-results-area"></div>
    </div>
  `;

  const searchInput = containerEl.querySelector('#search-input');
  const searchForm = containerEl.querySelector('#search-form');
  const catSelect = containerEl.querySelector('#filter-category');
  const prepSelect = containerEl.querySelector('#filter-preparation');
  const clearBtn = containerEl.querySelector('#clear-filters-btn');
  const cardsBtn = containerEl.querySelector('#view-cards-btn');
  const tableBtn = containerEl.querySelector('#view-table-btn');

  catSelect.value = state.category;
  prepSelect.value = state.preparation;

  const debouncedSearch = debounce(() => {
    state.query = searchInput.value;
    state.visibleCount = PAGE_SIZE;
    renderResults();
  }, 120);

  searchInput.addEventListener('input', debouncedSearch);

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.query = searchInput.value;
    state.visibleCount = PAGE_SIZE;
    renderResults();
  });

  catSelect.addEventListener('change', () => {
    state.category = catSelect.value;
    state.visibleCount = PAGE_SIZE;
    renderResults();
  });

  prepSelect.addEventListener('change', () => {
    state.preparation = prepSelect.value;
    state.visibleCount = PAGE_SIZE;
    renderResults();
  });

  clearBtn.addEventListener('click', () => {
    state.query = '';
    state.category = '';
    state.preparation = '';
    state.visibleCount = PAGE_SIZE;
    searchInput.value = '';
    catSelect.value = '';
    prepSelect.value = '';
    renderResults();
    searchInput.focus();
  });

  cardsBtn.addEventListener('click', () => {
    state.viewMode = 'cards';
    cardsBtn.classList.add('active');
    cardsBtn.setAttribute('aria-pressed', 'true');
    tableBtn.classList.remove('active');
    tableBtn.setAttribute('aria-pressed', 'false');
    renderResults();
  });

  tableBtn.addEventListener('click', () => {
    state.viewMode = 'table';
    tableBtn.classList.add('active');
    tableBtn.setAttribute('aria-pressed', 'true');
    cardsBtn.classList.remove('active');
    cardsBtn.setAttribute('aria-pressed', 'false');
    renderResults();
  });
}

function renderResults() {
  const resultsArea = containerEl.querySelector('#search-results-area');
  const countEl = containerEl.querySelector('#search-result-count');
  const clearBtn = containerEl.querySelector('#clear-filters-btn');

  const hasFilters = Boolean(state.query.trim() || state.category || state.preparation);
  clearBtn.classList.toggle('hidden', !hasFilters);

  const matches = searchFoods({
    query: state.query,
    category: state.category,
    preparation: state.preparation,
  });

  countEl.textContent = `${matches.length} ${matches.length === 1 ? 'alimento encontrado' : 'alimentos encontrados'}`;

  if (matches.length === 0) {
    resultsArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </div>
        <h3>Nenhum alimento encontrado</h3>
        <p>Tente buscar com termos mais amplos, verificar a grafia ou remover o filtro de categoria e preparo.</p>
        <button type="button" class="btn btn-secondary" id="empty-clear-btn">Limpar filtros</button>
      </div>
    `;
    resultsArea.querySelector('#empty-clear-btn')?.addEventListener('click', () => {
      containerEl.querySelector('#clear-filters-btn')?.click();
    });
    return;
  }

  const visible = matches.slice(0, state.visibleCount);
  const remaining = matches.length - visible.length;

  const contentHtml = state.viewMode === 'cards' ? buildCardsHtml(visible) : buildTableHtml(visible);
  const loadMoreHtml =
    remaining > 0
      ? `
      <div class="load-more-wrap">
        <span class="load-more-info">Mostrando ${visible.length} de ${matches.length} alimentos</span>
        <button type="button" class="btn btn-secondary" id="load-more-btn">
          Carregar mais (${Math.min(remaining, PAGE_SIZE)})
        </button>
      </div>`
      : matches.length > PAGE_SIZE
        ? `<div class="load-more-wrap"><span class="load-more-info">Todos os ${matches.length} alimentos exibidos.</span></div>`
        : '';

  resultsArea.innerHTML = contentHtml + loadMoreHtml;
  bindResultActions(resultsArea);

  resultsArea.querySelector('#load-more-btn')?.addEventListener('click', () => {
    state.visibleCount += PAGE_SIZE;
    renderResults();
  });
}

function buildCardsHtml(foods) {
  return `
    <div class="food-grid">
      ${foods
        .map((food) => {
          const n = food.nutrients;
          return `
            <article class="food-card">
              <div class="food-card-top">
                <div class="food-card-badges">
                  <span class="badge badge-category">${escapeHtml(food.category)}</span>
                  ${food.preparation ? `<span class="badge badge-prep">${escapeHtml(capitalize(food.preparation))}</span>` : ''}
                </div>
                <button type="button" class="table-food-name food-card-title" data-action="details" data-id="${escapeHtml(food.id)}">
                  ${escapeHtml(food.name)}
                </button>
              </div>

              <div class="food-card-macros" aria-label="Valores por 100 g">
                <div class="macro-mini">
                  <span class="macro-mini-label">kcal</span>
                  <span class="macro-mini-val kcal">${formatRawValueHtml(n.energy_kcal, '', 1)}</span>
                </div>
                <div class="macro-mini">
                  <span class="macro-mini-label">Carb.</span>
                  <span class="macro-mini-val">${formatRawValueHtml(n.carbohydrates_g, 'g', 1)}</span>
                </div>
                <div class="macro-mini">
                  <span class="macro-mini-label">Prot.</span>
                  <span class="macro-mini-val">${formatRawValueHtml(n.protein_g, 'g', 1)}</span>
                </div>
                <div class="macro-mini">
                  <span class="macro-mini-label">Lip.</span>
                  <span class="macro-mini-val">${formatRawValueHtml(n.lipids_g, 'g', 1)}</span>
                </div>
                <div class="macro-mini">
                  <span class="macro-mini-label">Fibra</span>
                  <span class="macro-mini-val">${formatRawValueHtml(n.fiber_g, 'g', 1)}</span>
                </div>
              </div>

              <div class="food-card-footer">
                <span class="food-card-ref">Por 100 g · TACO #${food.taco_id}</span>
                <div class="food-card-actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-action="compare" data-id="${escapeHtml(food.id)}" title="Comparar alimento">
                    Comparar
                  </button>
                  <button type="button" class="btn btn-secondary btn-sm" data-action="details" data-id="${escapeHtml(food.id)}">
                    Detalhes
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function buildTableHtml(foods) {
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Alimento (por 100 g)</th>
            <th class="num">Calorias</th>
            <th class="num">Carb. (g)</th>
            <th class="num">Prot. (g)</th>
            <th class="num">Lip. (g)</th>
            <th class="num">Fibras (g)</th>
            <th class="num">Ações</th>
          </tr>
        </thead>
        <tbody>
          ${foods
            .map((food) => {
              const n = food.nutrients;
              return `
                <tr>
                  <td>
                    <button type="button" class="table-food-name" data-action="details" data-id="${escapeHtml(food.id)}">
                      ${escapeHtml(food.name)}
                    </button>
                    <span class="table-food-sub">${escapeHtml(food.category)}${food.preparation ? ` · ${escapeHtml(capitalize(food.preparation))}` : ''} · TACO #${food.taco_id}</span>
                  </td>
                  <td class="num"><strong>${formatRawValueHtml(n.energy_kcal, 'kcal', 1)}</strong></td>
                  <td class="num">${formatRawValueHtml(n.carbohydrates_g, '', 1)}</td>
                  <td class="num">${formatRawValueHtml(n.protein_g, '', 1)}</td>
                  <td class="num">${formatRawValueHtml(n.lipids_g, '', 1)}</td>
                  <td class="num">${formatRawValueHtml(n.fiber_g, '', 1)}</td>
                  <td class="num">
                    <div class="item-actions-cell">
                      <button type="button" class="btn btn-ghost btn-sm" data-action="compare" data-id="${escapeHtml(food.id)}">Comparar</button>
                      <button type="button" class="btn btn-secondary btn-sm" data-action="details" data-id="${escapeHtml(food.id)}">Ver</button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function bindResultActions(root) {
  root.querySelectorAll('[data-action="details"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const food = getFoodById(btn.dataset.id);
      if (food) openFoodDetailModal(food);
    });
  });

  root.querySelectorAll('[data-action="compare"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const food = getFoodById(btn.dataset.id);
      if (food && callbacks.onCompareFood) {
        callbacks.onCompareFood(food);
      }
    });
  });
}

export function openFoodDetailModal(food) {
  if (!food || !callbacks.openModal) return;
  const n = food.nutrients;

  const groupsHtml = NUTRIENT_GROUPS.map((group) => {
    // Skip optional groups (fatty acids, amino acids) if this food has no data for them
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
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="16" x2="12" y2="12"></line>
        <line x1="12" y1="8" x2="12.01" y2="8"></line>
      </svg>
      <span>Todos os valores abaixo correspondem a <strong>100 g de parte comestível</strong> do alimento segundo a Tabela TACO (NEPA/UNICAMP).</span>
    </div>

    <div class="detail-highlights">
      <div class="detail-highlight-box">
        <div class="lbl">Calorias</div>
        <div class="val">${formatRawValueHtml(n.energy_kcal, 'kcal', 1)}</div>
      </div>
      <div class="detail-highlight-box">
        <div class="lbl">Carboidratos</div>
        <div class="val">${formatRawValueHtml(n.carbohydrates_g, 'g', 1)}</div>
      </div>
      <div class="detail-highlight-box">
        <div class="lbl">Proteínas</div>
        <div class="val">${formatRawValueHtml(n.protein_g, 'g', 1)}</div>
      </div>
      <div class="detail-highlight-box">
        <div class="lbl">Lipídios</div>
        <div class="val">${formatRawValueHtml(n.lipids_g, 'g', 1)}</div>
      </div>
      <div class="detail-highlight-box">
        <div class="lbl">Fibras</div>
        <div class="val">${formatRawValueHtml(n.fiber_g, 'g', 1)}</div>
      </div>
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
    <div class="food-card-badges" style="margin-bottom:0;margin-top:0.35rem;">
      <span class="badge badge-category">${escapeHtml(food.category)}</span>
      ${food.preparation ? `<span class="badge badge-prep">${escapeHtml(capitalize(food.preparation))}</span>` : ''}
      <span class="badge badge-info">TACO #${food.taco_id}</span>
    </div>
  `;

  const footerHtml = `
    <button type="button" class="btn btn-secondary" data-modal-action="compare">Comparar este alimento</button>
    <button type="button" class="btn btn-primary" data-modal-action="add-plan">Adicionar ao plano</button>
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
        if (callbacks.onAddFoodToPlan) callbacks.onAddFoodToPlan(food);
      });
    },
  });
}

export function focusSearchInput() {
  const input = containerEl?.querySelector('#search-input');
  if (input) input.focus();
}
