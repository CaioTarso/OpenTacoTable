/**
 * OpenTACOTable — Application Entry Point & Navigation Controller
 */

import { getMetadata, loadDatabase } from './database.js';
import { focusSearchInput, initSearchView } from './search.js';
import { initComparisonView, setComparisonFood } from './comparison.js';
import {
  addFoodToActivePlan,
  initMealPlanViews,
  renderPlanEditor,
  renderSavedPlans,
} from './meal-plan.js';
import { initTour, startTour } from './tour.js';
import { escapeHtml, showToast } from './utils.js';

const VIEWS = {
  search: { id: 'view-search', hash: '#pesquisar' },
  compare: { id: 'view-compare', hash: '#comparar' },
  plan: { id: 'view-plan', hash: '#planos' },
  saved: { id: 'view-saved', hash: '#salvos' },
};

let currentView = 'search';
let lastFocusedBeforeModal = null;

async function bootstrap() {
  const loadingEl = document.getElementById('app-loading');
  const navBtn = document.getElementById('mobile-menu-btn');
  const navEl = document.getElementById('main-nav');

  // Mobile menu toggle
  navBtn?.addEventListener('click', () => {
    const isOpen = navEl.classList.toggle('open');
    navBtn.setAttribute('aria-expanded', String(isOpen));
  });

  // Navigation buttons
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = btn.dataset.nav;
      if (target && VIEWS[target]) {
        navigateTo(target);
        navEl?.classList.remove('open');
        navBtn?.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // About TACO button
  document.getElementById('open-about-btn')?.addEventListener('click', openAboutModal);

  // Guided tour button
  document.getElementById('start-tour-btn')?.addEventListener('click', () => {
    if (loadingEl && !loadingEl.classList.contains('hidden')) return;
    startTour();
  });

  // Hash navigation support
  window.addEventListener('hashchange', () => {
    const target = viewFromHash(window.location.hash);
    if (target && target !== currentView) {
      navigateTo(target, { updateHash: false });
    }
  });

  try {
    await loadDatabase();

    const searchContainer = document.getElementById('view-search');
    const compareContainer = document.getElementById('view-compare');
    const planContainer = document.getElementById('view-plan');
    const savedContainer = document.getElementById('view-saved');

    initSearchView(searchContainer, {
      onCompareFood: (food) => {
        setComparisonFood(food);
        navigateTo('compare');
        showToast(`"${food.name}" enviado para comparação.`, 'info');
      },
      onAddFoodToPlan: (food) => {
        addFoodToActivePlan(food);
      },
      openModal,
      closeModal,
    });

    initComparisonView(compareContainer);

    initMealPlanViews(planContainer, savedContainer, {
      onSavedCountChange: updateSavedBadge,
      onNavigate: (view) => navigateTo(view),
      openModal,
      closeModal,
    });

    initTour({
      navigateTo,
      getCurrentView: () => currentView,
      closeMobileMenu: () => {
        navEl?.classList.remove('open');
        navBtn?.setAttribute('aria-expanded', 'false');
      },
      closeModal,
      focusSearch: focusSearchInput,
    });

    loadingEl?.classList.add('hidden');

    const initialView = viewFromHash(window.location.hash) || 'search';
    navigateTo(initialView, { updateHash: false });
  } catch (err) {
    if (loadingEl) {
      loadingEl.innerHTML = `
        <div class="empty-state" style="max-width:520px;margin:2rem auto;">
          <h3>Não foi possível carregar a base TACO</h3>
          <p>${escapeHtml(err?.message || 'Erro inesperado ao carregar os arquivos locais JSON.')}</p>
          <p style="font-size:0.8rem;color:var(--text-tertiary);">Certifique-se de abrir a aplicação através de um servidor HTTP local (ex.: <code>npx serve</code> ou <code>python3 -m http.server</code>) e não diretamente via <code>file://</code>.</p>
        </div>
      `;
    }
  }
}

function viewFromHash(hash) {
  const entry = Object.entries(VIEWS).find(([, cfg]) => cfg.hash === hash);
  return entry ? entry[0] : null;
}

export function navigateTo(view, { updateHash = true } = {}) {
  if (!VIEWS[view]) return;
  currentView = view;

  Object.entries(VIEWS).forEach(([key, cfg]) => {
    const el = document.getElementById(cfg.id);
    if (el) el.classList.toggle('hidden', key !== view);
  });

  document.querySelectorAll('.nav-btn[data-nav]').forEach((btn) => {
    const isActive = btn.dataset.nav === view;
    btn.classList.toggle('active', isActive);
    if (isActive) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  if (view === 'saved') renderSavedPlans();
  if (view === 'plan') renderPlanEditor();

  if (updateHash && window.location.hash !== VIEWS[view].hash) {
    window.history.pushState(null, '', VIEWS[view].hash);
  }

  window.scrollTo({ top: 0, behavior: 'auto' });
}

function updateSavedBadge(count) {
  const badge = document.getElementById('saved-count-badge');
  if (badge) badge.textContent = String(count);
}

/* ---------------- Accessible Modal System ---------------- */

function openModal({ title, subtitleHtml = '', bodyHtml = '', footerHtml = '', small = false, onMount = null }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  lastFocusedBeforeModal = document.activeElement;

  root.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title-heading">
      <div class="modal-dialog ${small ? 'modal-dialog-sm' : ''}">
        <div class="modal-header">
          <div>
            <h2 id="modal-title-heading">${escapeHtml(title)}</h2>
            ${subtitleHtml}
          </div>
          <button type="button" class="btn btn-ghost btn-icon" data-modal-close aria-label="Fechar janela">✕</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;

  const backdrop = root.querySelector('.modal-backdrop');
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  root.querySelectorAll('[data-modal-close]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', handleModalKeydown);

  if (typeof onMount === 'function') {
    onMount(root);
  }

  const closeBtn = root.querySelector('[data-modal-close]');
  closeBtn?.focus();
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  document.removeEventListener('keydown', handleModalKeydown);
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
  }
  lastFocusedBeforeModal = null;
}

function handleModalKeydown(e) {
  if (e.key === 'Escape') {
    closeModal();
  }
}

function openAboutModal() {
  const meta = getMetadata();
  if (!meta) return;

  const specialList = Object.entries(meta.special_values || {})
    .map(
      ([key, desc]) => `
        <div class="nutrient-row">
          <span class="nutrient-row-name"><strong>${escapeHtml(key)}</strong></span>
          <span class="nutrient-row-val" style="font-weight:400;color:var(--text-secondary);">${escapeHtml(desc)}</span>
        </div>
      `
    )
    .join('');

  const notesList = (meta.data_notes || [])
    .map((n) => `<li style="margin-bottom:0.35rem;">${escapeHtml(n)}</li>`)
    .join('');

  openModal({
    title: 'Sobre a base oficial TACO',
    subtitleHtml: `<p style="font-size:0.84rem;color:var(--text-secondary);margin-top:0.2rem;">${escapeHtml(meta.institution)}</p>`,
    bodyHtml: `
      <div class="nutrient-group">
        <h3>Identificação da publicação</h3>
        <div class="nutrient-row"><span class="nutrient-row-name">Título</span><span class="nutrient-row-val">${escapeHtml(meta.title)}</span></div>
        <div class="nutrient-row"><span class="nutrient-row-name">Edição</span><span class="nutrient-row-val">${escapeHtml(meta.edition)} (${escapeHtml(String(meta.year))})</span></div>
        <div class="nutrient-row"><span class="nutrient-row-name">Alimentos cadastrados</span><span class="nutrient-row-val">${escapeHtml(String(meta.total_foods))}</span></div>
        <div class="nutrient-row"><span class="nutrient-row-name">Grupos alimentares</span><span class="nutrient-row-val">${escapeHtml(String(meta.total_categories))}</span></div>
        <div class="nutrient-row"><span class="nutrient-row-name">Base de referência</span><span class="nutrient-row-val">${escapeHtml(meta.basis)}</span></div>
        <div class="nutrient-row"><span class="nutrient-row-name">Incorporado ao projeto em</span><span class="nutrient-row-val">${escapeHtml(meta.incorporated_at)}</span></div>
      </div>

      <div class="nutrient-group">
        <h3>Referência bibliográfica</h3>
        <p style="font-size:0.88rem;line-height:1.5;color:var(--text-primary);background:var(--bg-secondary);padding:0.8rem 1rem;border-radius:var(--radius-md);border:1px solid var(--border-color);">
          ${escapeHtml(meta.bibliographic_reference)}
        </p>
      </div>

      <div class="nutrient-group">
        <h3>Representação de valores especiais</h3>
        ${specialList}
      </div>

      <div class="nutrient-group">
        <h3>Notas de integridade</h3>
        <ul style="margin:0;padding-left:1.25rem;font-size:0.84rem;color:var(--text-secondary);">
          ${notesList}
        </ul>
      </div>

      <div class="legend-box">
        <strong>Privacidade:</strong> A OpenTACOTable funciona inteiramente no navegador. Nenhuma informação pessoal ou plano alimentar é enviado para servidores externos.
      </div>
    `,
    footerHtml: `<button type="button" class="btn btn-primary" data-modal-close>Fechar</button>`,
  });
}

bootstrap();
