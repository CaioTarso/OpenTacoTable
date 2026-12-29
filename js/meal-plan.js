/**
 * OpenTACOTable — Redesigned Meal Plans Builder & Saved Plans Workspace
 *
 * 3-column desktop workspace (Page 4 mockup) + clean mobile layout (Page 6 mockup).
 * Integrates Saved Plans sidebar, collapsible Meal Accordions, and live Daily Summary.
 */

import { getFoodById, searchFoods } from './database.js';
import { calculateMealPlan } from './nutrition-calculator.js';
import {
  createEmptyPlan,
  deletePlanById,
  duplicatePlanById,
  loadPlans,
  upsertPlan,
} from './storage.js';
import { exportPlanToPdf } from './pdf-export.js';
import { foodIconChip, icon } from './icons.js';
import {
  capitalize,
  escapeHtml,
  formatCalcValueHtml,
  formatNumber,
  formatRawValueHtml,
  generateId,
  normalizeText,
  parseGrams,
  showToast,
} from './utils.js';

let activePlan = createEmptyPlan();
let hasPersistedActive = false;
let planContainerEl = null;
let expandedMeals = new Set();
let planFilterQuery = '';
let autoSaveTimer = null;

let callbacks = {
  onNavigate: null,
  openModal: null,
  closeModal: null,
};

export function initMealPlanViews(planEl, cbs = {}) {
  planContainerEl = planEl;
  callbacks = { ...callbacks, ...cbs };

  const loaded = loadPlans();
  if (loaded.ok && loaded.plans.length > 0) {
    activePlan = structuredClone(loaded.plans[0]);
    hasPersistedActive = true;
  } else {
    activePlan = createEmptyPlan();
    hasPersistedActive = false;
    if (loaded.error) showToast(loaded.error, 'error', 5000);
  }

  // Open the first meal with items, or "Almoço" (index 2) as default
  const firstWithItems = activePlan.meals.find((m) => m.items.length > 0);
  if (firstWithItems) {
    expandedMeals = new Set([firstWithItems.id]);
  } else if (activePlan.meals[2]) {
    expandedMeals = new Set([activePlan.meals[2].id]);
  } else if (activePlan.meals[0]) {
    expandedMeals = new Set([activePlan.meals[0].id]);
  }

  renderPlanEditor();
}

export function getActivePlan() {
  return activePlan;
}

export function addFoodToActivePlan(food, defaultGrams = 100) {
  if (!food || !callbacks.openModal) return;

  const mealOptions = activePlan.meals
    .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`)
    .join('');

  callbacks.openModal({
    title: 'Adicionar ao plano',
    subtitleHtml: `<p style="font-size:0.86rem;color:var(--text-secondary);margin-top:0.2rem;">${escapeHtml(food.name)}</p>`,
    bodyHtml: `
      <div class="person-form-grid">
        <div class="form-field span-2">
          <label for="quick-add-meal">Refeição</label>
          <select id="quick-add-meal" class="select-field">${mealOptions}</select>
        </div>
        <div class="form-field span-2">
          <label for="quick-add-grams">Quantidade (g)</label>
          <input type="number" id="quick-add-grams" class="input-field" min="1" max="5000" step="1" value="${escapeHtml(String(Math.round(defaultGrams) || 100))}">
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-ghost" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="confirm-quick-add-btn">Adicionar</button>
    `,
    small: true,
    onMount: (modalEl) => {
      // Pre-select currently expanded meal if any
      const firstOpen = activePlan.meals.find((m) => expandedMeals.has(m.id));
      if (firstOpen) {
        modalEl.querySelector('#quick-add-meal').value = firstOpen.id;
      }

      modalEl.querySelector('#confirm-quick-add-btn')?.addEventListener('click', () => {
        const mealId = modalEl.querySelector('#quick-add-meal').value;
        const grams = parseGrams(modalEl.querySelector('#quick-add-grams').value);
        if (grams <= 0) {
          showToast('Informe uma quantidade maior que zero.', 'warn');
          return;
        }
        const meal = activePlan.meals.find((m) => m.id === mealId);
        if (!meal) return;
        meal.items.push({ id: generateId('item'), foodId: food.id, grams });
        expandedMeals.add(meal.id);
        scheduleAutoSave({ immediate: true });
        renderPlanEditor();
        callbacks.closeModal();
        showToast(`${food.name} (${grams} g) adicionado em ${meal.name}.`, 'success');
        if (callbacks.onNavigate) callbacks.onNavigate('plan');
      });
    },
  });
}

function relativeEditLabel(plan) {
  const hasName = Boolean((plan.person?.name || '').trim());
  if (!hasName && !plan.meals.some((m) => m.items.length > 0)) {
    return 'sem pessoa definida';
  }
  if (!plan.updatedAt) return 'rascunho';
  const diffMs = Date.now() - new Date(plan.updatedAt).getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'editado hoje';
  if (diffDays === 1) return 'editado ontem';
  return `editado há ${diffDays} dias`;
}

function getPlanDisplayName(plan) {
  return (plan.person?.name || '').trim() || 'Modelo de plano';
}

function setAutoSaveLabel(text, isError = false) {
  const el = planContainerEl?.querySelector('#autosave-status');
  if (!el) return;
  el.textContent = text;
  el.style.color = isError ? 'var(--status-error-text)' : '';
}

function persistNow({ silent = false } = {}) {
  const res = upsertPlan(activePlan);
  if (!res.ok) {
    setAutoSaveLabel(res.error || 'Erro ao salvar localmente', true);
    showToast(res.error || 'Falha ao salvar no navegador.', 'error', 5000);
    return false;
  }
  activePlan.createdAt = res.plan.createdAt;
  activePlan.updatedAt = res.plan.updatedAt;
  hasPersistedActive = true;
  setAutoSaveLabel('Salvo automaticamente');
  updateSidebarListOnly(res.plans);
  if (!silent) showToast('Plano salvo localmente com sucesso.', 'success');
  return true;
}

function flushPendingAutoSave() {
  if (!autoSaveTimer) return;
  clearTimeout(autoSaveTimer);
  autoSaveTimer = null;
  persistNow({ silent: true });
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPendingAutoSave);
  window.addEventListener('beforeunload', flushPendingAutoSave);
}

function scheduleAutoSave({ immediate = false } = {}) {
  clearTimeout(autoSaveTimer);
  autoSaveTimer = null;
  if (immediate) {
    persistNow({ silent: true });
    return;
  }
  setAutoSaveLabel('Salvando alterações…');
  autoSaveTimer = setTimeout(() => {
    autoSaveTimer = null;
    persistNow({ silent: true });
  }, 350);
}

export function startNewPlan() {
  flushPendingAutoSave();
  activePlan = createEmptyPlan();
  hasPersistedActive = false;
  expandedMeals = new Set(activePlan.meals[2] ? [activePlan.meals[2].id] : []);
  renderPlanEditor();
  showToast('Novo plano criado.', 'info');
}

function getFilteredSavedPlans(allPlans) {
  const q = normalizeText(planFilterQuery);
  if (!q) return allPlans;
  return allPlans.filter((p) => normalizeText(getPlanDisplayName(p)).includes(q));
}

function buildSidebarItemsHtml(plans) {
  const filtered = getFilteredSavedPlans(plans);
  if (filtered.length === 0) {
    return `<p style="padding:0.5rem 0.75rem;font-size:0.78rem;color:var(--text-tertiary);">Nenhum plano encontrado.</p>`;
  }

  return filtered
    .map((plan) => {
      const isActive = plan.id === activePlan.id;
      return `
        <button
          type="button"
          class="plan-saved-item${isActive ? ' active' : ''}"
          data-select-plan="${escapeHtml(plan.id)}"
          aria-current="${isActive ? 'true' : 'false'}"
        >
          <span class="plan-saved-name">${escapeHtml(getPlanDisplayName(plan))}</span>
          <span class="plan-saved-meta">${escapeHtml(relativeEditLabel(plan))}</span>
        </button>
      `;
    })
    .join('');
}

function updateSidebarListOnly(plans) {
  const listEl = planContainerEl?.querySelector('#plan-saved-list');
  if (listEl) {
    listEl.innerHTML = buildSidebarItemsHtml(plans);
    bindSidebarSelectEvents();
  }
  const mobileSelect = planContainerEl?.querySelector('#mobile-plan-select');
  if (mobileSelect) {
    mobileSelect.innerHTML = buildMobilePlanOptionsHtml(plans);
    mobileSelect.value = activePlan.id;
  }
}

function buildMobilePlanOptionsHtml(plans) {
  const hasActiveInList = plans.some((p) => p.id === activePlan.id);
  const all = hasActiveInList ? plans : [activePlan, ...plans];
  return all
    .map(
      (p) => `<option value="${escapeHtml(p.id)}"${p.id === activePlan.id ? ' selected' : ''}>${escapeHtml(getPlanDisplayName(p))}</option>`
    )
    .join('');
}

function buildMacroBarHtml(macroDist) {
  if (!macroDist.available) {
    return `
      <div class="macro-bar-section">
        <span class="macro-bar-title">De onde vem a energia (estimativa 4-4-9)</span>
        <div class="macro-bar-empty">${
          macroDist.reason === 'empty'
            ? 'Adicione alimentos às refeições para ver a proporção energética.'
            : 'Percentuais ocultados devido a dados incompletos (Tr, *, Indisp.) na TACO.'
        }</div>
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
      <div class="macro-stacked-bar">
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

function buildMealShareHtml(shares) {
  if (!shares.available) {
    return `
      <div class="meal-share-block">
        <span class="meal-share-title">Participação das refeições</span>
        <div class="meal-share-stacked"></div>
        <span class="meal-share-labels">Sem alimentos ainda</span>
      </div>
    `;
  }

  const nonZero = shares.items.filter((it) => it.pct > 0);
  return `
    <div class="meal-share-block">
      <span class="meal-share-title">Participação das refeições</span>
      <div class="meal-share-stacked">
        ${nonZero
          .map(
            (it) => `<div class="meal-share-seg" style="width:${Math.max(2, it.pct).toFixed(1)}%" title="${escapeHtml(it.mealName)}: ${Math.round(it.pct)}%"></div>`
          )
          .join('')}
      </div>
      <div class="meal-share-labels">
        ${nonZero.map((it) => `<span>${escapeHtml(it.mealName)} ${Math.round(it.pct)}%</span>`).join('')}
      </div>
    </div>
  `;
}

function buildSummaryInnerHtml(calc) {
  const t = calc.totals;
  const kcalHero =
    t.energy_kcal?.status === 'numeric' || t.energy_kcal?.status === 'partial'
      ? `<strong>${escapeHtml(formatNumber(t.energy_kcal.value, 0))}</strong><span>kcal</span>`
      : `<strong>0</strong><span>kcal</span>`;

  return `
    <div class="plan-total-block">
      <h2>Total do dia</h2>
      <div class="plan-total-kcal">${kcalHero}</div>
      <div class="nl-rows">
        <div class="nl-row">
          <span class="nl-row-label">Proteínas</span>
          <span class="nl-row-val">${formatCalcValueHtml(t.protein_g, 'g', 1)}</span>
        </div>
        <div class="nl-row">
          <span class="nl-row-label">Carboidratos</span>
          <span class="nl-row-val">${formatCalcValueHtml(t.carbohydrates_g, 'g', 1)}</span>
        </div>
        <div class="nl-row">
          <span class="nl-row-label">Gorduras</span>
          <span class="nl-row-val">${formatCalcValueHtml(t.lipids_g, 'g', 1)}</span>
        </div>
        <div class="nl-row">
          <span class="nl-row-label">Fibras</span>
          <span class="nl-row-val">${formatCalcValueHtml(t.fiber_g, 'g', 1)}</span>
        </div>
      </div>
    </div>

    ${buildMacroBarHtml(calc.macroDistribution)}
    ${buildMealShareHtml(calc.mealCalorieShares)}

    <div class="plan-summary-actions">
      <button type="button" class="btn btn-secondary btn-block" id="save-plan-btn">Salvar agora</button>
      <button type="button" class="btn btn-primary btn-lg btn-block" id="export-pdf-btn">Exportar PDF</button>
    </div>
  `;
}

function buildMobileHeroHtml(calc) {
  const t = calc.totals;
  const kcalStr =
    t.energy_kcal?.status === 'numeric' || t.energy_kcal?.status === 'partial'
      ? formatNumber(t.energy_kcal.value, 0)
      : '0';

  return `
    <div class="mobile-hero-top">
      <span class="lbl">Total do dia</span>
      <strong>${escapeHtml(kcalStr)}</strong>
      <span class="unit">kcal</span>
    </div>
    <div class="mobile-hero-macros">
      <span>Prot. ${formatCalcValueHtml(t.protein_g, 'g', 1)}</span>
      <span>Carb. ${formatCalcValueHtml(t.carbohydrates_g, 'g', 1)}</span>
      <span>Gord. ${formatCalcValueHtml(t.lipids_g, 'g', 1)}</span>
      <span>Fibra ${formatCalcValueHtml(t.fiber_g, 'g', 1)}</span>
    </div>
  `;
}

function buildMealCardHtml(meal, mealIndex, totalMeals, mealRes) {
  const isOpen = expandedMeals.has(meal.id);
  const mealKcalText =
    mealRes.totals.energy_kcal?.status === 'numeric' || mealRes.totals.energy_kcal?.status === 'partial'
      ? `${formatNumber(mealRes.totals.energy_kcal.value, 0)} kcal`
      : '0 kcal';

  const itemsHtml =
    mealRes.items.length === 0
      ? `<p class="meal-empty-msg">Nenhum alimento nesta refeição.</p>`
      : `<div class="meal-item-list">
          ${mealRes.items
            .map((itRes) => {
              const it = itRes.item;
              const f = itRes.food;
              const n = itRes.nutrients;
              const kcalStr =
                n?.energy_kcal?.status === 'numeric'
                  ? `${formatNumber(n.energy_kcal.value, 0)} kcal`
                  : '–';

              return `
                <div class="meal-item-row" data-item-row="${escapeHtml(it.id)}" data-meal-id="${escapeHtml(meal.id)}">
                  ${foodIconChip(f?.category || '', 'md')}
                  <span class="meal-item-name">${f ? escapeHtml(f.name) : 'Alimento indisponível'}</span>

                  <div class="meal-item-controls">
                    <span class="meal-item-grams-wrap">
                      <label for="grams-${escapeHtml(it.id)}" class="sr-only">Quantidade em gramas</label>
                      <input
                        type="number"
                        id="grams-${escapeHtml(it.id)}"
                        class="input-field meal-item-grams-input"
                        min="0"
                        max="5000"
                        step="1"
                        value="${escapeHtml(String(it.grams))}"
                        data-item-grams="${escapeHtml(it.id)}"
                        data-meal-id="${escapeHtml(meal.id)}"
                      >
                      <span style="font-size:0.84rem;color:var(--text-secondary);">g</span>
                    </span>
                    <span class="meal-item-kcal" data-cell-kcal="${escapeHtml(it.id)}">${escapeHtml(kcalStr)}</span>
                    <span class="meal-item-grams-static" data-static-grams="${escapeHtml(it.id)}">${escapeHtml(formatNumber(it.grams, 0))} g</span>
                    <button
                      type="button"
                      class="btn btn-ghost btn-icon meal-item-remove-btn"
                      data-remove-item="${escapeHtml(it.id)}"
                      data-meal-id="${escapeHtml(meal.id)}"
                      title="Remover alimento"
                      aria-label="Remover alimento"
                    >
                      ${icon('x', { size: 15 })}
                    </button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>`;

  return `
    <article class="meal-card${isOpen ? ' is-open' : ''}" data-meal-card="${escapeHtml(meal.id)}">
      <div class="meal-card-header">
        <button
          type="button"
          class="meal-toggle-btn"
          data-toggle-meal="${escapeHtml(meal.id)}"
          aria-expanded="${isOpen}"
        >
          ${icon(isOpen ? 'caret-down-filled' : 'caret-right-filled', { size: 13 })}
          <span class="meal-title-text">${escapeHtml(meal.name)}</span>
        </button>

        <div class="meal-header-right">
          <span class="meal-kcal-text" data-meal-kcal="${escapeHtml(meal.id)}">${escapeHtml(mealKcalText)}</span>
          <div class="meal-header-actions-desktop" style="display:flex;align-items:center;gap:0.15rem;">
            <button
              type="button"
              class="btn btn-ghost btn-icon"
              data-move-meal="up"
              data-meal-id="${escapeHtml(meal.id)}"
              title="Subir refeição"
              aria-label="Subir refeição"
              ${mealIndex === 0 ? 'disabled' : ''}
            >
              ${icon('arrow-up', { size: 15 })}
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-icon"
              data-move-meal="down"
              data-meal-id="${escapeHtml(meal.id)}"
              title="Descer refeição"
              aria-label="Descer refeição"
              ${mealIndex === totalMeals - 1 ? 'disabled' : ''}
            >
              ${icon('arrow-down', { size: 15 })}
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-icon"
              data-remove-meal="${escapeHtml(meal.id)}"
              title="Remover refeição"
              aria-label="Remover refeição"
            >
              ${icon('x', { size: 15 })}
            </button>
          </div>
        </div>
      </div>

      ${
        isOpen
          ? `
        <div class="meal-body">
          ${itemsHtml}
          <div class="meal-add-btn-wrap">
            <button type="button" class="btn btn-secondary" data-add-to-meal="${escapeHtml(meal.id)}">
              ${icon('plus', { size: 16 })}
              <span>Adicionar alimento</span>
            </button>
          </div>
        </div>
      `
          : ''
      }
    </article>
  `;
}

export function renderPlanEditor() {
  if (!planContainerEl) return;

  const loaded = loadPlans();
  const savedPlans = loaded.ok ? loaded.plans : [];
  const calc = calculateMealPlan(activePlan, getFoodById);

  // Include active unsaved plan at top of sidebar display if not yet persisted
  const sidebarPlans = savedPlans.some((p) => p.id === activePlan.id)
    ? savedPlans
    : [activePlan, ...savedPlans];

  const planName = getPlanDisplayName(activePlan);

  planContainerEl.innerHTML = `
    <div class="plan-shell">
      <!-- Left Saved Plans Sidebar (Desktop) -->
      <aside class="plan-sidebar" aria-label="Meus planos salvos">
        <button type="button" class="btn btn-primary btn-block" id="new-plan-btn">
          ${icon('plus', { size: 16 })}
          <span>Novo plano</span>
        </button>

        <label for="plan-search-input" class="sr-only">Buscar plano ou cliente</label>
        <input
          type="search"
          id="plan-search-input"
          class="plan-search-input"
          placeholder="Buscar plano ou cliente"
          value="${escapeHtml(planFilterQuery)}"
        >

        <div class="plan-saved-list" id="plan-saved-list">
          ${buildSidebarItemsHtml(sidebarPlans)}
        </div>

        <div class="plan-sidebar-footer">
          <div class="plan-sidebar-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="duplicate-plan-btn" ${!hasPersistedActive ? 'disabled' : ''}>Duplicar</button>
            <button type="button" class="btn btn-secondary btn-sm" id="delete-plan-btn" ${!hasPersistedActive ? 'disabled' : ''}>Excluir</button>
          </div>
          <p class="plan-sidebar-note">Planos salvos só neste navegador. Exporte o PDF para guardar uma cópia.</p>
        </div>
      </aside>

      <!-- Center Meal Accordions -->
      <div class="plan-center">
        <!-- Mobile Header (Page 6 mockup) -->
        <div class="mobile-plan-header">
          <h1>Planos</h1>
          <button type="button" class="btn btn-primary" id="mobile-new-plan-btn">
            ${icon('plus', { size: 16 })}
            <span>Novo</span>
          </button>
        </div>

        <div class="mobile-plan-switcher">
          <label for="mobile-plan-select" class="sr-only">Selecionar plano</label>
          <select id="mobile-plan-select">${buildMobilePlanOptionsHtml(savedPlans)}</select>
        </div>

        <div class="mobile-plan-hero-total" id="mobile-plan-hero-total">
          ${buildMobileHeroHtml(calc)}
        </div>

        <!-- Desktop Header (Page 4 mockup) -->
        <div class="plan-center-header">
          <div class="plan-center-title">
            <h1 id="active-plan-heading">${escapeHtml(planName)}</h1>
            <p class="plan-autosave-label" id="autosave-status">${hasPersistedActive ? 'Salvo automaticamente' : 'Alterações salvas automaticamente neste navegador'}</p>
          </div>
          <div class="plan-center-actions">
            <button type="button" class="btn btn-secondary" id="open-person-btn">Dados da pessoa</button>
            <button type="button" class="btn btn-secondary" id="add-meal-btn">
              ${icon('plus', { size: 15 })}
              <span>Refeição</span>
            </button>
          </div>
        </div>

        <div class="meal-accordion-list">
          ${activePlan.meals.map((meal, idx) => buildMealCardHtml(meal, idx, activePlan.meals.length, calc.meals[idx])).join('')}
        </div>

        <!-- Mobile Bottom Actions (Page 6 mockup) -->
        <div class="mobile-plan-bottom-actions">
          <button type="button" class="btn btn-secondary" id="mobile-person-btn">Dados da pessoa</button>
          <button type="button" class="btn btn-secondary" id="mobile-export-pdf-btn">Exportar PDF</button>
        </div>
      </div>

      <!-- Right Sticky Summary Panel (Desktop) -->
      <aside class="plan-summary-col" aria-label="Resumo nutricional diário">
        <div class="plan-summary-sticky" id="plan-summary-area">
          ${buildSummaryInnerHtml(calc)}
        </div>
      </aside>
    </div>
  `;

  bindAllEvents();
}

function updateTotalsLiveOnly() {
  const calc = calculateMealPlan(activePlan, getFoodById);

  const summaryArea = planContainerEl?.querySelector('#plan-summary-area');
  if (summaryArea) {
    summaryArea.innerHTML = buildSummaryInnerHtml(calc);
    bindSummaryActions();
  }

  const mobileHero = planContainerEl?.querySelector('#mobile-plan-hero-total');
  if (mobileHero) {
    mobileHero.innerHTML = buildMobileHeroHtml(calc);
  }

  calc.meals.forEach((mealRes) => {
    const kcalEl = planContainerEl?.querySelector(`[data-meal-kcal="${mealRes.meal.id}"]`);
    if (kcalEl) {
      const val =
        mealRes.totals.energy_kcal?.status === 'numeric' || mealRes.totals.energy_kcal?.status === 'partial'
          ? `${formatNumber(mealRes.totals.energy_kcal.value, 0)} kcal`
          : '0 kcal';
      kcalEl.textContent = val;
    }

    mealRes.items.forEach((itRes) => {
      const cell = planContainerEl?.querySelector(`[data-cell-kcal="${itRes.item.id}"]`);
      if (cell && itRes.nutrients?.energy_kcal?.status === 'numeric') {
        cell.textContent = `${formatNumber(itRes.nutrients.energy_kcal.value, 0)} kcal`;
      }
      const stat = planContainerEl?.querySelector(`[data-static-grams="${itRes.item.id}"]`);
      if (stat) {
        stat.textContent = `${formatNumber(itRes.item.grams, 0)} g`;
      }
    });
  });
}

function bindSummaryActions() {
  planContainerEl?.querySelector('#save-plan-btn')?.addEventListener('click', () => {
    persistNow({ silent: false });
  });
  planContainerEl?.querySelector('#export-pdf-btn')?.addEventListener('click', handleExportPdf);
}

function handleExportPdf() {
  if (!(activePlan.person?.name || '').trim()) {
    openPersonModal({ requireNameForPdf: true });
    showToast('Informe o nome completo da pessoa antes de gerar o PDF.', 'warn');
    return;
  }
  const result = exportPlanToPdf(activePlan, getFoodById);
  if (result.ok) {
    showToast('PDF do plano alimentar gerado com sucesso!', 'success');
  } else {
    showToast(result.error, 'error', 5000);
  }
}

function bindSidebarSelectEvents() {
  planContainerEl?.querySelectorAll('[data-select-plan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      flushPendingAutoSave();
      const loaded = loadPlans();
      const target = loaded.plans.find((p) => p.id === btn.dataset.selectPlan);
      if (!target) return;
      activePlan = structuredClone(target);
      hasPersistedActive = true;
      const firstWithItems = activePlan.meals.find((m) => m.items.length > 0);
      expandedMeals = new Set(firstWithItems ? [firstWithItems.id] : activePlan.meals[2] ? [activePlan.meals[2].id] : []);
      renderPlanEditor();
    });
  });
}

function bindAllEvents() {
  // New plan
  planContainerEl.querySelector('#new-plan-btn')?.addEventListener('click', startNewPlan);
  planContainerEl.querySelector('#mobile-new-plan-btn')?.addEventListener('click', startNewPlan);

  // Plan search filter
  planContainerEl.querySelector('#plan-search-input')?.addEventListener('input', (e) => {
    planFilterQuery = e.target.value;
    const loaded = loadPlans();
    const list = loaded.ok ? loaded.plans : [];
    const sidebarPlans = list.some((p) => p.id === activePlan.id) ? list : [activePlan, ...list];
    updateSidebarListOnly(sidebarPlans);
  });

  // Select plan from sidebar or mobile dropdown
  bindSidebarSelectEvents();
  planContainerEl.querySelector('#mobile-plan-select')?.addEventListener('change', (e) => {
    flushPendingAutoSave();
    const loaded = loadPlans();
    const target = loaded.plans.find((p) => p.id === e.target.value);
    if (!target) return;
    activePlan = structuredClone(target);
    hasPersistedActive = true;
    const firstWithItems = activePlan.meals.find((m) => m.items.length > 0);
    expandedMeals = new Set(firstWithItems ? [firstWithItems.id] : []);
    renderPlanEditor();
  });

  // Duplicate & Delete
  planContainerEl.querySelector('#duplicate-plan-btn')?.addEventListener('click', () => {
    if (!hasPersistedActive) return;
    const res = duplicatePlanById(activePlan.id);
    if (res.ok && res.plan) {
      activePlan = structuredClone(res.plan);
      renderPlanEditor();
      showToast('Plano duplicado com sucesso.', 'success');
    } else {
      showToast(res.error || 'Erro ao duplicar plano.', 'error');
    }
  });

  planContainerEl.querySelector('#delete-plan-btn')?.addEventListener('click', () => {
    if (!hasPersistedActive) return;
    confirmAction({
      title: 'Excluir plano alimentar?',
      message: `Deseja excluir permanentemente "${getPlanDisplayName(activePlan)}"? Esta ação não pode ser desfeita.`,
      confirmLabel: 'Excluir plano',
      danger: true,
      onConfirm: () => {
        const res = deletePlanById(activePlan.id);
        if (!res.ok) {
          showToast(res.error || 'Erro ao excluir plano.', 'error');
          return;
        }
        if (res.plans.length > 0) {
          activePlan = structuredClone(res.plans[0]);
          hasPersistedActive = true;
        } else {
          activePlan = createEmptyPlan();
          hasPersistedActive = false;
        }
        expandedMeals = new Set(activePlan.meals[2] ? [activePlan.meals[2].id] : []);
        renderPlanEditor();
        showToast('Plano excluído.', 'info');
      },
    });
  });

  // Person info modal
  planContainerEl.querySelector('#open-person-btn')?.addEventListener('click', () => openPersonModal());
  planContainerEl.querySelector('#mobile-person-btn')?.addEventListener('click', () => openPersonModal());

  // Export PDF (mobile)
  planContainerEl.querySelector('#mobile-export-pdf-btn')?.addEventListener('click', handleExportPdf);

  // Add meal
  planContainerEl.querySelector('#add-meal-btn')?.addEventListener('click', openAddMealModal);

  // Summary actions
  bindSummaryActions();

  // Meal accordions
  planContainerEl.querySelectorAll('[data-toggle-meal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mealId = btn.dataset.toggleMeal;
      if (expandedMeals.has(mealId)) expandedMeals.delete(mealId);
      else expandedMeals.add(mealId);
      renderPlanEditor();
    });
  });

  // Move meal up/down
  planContainerEl.querySelectorAll('[data-move-meal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = activePlan.meals.findIndex((m) => m.id === btn.dataset.mealId);
      if (idx < 0) return;
      const targetIdx = btn.dataset.moveMeal === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= activePlan.meals.length) return;
      const [moved] = activePlan.meals.splice(idx, 1);
      activePlan.meals.splice(targetIdx, 0, moved);
      scheduleAutoSave({ immediate: true });
      renderPlanEditor();
    });
  });

  // Remove meal
  planContainerEl.querySelectorAll('[data-remove-meal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const meal = activePlan.meals.find((m) => m.id === btn.dataset.removeMeal);
      if (!meal) return;
      confirmAction({
        title: 'Remover refeição?',
        message: `A refeição "${meal.name}" e seus ${meal.items.length} alimento(s) serão removidos.`,
        confirmLabel: 'Remover',
        danger: true,
        onConfirm: () => {
          activePlan.meals = activePlan.meals.filter((m) => m.id !== meal.id);
          expandedMeals.delete(meal.id);
          scheduleAutoSave({ immediate: true });
          renderPlanEditor();
          showToast(`Refeição "${meal.name}" removida.`, 'info');
        },
      });
    });
  });

  // Open food picker modal for a meal
  planContainerEl.querySelectorAll('[data-add-to-meal]').forEach((btn) => {
    btn.addEventListener('click', () => openMealFoodPickerModal(btn.dataset.addToMeal));
  });

  // Inline gram edits
  planContainerEl.querySelectorAll('[data-item-grams]').forEach((input) => {
    input.addEventListener('input', () => {
      const meal = activePlan.meals.find((m) => m.id === input.dataset.mealId);
      const item = meal?.items.find((it) => it.id === input.dataset.itemGrams);
      if (!item) return;
      item.grams = parseGrams(input.value);
      updateTotalsLiveOnly();
      scheduleAutoSave();
    });
    input.addEventListener('change', () => {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
      persistNow({ silent: true });
    });
  });

  // Remove item
  planContainerEl.querySelectorAll('[data-remove-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const meal = activePlan.meals.find((m) => m.id === btn.dataset.mealId);
      if (!meal) return;
      meal.items = meal.items.filter((it) => it.id !== btn.dataset.removeItem);
      scheduleAutoSave({ immediate: true });
      renderPlanEditor();
    });
  });

  // Mobile tap-to-edit item row
  planContainerEl.querySelectorAll('[data-item-row]').forEach((row) => {
    row.addEventListener('click', (e) => {
      if (window.innerWidth > 720) return;
      if (e.target.closest('button, input')) return;
      openEditMealItemModal(row.dataset.mealId, row.dataset.itemRow);
    });
  });
}

function openPersonModal({ requireNameForPdf = false } = {}) {
  if (!callbacks.openModal) return;
  const p = activePlan.person;

  callbacks.openModal({
    title: 'Dados da pessoa',
    small: true,
    bodyHtml: `
      <div class="person-form-grid">
        <div class="form-field span-2">
          <label for="modal-person-name">Nome completo <span class="opt">(obrigatório para o PDF)</span></label>
          <input type="text" id="modal-person-name" class="input-field" placeholder="Ex.: Maria Oliveira" value="${escapeHtml(p.name)}">
          ${requireNameForPdf ? `<span class="field-error">Informe o nome completo antes de exportar o PDF.</span>` : ''}
        </div>
        <div class="form-field">
          <label for="modal-person-age">Idade <span class="opt">(opcional)</span></label>
          <input type="number" id="modal-person-age" class="input-field" min="0" max="130" value="${escapeHtml(String(p.age))}">
        </div>
        <div class="form-field">
          <label for="modal-person-sex">Sexo <span class="opt">(opcional)</span></label>
          <select id="modal-person-sex" class="select-field">
            <option value="" ${!p.sex ? 'selected' : ''}>Não informado</option>
            <option value="Feminino" ${p.sex === 'Feminino' ? 'selected' : ''}>Feminino</option>
            <option value="Masculino" ${p.sex === 'Masculino' ? 'selected' : ''}>Masculino</option>
            <option value="Outro" ${p.sex === 'Outro' ? 'selected' : ''}>Outro</option>
          </select>
        </div>
        <div class="form-field">
          <label for="modal-person-weight">Peso (kg) <span class="opt">(opcional)</span></label>
          <input type="number" id="modal-person-weight" class="input-field" min="0" max="500" step="0.1" value="${escapeHtml(String(p.weightKg))}">
        </div>
        <div class="form-field">
          <label for="modal-person-height">Altura (cm) <span class="opt">(opcional)</span></label>
          <input type="number" id="modal-person-height" class="input-field" min="0" max="300" step="1" value="${escapeHtml(String(p.heightCm))}">
        </div>
        <div class="form-field span-2">
          <label for="modal-person-notes">Observações <span class="opt">(opcional)</span></label>
          <textarea id="modal-person-notes" class="textarea-field" rows="2" placeholder="Anotações sobre o plano">${escapeHtml(p.notes)}</textarea>
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-ghost" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="save-person-modal-btn">Salvar dados</button>
    `,
    onMount: (modalEl) => {
      setTimeout(() => modalEl.querySelector('#modal-person-name')?.focus(), 40);
      modalEl.querySelector('#save-person-modal-btn')?.addEventListener('click', () => {
        activePlan.person.name = modalEl.querySelector('#modal-person-name').value.trim();
        activePlan.person.age = modalEl.querySelector('#modal-person-age').value;
        activePlan.person.sex = modalEl.querySelector('#modal-person-sex').value;
        activePlan.person.weightKg = modalEl.querySelector('#modal-person-weight').value;
        activePlan.person.heightCm = modalEl.querySelector('#modal-person-height').value;
        activePlan.person.notes = modalEl.querySelector('#modal-person-notes').value;
        persistNow({ silent: true });
        callbacks.closeModal();
        renderPlanEditor();
        showToast('Dados atualizados.', 'success');
      });
    },
  });
}

function openAddMealModal() {
  if (!callbacks.openModal) return;
  callbacks.openModal({
    title: 'Nova refeição',
    small: true,
    bodyHtml: `
      <div class="form-field">
        <label for="new-meal-name-input">Nome da refeição</label>
        <input type="text" id="new-meal-name-input" class="input-field" placeholder="Ex.: Pré-treino" value="Nova refeição ${activePlan.meals.length + 1}">
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-ghost" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="confirm-add-meal-btn">Adicionar refeição</button>
    `,
    onMount: (modalEl) => {
      const input = modalEl.querySelector('#new-meal-name-input');
      setTimeout(() => {
        input?.focus();
        input?.select();
      }, 40);
      const confirm = () => {
        const meal = {
          id: generateId('meal'),
          name: input.value.trim() || `Refeição ${activePlan.meals.length + 1}`,
          items: [],
        };
        activePlan.meals.push(meal);
        expandedMeals.add(meal.id);
        scheduleAutoSave({ immediate: true });
        callbacks.closeModal();
        renderPlanEditor();
      };
      modalEl.querySelector('#confirm-add-meal-btn')?.addEventListener('click', confirm);
      input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') confirm();
      });
    },
  });
}

function openMealFoodPickerModal(mealId) {
  const meal = activePlan.meals.find((m) => m.id === mealId);
  if (!meal || !callbacks.openModal) return;

  callbacks.openModal({
    title: `Adicionar em ${meal.name}`,
    bodyHtml: `
      <div class="picker-grams-bar">
        <label for="picker-grams-input">Quantidade (gramas)</label>
        <div style="display:flex;align-items:center;gap:0.35rem;">
          <input type="number" id="picker-grams-input" class="input-field" style="width:88px;" min="1" max="5000" step="1" value="100">
          <span style="font-size:0.84rem;color:var(--text-secondary);">g</span>
        </div>
      </div>
      <div class="picker-search-wrap">
        <label for="meal-picker-search" class="sr-only">Buscar alimento na TACO</label>
        <input type="search" id="meal-picker-search" class="input-field" placeholder="Buscar alimento (ex.: arroz, frango, feijão…)" autocomplete="off">
      </div>
      <div class="picker-list" id="meal-picker-list" role="listbox"></div>
    `,
    footerHtml: `<button type="button" class="btn btn-ghost" data-modal-close>Fechar</button>`,
    onMount: (modalEl) => {
      const searchInput = modalEl.querySelector('#meal-picker-search');
      const gramsInput = modalEl.querySelector('#picker-grams-input');
      const listEl = modalEl.querySelector('#meal-picker-list');

      const renderOptions = (query) => {
        const matches = searchFoods({ query, limit: 25 });
        if (matches.length === 0) {
          listEl.innerHTML = `<div class="picker-empty">Nenhum alimento encontrado na base TACO.</div>`;
          return;
        }
        listEl.innerHTML = matches
          .map(
            (f) => `
            <button type="button" class="picker-option" role="option" data-pick-food="${escapeHtml(f.id)}">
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

        listEl.querySelectorAll('[data-pick-food]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const grams = parseGrams(gramsInput.value);
            if (grams <= 0) {
              showToast('Informe uma quantidade maior que zero.', 'warn');
              gramsInput.focus();
              return;
            }
            const food = getFoodById(btn.dataset.pickFood);
            if (!food) return;
            meal.items.push({ id: generateId('item'), foodId: food.id, grams });
            expandedMeals.add(meal.id);
            scheduleAutoSave({ immediate: true });
            callbacks.closeModal();
            renderPlanEditor();
            showToast(`${food.name} (${grams} g) adicionado em ${meal.name}.`, 'success');
          });
        });
      };

      searchInput.addEventListener('input', () => renderOptions(searchInput.value));
      renderOptions('');
      setTimeout(() => searchInput.focus(), 50);
    },
  });
}

function openEditMealItemModal(mealId, itemId) {
  const meal = activePlan.meals.find((m) => m.id === mealId);
  const item = meal?.items.find((it) => it.id === itemId);
  const food = item ? getFoodById(item.foodId) : null;
  if (!meal || !item || !callbacks.openModal) return;

  callbacks.openModal({
    title: food?.name || 'Editar item',
    small: true,
    bodyHtml: `
      <div class="form-field">
        <label for="edit-item-grams-input">Quantidade em gramas</label>
        <input type="number" id="edit-item-grams-input" class="input-field" min="0" max="5000" step="1" value="${escapeHtml(String(item.grams))}">
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-danger" id="edit-item-remove-btn">Remover</button>
      <button type="button" class="btn btn-primary" id="edit-item-save-btn">Salvar</button>
    `,
    onMount: (modalEl) => {
      modalEl.querySelector('#edit-item-remove-btn')?.addEventListener('click', () => {
        meal.items = meal.items.filter((it) => it.id !== item.id);
        scheduleAutoSave({ immediate: true });
        callbacks.closeModal();
        renderPlanEditor();
      });
      modalEl.querySelector('#edit-item-save-btn')?.addEventListener('click', () => {
        item.grams = parseGrams(modalEl.querySelector('#edit-item-grams-input').value);
        scheduleAutoSave({ immediate: true });
        callbacks.closeModal();
        renderPlanEditor();
      });
    },
  });
}

function confirmAction({ title, message, confirmLabel = 'Confirmar', danger = false, onConfirm }) {
  if (!callbacks.openModal) return;
  callbacks.openModal({
    title,
    small: true,
    bodyHtml: `<p style="font-size:0.9rem;color:var(--text-secondary);">${escapeHtml(message)}</p>`,
    footerHtml: `
      <button type="button" class="btn btn-ghost" data-modal-close>Cancelar</button>
      <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirm-modal-ok">${escapeHtml(confirmLabel)}</button>
    `,
    onMount: (modalEl) => {
      modalEl.querySelector('#confirm-modal-ok')?.addEventListener('click', () => {
        callbacks.closeModal();
        onConfirm();
      });
    },
  });
}
