/**
 * OpenTACOTable — Meal Plans Builder, Dashboard & Saved Plans Manager
 *
 * Persists raw references (person info, meals, foodId, grams) in LocalStorage
 * via storage.js and dynamically recalculates all nutritional totals using
 * nutrition-calculator.js and the official TACO base.
 *
 * Does NOT calculate energy needs (TMB/GET), daily recommendations, or clinical assessments.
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
import {
  capitalize,
  describeCalcStatus,
  escapeHtml,
  formatCalcValueHtml,
  formatDateTimeBR,
  formatNumber,
  formatRawValueHtml,
  generateId,
  parseGrams,
  showToast,
} from './utils.js';

let activePlan = createEmptyPlan();
let hasPersistedActive = false;
let planContainerEl = null;
let savedContainerEl = null;
let openEmptyMeals = new Set();
let personDetailsOpen = false;
let callbacks = {
  onSavedCountChange: null,
  onNavigate: null,
  openModal: null,
  closeModal: null,
};

let autoSaveTimer = null;

export function initMealPlanViews(planEl, savedEl, cbs = {}) {
  planContainerEl = planEl;
  savedContainerEl = savedEl;
  callbacks = { ...callbacks, ...cbs };

  // Load most recently updated plan if any exists; otherwise start with fresh empty template
  const loaded = loadPlans();
  openEmptyMeals = new Set();
  personDetailsOpen = false;
  if (loaded.ok && loaded.plans.length > 0) {
    activePlan = structuredClone(loaded.plans[0]);
    hasPersistedActive = true;
  } else {
    activePlan = createEmptyPlan();
    hasPersistedActive = false;
    if (loaded.error) {
      showToast(loaded.error, 'error', 5000);
    }
  }

  notifySavedCount(loaded.plans.length);
  renderPlanEditor();
  renderSavedPlans();
}

export function getActivePlan() {
  return activePlan;
}

export function addFoodToActivePlan(food) {
  if (!food || !callbacks.openModal) return;

  const mealOptions = activePlan.meals
    .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`)
    .join('');

  callbacks.openModal({
    title: 'Adicionar ao plano alimentar',
    subtitleHtml: `<p style="font-size:0.86rem;color:var(--text-secondary);margin-top:0.25rem;">${escapeHtml(food.name)}</p>`,
    bodyHtml: `
      <div class="person-form-grid" style="grid-template-columns:1fr 1fr;">
        <div class="form-field span-2">
          <label for="quick-add-meal">Refeição</label>
          <select id="quick-add-meal" class="select-field">${mealOptions}</select>
        </div>
        <div class="form-field span-2">
          <label for="quick-add-grams">Quantidade (em gramas)</label>
          <input type="number" id="quick-add-grams" class="input-field" min="1" max="5000" step="1" value="100">
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-ghost" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="confirm-quick-add-btn">Adicionar</button>
    `,
    onMount: (modalEl) => {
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
        openEmptyMeals.delete(meal.id);
        scheduleAutoSave({ immediate: true });
        renderPlanEditor();
        callbacks.closeModal();
        showToast(`${food.name} (${grams} g) adicionado em ${meal.name}.`, 'success');
        if (callbacks.onNavigate) callbacks.onNavigate('plan');
      });
    },
  });
}

function notifySavedCount(count) {
  if (typeof callbacks.onSavedCountChange === 'function') {
    callbacks.onSavedCountChange(count);
  }
}

function setAutoSaveLabel(text, isError = false) {
  const el = planContainerEl?.querySelector('#autosave-status');
  if (!el) return;
  el.textContent = text;
  el.style.color = isError ? 'var(--status-error-text)' : '';
}

function getAutoSaveLabel() {
  if (!hasPersistedActive) {
    return 'As alterações são salvas automaticamente neste navegador';
  }
  const hasName = Boolean((activePlan.person?.name || '').trim());
  return hasName
    ? 'Salvo automaticamente no navegador'
    : 'Rascunho salvo automaticamente no navegador';
}

function persistNow({ silent = false } = {}) {
  const res = upsertPlan(activePlan);
  if (!res.ok) {
    setAutoSaveLabel(res.error || 'Erro ao salvar localmente', true);
    showToast(res.error || 'Falha ao salvar no LocalStorage.', 'error', 5000);
    return false;
  }

  activePlan.createdAt = res.plan.createdAt;
  activePlan.updatedAt = res.plan.updatedAt;
  hasPersistedActive = true;
  notifySavedCount(res.plans.length);
  setAutoSaveLabel(getAutoSaveLabel());
  renderSavedPlans();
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
  clearTimeout(autoSaveTimer);
  autoSaveTimer = null;
  activePlan = createEmptyPlan();
  hasPersistedActive = false;
  openEmptyMeals = new Set();
  personDetailsOpen = false;
  renderPlanEditor();
  if (callbacks.onNavigate) callbacks.onNavigate('plan');
  planContainerEl?.querySelector('#person-name')?.focus();
}

export function renderPlanEditor() {
  if (!planContainerEl) return;

  const p = activePlan.person;
  const calc = calculateMealPlan(activePlan, getFoodById);

  planContainerEl.innerHTML = `
    <div class="page-header">
      <div class="container page-header-inner">
        <div>
          <h1>Meus Planos Alimentares</h1>
          <p>Monte refeições personalizadas usando exclusivamente os alimentos da base oficial TACO. Os cálculos nutricionais são atualizados automaticamente.</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="new-plan-btn">Novo plano</button>
          <button type="button" class="btn btn-secondary btn-sm" id="save-plan-btn">Salvar agora</button>
          <button type="button" class="btn btn-primary btn-sm" id="export-pdf-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="12" y1="18" x2="12" y2="12"></line>
              <polyline points="9 15 12 18 15 15"></polyline>
            </svg>
            Exportar PDF
          </button>
        </div>
      </div>
    </div>

    <div class="container plan-layout">
      <div class="plan-topbar">
        <div class="autosave-indicator">
          <span class="autosave-dot" aria-hidden="true"></span>
          <span id="autosave-status">${escapeHtml(getAutoSaveLabel())}</span>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="goto-saved-btn">Ver planos salvos</button>
      </div>

      <div id="plan-totals-summary" class="plan-summary-bar" aria-label="Totais diários do plano">
        ${buildCompactTotalsHtml(calc)}
      </div>

      <!-- Meals Section -->
      <div class="meals-header">
        <h2>Refeições do plano</h2>
        <button type="button" class="btn btn-secondary btn-sm" id="add-meal-btn">
          + Adicionar refeição
        </button>
      </div>

      <div id="meals-list" style="display:grid;gap:1.1rem;">
        ${activePlan.meals.map((meal, idx) => buildMealCardHtml(meal, idx, activePlan.meals.length, calc.meals[idx])).join('')}
      </div>

      <div class="notice-banner notice-info" style="margin-bottom:0;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
        <span><strong>Privacidade local:</strong> seus planos ficam armazenados apenas no navegador deste dispositivo (LocalStorage). Nenhum dado é enviado a servidores externos. Limpar os dados do navegador pode apagar seus planos — utilize a exportação em PDF para guardar uma cópia.</span>
      </div>

      <!-- Collapsible Person Form -->
      <details class="card plan-person-details" id="plan-person-details"${personDetailsOpen ? ' open' : ''}>
        <summary>
          <span class="person-details-title">Dados da pessoa</span>
          <span class="person-details-hint">Recolhível · nome obrigatório apenas para exportar o PDF</span>
        </summary>
        <div class="card-padded person-details-body">
          <div class="person-form-grid">
            <div class="form-field span-2">
              <label for="person-name">Nome completo <span class="opt">(obrigatório apenas para o PDF)</span></label>
              <input type="text" id="person-name" class="input-field" placeholder="Ex.: Maria Oliveira" value="${escapeHtml(p.name)}">
              <span class="field-error" id="person-name-error" role="alert"></span>
            </div>
            <div class="form-field">
              <label for="person-age">Idade <span class="opt">(opcional)</span></label>
              <input type="number" id="person-age" class="input-field" min="0" max="130" placeholder="Ex.: 32" value="${escapeHtml(String(p.age))}">
            </div>
            <div class="form-field">
              <label for="person-sex">Sexo <span class="opt">(opcional)</span></label>
              <select id="person-sex" class="select-field">
                <option value="" ${!p.sex ? 'selected' : ''}>Não informado</option>
                <option value="Feminino" ${p.sex === 'Feminino' ? 'selected' : ''}>Feminino</option>
                <option value="Masculino" ${p.sex === 'Masculino' ? 'selected' : ''}>Masculino</option>
                <option value="Outro" ${p.sex === 'Outro' ? 'selected' : ''}>Outro</option>
              </select>
            </div>
            <div class="form-field">
              <label for="person-weight">Peso em kg <span class="opt">(opcional)</span></label>
              <input type="number" id="person-weight" class="input-field" min="0" max="500" step="0.1" placeholder="Ex.: 68,5" value="${escapeHtml(String(p.weightKg))}">
            </div>
            <div class="form-field">
              <label for="person-height">Altura em cm <span class="opt">(opcional)</span></label>
              <input type="number" id="person-height" class="input-field" min="0" max="300" step="1" placeholder="Ex.: 170" value="${escapeHtml(String(p.heightCm))}">
            </div>
            <div class="form-field span-2">
              <label for="person-notes">Observações <span class="opt">(opcional)</span></label>
              <input type="text" id="person-notes" class="input-field" placeholder="Anotações gerais sobre o plano" value="${escapeHtml(p.notes)}">
            </div>
          </div>
        </div>
      </details>

      <!-- Dynamic Dashboard Container (updated cleanly without losing input focus) -->
      <div id="plan-dashboard-area">${buildDashboardHtml(calc)}</div>
    </div>
  `;

  bindPlanHeaderEvents();
  bindPersonFormEvents();
  bindMealEvents();
  bindDashboardTableJump();

  const detailsEl = planContainerEl.querySelector('#plan-person-details');
  detailsEl?.addEventListener('toggle', () => {
    personDetailsOpen = detailsEl.open;
  });
}

function updateDashboardOnly() {
  const calc = calculateMealPlan(activePlan, getFoodById);
  const summary = planContainerEl?.querySelector('#plan-totals-summary');
  if (summary) {
    summary.innerHTML = buildCompactTotalsHtml(calc);
  }
  const dash = planContainerEl?.querySelector('#plan-dashboard-area');
  if (dash) {
    dash.innerHTML = buildDashboardHtml(calc);
    bindDashboardTableJump();
  }
  // Also refresh each meal table footer & item calculated values cleanly
  calc.meals.forEach((mealRes, idx) => {
    const mealEl = planContainerEl?.querySelector(`[data-meal-card="${mealRes.meal.id}"]`);
    if (!mealEl) return;
    mealRes.items.forEach((itRes) => {
      const rowEl = mealEl.querySelector(`[data-item-row="${itRes.item.id}"]`);
      if (!rowEl || !itRes.nutrients) return;
      rowEl.querySelector('[data-cell="kcal"]').innerHTML = formatCalcValueHtml(itRes.nutrients.energy_kcal, '', 1);
      rowEl.querySelector('[data-cell="carb"]').innerHTML = formatCalcValueHtml(itRes.nutrients.carbohydrates_g, '', 1);
      rowEl.querySelector('[data-cell="prot"]').innerHTML = formatCalcValueHtml(itRes.nutrients.protein_g, '', 1);
      rowEl.querySelector('[data-cell="lip"]').innerHTML = formatCalcValueHtml(itRes.nutrients.lipids_g, '', 1);
    });
    const tfoot = mealEl.querySelector('tfoot');
    if (tfoot) {
      tfoot.innerHTML = buildMealFooterRowHtml(mealRes.totals, mealRes.totalGrams);
    }
    const kcalBadge = mealEl.querySelector('[data-meal-kcal-badge]');
    if (kcalBadge) {
      kcalBadge.innerHTML = formatCalcValueHtml(mealRes.totals.energy_kcal, 'kcal', 1);
    }
    void idx;
  });
}

function buildCompactTotalsHtml(calc) {
  const t = calc.totals;
  const items = [
    { key: 'energy_kcal', label: 'Calorias', unit: 'kcal', decimals: 1, highlight: true },
    { key: 'carbohydrates_g', label: 'Carb.', unit: 'g', decimals: 1 },
    { key: 'protein_g', label: 'Prot.', unit: 'g', decimals: 1 },
    { key: 'lipids_g', label: 'Lip.', unit: 'g', decimals: 1 },
    { key: 'fiber_g', label: 'Fibras', unit: 'g', decimals: 1 },
  ];

  return `
    <div class="plan-summary-inner">
      <span class="plan-summary-caption">Total do dia</span>
      <div class="plan-summary-items">
        ${items
          .map(
            (item) => `
            <div class="plan-summary-item${item.highlight ? ' highlight' : ''}">
              <span class="lbl">${escapeHtml(item.label)}</span>
              <span class="val">${formatCalcValueHtml(t[item.key], item.unit, item.decimals)}</span>
            </div>
          `
          )
          .join('')}
      </div>
    </div>
  `;
}

function buildDashboardHtml(calc) {
  if (calc.totalItems === 0) return '';
  const t = calc.totals;

  return `
    <div class="plan-dashboard">
      <h2 class="section-title">Resumo nutricional</h2>
      <div class="charts-grid">
        <div class="card card-padded chart-card">
          <h3>Distribuição de Macronutrientes</h3>
          <p class="chart-subtitle">Proporção energética estimada (4 / 4 / 9 kcal por g)</p>
          ${buildMacroDonutHtml(calc.macroDistribution)}
        </div>

        <div class="card card-padded chart-card">
          <h3>Participação das Refeições</h3>
          <p class="chart-subtitle">Contribuição de cada refeição no total diário de calorias</p>
          ${buildMealSharesHtml(calc.mealCalorieShares)}
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Refeição</th>
              <th class="num">Calorias</th>
              <th class="num">Carboidratos</th>
              <th class="num">Proteínas</th>
              <th class="num">Lipídios</th>
              <th class="num">Fibras</th>
            </tr>
          </thead>
          <tbody>
            ${calc.meals
              .map(
                (m) => `
                <tr>
                  <td>
                    <button type="button" class="table-food-name" data-jump-meal="${escapeHtml(m.meal.id)}">
                      ${escapeHtml(m.meal.name)}
                    </button>
                    <span class="table-food-sub">${m.items.length} ${m.items.length === 1 ? 'item' : 'itens'} · ${formatNumber(m.totalGrams, 0)} g</span>
                  </td>
                  <td class="num">${formatCalcValueHtml(m.totals.energy_kcal, 'kcal', 1)}</td>
                  <td class="num">${formatCalcValueHtml(m.totals.carbohydrates_g, 'g', 1)}</td>
                  <td class="num">${formatCalcValueHtml(m.totals.protein_g, 'g', 1)}</td>
                  <td class="num">${formatCalcValueHtml(m.totals.lipids_g, 'g', 1)}</td>
                  <td class="num">${formatCalcValueHtml(m.totals.fiber_g, 'g', 1)}</td>
                </tr>
              `
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td>Total diário</td>
              <td class="num">${formatCalcValueHtml(t.energy_kcal, 'kcal', 1)}</td>
              <td class="num">${formatCalcValueHtml(t.carbohydrates_g, 'g', 1)}</td>
              <td class="num">${formatCalcValueHtml(t.protein_g, 'g', 1)}</td>
              <td class="num">${formatCalcValueHtml(t.lipids_g, 'g', 1)}</td>
              <td class="num">${formatCalcValueHtml(t.fiber_g, 'g', 1)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;
}

function buildMacroDonutHtml(dist) {
  if (!dist.available) {
    const msg =
      dist.reason === 'empty'
        ? 'Adicione alimentos às refeições para visualizar a distribuição dos macronutrientes.'
        : dist.reason === 'incomplete'
          ? 'Percentuais não exibidos: há alimentos com dados ausentes, traços (Tr) ou em reavaliação (*) que comprometem a exatidão da distribuição.'
          : 'Não há calorias suficientes de macronutrientes para calcular percentuais.';
    return `<div class="${dist.reason === 'incomplete' ? 'chart-incomplete-msg' : 'meal-empty-row'}">${escapeHtml(msg)}</div>`;
  }

  const colors = {
    carbohydrates_g: 'var(--macro-carb)',
    protein_g: 'var(--macro-protein)',
    lipids_g: 'var(--macro-lipid)',
  };

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const circles = dist.items
    .map((item) => {
      const segment = (item.pctKcal / 100) * circumference;
      const circle = `<circle cx="85" cy="85" r="${radius}" fill="none" stroke="${colors[item.key]}" stroke-width="24" stroke-dasharray="${segment.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 85 85)"><title>${escapeHtml(item.label)}: ${formatNumber(item.pctKcal, 1)}% (${formatNumber(item.grams, 1)} g)</title></circle>`;
      offset += segment;
      return circle;
    })
    .join('');

  const legend = dist.items
    .map(
      (item) => `
      <div class="donut-legend-item">
        <span class="donut-legend-left">
          <span class="legend-swatch" style="background:${colors[item.key]};"></span>
          <span>${escapeHtml(item.label)}</span>
        </span>
        <span class="donut-legend-val">${formatNumber(item.pctKcal, 1)}%</span>
      </div>
    `
    )
    .join('');

  return `
    <div class="donut-wrap">
      <svg viewBox="0 0 170 170" class="donut-svg" role="img" aria-label="Gráfico de distribuição de macronutrientes">
        <circle cx="85" cy="85" r="${radius}" fill="none" stroke="var(--bg-muted)" stroke-width="24"></circle>
        ${circles}
        <text x="85" y="81" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="var(--text-secondary)">Macros</text>
        <text x="85" y="99" text-anchor="middle" font-family="Inter, sans-serif" font-size="14" font-weight="700" fill="var(--text-primary)">${formatNumber(dist.totalMacroKcal, 0)} kcal</text>
      </svg>
      <div class="donut-legend">${legend}</div>
    </div>
  `;
}

function buildMealSharesHtml(shares) {
  if (!shares.available) {
    const msg =
      shares.reason === 'empty'
        ? 'Adicione alimentos às refeições para ver a participação calórica de cada uma.'
        : 'Percentuais não exibidos: existem alimentos sem valor calórico exato disponível na TACO.';
    return `<div class="${shares.reason === 'incomplete' ? 'chart-incomplete-msg' : 'meal-empty-row'}">${escapeHtml(msg)}</div>`;
  }

  return `
    <div class="meal-share-list">
      ${shares.items
        .map(
          (item) => `
          <div class="meal-share-row">
            <span class="meal-share-name" title="${escapeHtml(item.mealName)}">${escapeHtml(item.mealName)}</span>
            <div class="bar-track" aria-hidden="true">
              <div class="bar-fill bar-fill-a" style="width:${Math.min(100, item.pct).toFixed(1)}%"></div>
            </div>
            <span class="meal-share-val">${formatNumber(item.kcal, 0)} kcal (${formatNumber(item.pct, 0)}%)</span>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

function buildMealFooterRowHtml(totals, totalGrams) {
  return `
    <tr>
      <td>Total da refeição</td>
      <td class="num">${formatNumber(totalGrams, 0)} g</td>
      <td class="num">${formatCalcValueHtml(totals.energy_kcal, '', 1)}</td>
      <td class="num">${formatCalcValueHtml(totals.carbohydrates_g, '', 1)}</td>
      <td class="num">${formatCalcValueHtml(totals.protein_g, '', 1)}</td>
      <td class="num">${formatCalcValueHtml(totals.lipids_g, '', 1)}</td>
      <td></td>
    </tr>
  `;
}

function buildMealCardHtml(meal, mealIndex, totalMeals, mealRes) {
  const rowsHtml =
    mealRes.items.length === 0
      ? `<div class="meal-empty-row">Esta refeição ainda não tem alimentos. Preencha o formulário abaixo para adicionar o primeiro.</div>`
      : `
        <div class="meal-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Alimento</th>
                <th class="num">Qtd. (g)</th>
                <th class="num">kcal</th>
                <th class="num">Carb. (g)</th>
                <th class="num">Prot. (g)</th>
                <th class="num">Lip. (g)</th>
                <th class="num">Ações</th>
              </tr>
            </thead>
            <tbody>
              ${mealRes.items
                .map((itRes, itemIdx) => {
                  const it = itRes.item;
                  const f = itRes.food;
                  const n = itRes.nutrients;
                  return `
                    <tr data-item-row="${escapeHtml(it.id)}">
                      <td>
                        <span style="font-weight:600;color:var(--text-primary);">${f ? escapeHtml(f.name) : 'Alimento não encontrado na base'}</span>
                        ${f ? `<span class="table-food-sub">${escapeHtml(f.category)}${f.preparation ? ` · ${escapeHtml(capitalize(f.preparation))}` : ''}</span>` : ''}
                      </td>
                      <td class="num">
                        <label for="grams-${escapeHtml(it.id)}" class="sr-only">Quantidade em gramas</label>
                        <input
                          type="number"
                          id="grams-${escapeHtml(it.id)}"
                          class="input-field grams-input"
                          min="0"
                          max="5000"
                          step="1"
                          value="${escapeHtml(String(it.grams))}"
                          data-item-grams="${escapeHtml(it.id)}"
                          data-meal-id="${escapeHtml(meal.id)}"
                        >
                      </td>
                      <td class="num" data-cell="kcal">${n ? formatCalcValueHtml(n.energy_kcal, '', 1) : 'Indisp.'}</td>
                      <td class="num" data-cell="carb">${n ? formatCalcValueHtml(n.carbohydrates_g, '', 1) : 'Indisp.'}</td>
                      <td class="num" data-cell="prot">${n ? formatCalcValueHtml(n.protein_g, '', 1) : 'Indisp.'}</td>
                      <td class="num" data-cell="lip">${n ? formatCalcValueHtml(n.lipids_g, '', 1) : 'Indisp.'}</td>
                      <td class="num">
                        <div class="item-actions-cell">
                          <button type="button" class="btn btn-ghost btn-icon" data-move-item="up" data-meal-id="${escapeHtml(meal.id)}" data-item-id="${escapeHtml(it.id)}" title="Mover para cima" aria-label="Mover alimento para cima" ${itemIdx === 0 ? 'disabled' : ''}>↑</button>
                          <button type="button" class="btn btn-ghost btn-icon" data-move-item="down" data-meal-id="${escapeHtml(meal.id)}" data-item-id="${escapeHtml(it.id)}" title="Mover para baixo" aria-label="Mover alimento para baixo" ${itemIdx === mealRes.items.length - 1 ? 'disabled' : ''}>↓</button>
                          <button type="button" class="btn btn-ghost btn-icon" data-remove-item="${escapeHtml(it.id)}" data-meal-id="${escapeHtml(meal.id)}" title="Remover alimento" aria-label="Remover alimento">✕</button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
            <tfoot>${buildMealFooterRowHtml(mealRes.totals, mealRes.totalGrams)}</tfoot>
          </table>
        </div>
      `;

  const isEmpty = mealRes.items.length === 0;
  const isOpen = !isEmpty || openEmptyMeals.has(meal.id);

  return `
    <article class="meal-card${isEmpty && !isOpen ? ' is-collapsed' : ''}" id="meal-${escapeHtml(meal.id)}" data-meal-card="${escapeHtml(meal.id)}">
      <div class="meal-card-header">
        <div class="meal-title-wrap">
          <label for="meal-name-${escapeHtml(meal.id)}" class="sr-only">Nome da refeição</label>
          <input type="text" id="meal-name-${escapeHtml(meal.id)}" class="meal-name-input" value="${escapeHtml(meal.name)}" data-meal-rename="${escapeHtml(meal.id)}">
          <span class="badge badge-category tabular-nums" data-meal-kcal-badge>${formatCalcValueHtml(mealRes.totals.energy_kcal, 'kcal', 1)}</span>
        </div>
        <div class="meal-header-actions">
          ${
            isEmpty
              ? `<button type="button" class="btn btn-secondary btn-sm" data-toggle-meal="${escapeHtml(meal.id)}" aria-expanded="${isOpen}" aria-controls="meal-content-${escapeHtml(meal.id)}">${isOpen ? 'Recolher' : 'Abrir'}</button>`
              : ''
          }
          <button type="button" class="btn btn-ghost btn-icon" data-move-meal="up" data-meal-id="${escapeHtml(meal.id)}" title="Mover refeição para cima" aria-label="Mover refeição para cima" ${mealIndex === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn btn-ghost btn-icon" data-move-meal="down" data-meal-id="${escapeHtml(meal.id)}" title="Mover refeição para baixo" aria-label="Mover refeição para baixo" ${mealIndex === totalMeals - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn btn-ghost btn-sm" data-remove-meal="${escapeHtml(meal.id)}" title="Remover refeição">Remover</button>
        </div>
      </div>

      ${
        isOpen
          ? `
        <div class="meal-content" id="meal-content-${escapeHtml(meal.id)}">
          <div class="meal-body">${rowsHtml}</div>

          <div class="meal-add-panel" data-meal-picker="${escapeHtml(meal.id)}">
            <div class="meal-add-panel-head">
              <h3 class="meal-add-title">Adicionar alimento</h3>
              <p class="meal-add-subtitle">Siga os passos: busque na TACO, selecione o alimento, informe a quantidade em gramas e clique em adicionar.</p>
            </div>
            <div class="meal-add-form">
              <div class="form-field meal-add-food-field">
                <label for="meal-search-${escapeHtml(meal.id)}">
                  <span class="step-badge" aria-hidden="true">1</span>
                  Buscar e selecionar alimento
                </label>
                <div class="food-picker">
                  <input
                    type="search"
                    id="meal-search-${escapeHtml(meal.id)}"
                    class="input-field food-picker-input"
                    placeholder="Ex.: arroz, feijão, banana…"
                    autocomplete="off"
                    aria-autocomplete="list"
                    aria-expanded="false"
                    aria-controls="meal-dropdown-${escapeHtml(meal.id)}"
                  >
                  <div class="food-picker-dropdown hidden" id="meal-dropdown-${escapeHtml(meal.id)}" role="listbox" aria-label="Alimentos encontrados na TACO"></div>
                </div>
              </div>
              <div class="form-field meal-add-grams-field">
                <label for="meal-add-grams-${escapeHtml(meal.id)}">
                  <span class="step-badge" aria-hidden="true">2</span>
                  Quantidade em gramas
                </label>
                <div class="grams-input-wrap">
                  <input type="number" id="meal-add-grams-${escapeHtml(meal.id)}" class="input-field meal-add-grams-input" min="1" max="5000" step="1" value="100" inputmode="decimal">
                  <span class="grams-suffix" aria-hidden="true">g</span>
                </div>
              </div>
              <div class="meal-add-submit-field">
                <button type="button" class="btn btn-primary meal-add-submit-btn" data-add-selected-food disabled>
                  <span class="step-badge" aria-hidden="true">3</span>
                  Adicionar à refeição
                </button>
              </div>
            </div>
            <div class="meal-selected-food hidden" data-selected-food-preview aria-live="polite">
              <span class="selected-food-check" aria-hidden="true">✓</span>
              <div class="selected-food-info">
                <span class="selected-food-kicker">Alimento selecionado</span>
                <strong data-selected-food-name></strong>
                <span class="table-food-sub" data-selected-food-meta></span>
              </div>
              <div class="selected-food-side">
                <span class="selected-food-kcal" data-selected-food-kcal></span>
                <button type="button" class="btn btn-ghost btn-sm" data-clear-selected-food>Alterar</button>
              </div>
            </div>
            <p class="meal-add-help" data-picker-hint aria-live="polite">Digite parte do nome do alimento e escolha uma opção na lista.</p>
          </div>
        </div>
      `
          : ''
      }
    </article>
  `;
}

function bindPlanHeaderEvents() {
  planContainerEl.querySelector('#new-plan-btn')?.addEventListener('click', () => {
    startNewPlan();
    showToast('Novo plano em branco iniciado.', 'info');
  });

  planContainerEl.querySelector('#save-plan-btn')?.addEventListener('click', () => {
    persistNow({ silent: false });
  });

  planContainerEl.querySelector('#goto-saved-btn')?.addEventListener('click', () => {
    if (callbacks.onNavigate) callbacks.onNavigate('saved');
  });

  planContainerEl.querySelector('#export-pdf-btn')?.addEventListener('click', () => {
    if (!(activePlan.person?.name || '').trim()) {
      personDetailsOpen = true;
      const detailsEl = planContainerEl.querySelector('#plan-person-details');
      if (detailsEl) detailsEl.open = true;
      const errEl = planContainerEl.querySelector('#person-name-error');
      if (errEl) errEl.textContent = 'Informe o nome completo antes de exportar o PDF.';
      planContainerEl.querySelector('#person-name')?.focus();
      showToast('Preencha o nome completo antes de gerar o PDF.', 'warn');
      return;
    }
    const result = exportPlanToPdf(activePlan, getFoodById);
    if (result.ok) {
      showToast('PDF do plano alimentar gerado com sucesso!', 'success');
    } else {
      showToast(result.error, 'error', 5000);
    }
  });

  planContainerEl.querySelector('#add-meal-btn')?.addEventListener('click', () => {
    const newMeal = {
      id: generateId('meal'),
      name: `Nova refeição ${activePlan.meals.length + 1}`,
      items: [],
    };
    activePlan.meals.push(newMeal);
    openEmptyMeals.add(newMeal.id);
    scheduleAutoSave({ immediate: true });
    renderPlanEditor();
    const input = planContainerEl.querySelector(`#meal-name-${newMeal.id}`);
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
      input.select();
    }
  });
}

function bindPersonFormEvents() {
  const bind = (selector, field) => {
    const el = planContainerEl.querySelector(selector);
    if (!el) return;
    el.addEventListener('input', () => {
      activePlan.person[field] = el.value;
      if (field === 'name' && el.value.trim()) {
        const errEl = planContainerEl.querySelector('#person-name-error');
        if (errEl) errEl.textContent = '';
      }
      scheduleAutoSave();
    });
  };
  bind('#person-name', 'name');
  bind('#person-age', 'age');
  bind('#person-sex', 'sex');
  bind('#person-weight', 'weightKg');
  bind('#person-height', 'heightCm');
  bind('#person-notes', 'notes');
}

function bindDashboardTableJump() {
  planContainerEl.querySelectorAll('[data-jump-meal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = planContainerEl.querySelector(`#meal-${btn.dataset.jumpMeal}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

function bindMealEvents() {
  // Open/collapse empty meals
  planContainerEl.querySelectorAll('[data-toggle-meal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mealId = btn.dataset.toggleMeal;
      if (openEmptyMeals.has(mealId)) {
        openEmptyMeals.delete(mealId);
      } else {
        openEmptyMeals.add(mealId);
      }
      renderPlanEditor();
      if (openEmptyMeals.has(mealId)) {
        planContainerEl.querySelector(`#meal-search-${mealId}`)?.focus();
      }
    });
  });

  // Rename meal inline
  planContainerEl.querySelectorAll('[data-meal-rename]').forEach((input) => {
    input.addEventListener('change', () => {
      const meal = activePlan.meals.find((m) => m.id === input.dataset.mealRename);
      if (!meal) return;
      meal.name = input.value.trim() || 'Refeição';
      input.value = meal.name;
      scheduleAutoSave({ immediate: true });
      updateDashboardOnly();
    });
  });

  // Move meal up/down
  planContainerEl.querySelectorAll('[data-move-meal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.mealId;
      const idx = activePlan.meals.findIndex((m) => m.id === id);
      if (idx < 0) return;
      const targetIdx = btn.dataset.moveMeal === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= activePlan.meals.length) return;
      const [moved] = activePlan.meals.splice(idx, 1);
      activePlan.meals.splice(targetIdx, 0, moved);
      scheduleAutoSave({ immediate: true });
      renderPlanEditor();
    });
  });

  // Remove meal (confirmation modal)
  planContainerEl.querySelectorAll('[data-remove-meal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const meal = activePlan.meals.find((m) => m.id === btn.dataset.removeMeal);
      if (!meal) return;
      confirmAction({
        title: 'Remover refeição?',
        message: `A refeição "${meal.name}" e todos os ${meal.items.length} alimento(s) dentro dela serão removidos deste plano.`,
        confirmLabel: 'Remover refeição',
        danger: true,
        onConfirm: () => {
          activePlan.meals = activePlan.meals.filter((m) => m.id !== meal.id);
          openEmptyMeals.delete(meal.id);
          scheduleAutoSave({ immediate: true });
          renderPlanEditor();
          showToast(`Refeição "${meal.name}" removida.`, 'info');
        },
      });
    });
  });

  // Edit food grams inline (live recalculation without re-rendering input!)
  planContainerEl.querySelectorAll('[data-item-grams]').forEach((input) => {
    input.addEventListener('input', () => {
      const meal = activePlan.meals.find((m) => m.id === input.dataset.mealId);
      const item = meal?.items.find((it) => it.id === input.dataset.itemGrams);
      if (!item) return;
      item.grams = parseGrams(input.value);
      updateDashboardOnly();
      scheduleAutoSave();
    });
    input.addEventListener('change', () => {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
      persistNow({ silent: true });
    });
  });

  // Reorder food items
  planContainerEl.querySelectorAll('[data-move-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const meal = activePlan.meals.find((m) => m.id === btn.dataset.mealId);
      if (!meal) return;
      const idx = meal.items.findIndex((it) => it.id === btn.dataset.itemId);
      if (idx < 0) return;
      const targetIdx = btn.dataset.moveItem === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= meal.items.length) return;
      const [moved] = meal.items.splice(idx, 1);
      meal.items.splice(targetIdx, 0, moved);
      scheduleAutoSave({ immediate: true });
      renderPlanEditor();
    });
  });

  // Remove food item
  planContainerEl.querySelectorAll('[data-remove-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const meal = activePlan.meals.find((m) => m.id === btn.dataset.mealId);
      if (!meal) return;
      meal.items = meal.items.filter((it) => it.id !== btn.dataset.removeItem);
      if (meal.items.length === 0) openEmptyMeals.delete(meal.id);
      scheduleAutoSave({ immediate: true });
      renderPlanEditor();
    });
  });

  // Meal food picker: guided form (search -> select food -> grams -> add)
  planContainerEl.querySelectorAll('[data-meal-picker]').forEach((picker) => {
    const mealId = picker.dataset.mealPicker;
    const input = picker.querySelector('.food-picker-input');
    const dropdown = picker.querySelector('.food-picker-dropdown');
    const gramsInput = picker.querySelector('.meal-add-grams-input');
    const addBtn = picker.querySelector('[data-add-selected-food]');
    const preview = picker.querySelector('[data-selected-food-preview]');
    const nameEl = picker.querySelector('[data-selected-food-name]');
    const metaEl = picker.querySelector('[data-selected-food-meta]');
    const kcalEl = picker.querySelector('[data-selected-food-kcal]');
    const hintEl = picker.querySelector('[data-picker-hint]');
    const clearBtn = picker.querySelector('[data-clear-selected-food]');
    let selectedFoodId = null;

    const openDropdown = () => {
      dropdown.classList.remove('hidden');
      input.setAttribute('aria-expanded', 'true');
    };

    const closeDropdown = () => {
      dropdown.classList.add('hidden');
      input.setAttribute('aria-expanded', 'false');
    };

    const updateSelectedUi = () => {
      const food = selectedFoodId ? getFoodById(selectedFoodId) : null;
      addBtn.disabled = !food;

      if (food) {
        nameEl.textContent = food.name;
        metaEl.textContent = `${food.category}${food.preparation ? ` · ${capitalize(food.preparation)}` : ''} · TACO #${food.taco_id}`;
        kcalEl.innerHTML = `${formatRawValueHtml(food.nutrients.energy_kcal, 'kcal', 1)} <span>por 100 g</span>`;
        preview.classList.remove('hidden');
        hintEl.textContent = 'Alimento selecionado. Confira a quantidade e clique em “Adicionar à refeição”.';
      } else {
        preview.classList.add('hidden');
        hintEl.textContent = 'Digite parte do nome do alimento e escolha uma opção na lista.';
      }
    };

    const selectFood = (foodId) => {
      const food = getFoodById(foodId);
      if (!food) return;
      selectedFoodId = foodId;
      input.value = food.name;
      closeDropdown();
      updateSelectedUi();
      gramsInput.focus();
      gramsInput.select?.();
    };

    const renderOptions = (query) => {
      const matches = searchFoods({ query, limit: 15 });
      if (matches.length === 0) {
        dropdown.innerHTML = `<div class="picker-empty">Nenhum alimento encontrado na TACO. Tente outro termo.</div>`;
      } else {
        dropdown.innerHTML = matches
          .map(
            (f) => `
            <button type="button" class="food-picker-option" role="option" data-pick-food="${escapeHtml(f.id)}">
              <span>
                <span class="picker-opt-name">${escapeHtml(f.name)}</span>
                <span class="picker-opt-meta">${escapeHtml(f.category)}${f.preparation ? ` · ${escapeHtml(capitalize(f.preparation))}` : ''}</span>
              </span>
              <span class="picker-opt-kcal">${formatRawValueHtml(f.nutrients.energy_kcal, 'kcal', 1)}</span>
            </button>
          `
          )
          .join('');

        dropdown.querySelectorAll('[data-pick-food]').forEach((opt) => {
          opt.addEventListener('click', () => selectFood(opt.dataset.pickFood));
        });
      }
      openDropdown();
    };

    input.addEventListener('focus', () => renderOptions(input.value));
    input.addEventListener('input', () => {
      if (selectedFoodId) {
        selectedFoodId = null;
        updateSelectedUi();
      }
      renderOptions(input.value);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDropdown();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!dropdown.classList.contains('hidden')) {
          dropdown.querySelector('[data-pick-food]')?.click();
        }
      }
    });

    clearBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      selectedFoodId = null;
      input.value = '';
      updateSelectedUi();
      input.focus();
      renderOptions('');
    });

    gramsInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !addBtn.disabled) {
        e.preventDefault();
        addBtn.click();
      }
    });

    addBtn.addEventListener('click', () => {
      closeDropdown();
      if (!selectedFoodId) {
        showToast('Selecione um alimento na lista antes de adicionar.', 'warn');
        input.focus();
        return;
      }
      const grams = parseGrams(gramsInput.value);
      if (!(grams > 0)) {
        showToast('Informe uma quantidade em gramas maior que zero.', 'warn');
        gramsInput.focus();
        return;
      }
      const meal = activePlan.meals.find((m) => m.id === mealId);
      if (!meal) return;
      const food = getFoodById(selectedFoodId);
      meal.items.push({
        id: generateId('item'),
        foodId: selectedFoodId,
        grams,
      });
      openEmptyMeals.delete(mealId);
      scheduleAutoSave({ immediate: true });
      renderPlanEditor();
      if (food) showToast(`${food.name} (${grams} g) adicionado em ${meal.name}.`, 'success');
    });
  });
}

// Close open meal picker dropdowns when clicking outside the search field
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-meal-picker] .food-picker')) return;
  planContainerEl?.querySelectorAll('[data-meal-picker] .food-picker-dropdown').forEach((d) => {
    if (d.classList.contains('hidden')) return;
    d.classList.add('hidden');
    d.closest('[data-meal-picker]')?.querySelector('.food-picker-input')?.setAttribute('aria-expanded', 'false');
  });
});

/* ---------------- Saved Plans View ---------------- */

export function renderSavedPlans() {
  if (!savedContainerEl) return;

  const loaded = loadPlans();
  notifySavedCount(loaded.plans.length);

  const cardsHtml =
    loaded.plans.length === 0
      ? `
      <div class="empty-state">
        <div class="empty-state-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
        </div>
        <h3>Nenhum plano salvo ainda</h3>
        <p>Crie um plano alimentar, informe o nome da pessoa e adicione refeições. Ele será salvo automaticamente no seu navegador.</p>
        <button type="button" class="btn btn-primary" id="saved-create-btn">Criar primeiro plano</button>
      </div>
    `
      : `
      <div class="saved-plans-grid">
        ${loaded.plans
          .map((plan) => {
            const calc = calculateMealPlan(plan, getFoodById);
            const t = calc.totals;
            return `
              <article class="card plan-card">
                <div class="plan-card-head">
                  <div>
                    <h2 class="plan-card-name">${escapeHtml(plan.person.name || 'Rascunho sem nome')}</h2>
                    <p class="plan-card-meta">Atualizado em ${escapeHtml(formatDateTimeBR(plan.updatedAt))}</p>
                    <p class="plan-card-meta">${plan.meals.length} ${plan.meals.length === 1 ? 'refeição' : 'refeições'} · ${calc.totalItems} ${calc.totalItems === 1 ? 'alimento' : 'alimentos'}</p>
                  </div>
                  ${activePlan.id === plan.id && hasPersistedActive ? `<span class="badge badge-category">Aberto</span>` : ''}
                </div>

                <div class="plan-card-stats">
                  <div class="macro-mini">
                    <span class="macro-mini-label">kcal</span>
                    <span class="macro-mini-val kcal">${formatCalcValueHtml(t.energy_kcal, '', 0)}</span>
                  </div>
                  <div class="macro-mini">
                    <span class="macro-mini-label">Carb.</span>
                    <span class="macro-mini-val">${formatCalcValueHtml(t.carbohydrates_g, 'g', 1)}</span>
                  </div>
                  <div class="macro-mini">
                    <span class="macro-mini-label">Prot.</span>
                    <span class="macro-mini-val">${formatCalcValueHtml(t.protein_g, 'g', 1)}</span>
                  </div>
                  <div class="macro-mini">
                    <span class="macro-mini-label">Lip.</span>
                    <span class="macro-mini-val">${formatCalcValueHtml(t.lipids_g, 'g', 1)}</span>
                  </div>
                </div>

                <div class="plan-card-actions">
                  <button type="button" class="btn btn-primary btn-sm" data-open-plan="${escapeHtml(plan.id)}">Abrir</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-duplicate-plan="${escapeHtml(plan.id)}">Duplicar</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-pdf-plan="${escapeHtml(plan.id)}">PDF</button>
                  <button type="button" class="btn btn-danger btn-sm" data-delete-plan="${escapeHtml(plan.id)}">Excluir</button>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;

  savedContainerEl.innerHTML = `
    <div class="page-header">
      <div class="container page-header-inner">
        <div>
          <h1>Planos Salvos</h1>
          <p>Gerencie os planos alimentares armazenados localmente neste navegador. Os totais exibidos são sempre recalculados a partir da base TACO.</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" id="saved-new-plan-btn">+ Novo plano</button>
        </div>
      </div>
    </div>

    <div class="container">
      ${loaded.error ? `<div class="notice-banner notice-warn">${escapeHtml(loaded.error)}</div>` : ''}
      <div class="notice-banner notice-info">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>Os dados são salvos apenas no LocalStorage deste navegador, sem sincronização entre dispositivos. Limpar o cache/dados do site apaga os planos salvos.</span>
      </div>
      ${cardsHtml}
    </div>
  `;

  savedContainerEl.querySelector('#saved-new-plan-btn')?.addEventListener('click', startNewPlan);
  savedContainerEl.querySelector('#saved-create-btn')?.addEventListener('click', startNewPlan);

  savedContainerEl.querySelectorAll('[data-open-plan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = loaded.plans.find((p) => p.id === btn.dataset.openPlan);
      if (!target) return;
      activePlan = structuredClone(target);
      hasPersistedActive = true;
      openEmptyMeals = new Set();
      personDetailsOpen = false;
      renderPlanEditor();
      renderSavedPlans();
      if (callbacks.onNavigate) callbacks.onNavigate('plan');
    });
  });

  savedContainerEl.querySelectorAll('[data-duplicate-plan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = duplicatePlanById(btn.dataset.duplicatePlan);
      if (res.ok) {
        notifySavedCount(res.plans.length);
        renderSavedPlans();
        showToast('Plano duplicado com sucesso.', 'success');
      } else {
        showToast(res.error || 'Erro ao duplicar plano.', 'error');
      }
    });
  });

  savedContainerEl.querySelectorAll('[data-pdf-plan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = loaded.plans.find((p) => p.id === btn.dataset.pdfPlan);
      if (!target) return;
      if (!(target.person?.name || '').trim()) {
        showToast('Informe o nome completo no plano antes de exportar o PDF.', 'warn');
        return;
      }
      const res = exportPlanToPdf(target, getFoodById);
      if (res.ok) showToast('PDF gerado com sucesso!', 'success');
      else showToast(res.error, 'error', 5000);
    });
  });

  savedContainerEl.querySelectorAll('[data-delete-plan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = loaded.plans.find((p) => p.id === btn.dataset.deletePlan);
      if (!target) return;
      confirmAction({
        title: 'Excluir plano alimentar?',
        message: `Tem certeza de que deseja excluir permanentemente o plano de "${target.person.name || 'Sem nome'}"? Esta ação não pode ser desfeita.`,
        confirmLabel: 'Excluir plano',
        danger: true,
        onConfirm: () => {
          const res = deletePlanById(target.id);
          if (!res.ok) {
            showToast(res.error || 'Erro ao excluir plano.', 'error');
            return;
          }
          if (activePlan.id === target.id) {
            activePlan = res.plans.length > 0 ? structuredClone(res.plans[0]) : createEmptyPlan();
            hasPersistedActive = res.plans.length > 0;
            openEmptyMeals = new Set();
            personDetailsOpen = false;
            renderPlanEditor();
          }
          notifySavedCount(res.plans.length);
          renderSavedPlans();
          showToast('Plano excluído.', 'info');
        },
      });
    });
  });
}

function confirmAction({ title, message, confirmLabel = 'Confirmar', danger = false, onConfirm }) {
  if (!callbacks.openModal) return;
  callbacks.openModal({
    title,
    small: true,
    bodyHtml: `<p style="font-size:0.92rem;color:var(--text-secondary);">${escapeHtml(message)}</p>`,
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


